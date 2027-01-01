-- ============================================================
-- BANCO DO LEVAÍ. Rode uma vez no SQL Editor de um projeto Supabase NOVO.
-- As tabelas ficam fechadas: o site só lê e grava pelas funções abaixo,
-- que conferem quem está logado. Valores sempre em centavos.
-- ============================================================
create extension if not exists pg_net; -- envia os avisos por e-mail sem travar o site

create table public.perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('restaurante','entregador','admin')),
  nome text not null,
  telefone text not null default '',
  endereco text not null default '',
  pix text not null default '',
  municipio text not null default '', uf text not null default '',
  avisos boolean not null default true, -- entregador aceita receber e-mail de corrida nova
  -- Pode ficar negativo até R$ 10,00, só por taxas de corridas pagas fora do saldo.
  saldo integer not null default 0 check (saldo >= -1000),
  aprovado boolean not null default false,
  criado timestamptz not null default now()
);
create table public.corridas (
  id uuid primary key default gen_random_uuid(),
  codigo integer generated always as identity (start with 101),
  restaurante_id uuid not null references public.perfis(id),
  entregador_id uuid references public.perfis(id),
  destino text not null, bairro text not null,
  municipio text not null, uf text not null,
  avisados integer not null default 0, -- quantos entregadores receberam o aviso
  cliente text not null, telefone text not null default '', obs text not null default '',
  valor integer not null check (valor between 100 and 50000),
  comissao integer not null check (comissao >= 0),
  -- saldo: o app desconta frete + taxa. pix: a empresa paga o entregador, e o app desconta só a taxa.
  -- cliente: o entregador recebe o frete do cliente na entrega, e o app desconta só a taxa da empresa.
  forma text not null default 'saldo' check (forma in ('saldo','pix','cliente')),
  custo integer not null generated always as (comissao + case when forma = 'saldo' then valor else 0 end) stored,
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
  comissao integer not null default 50 check (comissao between 0 and 10000),
  remetente text not null default '', -- e-mail verificado na Brevo; vazio = avisos desligados
  site text not null default ''       -- endereço do site, usado no link do e-mail
);
insert into public.ajustes default values;

alter table public.perfis   enable row level security;
alter table public.corridas enable row level security;
alter table public.creditos enable row level security;
alter table public.ajustes  enable row level security;
revoke all on public.perfis, public.corridas, public.creditos, public.ajustes from anon, authenticated;

-- Compara municípios sem diferenciar acento, maiúscula ou espaço sobrando.
create function public.levai_mun(p_municipio text, p_uf text) returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(translate(lower(trim(p_municipio)), 'áàâãäéèêëíìîïóòôõöúùûüç''-', 'aaaaaeeeeiiiiooooouuuuc  '), '\s+', ' ', 'g')
    || '/' || upper(trim(p_uf)) $$;
create function public.levai_uf(p_uf text) returns text
language sql immutable set search_path = '' as $$
  select case when upper(trim(p_uf)) = any (string_to_array('AC,AL,AP,AM,BA,CE,DF,ES,GO,MA,MT,MS,MG,PA,PB,PR,PE,PI,RJ,RN,RS,RO,RR,SC,SP,SE,TO', ',')) then upper(trim(p_uf)) else '' end $$;

-- Cadastro: cria o perfil. Ninguém consegue se cadastrar como admin.
create function public.levai_novo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}');
begin
  insert into public.perfis (id, tipo, nome, telefone, endereco, pix, municipio, uf) values (
    new.id,
    case when m->>'tipo' = 'entregador' then 'entregador' else 'restaurante' end,
    left(coalesce(nullif(trim(m->>'nome'),''), 'Sem nome'), 80),
    left(coalesce(m->>'telefone',''), 20),
    left(coalesce(m->>'endereco',''), 200),
    left(coalesce(m->>'pix',''), 120),
    left(trim(coalesce(m->>'municipio','')), 80), public.levai_uf(coalesce(m->>'uf','')));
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

