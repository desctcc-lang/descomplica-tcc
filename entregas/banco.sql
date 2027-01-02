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
  -- Crédito só para as taxas do app. O frete nunca passa por aqui.
  -- Pode ficar negativo até R$ 2,00 em taxas a acertar.
  saldo integer not null default 0 check (saldo >= -200),
  aprovado boolean not null default true, -- cadastro entra liberado; o dono bloqueia quem der problema
  pioneira boolean not null default false,               -- uma das primeiras empresas
  gratis integer not null default 0 check (gratis >= 0), -- corridas sem taxa que ainda restam
  nota_soma integer not null default 0, nota_qtd integer not null default 0, -- estrelas recebidas pelo entregador
  criado timestamptz not null default now()
);
create table public.corridas (
  id uuid primary key default gen_random_uuid(),
  codigo integer generated always as identity (start with 101),
  restaurante_id uuid not null references public.perfis(id),
  entregador_id uuid references public.perfis(id),
  destino text not null default '', bairro text not null default '', -- vazios = informados na retirada
  municipio text not null, uf text not null,
  libera_em timestamptz not null default now(), -- até esse horário, só os favoritos da empresa veem
  aviso_geral boolean not null default true,    -- falso enquanto falta avisar os demais
  avisados integer not null default 0, -- quantos entregadores receberam o aviso
  cliente text not null default '', telefone text not null default '', obs text not null default '',
  valor integer check (valor between 100 and 50000), -- vazio = frete combinado na retirada
  comissao integer not null check (comissao >= 0),
  -- Quem paga o frete direto ao entregador. O site só registra a escolha.
  forma text not null check (forma in ('empresa','cliente')),
  status text not null default 'aberta'
    check (status in ('aberta','aceita','coletada','entregue','cancelada','expirada')),
  pago boolean not null default false, paga_em timestamptz,
  taxa_paga boolean not null default false, -- a taxa desta corrida está descontada do crédito
  gratuita boolean not null default false,  -- usa uma corrida grátis de empresa pioneira
  rastreio uuid not null unique default gen_random_uuid(), -- código do link enviado ao cliente
  evitar uuid,                             -- motoboy trocado por atraso não vê a corrida de novo
  nota smallint check (nota between 1 and 5), -- estrelas que a empresa deu ao entregador
  motivos text[] not null default '{}',
  criada timestamptz not null default now(),
  aceita timestamptz, coletada timestamptz, entregue timestamptz,
  cobrada timestamptz -- quando a taxa ficou definitiva: na entrega ou no cancelamento tardio
);
create index on public.corridas (status, criada);
create index on public.corridas (restaurante_id, criada desc);
create index on public.corridas (entregador_id, criada desc);
create table public.favoritos (
  restaurante_id uuid not null references public.perfis(id) on delete cascade,
  entregador_id uuid not null references public.perfis(id) on delete cascade,
  primary key (restaurante_id, entregador_id)
);
create table public.bloqueios (like public.favoritos including all);
alter table public.bloqueios add foreign key (restaurante_id) references public.perfis(id) on delete cascade,
  add foreign key (entregador_id) references public.perfis(id) on delete cascade;
-- Celulares que aceitaram receber notificação.
create table public.inscricoes (
  endpoint text primary key, perfil_id uuid not null references public.perfis(id) on delete cascade,
  p256dh text not null, auth text not null
);
create index on public.inscricoes (perfil_id);
-- Entradas e saídas do caixa de cada empresa. Nem o admin do site lê esta tabela pelo painel.
create table public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  restaurante_id uuid not null references public.perfis(id) on delete cascade,
  tipo text not null check (tipo in ('entrada','saida')),
  categoria text not null, descricao text not null default '',
  valor integer not null check (valor between 1 and 100000000),
  dia date not null, criado timestamptz not null default now()
);
create index on public.lancamentos (restaurante_id, dia);
create table public.creditos (
  id bigint generated always as identity primary key,
  restaurante_id uuid not null references public.perfis(id),
  valor integer not null, criado timestamptz not null default now(),
  -- A empresa avisa que pagou (pendente); o dono confere o Pix e só então o saldo muda.
  situacao text not null default 'confirmada' check (situacao in ('pendente','confirmada','recusada'))
);
create unique index on public.creditos (restaurante_id) where situacao = 'pendente';
create table public.ajustes (
  pix text not null default '', pix_nome text not null default '', pix_cidade text not null default '', -- conta que recebe as recargas
  id boolean primary key default true check (id),
  comissao integer not null default 50 check (comissao between 0 and 10000),
  vagas integer not null default 20,          -- empresas pioneiras
  corridas_gratis integer not null default 50, -- corridas sem taxa para cada pioneira
  limite integer not null default 2 check (limite between 1 and 5), -- corridas ao mesmo tempo por motoboy
  push_url text not null default '', -- função que envia as notificações; vazio = desligadas
  remetente text not null default '', -- e-mail verificado na Brevo; vazio = avisos desligados
  site text not null default ''       -- endereço do site, usado no link do e-mail
);
insert into public.ajustes default values;

alter table public.perfis   enable row level security;
alter table public.corridas enable row level security;
alter table public.favoritos enable row level security;
alter table public.bloqueios enable row level security;
alter table public.inscricoes enable row level security;
alter table public.lancamentos enable row level security;
alter table public.creditos enable row level security;
alter table public.ajustes  enable row level security;
revoke all on public.perfis, public.corridas, public.favoritos, public.bloqueios, public.inscricoes, public.lancamentos, public.creditos, public.ajustes from anon, authenticated;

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
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'); a public.ajustes; p boolean := false;
begin
  if m->>'tipo' is distinct from 'entregador' then
    select * into a from public.ajustes for update; -- uma vaga por vez
    p := (select count(*) from public.perfis where tipo = 'restaurante' and pioneira) < a.vagas;
  end if;
  insert into public.perfis (id, tipo, nome, telefone, endereco, pix, municipio, uf, pioneira, gratis) values (
    new.id,
    case when m->>'tipo' = 'entregador' then 'entregador' else 'restaurante' end,
    left(coalesce(nullif(trim(m->>'nome'),''), 'Sem nome'), 80),
    left(coalesce(m->>'telefone',''), 20),
    left(coalesce(m->>'endereco',''), 200),
    left(coalesce(m->>'pix',''), 120),
    left(trim(coalesce(m->>'municipio','')), 80), public.levai_uf(coalesce(m->>'uf','')),
    p, case when p then a.corridas_gratis else 0 end);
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

