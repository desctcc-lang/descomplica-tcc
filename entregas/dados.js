// Duas fontes de dados com a mesma interface: demonstração e Supabase.
// Ambas respondem a painel() e acao(nome, args); as regras oficiais estão em banco.sql.
// O dia de trabalho vira às 5h, porque há entregas de madrugada.
const diaDe = x => new Date(new Date(x) - 5 * 36e5).toLocaleDateString('sv');
function criarDemo() {
  const CHAVE = 'levai-demo-13', ATIVAS = ['aberta', 'aceita', 'coletada'];
  const atras = min => new Date(Date.now() - min * 60000).toISOString();
  const mun = (m, uf) => m.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['-]/g, ' ').trim().replace(/\s+/g, ' ') + '/' + uf;
  const falha = m => { throw new Error(m); };
  function semente() {
    const P = (id, tipo, nome, telefone, endereco, pix, saldo, aprovado) => ({ id, tipo, nome, telefone, endereco, pix, saldo, aprovado, municipio: tipo === 'admin' ? '' : id === 'e2' ? 'Niterói' : 'São Gonçalo', uf: tipo === 'admin' ? '' : 'RJ', avisos: true, nota_soma: 0, nota_qtd: 0, pioneira: id === 'r1', gratis: id === 'r1' ? 46 : 0 });
    const perfis = [
      P('r1', 'restaurante', 'Pizzaria do Largo', '(00) 95550-0101', 'Rua das Palmeiras, 120, Centro', '', 2350, true),
      P('r2', 'restaurante', 'Marmita da Nice', '(00) 95550-0102', 'Av. Brasil, 845, Jardim América', '', 400, true),
      P('e1', 'entregador', 'Rafael Motoboy', '(00) 95550-0201', '', 'rafael@exemplo.com', 0, true),
      P('e2', 'entregador', 'Jô Entregas', '(00) 95550-0202', '', 'jo@exemplo.com', 0, true),
      P('e3', 'entregador', 'Duda Lima', '(00) 95550-0203', '', 'duda@exemplo.com', 0, false),
      P('a1', 'admin', 'Dono do app', '', '', '', 0, true)];
    let n = 100; const corridas = [];
    const C = (r, e, status, destino, bairro, cliente, valor, min, pago, obs = '', forma = 'empresa') => corridas.unshift({ id: 'c' + ++n, codigo: n, restaurante_id: r, entregador_id: e, status, destino, bairro, municipio: 'São Gonçalo', uf: 'RJ', avisados: 1, cliente, telefone: '(00) 95550-0300', obs, valor, comissao: 50, forma, pago, paga_em: pago ? atras(min - 30) : null, taxa_paga: !!e, motivos: [], criada: atras(min), aceita_em: e ? atras(min - 2) : null, coletada_em: ['coletada', 'entregue'].includes(status) ? atras(min - 12) : null, entregue: status === 'entregue' ? atras(min - 30) : null, cobrada: status === 'entregue' ? atras(min - 30) : null });
    for (let d = 6; d >= 1; d--) for (let i = 0; i < [5, 8, 7, 4, 6, 9][d - 1]; i++)
      C(i % 3 ? 'r1' : 'r2', i % 2 ? 'e1' : 'e2', 'entregue', `Rua das Flores, ${100 + i * 37}`, ['Centro', 'Vila Nova', 'Jardim América'][i % 3], ['Ana', 'Bruno', 'Carla', 'Davi'][i % 4], 700 + i % 4 * 100, d * 1440 + i * 12, true);
    C('r1', 'e1', 'entregue', 'Rua Ipê, 88', 'Vila Nova', 'Marcos', 900, 75, false);
    C('r2', 'e2', 'entregue', 'Rua Goiás, 55', 'Centro', 'Sônia', 800, 50, true, '', 'cliente');
    C('r1', null, 'expirada', 'Rua Bahia, 31', 'Centro', 'Otávio', 800, 1500, false);
    C('r1', null, 'cancelada', 'Rua Ceará, 12', 'Lapa', 'Nádia', 900, 60, false, 'Cliente desistiu');
    C('r1', 'e2', 'coletada', 'Rua do Sol, 410, ap. 32', 'Boa Vista', 'Helena', 1000, 24, false, 'Interfone 32');
    C('r1', 'e2', 'aceita', 'Rua Piauí, 77', 'Centro', 'Bianca', 900, 19, false);
    C('r2', null, 'aberta', 'Rua Sete, 219', 'Centro', 'Paulo', 750, 6, false, '', 'cliente');
    C('r1', null, 'aberta', 'Av. das Acácias, 1500', 'Jardim América', 'Lívia', 1100, 2, false, 'Levar troco para R$ 100');
    for (const c of corridas) if (c.status === 'entregue' && c.pago && c.codigo % 4) {
      c.nota = c.codigo % 7 ? 5 : 4; if (c.nota === 4) c.motivos = [c.codigo % 2 ? 'Demorou na entrega' : 'Bag suja'];
      const e = perfis.find(p => p.id === c.entregador_id); e.nota_soma += c.nota; e.nota_qtd++;
    }
    for (const c of corridas) { c.rastreio = c.id; c.gratuita = c.restaurante_id === 'r1' && ['aberta', 'aceita', 'coletada'].includes(c.status); if (c.gratuita) c.comissao = 0; }
    const L = (dias, tipo, categoria, valor, descricao = '') => ({ id: 'l' + ++n, tipo, categoria, valor, descricao, dia: new Date(Date.now() - dias * 864e5).toLocaleDateString('sv') });
    const lancamentos = [L(0, 'entrada', 'Vendas por delivery', 48600), L(0, 'entrada', 'Vendas no balcão', 31250), L(0, 'saida', 'Ingredientes', 21840, 'Queijo e farinha'), L(0, 'saida', 'Embalagens', 6400, 'Caixas de pizza'),
      L(1, 'entrada', 'Vendas por delivery', 52300), L(1, 'saida', 'Água, luz e gás', 11900, 'Botijão'), L(2, 'entrada', 'Vendas no balcão', 27800), L(3, 'saida', 'Funcionários', 35000, 'Diária do ajudante')];
    const recargas = [{ id: 3, r: 'r2', valor: 5000, criado: atras(18), situacao: 'pendente' }, { id: 2, r: 'r1', valor: 2000, criado: atras(9 * 1440), situacao: 'confirmada' }, { id: 1, r: 'r1', valor: 5000, criado: atras(31 * 1440), situacao: 'confirmada' }];
    return { recargas, pix: { chave: 'exemplo', nome: 'Levaí Entregas', cidade: 'São Gonçalo' }, comissao: 50, lancamentos, limite: 2, bloqueios: [], favoritos: [{ r: 'r1', e: 'e1' }], perfis, corridas, n };
  }
  let mem;
  const ler = () => { try { mem = JSON.parse(localStorage.getItem(CHAVE)) || mem; } catch { /* sem armazenamento: fica na memória */ } return mem ||= semente(); };
  const exclusiva = c => c.status === 'aberta' && new Date(c.libera_em || 0) > Date.now();
  const ehFav = (b, r, e) => b.favoritos.some(f => f.r === r && f.e === e);
  const bloqueado = (b, r, e) => b.bloqueios.some(f => f.r === r && f.e === e);
  const avisar = (b, c, fav) => b.perfis.filter(p => p.tipo === 'entregador' && p.aprovado && p.avisos && p.id !== c.evitar && !bloqueado(b, c.restaurante_id, p.id) && p.municipio && (fav ? ehFav(b, c.restaurante_id, p.id) : mun(p.municipio, p.uf) === mun(c.municipio, c.uf) && !(c.aviso_geral !== undefined && ehFav(b, c.restaurante_id, p.id)))).length;
  const tel = t => String(t || '').replace(/\D/g, '').replace(/^0(?=[1-9])/, '').replace(/^55(?=0?\d{10,11}$)/, '').replace(/^0(?=[1-9])/, '');
  const calendario = x => new Date(x).toLocaleDateString('sv');
  const vencida = c => c.status === 'aceita' && Date.now() - new Date(c.aceita_em) > 15 * 60000;
  // A lista zera às 5h: corrida que ninguém aceitou até lá expira, sem taxa.
  const abrirBase = () => { const b = ler(); for (const c of b.corridas) if (c.status === 'aberta' && diaDe(c.criada) < diaDe(Date.now())) { c.status = 'expirada'; devolver(b, c); if (c.taxa_paga) { c.taxa_paga = false; mexer(b, c, 1); } }
    for (const c of b.corridas) if (c.status === 'aberta' && c.aviso_geral === false && !exclusiva(c)) { c.aviso_geral = true; c.avisados += avisar(b, c, false); }
    return b; };
  const gravar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(mem)); } catch { /* idem */ } };
  let papel = 'restaurante';
  const ID = { restaurante: 'r1', entregador: 'e1', admin: 'a1' };
  const reservado = (b, r) => b.corridas.filter(c => c.restaurante_id === r && c.status === 'aberta' && !c.taxa_paga).reduce((s, c) => s + c.comissao, 0);
  const devolver = (b, c) => { if (c.gratuita) b.perfis.find(p => p.id === c.restaurante_id).gratis++; };
  const vagas = b => 20 - b.perfis.filter(p => p.pioneira).length;
  const mexer = (b, c, sinal) => { b.perfis.find(p => p.id === c.restaurante_id).saldo += sinal * c.comissao; };
  const troca = (b, id, de, novo, msg, dono) => {
    const c = b.corridas.find(c => c.id === id && de.includes(c.status) && (!dono || c[dono] === ID[papel]));
    if (!c) falha(msg);
    return Object.assign(c, novo);
  };
  const mudou = 'Essa corrida mudou de situação.';
  const acoes = {
    criar_corrida(b, a) {
      const eu = b.perfis.find(p => p.id === ID.restaurante);
      if (!eu.endereco) falha('Cadastre o endereço de coleta em Meus dados.');
      if (a.p_valor === null && a.p_forma === 'cliente') falha('Informe o valor que o cliente vai pagar.');
      if (a.p_valor !== null && !(a.p_valor >= 100 && a.p_valor <= 50000)) falha('O valor da corrida deve ficar entre R$ 1,00 e R$ 500,00.');
      const livre = eu.saldo - reservado(b, eu.id);
      const semTaxa = b.comissao > 0 && eu.gratis > 0, comissao = semTaxa ? 0 : b.comissao;
      if (livre - comissao < -200) falha('Você chegou ao limite de R$ 2,00 em taxas em aberto. Acerte para chamar entregador.');
      const fav = a.p_favoritos && b.perfis.some(p => p.aprovado && ehFav(b, eu.id, p.id));
      const avisados = avisar(b, { restaurante_id: eu.id, municipio: a.p_municipio, uf: a.p_uf }, fav);
      b.n++; if (semTaxa) eu.gratis--;
      b.corridas.unshift({ id: 'c' + b.n, codigo: b.n, restaurante_id: eu.id, entregador_id: null, status: 'aberta', destino: a.p_destino, bairro: a.p_bairro, municipio: a.p_municipio, uf: a.p_uf, avisados, libera_em: atras(fav ? -1 : 0), ...(fav ? { aviso_geral: false } : {}), cliente: a.p_cliente, telefone: a.p_telefone, obs: a.p_obs, valor: a.p_valor, comissao, gratuita: semTaxa, rastreio: 'c' + b.n, forma: a.p_forma, pago: false, taxa_paga: false, motivos: [], criada: atras(0), entregue: null });
      return avisados;
    },
    cancelar_corrida(b, a) {
      const x = b.corridas.find(c => c.id === a.p_id);
      if (x?.status === 'aceita' && !vencida(x)) falha('Depois do aceite, só é possível cancelar se o motoboy não buscar o pedido em 15 minutos.');
      if (x?.status === 'coletada') falha('O pedido já saiu para entrega e não pode ser cancelado.');
      const c = troca(b, a.p_id, ['aberta', 'aceita'], { status: 'cancelada' }, 'Essa corrida não pode mais ser cancelada.', 'restaurante_id');
      if (c.pago) { if (c.taxa_paga) c.cobrada = atras(0); return; }
      devolver(b, c);
      if (c.taxa_paga) { c.taxa_paga = false; mexer(b, c, 1); }
    },
    trocar_entregador(b, a) {
      const x = b.corridas.find(c => c.id === a.p_id);
      if (x?.status === 'aceita' && !vencida(x)) falha('O motoboy ainda está no prazo de 15 minutos.');
      if (x?.pago) falha('O frete já foi pago. Combine a devolução antes de trocar.');
      const c = troca(b, a.p_id, ['aceita'], { status: 'aberta', evitar: x?.entregador_id, entregador_id: null, aceita_em: null, libera_em: atras(0), aviso_geral: true }, mudou, 'restaurante_id');
      c.avisados = avisar(b, c, false);
    },
    adm_cancelar(b, a) {
      const c = troca(b, a.p_id, ATIVAS, { status: 'cancelada' }, 'Essa corrida já foi encerrada.');
      devolver(b, c);
      if (c.taxa_paga) { c.taxa_paga = false; mexer(b, c, 1); }
    },
    marcar_pago(b, a) {
      const x = b.corridas.find(c => c.id === a.p_id), valor = a.p_valor ?? x?.valor;
      if (!x || x.pago || x.forma !== 'empresa') falha('Esse frete não pode ser marcado como pago.');
      if (!(valor >= 100 && valor <= 50000)) falha('Informe quanto pagou, entre R$ 1,00 e R$ 500,00.');
      troca(b, a.p_id, ['aceita', 'coletada', 'entregue'], { pago: true, paga_em: atras(0), valor }, 'Esse frete não pode ser marcado como pago.', 'restaurante_id');
    },
    bloquear_motoboy(b, a) {
      const fora = l => l.filter(f => !(f.r === ID.restaurante && f.e === a.p_id));
      b.bloqueios = fora(b.bloqueios);
      if (a.p_bloquear) { b.favoritos = fora(b.favoritos); b.bloqueios.push({ r: ID.restaurante, e: a.p_id }); }
    },
    adm_pioneira(b, a) {
      if (a.p_pioneira && vagas(b) < 1) falha('As vagas de pioneira acabaram.');
      Object.assign(b.perfis.find(p => p.id === a.p_id), { pioneira: a.p_pioneira, gratis: a.p_pioneira ? 50 : 0 });
    },
    pedir_recarga(b, a) {
      if (!b.pix.chave) falha('A recarga ainda não está disponível.');
      if (!(a.p_valor >= 1000 && a.p_valor <= 100000)) falha('A recarga vai de R$ 10,00 a R$ 1.000,00.');
      if (b.recargas.some(x => x.r === ID.restaurante && x.situacao === 'pendente')) falha('Você já tem uma recarga aguardando confirmação.');
      b.recargas.unshift({ id: ++b.n, r: ID.restaurante, valor: a.p_valor, criado: atras(0), situacao: 'pendente' });
    },
    cancelar_recarga(b) { b.recargas = b.recargas.filter(x => !(x.r === ID.restaurante && x.situacao === 'pendente')); },
    adm_recarga(b, a) {
      const x = b.recargas.find(x => x.id === a.p_id && x.situacao === 'pendente'); if (!x) falha('Essa recarga já foi conferida.');
      x.situacao = a.p_confirmar ? 'confirmada' : 'recusada';
      if (a.p_confirmar) b.perfis.find(p => p.id === x.r).saldo += x.valor;
    },
    adm_pix(b, a) { b.pix = { chave: a.p_pix, nome: a.p_nome, cidade: a.p_cidade }; },
    adm_limite(b, a) { if (!(a.p_valor >= 1 && a.p_valor <= 5)) falha('Escolha de 1 a 5.'); b.limite = a.p_valor; },
    salvar_lancamento(b, a) {
      if (!(a.p_valor >= 1 && a.p_valor <= 1e8)) falha('Informe um valor válido.');
      const novo = { tipo: a.p_tipo, categoria: a.p_categoria, descricao: a.p_descricao, valor: a.p_valor, dia: a.p_dia || calendario(Date.now()) };
      if (!a.p_id) b.lancamentos.unshift({ id: 'l' + ++b.n, ...novo });
      else Object.assign(b.lancamentos.find(l => l.id === a.p_id) || falha('Lançamento não encontrado.'), novo);
    },
    excluir_lancamento(b, a) { b.lancamentos = b.lancamentos.filter(l => l.id !== a.p_id); },
    abrir_corrida(b, a) {
      const c = b.corridas.find(c => c.id === a.p_id && c.restaurante_id === ID.restaurante && exclusiva(c));
      if (!c) falha('Essa corrida já está aberta para todos.');
      c.libera_em = atras(0);
    },
    favoritar(b, a) {
      b.favoritos = b.favoritos.filter(f => !(f.r === ID.restaurante && f.e === a.p_id));
      if (a.p_favorito) b.bloqueios = b.bloqueios.filter(f => !(f.r === ID.restaurante && f.e === a.p_id));
      if (a.p_favorito) b.favoritos.push({ r: ID.restaurante, e: a.p_id });
    },
    favoritar_telefone(b, a) {
      const e = b.perfis.find(p => p.tipo === 'entregador' && p.aprovado && tel(a.p_telefone).length >= 10 && tel(p.telefone) === tel(a.p_telefone));
      if (!e) falha('Nenhum entregador liberado com esse número. Peça para ele se cadastrar.');
      b.bloqueios = b.bloqueios.filter(f => !(f.r === ID.restaurante && f.e === e.id));
      if (!ehFav(b, ID.restaurante, e.id)) b.favoritos.push({ r: ID.restaurante, e: e.id });
      return e.nome;
    },
    avaliar_corrida(b, a) {
      if (!(a.p_nota >= 1 && a.p_nota <= 5)) falha('Escolha de 1 a 5 estrelas.');
      const c = troca(b, a.p_id, ['entregue'], {}, 'Só dá para avaliar corrida entregue da sua empresa.', 'restaurante_id');
      const e = b.perfis.find(p => p.id === c.entregador_id);
      e.nota_soma += a.p_nota - (c.nota || 0); if (!c.nota) e.nota_qtd++;
      c.nota = a.p_nota; c.motivos = a.p_nota === 5 ? [] : a.p_motivos || [];
    },
    aceitar_corrida(b, a) {
      if (!b.perfis.find(p => p.id === ID.entregador).aprovado) falha('Seu cadastro está bloqueado. Fale com o Levaí.');
      if (b.corridas.filter(c => c.entregador_id === ID.entregador && ['aceita', 'coletada'].includes(c.status)).length >= b.limite) falha(`Conclua uma entrega antes de aceitar outra. O limite é de ${b.limite} ao mesmo tempo.`);
      const alvo = b.corridas.find(c => c.id === a.p_id);
      if (alvo && (alvo.evitar === ID.entregador || bloqueado(b, alvo.restaurante_id, ID.entregador) || (exclusiva(alvo) && !ehFav(b, alvo.restaurante_id, ID.entregador)))) falha('Essa corrida não está mais disponível.');
      const c = troca(b, a.p_id, ['aberta'], { status: 'aceita', entregador_id: ID.entregador, aceita_em: atras(0) }, 'Essa corrida não está mais disponível.');
      if (!c.taxa_paga) { c.taxa_paga = true; mexer(b, c, -1); }
    },
    desistir_corrida(b, a) {
      const nao = 'Você não pode mais desistir. Se o frete já foi pago, fale com a empresa.';
      if (b.corridas.find(c => c.id === a.p_id)?.pago) falha(nao);
      mexer(b, troca(b, a.p_id, ['aceita'], { status: 'aberta', entregador_id: null, aceita_em: null, taxa_paga: false }, nao, 'entregador_id'), 1);
    },
    coletar_corrida: (b, a) => troca(b, a.p_id, ['aceita'], { status: 'coletada', coletada_em: atras(0) }, mudou, 'entregador_id'),
    entregar_corrida(b, a) {
      const c = troca(b, a.p_id, ['coletada'], { status: 'entregue', entregue: atras(0), cobrada: atras(0) }, mudou, 'entregador_id');
      c.pago ||= c.forma === 'cliente';
    },
    salvar_perfil: (b, a) => Object.assign(b.perfis.find(p => p.id === ID[papel]), { nome: a.p_nome, telefone: a.p_telefone, endereco: a.p_endereco, pix: a.p_pix, municipio: a.p_municipio, uf: a.p_uf, avisos: a.p_avisos }),
    adm_credito(b, a) {
      const p = b.perfis.find(p => p.id === a.p_id);
      if (!a.p_valor) falha('Informe um valor válido.');
      if (a.p_valor < 0 && p.saldo + a.p_valor < reservado(b, p.id)) falha('O saldo ficaria menor que o reservado para corridas abertas.');
      p.saldo += a.p_valor; b.recargas.unshift({ id: ++b.n, r: p.id, valor: a.p_valor, criado: atras(0), situacao: 'confirmada' });
    },
    adm_situacao: (b, a) => { b.perfis.find(p => p.id === a.p_id).aprovado = a.p_aprovado; },
    adm_comissao(b, a) { if (!(a.p_valor >= 0 && a.p_valor <= 10000)) falha('Informe um valor válido.'); b.comissao = a.p_valor; },
  };
  return {
    demo: true,
    papel: p => { papel = p; },
    zerar: () => { mem = semente(); gravar(); },
    async acao(nome, args) { const b = abrirBase(), r = acoes[nome](b, args); gravar(); return r; },
    async vagas() { return vagas(abrirBase()); },
    async acompanhar(codigo) {
      const b = abrirBase(), c = b.corridas.find(c => c.rastreio === codigo); if (!c) return null;
      const p = b.perfis.find(p => p.id === c.restaurante_id), e = b.perfis.find(p => p.id === c.entregador_id);
      return { empresa: p.nome, telefone: p.telefone, codigo: c.codigo, estado: { aberta: 'preparo', aceita: 'saiu', coletada: 'saiu', entregue: 'entregue' }[c.status] || 'cancelado', motoboy: e?.nome.split(' ')[0], saiu: c.aceita_em, entregue: c.entregue };
    },
    async financeiro(mes) {
      const b = abrirBase(), m = mes.slice(0, 7), no = x => x && calendario(x).startsWith(m), minhas = b.corridas.filter(c => c.restaurante_id === ID.restaurante);
      return {
        lancamentos: b.lancamentos.filter(l => l.dia.startsWith(m)).sort((x, y) => y.dia.localeCompare(x.dia)),
        fretes: minhas.filter(c => c.forma === 'empresa' && c.pago && no(c.paga_em)).reduce((s, c) => s + c.valor, 0),
        taxas: minhas.filter(c => no(c.cobrada)).reduce((s, c) => s + c.comissao, 0),
      };
    },
    async painel() {
      const b = abrirBase(), eu = b.perfis.find(p => p.id === ID[papel]), dia = diaDe, hoje = dia(Date.now());
      const soma = (l, k) => l.reduce((s, c) => s + (c[k] || 0), 0);
      const r = { eu, comissao: b.comissao, limite: b.limite };
      const contar = e => b.corridas.filter(c => c.entregador_id === e).flatMap(c => c.motivos).reduce((s, m) => ({ ...s, [m]: (s[m] || 0) + 1 }), {});
      r.corridas = b.corridas.filter(c => papel === 'admin' || c.restaurante_id === eu.id || c.entregador_id === eu.id || (papel === 'entregador' && eu.aprovado && c.evitar !== eu.id && !bloqueado(b, c.restaurante_id, eu.id) && ((c.status === 'aberta' && (!exclusiva(c) || ehFav(b, c.restaurante_id, eu.id))) || (['aceita', 'coletada', 'entregue'].includes(c.status) && dia(c.criada) === hoje)))).map(c => {
        const ve = papel !== 'entregador' || c.entregador_id === eu.id;
        return { ...c, ...(ve ? {} : { destino: null, cliente: null, telefone: null, obs: null }), restaurante: b.perfis.find(p => p.id === c.restaurante_id), minha: ve, taxa_cobrada: !!c.cobrada, atrasada: vencida(c), motivos: papel === 'entregador' ? null : c.motivos,
          outras: papel !== 'entregador' && ['aceita', 'coletada'].includes(c.status) ? b.corridas.filter(o => o !== c && o.entregador_id === c.entregador_id && ['aceita', 'coletada'].includes(o.status)).length : 0, exclusiva: exclusiva(c), nota: papel === 'entregador' ? null : c.nota || null, entregador: (ve && b.perfis.find(p => p.id === c.entregador_id)) || null };
      });
      const fim = b.corridas.filter(c => c.status === 'entregue'), deHoje = l => l.filter(c => dia(c.entregue) === hoje);
      if (papel !== 'entregador') {
        r.pix = { ...b.pix, telefone: b.perfis.find(p => p.tipo === 'admin').telefone };
        r.recargas = b.recargas.filter(x => papel === 'admin' ? x.situacao === 'pendente' : x.r === eu.id).slice(0, papel === 'admin' ? 200 : 10).map(x => { const p = b.perfis.find(p => p.id === x.r); return { ...x, empresa: p.nome, telefone: p.telefone }; });
      }
      if (papel === 'restaurante') {
        r.reservado = reservado(b, eu.id);
        r.favoritos = b.perfis.filter(p => ehFav(b, eu.id, p.id));
        r.bloqueados = b.perfis.filter(p => bloqueado(b, eu.id, p.id));
        const pagos = b.corridas.filter(c => c.restaurante_id === eu.id && c.forma === 'empresa' && c.pago && calendario(c.paga_em).slice(0, 7) === calendario(Date.now()).slice(0, 7));
        r.mes = { fretes: soma(pagos, 'valor'), n: pagos.length };
        r.resumo = Object.fromEntries([['hoje', 1], ['d7', 7], ['d30', 30], ['tudo', 0]].map(([k, n]) => {
          const t = new Date(); t.setDate(t.getDate() - n + 1);
          const l = b.corridas.filter(c => c.restaurante_id === eu.id && (!n || dia(c.criada) >= dia(t))), de = (...x) => l.filter(c => x.includes(c.status));
          const pagar = de('coletada', 'entregue').filter(c => c.forma === 'empresa' && !c.pago);
          return [k, { total: l.length, aberta: de('aberta').length, aceita: de('aceita').length, coletada: de('coletada').length, entregue: de('entregue').length, pagar: pagar.length, avaliar: de('entregue').filter(c => !c.nota).length, perdida: de('cancelada', 'expirada').length, valor_pagar: soma(pagar, 'valor'), fretes: soma(de('entregue'), 'valor'), taxas: soma(l.filter(c => c.taxa_paga), 'comissao') }];
        }));
      }
      else if (papel === 'entregador') {
        const m = fim.filter(c => c.entregador_id === eu.id);
        Object.assign(r, { ganho_hoje: soma(deHoje(m), 'valor'), a_receber: soma(m.filter(c => !c.pago), 'valor'), feitas: m.length, motivos: contar(eu.id) });
      } else {
        const cob = b.corridas.filter(c => c.cobrada), quando = (l, t) => l.filter(c => dia(c.cobrada).startsWith(t));
        Object.assign(r, { com_hoje: soma(quando(cob, hoje), 'comissao'), com_mes: soma(quando(cob, hoje.slice(0, 7)), 'comissao'), com_total: soma(cob, 'comissao'), feitas: fim.length });
        r.vagas = vagas(b);
        r.dias = [0, 1, 2, 3, 4, 5, 6].map(i => { const t = new Date(); t.setDate(t.getDate() - i); const l = quando(cob, dia(t)); return { dia: dia(t), n: l.filter(c => c.status === 'entregue').length, valor: soma(l, 'comissao') }; });
        r.perfis = b.perfis.filter(p => p.tipo !== 'admin').map(p => ({ ...p, motivos: contar(p.id), bloqueios: b.bloqueios.filter(f => f.e === p.id).length, feitas: fim.filter(c => c.restaurante_id === p.id || c.entregador_id === p.id).length }));
      }
      return r;
    },
  };
}

async function criarSupabase(cfg) {
  await new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';
    s.onload = ok; s.onerror = () => erro(new Error('Sem conexão. Recarregue a página.'));
    document.head.append(s);
  });
  const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  const rpc = async (nome, args) => { const { data, error } = await sb.rpc(nome, args); if (error) throw new Error(error.message); return data; };
  return {
    demo: false, acao: rpc, painel: () => rpc('painel'), financeiro: mes => rpc('financeiro', { p_mes: mes }),
    vagas: () => rpc('vagas_pioneiras'), acompanhar: codigo => rpc('acompanhar', { p_codigo: codigo }),
    logado: async () => !!(await sb.auth.getSession()).data.session,
    async entrar(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(/confirm/i.test(error.message) ? 'Confirme seu e-mail antes de entrar.' : 'Não foi possível entrar. Confira e-mail e senha.');
    },
    async cadastrar(email, password, dados) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: dados } });
      if (error) throw new Error('Não foi possível criar a conta: ' + error.message);
      return !!data.session;
    },
    sair: () => sb.auth.signOut(),
  };
}
