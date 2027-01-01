-- ============================================================
-- BANCO DO LEVAÍ. Rode uma vez no SQL Editor de um projeto Supabase NOVO.
-- As tabelas ficam fechadas: o site só lê e grava pelas funções abaixo,
-- que conferem quem está logado. Valores sempre em centavos.
-- ============================================================
create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('restaurante','entregador','admin')),
  nome text not null,
  telefone text not null default '',
  endereco text not null default '',
  pix text not null default '',
  saldo integer not null default 0 check (saldo >= 0),
  aprovado boolean not null default false,
  criado timestamptz not null default now()
);
create table public.corridas (
  id uuid primary key default gen_random_uuid(),
  codigo integer generated always as identity (start with 101),
  restaurante_id uuid not null references public.perfis(id),
  entregador_id uuid references public.perfis(id),
  destino text not null, bairro text not null,
  cliente text not null, telefone text not null default '', obs text not null default '',
  valor integer not null check (valor between 100 and 50000),
  comissao integer not null check (comissao >= 0),
  status text not null default 'aberta'
    check (status in ('aberta','aceita','coletada','entregue','cancelada')),
  pago boolean not null default false,
  criada timestamptz not null default now(),
  aceita timestamptz, coletada timestamptz, entregue timestamptz
);
create index on public.corridas (status, criada);
create index on public.corridas (restaurante_id, criada desc);
create index on public.corridas (entregador_id, criada desc);
create table public.creditos (
  id bigint generated always as identity primary key,
  restaurante_id uuid not null references public.perfis(id),
  valor integer not null, criado timestamptz not null default now()
);
create table public.ajustes (
  id boolean primary key default true check (id),
  comissao integer not null default 50 check (comissao between 0 and 10000)
);
insert into public.ajustes default values;

alter table public.perfis   enable row level security;
alter table public.corridas enable row level security;
alter table public.creditos enable row level security;
alter table public.ajustes  enable row level security;
revoke all on public.perfis, public.corridas, public.creditos, public.ajustes from anon, authenticated;

-- Cadastro: cria o perfil. Ninguém consegue se cadastrar como admin.
create function public.levai_novo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}');
begin
  insert into public.perfis (id, tipo, nome, telefone, endereco, pix) values (
    new.id,
    case when m->>'tipo' = 'entregador' then 'entregador' else 'restaurante' end,
    left(coalesce(nullif(trim(m->>'nome'),''), 'Sem nome'), 80),
    left(coalesce(m->>'telefone',''), 20),
    left(coalesce(m->>'endereco',''), 200),
    left(coalesce(m->>'pix',''), 120));
  return new;
end $$;
create trigger levai_novo_usuario after insert on auth.users
  for each row execute function public.levai_novo_usuario();

create function public.levai_eu(p_tipo text) returns public.perfis
language plpgsql security definer set search_path = '' as $$
declare p public.perfis;
begin
  select * into p from public.perfis where id = auth.uid();
  if p.id is null then raise exception 'Entre na sua conta.'; end if;
  if p_tipo is not null and p.tipo <> p_tipo then raise exception 'Sua conta não pode fazer isso.'; end if;
  return p;
end $$;

-- ---------- Restaurante ----------
create function public.criar_corrida(p_destino text, p_bairro text, p_cliente text,
  p_telefone text, p_valor integer, p_obs text) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis; c integer; reservado integer;
begin
  eu := public.levai_eu('restaurante');
  select * into eu from public.perfis where id = eu.id for update;
  if eu.endereco = '' then raise exception 'Cadastre o endereço de coleta em Meus dados.'; end if;
  if coalesce(trim(p_destino),'') = '' or coalesce(trim(p_bairro),'') = '' or coalesce(trim(p_cliente),'') = ''
    then raise exception 'Preencha endereço, bairro e cliente.'; end if;
  if p_valor is null or p_valor not between 100 and 50000
    then raise exception 'O valor da corrida deve ficar entre R$ 1,00 e R$ 500,00.'; end if;
  select comissao into c from public.ajustes;
  select coalesce(sum(comissao),0) into reservado from public.corridas
    where restaurante_id = eu.id and status in ('aberta','aceita','coletada');
  if eu.saldo - reservado < c then raise exception 'Crédito insuficiente. Peça uma recarga para chamar entregador.'; end if;
  insert into public.corridas (restaurante_id, destino, bairro, cliente, telefone, valor, comissao, obs)
  values (eu.id, left(trim(p_destino),200), left(trim(p_bairro),80), left(trim(p_cliente),80),
    left(coalesce(p_telefone,''),20), p_valor, c, left(coalesce(p_obs,''),300));