-- Só os dígitos do telefone, sem zero inicial e sem o 55 do Brasil.
create function public.levai_tel(p text) returns text
language sql immutable set search_path = '' as $$
  select ltrim(regexp_replace(ltrim(regexp_replace(coalesce(p,''), '\D', '', 'g'), '0'), '^55(?=0?\d{10,11}$)', ''), '0') $$;

-- Dia de trabalho: vira às 5h de Brasília, porque há entregas de madrugada.
create function public.levai_dia(p timestamptz) returns date
language sql stable set search_path = '' as $$ select ((p at time zone 'America/Sao_Paulo') - interval '5 hours')::date $$;

-- Notificação no celular. Devolve quem tem aparelho inscrito. Falha nunca impede a operação.
create function public.levai_push(p_perfis uuid[], p_titulo text, p_texto text, p_espera integer default 0) returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare a public.ajustes; segredo text; l jsonb; quem uuid[];
begin
  select * into a from public.ajustes;
  select decrypted_secret into segredo from vault.decrypted_secrets where name = 'levai_segredo';
  if a.push_url = '' or coalesce(segredo,'') = '' then return '{}'; end if;
  select jsonb_agg(jsonb_build_object('endpoint', i.endpoint, 'keys', jsonb_build_object('p256dh', i.p256dh, 'auth', i.auth))),
    array_agg(distinct i.perfil_id) into l, quem from public.inscricoes i where i.perfil_id = any (p_perfis);
  if l is null then return '{}'; end if;
  perform net.http_post(url := a.push_url,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-levai-segredo', segredo),
    body := jsonb_build_object('inscricoes', l, 'titulo', p_titulo, 'texto', p_texto, 'espera', p_espera), timeout_milliseconds := 10000);
  return quem;
exception when others then
  raise warning 'Notificação falhou: %', sqlerrm;
  return '{}';
end $$;

-- Chaves das notificações, guardadas no Vault. Só a função "avisar", com a credencial interna, lê e cria.
create function public.levai_chaves() returns jsonb
language sql security definer set search_path = '' as $$
  select jsonb_build_object('segredo', (select decrypted_secret from vault.decrypted_secrets where name = 'levai_segredo'),
    'publica', (select decrypted_secret from vault.decrypted_secrets where name = 'levai_vapid_publica'),
    'privada', (select decrypted_secret from vault.decrypted_secrets where name = 'levai_vapid_privada'),
    'contato', (select site from public.ajustes));