-- Avisa por e-mail os entregadores liberados do município da entrega.
-- O texto não leva nome, telefone nem endereço do cliente. Falha de envio nunca impede a corrida.
create function public.levai_avisar(p_corrida uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare c record; a public.ajustes; chave text; e record; n integer := 0;
begin
  select * into a from public.ajustes;
  select decrypted_secret into chave from vault.decrypted_secrets where name = 'brevo_api_key';
  if a.remetente = '' or coalesce(chave,'') = '' then return 0; end if;
  select x.*, p.nome as empresa into c from public.corridas x
    join public.perfis p on p.id = x.restaurante_id where x.id = p_corrida;
  for e in select p.nome, u.email from public.perfis p join auth.users u on u.id = p.id
    where p.tipo = 'entregador' and p.aprovado and p.avisos and p.municipio <> '' and p.uf <> ''
      and u.email_confirmed_at is not null
      and public.levai_mun(p.municipio, p.uf) = public.levai_mun(c.municipio, c.uf)
    order by p.criado limit 100
  loop
    perform net.http_post(
      url := 'https://api.brevo.com/v3/smtp/email',
      headers := jsonb_build_object('Content-Type', 'application/json', 'api-key', chave),
      body := jsonb_build_object(
        'sender', jsonb_build_object('name', 'Levaí entregas', 'email', a.remetente),
        'to', jsonb_build_array(jsonb_build_object('email', e.email, 'name', e.nome)),
        'subject', format('Nova corrida em %s: R$ %s', c.municipio, replace(to_char(c.valor / 100.0, 'FM99990.00'), '.', ',')),
        'textContent', format(E'Olá, %s.\n\nTem corrida nova em %s/%s.\n\nColeta: %s\nBairro da entrega: %s\nValor: R$ %s\nPagamento: %s\n\nA corrida fica com quem aceitar primeiro: %s\n\nPara parar de receber estes avisos, abra Meus dados no site.',
          e.nome, c.municipio, c.uf, c.empresa, c.bairro, replace(to_char(c.valor / 100.0, 'FM99990.00'), '.', ','),
          case c.forma when 'saldo' then 'saldo do app' when 'pix' then 'Pix direto da empresa' else 'você recebe do cliente na entrega' end, a.site)),
      timeout_milliseconds := 10000);
    n := n + 1;
  end loop;
  return n;
exception when others then
  raise warning 'Aviso por e-mail falhou: %', sqlerrm;
  return 0;
end $$;

-- ---------- Restaurante ----------
create function public.criar_corrida(p_destino text, p_bairro text, p_cliente text,
  p_telefone text, p_valor integer, p_obs text, p_forma text, p_municipio text, p_uf text) returns integer
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis; c integer; reservado integer; nova uuid; n integer;
begin
  eu := public.levai_eu('restaurante');
  select * into eu from public.perfis where id = eu.id for update;
  if eu.endereco = '' then raise exception 'Cadastre o endereço de coleta em Meus dados.'; end if;
  if coalesce(trim(p_destino),'') = '' or coalesce(trim(p_bairro),'') = '' or coalesce(trim(p_cliente),'') = ''
    then raise exception 'Preencha endereço, bairro e cliente.'; end if;
  if coalesce(trim(p_municipio),'') = '' or coalesce(public.levai_uf(p_uf),'') = '' then raise exception 'Informe município e UF da entrega.'; end if;
  if p_valor is null or p_valor not between 100 and 50000
    then raise exception 'O valor da corrida deve ficar entre R$ 1,00 e R$ 500,00.'; end if;
  select comissao into c from public.ajustes;
  if p_forma is null or p_forma not in ('saldo','pix','cliente') then raise exception 'Escolha a forma de pagamento.'; end if;
  select coalesce(sum(custo),0) into reservado from public.corridas
    where restaurante_id = eu.id and status = 'aberta';
  if p_forma = 'saldo' and eu.saldo - reservado < p_valor + c then
    raise exception 'Saldo insuficiente para o frete e a taxa. Recarregue ou escolha outra forma de pagamento.'; end if;
  if p_forma <> 'saldo' and eu.saldo - reservado - c < -1000 then
    raise exception 'Você chegou ao limite de R$ 10,00 em taxas em aberto. Acerte para chamar entregador.'; end if;
  insert into public.corridas (restaurante_id, destino, bairro, cliente, telefone, valor, comissao, obs, forma, municipio, uf)
  values (eu.id, left(trim(p_destino),200), left(trim(p_bairro),80), left(trim(p_cliente),80),
    left(coalesce(p_telefone,''),20), p_valor, c, left(coalesce(p_obs,''),300), p_forma,
    left(trim(p_municipio),80), public.levai_uf(p_uf)) returning id into nova;
  n := public.levai_avisar(nova);
  update public.corridas set avisados = n where id = nova;
  return n;
end $$;

create function public.cancelar_corrida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante'); c public.corridas;
begin
  select * into c from public.corridas
    where id = p_id and restaurante_id = eu.id and status in ('aberta','aceita') for update;
  if c.id is null then raise exception 'Essa corrida não pode mais ser cancelada.'; end if;
  update public.corridas set status = 'cancelada' where id = c.id;
  if c.status = 'aceita' then update public.perfis set saldo = saldo + c.custo where id = c.restaurante_id; end if;
end $$;

create function public.marcar_pago(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante');
begin
  update public.corridas set pago = true
    where id = p_id and restaurante_id = eu.id and status = 'entregue' and forma = 'pix';
  if not found then raise exception 'Só dá para marcar corrida entregue e paga com Pix direto.'; end if;
end $$;

-- ---------- Entregador ----------
-- O aceite desconta o custo da empresa na mesma operação. Desistência e cancelamento devolvem.
create function public.aceitar_corrida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('entregador'); c public.corridas;
begin
  select * into eu from public.perfis where id = eu.id for update;
  if not eu.aprovado then raise exception 'Seu cadastro ainda não está liberado.'; end if;
  if (select count(*) from public.corridas where entregador_id = eu.id and status in ('aceita','coletada')) >= 3
    then raise exception 'Você já tem 3 corridas em andamento.'; end if;
  update public.corridas set status = 'aceita', entregador_id = eu.id, aceita = now()
    where id = p_id and status = 'aberta' returning * into c;
  if c.id is null then raise exception 'Outro entregador já pegou essa corrida.'; end if;
  update public.perfis set saldo = saldo - c.custo where id = c.restaurante_id;
end $$;

create function public.desistir_corrida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('entregador'); c public.corridas;
begin
  update public.corridas set status = 'aberta', entregador_id = null, aceita = null
    where id = p_id and entregador_id = eu.id and status = 'aceita' returning * into c;
  if c.id is null then raise exception 'Você não pode mais desistir dessa corrida.'; end if;
  update public.perfis set saldo = saldo + c.custo where id = c.restaurante_id;
end $$;

create function public.coletar_corrida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('entregador');
begin
  update public.corridas set status = 'coletada', coletada = now()
    where id = p_id and entregador_id = eu.id and status = 'aceita';
  if not found then raise exception 'Essa corrida mudou de situação.'; end if;
end $$;

create function public.entregar_corrida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('entregador');
begin
  -- Na cobrança do cliente, concluir a entrega confirma que o entregador recebeu o frete.
  update public.corridas set status = 'entregue', entregue = now(), pago = (forma = 'cliente')
    where id = p_id and entregador_id = eu.id and status = 'coletada';
  if not found then raise exception 'Essa corrida mudou de situação.'; end if;
end $$;

-- ---------- Todos ----------
create function public.salvar_perfil(p_nome text, p_telefone text, p_endereco text, p_pix text,
  p_municipio text, p_uf text, p_avisos boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu(null);
begin
  if coalesce(trim(p_nome),'') = '' then raise exception 'Informe o nome.'; end if;
  update public.perfis set nome = left(trim(p_nome),80), telefone = left(coalesce(p_telefone,''),20),
    endereco = left(trim(coalesce(p_endereco,'')),200), pix = left(trim(coalesce(p_pix,'')),120),
    municipio = left(trim(coalesce(p_municipio,'')),80), uf = coalesce(public.levai_uf(p_uf),''), avisos = coalesce(p_avisos,true) where id = eu.id;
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
  select coalesce(sum(custo),0) into reservado from public.corridas
    where restaurante_id = p_id and status = 'aberta';
  update public.perfis set saldo = saldo + p_valor where id = p_id and (p_valor > 0 or saldo + p_valor >= reservado);
  if not found then raise exception 'O saldo ficaria menor que o reservado para corridas abertas.'; end if;
  insert into public.creditos (restaurante_id, valor) values (p_id, p_valor);
end $$;

-- Resolve corrida travada, inclusive depois da coleta, devolvendo o que foi descontado.
create function public.adm_cancelar(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.corridas;
begin
  perform public.levai_eu('admin');
  select * into c from public.corridas where id = p_id and status in ('aberta','aceita','coletada') for update;
  if c.id is null then raise exception 'Essa corrida já foi encerrada.'; end if;
  update public.corridas set status = 'cancelada' where id = c.id;
  if c.status <> 'aberta' then update public.perfis set saldo = saldo + c.custo where id = c.restaurante_id; end if;
end $$;

-- Registra o Pix que o admin fez ao entregador. p_valor é o total visto na tela:
-- se entrou outra entrega no meio do caminho, nada é marcado como pago.
create function public.adm_repassar(p_id uuid, p_valor integer) returns void
language plpgsql security definer set search_path = '' as $$
declare total integer;
begin
  perform public.levai_eu('admin');
  with pagas as (update public.corridas set pago = true
    where entregador_id = p_id and status = 'entregue' and forma = 'saldo' and not pago returning valor)
  select coalesce(sum(valor),0) into total from pagas;
  if total = 0 or total is distinct from p_valor then raise exception 'O total mudou. Confira o valor e tente de novo.'; end if;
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
      'id', c.id, 'codigo', c.codigo, 'status', c.status, 'valor', c.valor, 'comissao', c.comissao, 'forma', c.forma,
      'bairro', c.bairro, 'municipio', c.municipio, 'uf', c.uf,
      'avisados', case when eu.tipo <> 'entregador' then c.avisados end, 'pago', c.pago, 'criada', c.criada, 'entregue', c.entregue,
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
    r := r || jsonb_build_object('reservado', (select coalesce(sum(custo),0) from public.corridas
      where restaurante_id = eu.id and status = 'aberta'));
  elsif eu.tipo = 'entregador' then
    r := r || (select jsonb_build_object(
      'ganho_hoje', coalesce(sum(valor) filter (where (entregue at time zone 'America/Sao_Paulo')::date = hoje),0),
      'a_receber', coalesce(sum(valor) filter (where not pago),0), 'feitas', count(*))
      from public.corridas where entregador_id = eu.id and status = 'entregue');
  else
    r := r || (select jsonb_build_object(
      'com_hoje', coalesce(sum(comissao) filter (where (entregue at time zone 'America/Sao_Paulo')::date = hoje),0),
      'com_mes', coalesce(sum(comissao) filter (where date_trunc('month', entregue at time zone 'America/Sao_Paulo') = date_trunc('month', hoje::timestamp)),0),
      'com_total', coalesce(sum(comissao),0),
      'repasses', coalesce(sum(valor) filter (where forma = 'saldo' and not pago),0), 'feitas', count(*))
      from public.corridas where status = 'entregue');
    r := r || jsonb_build_object('dias', (select jsonb_agg(jsonb_build_object('dia', d.dia, 'n', d.n, 'valor', d.v) order by d.dia desc)
      from (select g::date as dia, count(c.id) as n, coalesce(sum(c.comissao),0) as v
        from generate_series(hoje - 6, hoje, interval '1 day') g
        left join public.corridas c on c.status = 'entregue' and (c.entregue at time zone 'America/Sao_Paulo')::date = g::date
        group by 1) d));
    r := r || jsonb_build_object('perfis', coalesce((select jsonb_agg(to_jsonb(p) ||
      jsonb_build_object('a_repassar', (select coalesce(sum(c.valor),0) from public.corridas c
        where c.entregador_id = p.id and c.status = 'entregue' and c.forma = 'saldo' and not c.pago), 'feitas', (select count(*) from public.corridas c
        where c.status = 'entregue' and p.id in (c.restaurante_id, c.entregador_id))) order by p.nome)
      from public.perfis p where p.tipo <> 'admin'), '[]'));
  end if;
  return r;
end $$;

-- Só quem está logado chama as funções do site; as internas ficam fechadas.
revoke execute on function public.levai_novo_usuario(), public.levai_eu(text), public.levai_avisar(uuid),
  public.levai_mun(text,text), public.levai_uf(text) from public, anon, authenticated;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace
    and p.proname in ('criar_corrida','cancelar_corrida','marcar_pago','aceitar_corrida','desistir_corrida',
      'coletar_corrida','entregar_corrida','salvar_perfil','adm_credito','adm_cancelar','adm_repassar','adm_situacao','adm_comissao','painel')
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
-- PARA LIGAR OS AVISOS POR E-MAIL (serviço Brevo, brevo.com):
-- 1. Crie a conta, verifique um e-mail remetente e gere uma chave de API (v3).
-- 2. Rode, trocando os três valores. A chave fica criptografada no Vault:
--   select vault.create_secret('SUA-CHAVE-DA-BREVO', 'brevo_api_key');
--   update public.ajustes set remetente = 'avisos@seudominio.com.br', site = 'https://endereco-do-site';
-- 3. Para conferir as respostas da Brevo (201 = aceito para envio):
--   select status_code, content, error_msg from net._http_response order by created desc limit 10;
-- Nunca coloque a chave da Brevo em config.js, que é público.
-- ============================================================