end $$;

create function public.cancelar_corrida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante');
begin
  update public.corridas set status = 'cancelada'
    where id = p_id and restaurante_id = eu.id and status in ('aberta','aceita');
  if not found then raise exception 'Essa corrida não pode mais ser cancelada.'; end if;
end $$;

create function public.marcar_pago(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante');
begin
  update public.corridas set pago = true
    where id = p_id and restaurante_id = eu.id and status = 'entregue';
  if not found then raise exception 'Só dá para pagar corrida entregue.'; end if;
end $$;

-- ---------- Entregador ----------
create function public.aceitar_corrida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('entregador');
begin
  select * into eu from public.perfis where id = eu.id for update;
  if not eu.aprovado then raise exception 'Seu cadastro ainda não está liberado.'; end if;
  if (select count(*) from public.corridas where entregador_id = eu.id and status in ('aceita','coletada')) >= 3
    then raise exception 'Você já tem 3 corridas em andamento.'; end if;
  update public.corridas set status = 'aceita', entregador_id = eu.id, aceita = now()
    where id = p_id and status = 'aberta';
  if not found then raise exception 'Outro entregador já pegou essa corrida.'; end if;
end $$;

create function public.desistir_corrida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('entregador');
begin
  update public.corridas set status = 'aberta', entregador_id = null, aceita = null
    where id = p_id and entregador_id = eu.id and status = 'aceita';
  if not found then raise exception 'Você não pode mais desistir dessa corrida.'; end if;
end $$;

create function public.coletar_corrida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('entregador');
begin
  update public.corridas set status = 'coletada', coletada = now()
    where id = p_id and entregador_id = eu.id and status = 'aceita';
  if not found then raise exception 'Essa corrida mudou de situação.'; end if;
end $$;

-- A comissão sai do crédito do restaurante só quando a entrega termina.
create function public.entregar_corrida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('entregador'); c public.corridas;
begin
  update public.corridas set status = 'entregue', entregue = now()
    where id = p_id and entregador_id = eu.id and status = 'coletada' returning * into c;
  if c.id is null then raise exception 'Essa corrida mudou de situação.'; end if;
  update public.perfis set saldo = saldo - c.comissao where id = c.restaurante_id;
end $$;

-- ---------- Todos ----------
create function public.salvar_perfil(p_nome text, p_telefone text, p_endereco text, p_pix text) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu(null);
begin
  if coalesce(trim(p_nome),'') = '' then raise exception 'Informe o nome.'; end if;
  update public.perfis set nome = left(trim(p_nome),80), telefone = left(coalesce(p_telefone,''),20),
    endereco = left(trim(coalesce(p_endereco,'')),200), pix = left(trim(coalesce(p_pix,'')),120) where id = eu.id;
end $$;

-- ---------- Admin ----------
create function public.adm_credito(p_id uuid, p_valor integer) returns void
language plpgsql security definer set search_path = '' as $$
declare reservado integer;
begin
  perform public.levai_eu('admin');
  if p_valor is null or p_valor = 0 or abs(p_valor) > 1000000 then raise exception 'Informe um valor válido.'; end if;
  perform 1 from public.perfis where id = p_id and tipo = 'restaurante' for update;
  if not found then raise exception 'Restaurante não encontrado.'; end if;
  select coalesce(sum(comissao),0) into reservado from public.corridas
    where restaurante_id = p_id and status in ('aberta','aceita','coletada');
  update public.perfis set saldo = saldo + p_valor where id = p_id and saldo + p_valor >= reservado;
  if not found then raise exception 'O saldo ficaria menor que o reservado para corridas abertas.'; end if;
  insert into public.creditos (restaurante_id, valor) values (p_id, p_valor);
end $$;

create function public.adm_situacao(p_id uuid, p_aprovado boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.levai_eu('admin');
  update public.perfis set aprovado = coalesce(p_aprovado,false) where id = p_id and tipo = 'entregador';
  if not found then raise exception 'Entregador não encontrado.'; end if;
end $$;

create function public.adm_comissao(p_valor integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.levai_eu('admin');
  if p_valor is null or p_valor not between 0 and 10000 then raise exception 'Informe um valor válido.'; end if;
  update public.ajustes set comissao = p_valor where id;
end $$;

-- ---------- Leitura: cada conta recebe só o que pode ver ----------
create function public.painel() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu(null); r jsonb; hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  r := jsonb_build_object('eu', to_jsonb(eu), 'comissao', (select comissao from public.ajustes));
  r := r || jsonb_build_object('corridas', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', c.id, 'codigo', c.codigo, 'status', c.status, 'valor', c.valor, 'comissao', c.comissao,
      'bairro', c.bairro, 'pago', c.pago, 'criada', c.criada, 'entregue', c.entregue,
      -- Dados do cliente ficam ocultos até o entregador aceitar.
      'destino', case when c.ve then c.destino end, 'cliente', case when c.ve then c.cliente end,
      'telefone', case when c.ve then c.telefone end, 'obs', case when c.ve then c.obs end,
      'restaurante', jsonb_build_object('nome', p.nome, 'endereco', p.endereco, 'telefone', case when c.ve then p.telefone end),
      'entregador', case when e.id is not null then jsonb_build_object('nome', e.nome, 'telefone', e.telefone, 'pix', e.pix) end
    ) order by c.criada desc)
    from (select x.*, (eu.tipo = 'admin' or x.restaurante_id = eu.id or x.entregador_id is not distinct from eu.id) as ve
          from public.corridas x
          where eu.tipo = 'admin' or x.restaurante_id = eu.id or x.entregador_id = eu.id
             or (eu.tipo = 'entregador' and eu.aprovado and x.status = 'aberta')
          order by (x.status in ('aberta','aceita','coletada')) desc, x.criada desc limit 200) c
    join public.perfis p on p.id = c.restaurante_id
    left join public.perfis e on e.id = c.entregador_id), '[]'));
  if eu.tipo = 'restaurante' then
    r := r || jsonb_build_object('reservado', (select coalesce(sum(comissao),0) from public.corridas
      where restaurante_id = eu.id and status in ('aberta','aceita','coletada')));
  elsif eu.tipo = 'entregador' then
    r := r || (select jsonb_build_object(
      'ganho_hoje', coalesce(sum(valor) filter (where (entregue at time zone 'America/Sao_Paulo')::date = hoje),0),
      'a_receber', coalesce(sum(valor) filter (where not pago),0), 'feitas', count(*))
      from public.corridas where entregador_id = eu.id and status = 'entregue');
  else
    r := r || (select jsonb_build_object(
      'com_hoje', coalesce(sum(comissao) filter (where (entregue at time zone 'America/Sao_Paulo')::date = hoje),0),
      'com_mes', coalesce(sum(comissao) filter (where date_trunc('month', entregue at time zone 'America/Sao_Paulo') = date_trunc('month', hoje::timestamp)),0),
      'com_total', coalesce(sum(comissao),0), 'feitas', count(*))
      from public.corridas where status = 'entregue');
    r := r || jsonb_build_object('dias', (select jsonb_agg(jsonb_build_object('dia', d.dia, 'n', d.n, 'valor', d.v) order by d.dia desc)
      from (select g::date as dia, count(c.id) as n, coalesce(sum(c.comissao),0) as v
        from generate_series(hoje - 6, hoje, interval '1 day') g
        left join public.corridas c on c.status = 'entregue' and (c.entregue at time zone 'America/Sao_Paulo')::date = g::date
        group by 1) d));
    r := r || jsonb_build_object('perfis', coalesce((select jsonb_agg(to_jsonb(p) ||
      jsonb_build_object('feitas', (select count(*) from public.corridas c
        where c.status = 'entregue' and p.id in (c.restaurante_id, c.entregador_id))) order by p.nome)
      from public.perfis p where p.tipo <> 'admin'), '[]'));
  end if;
  return r;
end $$;

-- Só quem está logado chama as funções do site; as internas ficam fechadas.
revoke execute on function public.levai_novo_usuario(), public.levai_eu(text) from public, anon, authenticated;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace
    and p.proname in ('criar_corrida','cancelar_corrida','marcar_pago','aceitar_corrida','desistir_corrida',
      'coletar_corrida','entregar_corrida','salvar_perfil','adm_credito','adm_situacao','adm_comissao','painel')
  loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- ============================================================
-- PARA VIRAR ADMIN: cadastre-se no site como restaurante e depois rode,
-- trocando o e-mail:
--   update public.perfis set tipo = 'admin'
--   where id = (select id from auth.users where email = 'SEU-EMAIL');
-- ============================================================