$$;
create function public.levai_guardar_chaves(p_publica text, p_privada text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.ajustes for update;
  if exists (select 1 from vault.decrypted_secrets where name = 'levai_vapid_privada') then return; end if;
  perform vault.create_secret(p_publica, 'levai_vapid_publica');
  perform vault.create_secret(p_privada, 'levai_vapid_privada');
end $$;
-- Notificação de teste para os aparelhos de quem chama, com 10 segundos para bloquear a tela.
create function public.testar_aviso() returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu(null);
begin
  if public.levai_push(array[eu.id], 'Notificação de teste do Levaí', 'Deu certo! É assim que o aviso chega com a tela fechada.', 10) = '{}' then
    raise exception 'Este aparelho ainda não está pronto para receber notificações.'; end if;
end $$;

-- Avisa por celular e e-mail: p_favoritos = true, só os favoritos da empresa; false, os demais entregadores
-- liberados do município da entrega; nulo, todos.
-- O texto não leva nome, telefone nem endereço do cliente. Falha de envio nunca impede a corrida.
create function public.levai_avisar(p_corrida uuid, p_favoritos boolean) returns integer
language plpgsql security definer set search_path = '' as $$
declare c record; a public.ajustes; chave text; e record; quem uuid[] := '{}'; feitos uuid[] := '{}'; valor text; lugar text; paga text;
begin
  select * into a from public.ajustes;
  select decrypted_secret into chave from vault.decrypted_secrets where name = 'brevo_api_key';
  select x.*, p.nome as empresa, p.endereco as coleta into c from public.corridas x
    join public.perfis p on p.id = x.restaurante_id where x.id = p_corrida;
  valor := coalesce('R$ ' || replace(to_char(c.valor / 100.0, 'FM99990.00'), '.', ','), 'a combinar na retirada');
  lugar := coalesce(nullif(c.bairro, ''), 'informado na retirada');
  paga := case c.forma when 'empresa' then 'a empresa paga na retirada' else 'você recebe do cliente na entrega' end;
  for e in select p.id, p.nome, u.email, u.email_confirmed_at is not null as confirmado
      from public.perfis p join auth.users u on u.id = p.id
      left join public.favoritos f on f.entregador_id = p.id and f.restaurante_id = c.restaurante_id
    where p.tipo = 'entregador' and p.aprovado and p.avisos and p.id is distinct from c.evitar
      and not exists (select 1 from public.bloqueios b where b.restaurante_id = c.restaurante_id and b.entregador_id = p.id)
      and case when p_favoritos then f.entregador_id is not null
        else p.municipio <> '' and p.uf <> '' and public.levai_mun(p.municipio, p.uf) = public.levai_mun(c.municipio, c.uf)
          -- favorito já avisado não recebe de novo
          and (p_favoritos is null or f.entregador_id is null or c.libera_em <= c.criada) end
    order by p.criado limit 200
  loop
    quem := quem || e.id;
    if a.remetente <> '' and coalesce(chave,'') <> '' and e.confirmado then
      perform net.http_post(
        url := 'https://api.brevo.com/v3/smtp/email',
        headers := jsonb_build_object('Content-Type', 'application/json', 'api-key', chave),
        body := jsonb_build_object(
          'sender', jsonb_build_object('name', 'Levaí entregas', 'email', a.remetente),
          'to', jsonb_build_array(jsonb_build_object('email', e.email, 'name', e.nome)),
          'subject', format('Nova corrida em %s: %s', c.municipio, valor),
          'textContent', format(E'Olá, %s.\n\nTem corrida nova em %s/%s.\n\nColeta: %s\nBairro da entrega: %s\nFrete: %s\nPagamento: %s\n\nA corrida fica com quem aceitar primeiro: %s\n\nPara parar de receber estes avisos, abra Meus dados no site.',
            e.nome, c.municipio, c.uf, c.empresa, lugar, valor, paga, a.site)),
        timeout_milliseconds := 10000);
      feitos := feitos || e.id;
    end if;
  end loop;
  feitos := feitos || public.levai_push(quem, format('Nova corrida: %s', c.empresa), format('Coleta em %s. Entrega: %s. Frete: %s.', c.coleta, lugar, valor));
  return (select count(distinct x) from unnest(feitos) x);
exception when others then
  raise warning 'Aviso de corrida falhou: %', sqlerrm;
  return 0;
end $$;

-- Passado 1 minuto dos favoritos, a corrida já aparece para todos; aqui saem os avisos aos demais.
create function public.levai_abrir() returns void
language plpgsql security definer set search_path = '' as $$
declare i uuid;
begin
  for i in select id from public.corridas where status = 'aberta' and not aviso_geral and libera_em <= now()
    for update skip locked
  loop
    update public.corridas set aviso_geral = true, avisados = avisados + public.levai_avisar(i, false) where id = i;
  end loop;
end $$;

-- A lista zera às 5h: corrida que ninguém aceitou até lá expira, sem taxa.
create function public.levai_expirar() returns void
language plpgsql security definer set search_path = '' as $$
declare c public.corridas;
begin
  for c in select * from public.corridas where status = 'aberta'
      and criada < (public.levai_dia(now())::timestamp + interval '5 hours') at time zone 'America/Sao_Paulo'
    for update skip locked
  loop
    update public.corridas set status = 'expirada', taxa_paga = false where id = c.id;
    if c.gratuita then update public.perfis set gratis = gratis + 1 where id = c.restaurante_id; end if;
    if c.taxa_paga then update public.perfis set saldo = saldo + c.comissao where id = c.restaurante_id; end if;
  end loop;
end $$;

-- ---------- Restaurante ----------
create function public.criar_corrida(p_destino text, p_bairro text, p_cliente text,
  p_telefone text, p_valor integer, p_obs text, p_forma text, p_municipio text, p_uf text,
  p_favoritos boolean default false) returns integer
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis; c integer; reservado integer; nova uuid; n integer; fav boolean; livre boolean;
begin
  eu := public.levai_eu('restaurante');
  select * into eu from public.perfis where id = eu.id for update;
  if eu.endereco = '' then raise exception 'Cadastre o endereço de coleta em Meus dados.'; end if;
  if coalesce(trim(p_municipio),'') = '' or coalesce(public.levai_uf(p_uf),'') = '' then raise exception 'Informe município e UF da entrega.'; end if;
  -- Guarda sempre no formato (00) 00000-0000. O telefone do cliente continua opcional.
  if coalesce(trim(p_telefone),'') <> '' then
    p_telefone := regexp_replace(public.levai_tel(p_telefone), '^([1-9][1-9])(\d{5})(\d{4})$', '(\1) \2-\3');
    if p_telefone !~ '^\(\d{2}\) \d{5}-\d{4}$' then raise exception 'Digite o telefone do cliente completo: (00) 00000-0000.'; end if;
  end if;
  if p_valor is null and p_forma = 'cliente' then raise exception 'Informe o valor que o cliente vai pagar.'; end if;
  if p_valor not between 100 and 50000
    then raise exception 'O valor da corrida deve ficar entre R$ 1,00 e R$ 500,00.'; end if;
  perform public.levai_expirar();
  select comissao into c from public.ajustes;
  livre := c > 0 and eu.gratis > 0;
  if livre then c := 0; end if;
  if p_forma is null or p_forma not in ('empresa','cliente') then raise exception 'Escolha quem paga o frete.'; end if;
  select coalesce(sum(comissao),0) into reservado from public.corridas
    where restaurante_id = eu.id and status = 'aberta' and not taxa_paga;
  if eu.saldo - reservado - c < -200 then
    raise exception 'Você chegou ao limite de R$ 2,00 em taxas em aberto. Acerte para chamar entregador.'; end if;
  fav := coalesce(p_favoritos, false) and exists (select 1 from public.favoritos f
    join public.perfis p on p.id = f.entregador_id where f.restaurante_id = eu.id and p.aprovado);
  if livre then update public.perfis set gratis = gratis - 1 where id = eu.id; end if;
  insert into public.corridas (gratuita, libera_em, aviso_geral, restaurante_id, destino, bairro, cliente, telefone, valor, comissao, obs, forma, municipio, uf)
  values (livre, now() + case when fav then interval '1 minute' else interval '0' end, not fav, eu.id, left(trim(coalesce(p_destino,'')),200), left(trim(coalesce(p_bairro,'')),80), left(trim(coalesce(p_cliente,'')),80),
    left(coalesce(p_telefone,''),20), p_valor, c, left(coalesce(p_obs,''),300), p_forma,
    left(trim(p_municipio),80), public.levai_uf(p_uf)) returning id into nova;
  n := public.levai_avisar(nova, fav);
  update public.corridas set avisados = n where id = nova;
  return n;
end $$;

-- Depois do aceite, a empresa só cancela se o motoboy não buscar o pedido em 15 minutos, e a taxa volta.
-- Com o frete já pago, o motoboy apareceu: a taxa fica com o site. Depois da coleta, não cancela mais.
create function public.cancelar_corrida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante'); c public.corridas;
begin
  select * into c from public.corridas where id = p_id and restaurante_id = eu.id for update;
  if c.status = 'coletada' then raise exception 'O pedido já saiu para entrega e não pode ser cancelado.'; end if;
  if c.id is null or c.status not in ('aberta','aceita') then raise exception 'Essa corrida não pode mais ser cancelada.'; end if;
  if c.status = 'aceita' and c.aceita > now() - interval '15 minutes' then
    raise exception 'Depois do aceite, só é possível cancelar se o motoboy não buscar o pedido em 15 minutos.';
  end if;
  update public.corridas set status = 'cancelada', taxa_paga = c.taxa_paga and c.pago,
    cobrada = case when c.taxa_paga and c.pago then now() end where id = c.id;
  if not c.pago then
    update public.perfis set saldo = saldo + case when c.taxa_paga then c.comissao else 0 end,
      gratis = gratis + case when c.gratuita then 1 else 0 end where id = eu.id;
  end if;
  if c.entregador_id is not null then
    perform public.levai_push(array[c.entregador_id], format('Corrida %s cancelada', c.codigo), format('%s cancelou. Não vá até a coleta.', eu.nome));
  end if;
end $$;

-- Passados 15 minutos do aceite sem coleta, a empresa troca o motoboy. A corrida volta para a lista
-- e a taxa já descontada vale para o próximo.
create function public.trocar_entregador(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante'); c public.corridas;
begin
  select * into c from public.corridas where id = p_id and restaurante_id = eu.id and status = 'aceita' for update;
  if c.id is null then raise exception 'Essa corrida mudou de situação.'; end if;
  if c.aceita > now() - interval '15 minutes' then raise exception 'O motoboy ainda está no prazo de 15 minutos.'; end if;
  if c.pago then raise exception 'O frete já foi pago. Combine a devolução antes de trocar.'; end if;
  update public.corridas set status = 'aberta', entregador_id = null, aceita = null, evitar = c.entregador_id,
    libera_em = now(), aviso_geral = true where id = c.id;
  update public.corridas set avisados = public.levai_avisar(c.id, null) where id = c.id;
  perform public.levai_push(array[c.entregador_id], format('Corrida %s passada adiante', c.codigo), 'O prazo de 15 minutos para buscar terminou.');
end $$;

-- O frete é pago direto ao motoboy, em geral na retirada. Aqui a empresa só registra.
create function public.marcar_pago(p_id uuid, p_valor integer default null) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante'); c public.corridas;
begin
  select * into c from public.corridas where id = p_id and restaurante_id = eu.id and forma = 'empresa'
    and status in ('aceita','coletada','entregue') and not pago for update;
  if c.id is null then raise exception 'Esse frete não pode ser marcado como pago.'; end if;
  c.valor := coalesce(p_valor, c.valor);
  if c.valor is null or c.valor not between 100 and 50000 then raise exception 'Informe quanto pagou, entre R$ 1,00 e R$ 500,00.'; end if;
  update public.corridas set pago = true, paga_em = now(), valor = c.valor where id = c.id;
end $$;

-- Libera na hora para todos uma corrida que ainda está só com os favoritos.
create function public.abrir_corrida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante');
begin
  update public.corridas set libera_em = greatest(now(), criada + interval '1 microsecond')
    where id = p_id and restaurante_id = eu.id and status = 'aberta' and libera_em > now();
  if not found then raise exception 'Essa corrida já está aberta para todos.'; end if;
  perform public.levai_abrir();
end $$;

-- Favorita quem já aceitou corrida da empresa, ou remove um favorito.
create function public.favoritar(p_id uuid, p_favorito boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante');
begin
  if not coalesce(p_favorito, false) then
    delete from public.favoritos where restaurante_id = eu.id and entregador_id = p_id; return;
  end if;
  if not exists (select 1 from public.corridas where restaurante_id = eu.id and entregador_id = p_id)
    then raise exception 'Esse entregador ainda não atendeu sua empresa.'; end if;
  delete from public.bloqueios where restaurante_id = eu.id and entregador_id = p_id;
  insert into public.favoritos values (eu.id, p_id) on conflict do nothing;
end $$;

-- Motoboy bloqueado não vê, não aceita e não é avisado das corridas desta empresa. Ele não é informado.
create function public.bloquear_motoboy(p_id uuid, p_bloquear boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante');
begin
  if not coalesce(p_bloquear, false) then
    delete from public.bloqueios where restaurante_id = eu.id and entregador_id = p_id; return;
  end if;
  if not exists (select 1 from public.corridas where restaurante_id = eu.id and entregador_id = p_id)
    then raise exception 'Esse entregador ainda não atendeu sua empresa.'; end if;
  delete from public.favoritos where restaurante_id = eu.id and entregador_id = p_id;
  insert into public.bloqueios values (eu.id, p_id) on conflict do nothing;
end $$;

-- Favorita um motoboy que a empresa já conhece, pelo número de WhatsApp do cadastro dele.
create function public.favoritar_telefone(p_telefone text) returns text
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante'); e public.perfis;
begin
  select * into e from public.perfis where tipo = 'entregador' and aprovado
    and length(public.levai_tel(p_telefone)) between 10 and 11
    and public.levai_tel(telefone) = public.levai_tel(p_telefone) order by criado limit 1;
  if e.id is null then raise exception 'Nenhum entregador liberado com esse número. Peça para ele se cadastrar.'; end if;
  delete from public.bloqueios where restaurante_id = eu.id and entregador_id = e.id;
  insert into public.favoritos values (eu.id, e.id) on conflict do nothing;
  return e.nome;
end $$;

-- Uma nota por corrida entregue, dada só pela empresa que pediu. Pode ser corrigida depois.
create function public.avaliar_corrida(p_id uuid, p_nota integer, p_motivos text[] default '{}') returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante'); c public.corridas;
begin
  if p_nota is null or p_nota not between 1 and 5 then raise exception 'Escolha de 1 a 5 estrelas.'; end if;
  select * into c from public.corridas
    where id = p_id and restaurante_id = eu.id and status = 'entregue' for update;
  if c.id is null then raise exception 'Só dá para avaliar corrida entregue da sua empresa.'; end if;
  update public.corridas set nota = p_nota, motivos = case when p_nota = 5 then '{}' else array(
    select m from unnest(array['Demorou para buscar','Demorou na entrega','Errou ou não achou o endereço','Bag suja',
      'Roupa inadequada','Calçado aberto','Atendimento ruim']) m where m = any (coalesce(p_motivos, '{}'))) end where id = c.id;
  update public.perfis set nota_soma = nota_soma + p_nota - coalesce(c.nota, 0),
    nota_qtd = nota_qtd + case when c.nota is null then 1 else 0 end where id = c.entregador_id;
end $$;

-- ---------- Entregador ----------
-- O aceite desconta a taxa do app na mesma operação. Desistência do entregador devolve.
create function public.aceitar_corrida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('entregador'); c public.corridas;
begin
  select * into eu from public.perfis where id = eu.id for update;
  if not eu.aprovado then raise exception 'Seu cadastro está bloqueado. Fale com o Levaí.'; end if;
  perform public.levai_expirar();
  if (select count(*) from public.corridas where entregador_id = eu.id and status in ('aceita','coletada')) >= (select limite from public.ajustes)
    then raise exception 'Conclua uma entrega antes de aceitar outra. O limite é de % ao mesmo tempo.', (select limite from public.ajustes); end if;
  select * into c from public.corridas x where id = p_id and status = 'aberta' and evitar is distinct from eu.id
    and not exists (select 1 from public.bloqueios b where b.restaurante_id = x.restaurante_id and b.entregador_id = eu.id)
    and (libera_em <= now() or exists (select 1 from public.favoritos f
      where f.restaurante_id = x.restaurante_id and f.entregador_id = eu.id)) for update;
  if c.id is null then raise exception 'Essa corrida não está mais disponível.'; end if;
  update public.corridas set status = 'aceita', entregador_id = eu.id, aceita = now(), taxa_paga = true where id = c.id;
  if not c.taxa_paga then update public.perfis set saldo = saldo - c.comissao where id = c.restaurante_id; end if;
  perform public.levai_push(array[c.restaurante_id], format('%s aceitou o pedido %s', eu.nome, c.codigo),
    format('Chega até %s para buscar.', to_char((now() + interval '15 minutes') at time zone 'America/Sao_Paulo', 'HH24:MI')));
end $$;

create function public.desistir_corrida(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('entregador'); c public.corridas;
begin
  update public.corridas set status = 'aberta', entregador_id = null, aceita = null, taxa_paga = false
    where id = p_id and entregador_id = eu.id and status = 'aceita' and not pago returning * into c;
  if c.id is null then raise exception 'Você não pode mais desistir. Se o frete já foi pago, fale com a empresa.'; end if;
  update public.perfis set saldo = saldo + c.comissao where id = c.restaurante_id;
  perform public.levai_push(array[c.restaurante_id], format('%s desistiu do pedido %s', eu.nome, c.codigo), 'A corrida voltou para a lista dos motoboys.');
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
declare eu public.perfis := public.levai_eu('entregador'); c public.corridas;
begin
  -- Na cobrança do cliente, concluir a entrega confirma que o entregador recebeu o frete.
  update public.corridas set status = 'entregue', entregue = now(), cobrada = now(), pago = (pago or forma = 'cliente')
    where id = p_id and entregador_id = eu.id and status = 'coletada' returning * into c;
  if c.id is null then raise exception 'Essa corrida mudou de situação.'; end if;
  perform public.levai_push(array[c.restaurante_id], format('Pedido %s entregue', c.codigo),
    format('%s entregou às %s.', eu.nome, to_char(now() at time zone 'America/Sao_Paulo', 'HH24:MI')));
end $$;

-- ---------- Financeiro da empresa ----------
create function public.salvar_lancamento(p_id uuid, p_tipo text, p_categoria text, p_descricao text,
  p_valor integer, p_dia date) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante');
  d date := coalesce(p_dia, (now() at time zone 'America/Sao_Paulo')::date);
begin
  if p_tipo is null or p_tipo not in ('entrada','saida') then raise exception 'Escolha entrada ou saída.'; end if;
  if p_valor is null or p_valor not between 1 and 100000000 then raise exception 'Informe um valor válido.'; end if;
  if coalesce(trim(p_categoria),'') = '' then raise exception 'Escolha a categoria.'; end if;
  if p_id is null then
    insert into public.lancamentos (restaurante_id, tipo, categoria, descricao, valor, dia)
    values (eu.id, p_tipo, left(trim(p_categoria),40), left(trim(coalesce(p_descricao,'')),120), p_valor, d);
  else
    update public.lancamentos set tipo = p_tipo, categoria = left(trim(p_categoria),40),
      descricao = left(trim(coalesce(p_descricao,'')),120), valor = p_valor, dia = d
      where id = p_id and restaurante_id = eu.id;
    if not found then raise exception 'Lançamento não encontrado.'; end if;
  end if;
end $$;

create function public.excluir_lancamento(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante');
begin
  delete from public.lancamentos where id = p_id and restaurante_id = eu.id;
  if not found then raise exception 'Lançamento não encontrado.'; end if;
end $$;

-- Um mês do caixa. Fretes pagos pela empresa e taxas do site entram sozinhos, sem lançamento manual.
create function public.financeiro(p_mes date) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante');
  i date := date_trunc('month', p_mes)::date; f date := (date_trunc('month', p_mes) + interval '1 month')::date;
begin
  return jsonb_build_object(
    'lancamentos', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'tipo', l.tipo, 'categoria', l.categoria,
      'descricao', l.descricao, 'valor', l.valor, 'dia', l.dia) order by l.dia desc, l.criado desc)
      from public.lancamentos l where l.restaurante_id = eu.id and l.dia >= i and l.dia < f), '[]'),
    'fretes', (select coalesce(sum(valor),0) from public.corridas where restaurante_id = eu.id and forma = 'empresa' and pago
      and (paga_em at time zone 'America/Sao_Paulo')::date >= i and (paga_em at time zone 'America/Sao_Paulo')::date < f),
    'taxas', (select coalesce(sum(comissao),0) from public.corridas where restaurante_id = eu.id
      and (cobrada at time zone 'America/Sao_Paulo')::date >= i and (cobrada at time zone 'America/Sao_Paulo')::date < f));
end $$;

-- ---------- Todos ----------
-- Guarda o aparelho que aceitou notificação. Só aceita os serviços dos navegadores.
create function public.salvar_inscricao(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu(null);
begin
  if length(p_endpoint) > 1000 or length(p_p256dh) > 200 or length(p_auth) > 100
    or p_endpoint !~ '^https://([a-z0-9-]+[.])*(googleapis[.]com|push[.]services[.]mozilla[.]com|push[.]apple[.]com|notify[.]windows[.]com)/' then
    raise exception 'Este navegador não é compatível com as notificações.'; end if;
  insert into public.inscricoes values (p_endpoint, eu.id, p_p256dh, p_auth)
    on conflict (endpoint) do update set perfil_id = eu.id, p256dh = p_p256dh, auth = p_auth;
end $$;
create function public.remover_inscricao(p_endpoint text) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu(null);
begin delete from public.inscricoes where endpoint = p_endpoint and perfil_id = eu.id; end $$;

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

-- ---------- Recarga de crédito para taxas ----------
create function public.pedir_recarga(p_valor integer) returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante');
begin
  if (select pix from public.ajustes) = '' then raise exception 'A recarga ainda não está disponível.'; end if;
  if p_valor is null or p_valor not between 1000 and 100000 then raise exception 'A recarga vai de R$ 10,00 a R$ 1.000,00.'; end if;
  insert into public.creditos (restaurante_id, valor, situacao) values (eu.id, p_valor, 'pendente');
exception when unique_violation then raise exception 'Você já tem uma recarga aguardando confirmação.';
end $$;
create function public.cancelar_recarga() returns void
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu('restaurante');
begin
  delete from public.creditos where restaurante_id = eu.id and situacao = 'pendente';
  if not found then raise exception 'Essa recarga já foi conferida.'; end if;
end $$;

-- ---------- Admin ----------
create function public.adm_recarga(p_id bigint, p_confirmar boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.creditos;
begin
  perform public.levai_eu('admin');
  update public.creditos set situacao = case when p_confirmar then 'confirmada' else 'recusada' end
    where id = p_id and situacao = 'pendente' returning * into r;
  if not found then raise exception 'Essa recarga já foi conferida.'; end if;
  if p_confirmar then update public.perfis set saldo = saldo + r.valor where id = r.restaurante_id; end if;
  perform public.levai_push(array[r.restaurante_id], case when p_confirmar then 'Recarga confirmada' else 'Recarga não confirmada' end,
    case when p_confirmar then 'Seu crédito já está disponível.' else 'Não localizamos o Pix. Fale com o Levaí.' end);
end $$;
create function public.adm_pix(p_pix text, p_nome text, p_cidade text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.levai_eu('admin');
  if coalesce(trim(p_pix),'') = '' or coalesce(trim(p_nome),'') = '' or coalesce(trim(p_cidade),'') = '' then raise exception 'Preencha a chave, o nome e a cidade.'; end if;
  update public.ajustes set pix = left(trim(p_pix),77), pix_nome = left(trim(p_nome),80), pix_cidade = left(trim(p_cidade),80) where id;
end $$;
create function public.adm_credito(p_id uuid, p_valor integer) returns void
language plpgsql security definer set search_path = '' as $$
declare reservado integer;
begin
  perform public.levai_eu('admin');
  if p_valor is null or p_valor = 0 or abs(p_valor) > 1000000 then raise exception 'Informe um valor válido.'; end if;
  perform 1 from public.perfis where id = p_id and tipo = 'restaurante' for update;
  if not found then raise exception 'Restaurante não encontrado.'; end if;
  select coalesce(sum(comissao),0) into reservado from public.corridas
    where restaurante_id = p_id and status = 'aberta' and not taxa_paga;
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
  update public.corridas set status = 'cancelada', taxa_paga = false where id = c.id;
  if c.gratuita then update public.perfis set gratis = gratis + 1 where id = c.restaurante_id; end if;
  if c.taxa_paga then update public.perfis set saldo = saldo + c.comissao where id = c.restaurante_id; end if;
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

-- Dá ou retira a vaga de pioneira. Serve para trocar cadastro de teste por empresa de verdade.
create function public.adm_pioneira(p_id uuid, p_pioneira boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.ajustes;
begin
  perform public.levai_eu('admin');
  select * into a from public.ajustes for update;
  if p_pioneira and (select count(*) from public.perfis where tipo = 'restaurante' and pioneira) >= a.vagas
    then raise exception 'As vagas de pioneira acabaram.'; end if;
  update public.perfis set pioneira = coalesce(p_pioneira, false), gratis = case when p_pioneira then a.corridas_gratis else 0 end
    where id = p_id and tipo = 'restaurante' and pioneira is distinct from coalesce(p_pioneira, false);
  if not found then raise exception 'Nada a mudar nessa empresa.'; end if;
end $$;

-- ---------- Público, sem login ----------
create function public.vagas_pioneiras() returns integer
language sql stable security definer set search_path = '' as $$
  select greatest(0, a.vagas - (select count(*) from public.perfis where tipo = 'restaurante' and pioneira))::integer from public.ajustes a $$;

-- O que o cliente vê pelo link: situação, empresa e primeiro nome do motoboy.
-- Sem endereço, telefone do motoboy ou frete. Um dia depois de encerrado, o link para de responder.
create function public.acompanhar(p_codigo uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('empresa', p.nome, 'telefone', p.telefone, 'codigo', c.codigo,
    'estado', case when c.status in ('aceita','coletada') then 'saiu' when c.status = 'aberta' then 'preparo'
      when c.status = 'entregue' then 'entregue' else 'cancelado' end,
    'motoboy', case when c.status in ('aceita','coletada','entregue') then split_part(e.nome, ' ', 1) end,
    'saiu', c.aceita, 'entregue', c.entregue)
  from public.corridas c join public.perfis p on p.id = c.restaurante_id left join public.perfis e on e.id = c.entregador_id
  where c.rastreio = p_codigo and coalesce(c.entregue, c.criada + interval '1 day') > now() - interval '1 day' $$;

create function public.adm_limite(p_valor integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.levai_eu('admin');
  if p_valor is null or p_valor not between 1 and 5 then raise exception 'Escolha de 1 a 5.'; end if;
  update public.ajustes set limite = p_valor where id;
end $$;

-- ---------- Leitura: cada conta recebe só o que pode ver ----------
create function public.painel() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare eu public.perfis := public.levai_eu(null); r jsonb; hoje date := public.levai_dia(now());
begin
  perform public.levai_expirar();
  perform public.levai_abrir();
  r := jsonb_build_object('eu', to_jsonb(eu), 'comissao', (select comissao from public.ajustes),
    'limite', (select limite from public.ajustes));
  r := r || jsonb_build_object('corridas', coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', c.id, 'codigo', c.codigo, 'status', c.status, 'valor', c.valor, 'comissao', c.comissao, 'forma', c.forma,
      'bairro', c.bairro, 'municipio', c.municipio, 'uf', c.uf,
      'avisados', case when eu.tipo <> 'entregador' then c.avisados end, 'pago', c.pago,
      'taxa_cobrada', c.cobrada is not null, 'taxa_paga', c.taxa_paga, 'gratuita', c.gratuita,
      'rastreio', case when eu.tipo = 'restaurante' then c.rastreio end,
      'atrasada', c.status = 'aceita' and c.aceita < now() - interval '15 minutes',
      -- Quantas outras entregas o motoboy está levando junto.
      'outras', case when eu.tipo <> 'entregador' and c.status in ('aceita','coletada') then (select count(*) from public.corridas o
        where o.entregador_id = c.entregador_id and o.id <> c.id and o.status in ('aceita','coletada')) else 0 end,
      'criada', c.criada, 'libera_em', c.libera_em, 'exclusiva', c.status = 'aberta' and c.libera_em > now(), 'aceita_em', c.aceita, 'coletada_em', c.coletada,
      'nota', case when eu.tipo <> 'entregador' then c.nota end,
      'motivos', case when eu.tipo <> 'entregador' then to_jsonb(c.motivos) end, 'minha', c.ve, 'entregue', c.entregue,
      -- Dados do cliente ficam ocultos até o entregador aceitar.
      'destino', case when c.ve then c.destino end, 'cliente', case when c.ve then c.cliente end,
      'telefone', case when c.ve then c.telefone end, 'obs', case when c.ve then c.obs end,
      'restaurante', jsonb_build_object('nome', p.nome, 'endereco', p.endereco, 'municipio', p.municipio, 'uf', p.uf,
        'telefone', case when c.ve then p.telefone end),
      'entregador', case when c.ve and e.id is not null then jsonb_build_object('id', e.id, 'nome', e.nome, 'telefone', e.telefone, 'pix', e.pix,
        'nota_soma', e.nota_soma, 'nota_qtd', e.nota_qtd) end
    ) order by c.criada desc)
    from (select x.*, (eu.tipo = 'admin' or x.restaurante_id = eu.id or x.entregador_id is not distinct from eu.id) as ve
          from public.corridas x
          where eu.tipo = 'admin' or x.restaurante_id = eu.id or x.entregador_id = eu.id
             -- Entregador vê as abertas e, como indisponíveis, as que outros aceitaram hoje.
             or (eu.tipo = 'entregador' and eu.aprovado and x.evitar is distinct from eu.id
               and not exists (select 1 from public.bloqueios b where b.restaurante_id = x.restaurante_id and b.entregador_id = eu.id) and ((x.status = 'aberta' and (x.libera_em <= now() or exists (select 1 from public.favoritos f
                 where f.restaurante_id = x.restaurante_id and f.entregador_id = eu.id)))
               or (x.status in ('aceita','coletada','entregue') and public.levai_dia(x.criada) = hoje)))
          order by (x.status = 'aberta') desc, (x.status in ('aceita','coletada')) desc, x.criada desc limit 300) c
    join public.perfis p on p.id = c.restaurante_id
    left join public.perfis e on e.id = c.entregador_id), '[]'));
  if eu.tipo <> 'entregador' then
    r := r || (select jsonb_build_object('pix', jsonb_build_object('chave', pix, 'nome', pix_nome, 'cidade', pix_cidade,
      'telefone', (select telefone from public.perfis where tipo = 'admin' order by id limit 1))) from public.ajustes);
    r := r || jsonb_build_object('recargas', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'valor', x.valor, 'criado', x.criado,
        'situacao', x.situacao, 'empresa', x.nome, 'telefone', x.telefone) order by x.id desc)
      from (select k.*, p.nome, p.telefone from public.creditos k join public.perfis p on p.id = k.restaurante_id
        where k.restaurante_id = eu.id or (eu.tipo = 'admin' and k.situacao = 'pendente') order by k.id desc limit case when eu.tipo = 'admin' then 200 else 10 end) x), '[]'));
  end if;
  if eu.tipo = 'restaurante' then
    r := r || jsonb_build_object('favoritos', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'nome', p.nome,
      'telefone', p.telefone, 'aprovado', p.aprovado, 'nota_soma', p.nota_soma, 'nota_qtd', p.nota_qtd) order by p.nome)
      from public.favoritos f join public.perfis p on p.id = f.entregador_id where f.restaurante_id = eu.id), '[]'));
    r := r || jsonb_build_object('bloqueados', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'nome', p.nome,
      'nota_soma', p.nota_soma, 'nota_qtd', p.nota_qtd) order by p.nome)
      from public.bloqueios b join public.perfis p on p.id = b.entregador_id where b.restaurante_id = eu.id), '[]'));
    r := r || jsonb_build_object('mes', (select jsonb_build_object('fretes', coalesce(sum(valor),0), 'n', count(*)) from public.corridas
      where restaurante_id = eu.id and forma = 'empresa' and pago
        and date_trunc('month', paga_em at time zone 'America/Sao_Paulo') = date_trunc('month', now() at time zone 'America/Sao_Paulo')));
    -- Contagem do painel da empresa: só corridas dela, por período de publicação.
    r := r || jsonb_build_object('resumo', (select jsonb_object_agg(k.nome, (
      select jsonb_build_object('total', count(*),
        'aberta', count(*) filter (where status = 'aberta'), 'aceita', count(*) filter (where status = 'aceita'),
        'coletada', count(*) filter (where status = 'coletada'), 'entregue', count(*) filter (where status = 'entregue'),
        'pagar', count(*) filter (where status in ('coletada','entregue') and forma = 'empresa' and not pago),
        'avaliar', count(*) filter (where status = 'entregue' and nota is null),
        'perdida', count(*) filter (where status in ('cancelada','expirada')),
        'valor_pagar', coalesce(sum(valor) filter (where status in ('coletada','entregue') and forma = 'empresa' and not pago),0),
        'fretes', coalesce(sum(valor) filter (where status = 'entregue'),0),
        'taxas', coalesce(sum(comissao) filter (where taxa_paga),0))
      from public.corridas where restaurante_id = eu.id
        and (k.dias is null or public.levai_dia(criada) > hoje - k.dias)))
      from (values ('hoje',1),('d7',7),('d30',30),('tudo',null)) as k(nome, dias)));
    r := r || jsonb_build_object('reservado', (select coalesce(sum(comissao),0) from public.corridas
      where restaurante_id = eu.id and status = 'aberta' and not taxa_paga));
  elsif eu.tipo = 'entregador' then
    r := r || (select jsonb_build_object(
      'ganho_hoje', coalesce(sum(valor) filter (where public.levai_dia(entregue) = hoje),0),
      'a_receber', coalesce(sum(valor) filter (where not pago),0), 'feitas', count(*))
      from public.corridas where entregador_id = eu.id and status = 'entregue');
    r := r || jsonb_build_object('motivos', (select coalesce(jsonb_object_agg(m, n), '{}') from (select unnest(motivos) as m, count(*) as n
      from public.corridas where entregador_id = eu.id group by 1) t));
  else
    r := r || (select jsonb_build_object(
      'com_hoje', coalesce(sum(comissao) filter (where public.levai_dia(cobrada) = hoje),0),
      'com_mes', coalesce(sum(comissao) filter (where date_trunc('month', public.levai_dia(cobrada)::timestamp) = date_trunc('month', hoje::timestamp)),0),
      'com_total', coalesce(sum(comissao),0), 'feitas', count(*) filter (where status = 'entregue'))
      from public.corridas where cobrada is not null);
    r := r || jsonb_build_object('vagas', public.vagas_pioneiras());
    r := r || jsonb_build_object('dias', (select jsonb_agg(jsonb_build_object('dia', d.dia, 'n', d.n, 'valor', d.v) order by d.dia desc)
      from (select g::date as dia, count(c.id) filter (where c.status = 'entregue') as n, coalesce(sum(c.comissao),0) as v
        from generate_series(hoje - 6, hoje, interval '1 day') g
        left join public.corridas c on public.levai_dia(c.cobrada) = g::date
        group by 1) d));
    r := r || jsonb_build_object('perfis', coalesce((select jsonb_agg(to_jsonb(p) ||
      jsonb_build_object('bloqueios', (select count(*) from public.bloqueios b where b.entregador_id = p.id),
        'motivos', (select coalesce(jsonb_object_agg(m, n), '{}') from (select unnest(motivos) as m, count(*) as n
          from public.corridas where entregador_id = p.id group by 1) t),
        'feitas', (select count(*) from public.corridas c
        where c.status = 'entregue' and p.id in (c.restaurante_id, c.entregador_id))) order by p.nome)
      from public.perfis p where p.tipo <> 'admin'), '[]'));
  end if;
  return r;
end $$;

-- Só quem está logado chama as funções do site; as internas ficam fechadas.
revoke execute on function public.levai_novo_usuario(), public.levai_eu(text), public.levai_avisar(uuid, boolean), public.levai_expirar(),
  public.levai_abrir(), public.levai_tel(text), public.levai_dia(timestamptz), public.levai_push(uuid[], text, text, integer),
  public.levai_chaves(), public.levai_guardar_chaves(text, text),
  public.levai_mun(text,text), public.levai_uf(text) from public, anon, authenticated;
grant execute on function public.levai_chaves(), public.levai_guardar_chaves(text, text) to service_role;
do $$ declare f regprocedure; begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace
    and p.proname in ('testar_aviso','pedir_recarga','cancelar_recarga','adm_recarga','adm_pix','criar_corrida','cancelar_corrida','marcar_pago','trocar_entregador','bloquear_motoboy','salvar_inscricao','remover_inscricao','adm_pioneira','adm_limite','salvar_lancamento','excluir_lancamento','financeiro','abrir_corrida','favoritar','favoritar_telefone','avaliar_corrida','aceitar_corrida','desistir_corrida',
      'coletar_corrida','entregar_corrida','salvar_perfil','adm_credito','adm_cancelar','adm_situacao','adm_comissao','painel')
  loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- Só estas duas respondem sem login.
revoke execute on function public.vagas_pioneiras(), public.acompanhar(uuid) from public;
grant execute on function public.vagas_pioneiras(), public.acompanhar(uuid) to anon, authenticated;

-- A cada minuto, avisa os demais entregadores das corridas que passaram do minuto dos favoritos,
-- mesmo que ninguém esteja com o site aberto.
create extension if not exists pg_cron;
select cron.schedule('levai-abrir', '* * * * *', 'select public.levai_abrir()');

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
-- PARA LIGAR AS NOTIFICAÇÕES NO CELULAR:
-- 1. Rode, trocando o endereço do site e o do projeto. O segredo nasce no Vault e ninguém precisa vê-lo:
--   select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'levai_segredo');
--   update public.ajustes set site = 'https://endereco-do-site', push_url = 'https://SEU-PROJETO.supabase.co/functions/v1/avisar';
-- 2. Publique supabase/functions/avisar com a opção "Verify JWT" desligada (ela confere o segredo).
-- 3. Faça a primeira chamada, que cria as chaves, e copie a pública para VAPID_PUBLICA em config.js:
--   select net.http_post(url := push_url, body := '{}', headers := jsonb_build_object('Content-Type', 'application/json',
--     'x-levai-segredo', (select decrypted_secret from vault.decrypted_secrets where name = 'levai_segredo'))) from public.ajustes;
--   select decrypted_secret from vault.decrypted_secrets where name = 'levai_vapid_publica';
-- ============================================================
