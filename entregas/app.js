{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const R$ = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const centavos = t => { const s = String(t).replace(/[R$\s]/g, ''); const n = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s; return /^-?\d+(\.\d{1,2})?$/.test(n) ? Math.round(n * 100) : NaN; };
const hora = d => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
// Número com DDD (10 ou 11 dígitos), com ou sem o 55 do Brasil.
const numero = t => { const n = String(t || '').replace(/\D/g, '').replace(/^0(?=[1-9])/, '').replace(/^55(?=0?\d{10,11}$)/, '').replace(/^0(?=[1-9])/, ''); return /^\d{10,11}$/.test(n) ? '55' + n : ''; };
const zap = (t, msg) => { const n = numero(t); return n && `https://wa.me/${n}${msg ? '?text=' + encodeURIComponent(msg) : ''}`; };
const TEL_RUIM = 'Informe o WhatsApp com DDD, como (21) 99999-9999.';
const mapa = e => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e);
const link = (url, txt) => url ? `<a class="bt" target="_blank" rel="noopener" href="${esc(url)}">${txt}</a>` : '';
const bt = (acao, id, txt, forte) => `<button data-acao="${acao}" data-id="${esc(id)}"${forte ? ' class="forte"' : ''}>${txt}</button>`;
const vazio = t => `<p class="vazio">${t}</p>`;
const STATUS = { aberta: 'Procurando entregador', aceita: 'Entregador a caminho da coleta', coletada: 'Saiu para entrega', entregue: 'Entregue', cancelada: 'Cancelada', expirada: 'Expirou sem entregador' };
const MOTIVOS = ['Demorou para buscar', 'Demorou na entrega', 'Errou ou não achou o endereço', 'Bag suja', 'Roupa inadequada', 'Calçado aberto', 'Atendimento ruim'];
const preco = c => c.valor ? R$(c.valor) : 'A combinar';
const contagem = m => Object.entries(m || {}).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} (${n})`).join(', ');
const ATIVAS = ['aberta', 'aceita', 'coletada'];
const UFS = 'AC,AL,AP,AM,BA,CE,DF,ES,GO,MA,MT,MS,MG,PA,PB,PR,PE,PI,RJ,RN,RS,RO,RR,SC,SP,SE,TO'.split(',');
const opcoes = (l, v) => l.map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${t}</option>`).join('');
const ufs = [['', 'UF'], ...UFS.map(u => [u, u])];
for (const s of document.querySelectorAll('.uf')) s.innerHTML = opcoes(ufs);
let fonte, d, ultimo = '', modo = 'entrar', papelDemo = 'restaurante', vez = 0, tempoToast, confirmar;

const toast = t => { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(tempoToast); tempoToast = setTimeout(() => $('toast').hidden = true, 4000); };

const avisos = n => n ? `Aviso enviado para ${n} ${n === 1 ? 'entregador' : 'entregadores'}` : 'Nenhum entregador recebeu aviso';

// Média de estrelas do entregador, com a quantidade de notas.
const media = p => p.nota_qtd ? `★ ${(p.nota_soma / p.nota_qtd).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} (${p.nota_qtd} ${p.nota_qtd === 1 ? 'nota' : 'notas'})` : 'Ainda sem notas';
const estrelas = c => `<div class="estrelas"><p>${c.nota ? `Sua nota para ${esc(c.entregador.nome)}: ${c.nota} de 5` : `Como foi a entrega de ${esc(c.entregador.nome)}?`}</p><div>${[1, 2, 3, 4, 5].map(n => `<button data-acao="avaliar" data-id="${esc(c.id)}" data-nota="${n}" aria-label="Dar ${n} ${n === 1 ? 'estrela' : 'estrelas'}"${n <= c.nota ? ' class="cheia"' : ''}>${n <= c.nota ? '★' : '☆'}</button>`).join('')}</div>${c.nota && c.nota < 5 ? `<p>O que faltou?</p><div class="motivos">${MOTIVOS.map(m => `<button data-acao="motivo" data-id="${esc(c.id)}" data-motivo="${m}" aria-pressed="${c.motivos.includes(m)}">${m}</button>`).join('')}</div>` : ''}</div>`;
const favorito = e => d.favoritos?.some(f => f.id === e.id);
const soHora = x => new Date(x).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
// Prazo de 10 minutos para buscar e quantas entregas o motoboy leva junto.
const prazo = c => c.status !== 'aceita' ? '' : c.atrasada ? 'Passou do prazo de 10 minutos para buscar' : `Busca até ${soHora(+new Date(c.aceita_em) + 600000)}`;
const outras = c => c.outras ? `Está com mais ${c.outras} ${c.outras === 1 ? 'entrega' : 'entregas'} ao mesmo tempo` : '';
const podePagar = c => c.forma === 'empresa' && ['aceita', 'coletada', 'entregue'].includes(c.status) && !c.pago;
const acoesEmpresa = c => (c.atrasada && !c.pago ? bt('trocar_entregador', c.id, 'Chamar outro motoboy', 1) : '') + (c.exclusiva ? bt('abrir_corrida', c.id, 'Abrir para todos agora') : '') + (c.entregador && c.status !== 'cancelada' ? link(zap(c.entregador.telefone, `Olá, ${c.entregador.nome}! Aqui é ${c.restaurante.nome}, sobre o pedido ${c.codigo} do Levaí.`), 'Chamar entregador no WhatsApp') : '') +
  (['aberta', 'aceita'].includes(c.status) ? bt('cancelar_corrida', c.id, 'Cancelar') : '') +
  (c.entregador ? `<button data-acao="favoritar" data-id="${esc(c.entregador.id)}" data-fav="${favorito(c.entregador) ? '' : 1}">${favorito(c.entregador) ? 'Remover dos favoritos' : 'Favoritar entregador'}</button>` : '') +
  (podePagar(c) ? (c.entregador?.pix ? bt('copiar', c.id, 'Copiar Pix') : '') + bt('marcar_pago', c.id, 'Já paguei o frete', !c.atrasada) : '');

function cartao(c, tipo) {
  const ativa = ATIVAS.includes(c.status), e = c.entregador, r = c.restaurante;
  const ocupada = tipo === 'entregador' && c.status !== 'aberta' && !c.minha;
  const daEmpresa = c.forma === 'empresa';
  const situacao = ocupada ? 'Indisponível, já aceita' : tipo === 'entregador' && c.status === 'aberta' ? 'Disponível' : c.status !== 'entregue' ? STATUS[c.status] : !daEmpresa ? 'Entregue, frete pago pelo cliente' : c.pago ? 'Entregue, frete pago' : 'Entregue, falta a empresa pagar o frete';
  const forma = daEmpresa ? c.pago ? 'Frete já pago pela empresa' : 'Empresa paga o frete na retirada' : tipo === 'entregador' && c.status !== 'entregue' ? `Receba ${R$(c.valor)} do cliente na entrega` : 'Cliente paga o frete na entrega';
  let acoes = '';
  if (ocupada) acoes = '';
  else if (tipo === 'restaurante') {
    acoes = acoesEmpresa(c);
  } else if (tipo === 'entregador') {
    if (c.status === 'aberta') acoes = bt('aceitar_corrida', c.id, 'Aceitar corrida', 1);
    if (c.status === 'aceita') acoes = bt('coletar_corrida', c.id, 'Peguei o pedido', 1) + link(mapa(r.endereco), 'Mapa da coleta') + link(zap(r.telefone), 'WhatsApp do restaurante') + (c.pago ? '' : bt('desistir_corrida', c.id, 'Desistir'));
    if (c.status === 'coletada') acoes = bt('entregar_corrida', c.id, 'Entreguei', 1) + (c.destino ? link(mapa(`${c.destino}, ${c.bairro}, ${c.municipio} ${c.uf}`), 'Mapa da entrega') : '') + link(zap(c.telefone), 'WhatsApp do cliente');
  } else if (ativa) acoes = bt('adm_cancelar', c.id, 'Cancelar corrida');
  const pessoa = e ? `<small>Entregador: ${esc(e.nome)}, ${media(e)}${tipo === 'restaurante' && podePagar(c) && e.pix ? `. Pix: ${esc(e.pix)}` : ''}</small>` : '';
  const passo = { aberta: 1, aceita: 2, coletada: 3 }[c.status];
  return `<article${ocupada ? ' class="ocupada"' : ''}><div class="cab"><div><strong>${situacao}</strong><small>Corrida ${c.codigo}, ${hora(c.criada)}</small><small>${forma}</small>${!ocupada && prazo(c) ? `<small${c.atrasada ? ' class="erro"' : ''}><b>${prazo(c)}</b></small>` : ''}${outras(c) ? `<small>${outras(c)}</small>` : ''}${tipo !== 'entregador' && c.status === 'aberta' ? `<small>${avisos(c.avisados)}</small>` : ''}${c.exclusiva ? `<small><b>${tipo === 'entregador' ? 'Você é favorito desta empresa. Prioridade' : 'Só para favoritos'} até ${soHora(c.libera_em)}</b></small>` : ''}${tipo === 'entregador' ? '' : pessoa}${tipo === 'admin' ? `<small>Comissão: ${R$(c.comissao)}</small>` : ''}</div><span class="preco">${preco(c)}</span></div>` +
    (passo && !(tipo === 'entregador' && (ocupada || c.status === 'aberta')) ? `<div class="etapas" aria-hidden="true">${[1, 2, 3, 4].map(i => `<i${i <= passo ? ' class="ok"' : ''}></i>`).join('')}</div>` : '') +
    `<ul class="rota"><li>${esc(r.nome)}<small>${esc(r.endereco)}</small></li><li>${c.bairro ? `${esc(c.bairro)}, ` : ''}${esc(c.municipio)}/${esc(c.uf)}<small>${c.destino || c.cliente ? esc([c.destino, c.cliente].filter(Boolean).join(', ')) : c.destino === '' || (!c.bairro && !ocupada) ? 'Destino informado na retirada' : ocupada ? 'Outro entregador ficou com esta corrida' : 'Endereço completo depois de aceitar'}</small></li></ul>` +
    (c.obs ? `<p class="nota">Observação: ${esc(c.obs)}</p>` : '') + (acoes ? `<div class="acoes">${acoes}</div>` : '') + '</article>';
}
const lista = (id, l, tipo, txt) => { $(id).innerHTML = l.length ? l.map(c => cartao(c, tipo)).join('') : vazio(txt); };

const antiga = (a, b) => new Date(a.criada) - new Date(b.criada);
const falta = c => c.forma === 'empresa' && ['coletada', 'entregue'].includes(c.status) && !c.pago;
function notaForma() {
  const v = centavos($('valor').value), frete = v > 0 ? R$(v) : 'o frete';
  $('valor').required = $('forma').value === 'cliente';
  $('rNota').textContent = ($('forma').value === 'empresa' ? `Você paga ${frete} direto ao motoboy quando ele buscar o pedido.` : `O motoboy recebe ${frete} do cliente na entrega. Avise o cliente antes.`) +
    ` O site cobra da empresa só a taxa de ${R$(d.comissao)}, no aceite. Ela volta se você cancelar em até 2 minutos do aceite ou se o motoboy desistir. Sem crédito, ela fica em aberto até o limite de R$ 2,00.`;
}

// ---------- Painel de pedidos da empresa ----------
const ETAPAS = [
  ['aberta', 'Aguardando entregador', 'Publicado, ninguém aceitou ainda'],
  ['aceita', 'Indo buscar', 'Entregador aceitou e vai até você'],
  ['coletada', 'Em entrega', 'Saiu com o pedido para o cliente'],
  ['entregue', 'Entregue', 'O cliente já recebeu']];
const FILTROS = { aberta: c => c.status === 'aberta', aceita: c => c.status === 'aceita', coletada: c => c.status === 'coletada', entregue: c => c.status === 'entregue', pagar: falta, avaliar: c => c.status === 'entregue' && !c.nota, perdida: c => ['cancelada', 'expirada'].includes(c.status) };
const NOMES = { ...Object.fromEntries(ETAPAS), pagar: 'Frete a pagar', avaliar: 'Entregas para avaliar', perdida: 'Cancelados ou expirados' };
const AGORA = { aberta: 'Aguardando entregador', aceita: 'Entregador indo buscar', coletada: 'Em entrega', entregue: 'Entregue', cancelada: 'Cancelado', expirada: 'Expirou sem entregador' };
const limpo = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const abertos = new Set();
let filtro = '';

function pedido(c) {
  const e = c.entregador, nivel = { aberta: 0, aceita: 1, coletada: 2, entregue: 3 }[c.status];
  let passos = [['Pedido publicado', c.criada], ['Entregador aceitou', c.aceita_em], ['Pedido coletado', c.coletada_em], ['Entregue ao cliente', c.entregue]];
  if (nivel === undefined) passos = [...passos.filter(p => p[1]), [AGORA[c.status], null, 1]];
  const linha = passos.map(([t, q, f], i) => `<li class="${q || f ? 'ok' : ''}${i === (nivel ?? passos.length - 1) ? ' agora' : ''}">${t}<small>${q ? hora(q) : f ? 'Sem entrega' : 'Ainda não'}</small></li>`).join('');
  const frete = c.status !== 'entregue' ? (c.forma === 'empresa' ? c.pago ? 'Pago pela sua empresa' : 'Sua empresa paga na retirada' : 'O cliente paga na entrega') : c.forma === 'cliente' ? 'Pago pelo cliente' : c.pago ? 'Pago pela sua empresa' : 'Falta sua empresa pagar';
  const taxa = nivel >= 1 ? `${R$(c.comissao)}, cobrada no aceite` : nivel === 0 ? c.taxa_paga ? `${R$(c.comissao)}, já cobrada, vale para o próximo motoboy` : `${R$(c.comissao)}, cobrada só no aceite` : c.taxa_cobrada ? `${R$(c.comissao)}, cobrada por cancelamento depois do prazo` : 'Não cobrada';
  const dados = [['Entregador responsável', e ? `${esc(e.nome)}<br>${media(e)}` : 'Nenhum'], ['Telefone do entregador', esc(e?.telefone) || 'Não informado'], ['Cliente', esc(c.cliente) || 'Não informado'], ['Telefone do cliente', esc(c.telefone) || 'Não informado'], ['Endereço da entrega', c.destino || c.bairro ? esc([c.destino, c.bairro, `${c.municipio}/${c.uf}`].filter(Boolean).join(', ')) : 'Informado na retirada'], ['Frete', `${preco(c)}. ${frete}`], ['Taxa do site', taxa], ['Observação', esc(c.obs) || 'Nenhuma']];
  if (c.status === 'aceita') dados.splice(1, 0, ['Prazo para buscar', prazo(c)]);
  if (c.entregue) dados.splice(1, 0, ['Tempo do aceite à entrega', `${Math.round((new Date(c.entregue) - new Date(c.aceita_em)) / 60000)} minutos`]);
  if (outras(c)) dados.splice(1, 0, ['Atenção', outras(c)]);
  if (podePagar(c) && e?.pix) dados.splice(2, 0, ['Chave Pix do entregador', esc(e.pix)]);
  const travado = e && d.bloqueados.some(b => b.id === e.id);
  const acoes = acoesEmpresa(c) + (e ? `<button data-acao="bloquear_motoboy" data-id="${esc(e.id)}" data-nome="${esc(e.nome)}" data-sim="${travado ? '' : 1}">${travado ? 'Desbloquear motoboy' : 'Bloquear motoboy'}</button>` : '');
  return `<details class="pedido" data-pedido="${esc(c.id)}"${abertos.has(c.id) ? ' open' : ''}><summary><span><strong>Pedido ${c.codigo}</strong><small>${hora(c.criada)}</small></span><span><strong>${AGORA[c.status]}</strong><small>${c.atrasada ? 'Passou dos 10 minutos' : falta(c) ? 'Frete a pagar' : e ? `Com ${esc(e.nome)}` : c.exclusiva ? `Só favoritos até ${soHora(c.libera_em)}` : 'Sem entregador'}</small></span><span>${esc(c.cliente) || 'Chamada rápida'}<small>${esc(c.bairro) || 'Destino na retirada'}</small></span><span class="preco">${preco(c)}</span></summary>` +
    `<div class="dentro"><ol class="tempo">${linha}</ol><dl class="ficha">${dados.map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>${c.status === 'entregue' && e ? estrelas(c) : ''}${acoes ? `<div class="acoes">${acoes}</div>` : ''}</div></details>`;
}

function painelEmpresa() {
  const periodo = $('periodo').value, r = d.resumo[periodo], n = { hoje: 1, d7: 7, d30: 30 }[periodo];
  const marca = k => `data-filtro="${k}" aria-pressed="${filtro === k}"`;
  $('pMes').innerHTML = `<b>${R$(d.mes.fretes)}</b><span>em fretes que você pagou neste mês, em ${d.mes.n} ${d.mes.n === 1 ? 'entrega' : 'entregas'}</span>`;
  $('pEtapas').innerHTML = ETAPAS.map(([k, t, x]) => `<button ${marca(k)}><b>${r[k]}</b><strong>${t}</strong><small>${x}</small></button>`).join('');
  $('pOutros').innerHTML = `<button ${marca('')}>Todos: ${r.total}</button><button ${marca('pagar')}>Frete a pagar: ${r.pagar}</button><button ${marca('avaliar')}>Para avaliar: ${r.avaliar}</button><button ${marca('perdida')}>Cancelados ou expirados: ${r.perdida}</button>`;
  $('pTotais').textContent = `Fretes das entregas concluídas: ${R$(r.fretes)}. Falta sua empresa pagar: ${R$(r.valor_pagar)}. Taxas do site: ${R$(r.taxas)}.`;
  const inicio = new Date(); if (n) inicio.setDate(inicio.getDate() - n + 1);
  const q = limpo($('busca').value.trim());
  const doPeriodo = d.corridas.filter(c => (!n || diaDe(c.criada) >= diaDe(inicio)) && (!filtro || FILTROS[filtro](c)));
  const l = doPeriodo.filter(c => !q || limpo([c.codigo, c.cliente, c.bairro, c.destino, c.entregador?.nome].join(' ')).includes(q))
    .sort((a, b) => ATIVAS.includes(b.status) - ATIVAS.includes(a.status) || new Date(b.criada) - new Date(a.criada));
  $('pTit').textContent = `${filtro ? NOMES[filtro] : 'Todos os pedidos'} (${q ? l.length : r[filtro || 'total']})`;
  const fora = r[filtro || 'total'] - doPeriodo.length;
  $('pLista').innerHTML = (l.map(pedido).join('') || vazio(q ? 'Nenhum pedido com essa busca.' : 'Nenhum pedido aqui neste período.')) + (fora > 0 ? vazio(`Mais ${fora} pedidos antigos não cabem nesta lista. Escolha um período menor.`) : '');
}
// ---------- Entradas e saídas da empresa ----------
const CATS = { entrada: ['Vendas no balcão', 'Vendas por delivery', 'Outras entradas'], saida: ['Ingredientes', 'Embalagens', 'Funcionários', 'Aluguel', 'Água, luz e gás', 'Impostos', 'Equipamentos', 'Outras saídas'] };
const sinal = (tipo, v) => (tipo === 'entrada' ? '+ ' : '- ') + R$(v);
const dataBr = x => x.split('-').reverse().join('/');
let caixa, editando = null;
function categorias(atual) { const l = CATS[$('lTipo').value]; $('lCat').innerHTML = opcoes(l.map(x => [x, x]), atual || l[0]); }
function limparLanc() { editando = null; const t = $('lTipo').value; $('fLanc').reset(); $('lTipo').value = t; categorias(); $('lSalvar').textContent = 'Lançar'; $('lVoltar').hidden = true; }
async function abrirMes() {
  if (!/^\d{4}-\d{2}$/.test($('mes').value)) $('mes').value = new Date().toLocaleDateString('sv').slice(0, 7);
  const mes = $('mes').value;
  try {
    const r = await fonte.financeiro(mes + '-01');
    if (mes !== $('mes').value) return;
    caixa = r;
  } catch (x) { toast(x.message); return; }
  const total = t => caixa.lancamentos.filter(l => l.tipo === t).reduce((s, l) => s + l.valor, 0);
  const entrou = total('entrada'), saiu = total('saida') + caixa.fretes + caixa.taxas;
  $('fNumeros').innerHTML = [['Entrou', entrou], ['Saiu', saiu], [entrou < saiu ? 'Faltou' : 'Sobrou', Math.abs(entrou - saiu)]].map(([t, v]) => `<div><dt>${t}</dt><dd>${R$(v)}</dd></div>`).join('');
  const soma = {};
  for (const l of caixa.lancamentos) { const k = l.tipo + l.categoria; (soma[k] ||= { ...l, valor: 0 }).valor += l.valor; }
  const linhas = [...Object.values(soma), { tipo: 'saida', categoria: 'Fretes pagos (automático)', valor: caixa.fretes }, { tipo: 'saida', categoria: 'Taxas do site (automático)', valor: caixa.taxas }].filter(x => x.valor).sort((a, b) => a.tipo.localeCompare(b.tipo) || b.valor - a.valor);
  $('fCats').innerHTML = linhas.map(x => `<tr><td>${esc(x.categoria)}</td><td>${sinal(x.tipo, x.valor)}</td></tr>`).join('') || '<tr><td colspan="2">Nada lançado neste mês.</td></tr>';
  $('fLista').innerHTML = caixa.lancamentos.map(l => `<div class="lanc"><div><strong>${esc(l.categoria)}</strong><small>${dataBr(l.dia)}${l.descricao ? `. ${esc(l.descricao)}` : ''}</small></div><b>${sinal(l.tipo, l.valor)}</b><div><button class="link" data-lanc="editar" data-id="${esc(l.id)}">Editar</button><button class="link" data-lanc="excluir" data-id="${esc(l.id)}">Excluir</button></div></div>`).join('') || vazio('Lance a primeira entrada ou saída.');
  $('fCopiar').hidden = !linhas.length;
}
$('mes').onchange = () => abrirMes();
$('lTipo').onchange = () => categorias();
$('lVoltar').onclick = () => limparLanc();
categorias();
$('fLanc').onsubmit = async e => {
  e.preventDefault(); $('lSalvar').disabled = true;
  try {
    const dia = $('lDia').value || null;
    await fonte.acao('salvar_lancamento', { p_id: editando, p_tipo: $('lTipo').value, p_categoria: $('lCat').value, p_descricao: $('lDesc').value.trim(), p_valor: exigir(centavos($('lValor').value), 'Digite o valor como 120,00.'), p_dia: dia });
    toast(editando ? 'Lançamento alterado' : 'Lançamento salvo'); limparLanc();
    $('mes').value = (dia || new Date().toLocaleDateString('sv')).slice(0, 7); await abrirMes();
  } catch (x) { toast(x.message); } finally { $('lSalvar').disabled = false; }
};
$('fLista').onclick = e => {
  const b = e.target.closest('[data-lanc]'); if (!b) return;
  const l = caixa.lancamentos.find(l => l.id === b.dataset.id);
  if (b.dataset.lanc === 'excluir') return abrir({ titulo: 'Excluir lançamento?', texto: `${l.categoria}, ${R$(l.valor)}, ${dataBr(l.dia)}.`, sim: 'Excluir', fazer: async () => { await fonte.acao('excluir_lancamento', { p_id: l.id }); if (editando === l.id) limparLanc(); await abrirMes(); toast('Lançamento excluído'); } });
  editando = l.id; $('lTipo').value = l.tipo; categorias(l.categoria); $('lValor').value = (l.valor / 100).toFixed(2).replace('.', ','); $('lDesc').value = l.descricao; $('lDia').value = l.dia;
  $('lSalvar').textContent = 'Salvar alteração'; $('lVoltar').hidden = false; $('fLanc').scrollIntoView({ block: 'start' }); $('lValor').focus({ preventScroll: true });
};
$('fCopiar').onclick = async () => {
  // Texto que começa com = + - @ viraria fórmula na planilha.
  const txt = x => String(x).replace(/[\t\n\r]/g, ' ').replace(/^[=+\-@]/, "'$&"), num = v => (v / 100).toFixed(2).replace('.', ',');
  const l = [['Data', 'Tipo', 'Categoria', 'Descrição', 'Valor'], ...caixa.lancamentos.map(x => [dataBr(x.dia), x.tipo === 'entrada' ? 'Entrada' : 'Saída', txt(x.categoria), txt(x.descricao), num(x.tipo === 'entrada' ? x.valor : -x.valor)]), ['', 'Saída', 'Fretes pagos', '', num(-caixa.fretes)], ['', 'Saída', 'Taxas do site', '', num(-caixa.taxas)]];
  try { await navigator.clipboard.writeText(l.map(x => x.join('\t')).join('\n')); toast('Copiado. Cole na sua planilha'); } catch { toast('O navegador bloqueou a cópia.'); }
};

$('periodo').onchange = $('busca').oninput = () => painelEmpresa();
$('vPedidos').addEventListener('click', e => {
  const b = e.target.closest('[data-filtro]'); if (!b) return;
  const k = b.dataset.filtro; filtro = filtro === k ? '' : k; painelEmpresa();
  document.querySelector(`[data-filtro="${k}"]`).focus({ preventScroll: true });
});
$('pLista').addEventListener('toggle', e => { const id = e.target.dataset?.pedido; if (id) abertos[e.target.open ? 'add' : 'delete'](id); }, true);
for (const b of document.querySelectorAll('[data-vista]')) b.onclick = () => {
  for (const x of document.querySelectorAll('[data-vista]')) x.setAttribute('aria-pressed', x === b);
  for (const [k, id] of [['chamar', 'vChamar'], ['pedidos', 'vPedidos'], ['favoritos', 'vFavoritos'], ['financeiro', 'vFinanceiro']]) $(id).hidden = b.dataset.vista !== k;
  if (b.dataset.vista === 'financeiro') abrirMes();
};

const telas = {
  restaurante() {
    const livre = d.eu.saldo - d.reservado;
    $('rSaldo').textContent = R$(Math.abs(livre));
    $('rSaldoTxt').textContent = (livre < 0 ? 'em taxas a acertar' : 'de crédito para taxas') + (d.reservado ? `, ${R$(d.reservado)} reservados` : '');
    if (!$('municipio').value && !$('uf').value) { $('municipio').value = d.eu.municipio; $('uf').value = d.eu.uf; }
    notaForma();
    lista('rAtivas', d.corridas.filter(c => ATIVAS.includes(c.status)).sort((a, b) => (b.status === 'aberta') - (a.status === 'aberta') || antiga(a, b)), 'restaurante', 'Nenhuma corrida em andamento.');
    const p = d.resumo.tudo.pagar;
    $('rPagar').hidden = !p; $('rPagar').textContent = `${p} a pagar`;
    painelEmpresa();
    $('bloqBox').hidden = !d.bloqueados.length;
    $('lBloq').innerHTML = d.bloqueados.map(f => `<article><strong>${esc(f.nome)}</strong><p class="nota">${media(f)}</p><div class="acoes"><button data-acao="bloquear_motoboy" data-id="${esc(f.id)}" data-nome="${esc(f.nome)}" data-sim="">Desbloquear</button></div></article>`).join('');
    $('boxFav').hidden = !d.favoritos.some(f => f.aprovado);
    $('lFav').innerHTML = d.favoritos.map(f => `<article><strong>${esc(f.nome)}</strong><p class="nota">${media(f)}${f.aprovado ? '' : '. Cadastro bloqueado, não recebe corridas'}</p><div class="acoes">${link(zap(f.telefone, `Olá, ${f.nome}! Aqui é ${d.eu.nome}, pelo Levaí.`), 'Chamar no WhatsApp')}<button data-acao="favoritar" data-id="${esc(f.id)}" data-fav="">Remover</button></div></article>`).join('') || vazio('Nenhum favorito ainda.');
  },
  entregador() {
    $('eHoje').textContent = R$(d.ganho_hoje);
    $('eTxt').textContent = `hoje, ${R$(d.a_receber)} a receber`;
    $('eNota').textContent = media(d.eu);
    const pontos = contagem(d.motivos);
    $('eMotivos').hidden = !pontos; $('eMotivos').textContent = `Pontos a melhorar, segundo as empresas: ${pontos}.`;
    $('eAviso').hidden = d.eu.aprovado;
    const abertas = d.corridas.filter(c => c.status === 'aberta').sort(antiga), hoje = diaDe(Date.now());
    // Abertas por ordem de publicação; as já aceitas por outros vão para o fim, por ordem de aceite.
    const ocupadas = d.corridas.filter(c => c.status !== 'aberta' && !c.minha).sort((a, b) => new Date(a.aceita_em) - new Date(b.aceita_em));
    lista('eAbertas', [...abertas, ...ocupadas], 'entregador', 'Nenhuma corrida hoje. A lista atualiza sozinha.');
    lista('eMinhas', d.corridas.filter(c => c.minha && ['aceita', 'coletada'].includes(c.status)), 'entregador', 'Aceite uma corrida para começar.');
    lista('eFim', d.corridas.filter(c => c.minha && c.status === 'entregue' && (falta(c) || diaDe(c.entregue) === hoje)), 'entregador', 'Suas entregas de hoje aparecem aqui.');
  },
  admin() {
    $('btnComissao').textContent = `Taxa por corrida: ${R$(d.comissao)}`;
    $('btnLimite').textContent = `Entregas ao mesmo tempo: ${d.limite}`;
    $('aNumeros').innerHTML = [['Comissão neste mês', R$(d.com_mes)], ['Hoje', R$(d.com_hoje)], ['Desde o início', R$(d.com_total)]].map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
    $('aDias').innerHTML = d.dias.map(x => `<tr><td>${new Date(x.dia + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}</td><td>${x.n}</td><td>${R$(x.valor)}</td></tr>`).join('');
    const ent = d.perfis.filter(p => p.tipo === 'entregador').sort((a, b) => a.aprovado - b.aprovado), res = d.perfis.filter(p => p.tipo === 'restaurante');
    $('aEnt').innerHTML = ent.map(p => `<article><div class="cab"><div><strong>${esc(p.nome)}</strong><small>${p.aprovado ? 'Liberado' : 'Não liberado'}, ${p.feitas} entregas</small><small>${media(p)}</small>${contagem(p.motivos) ? `<small>Reclamações: ${esc(contagem(p.motivos))}</small>` : ''}${p.bloqueios ? `<small>Bloqueado por ${p.bloqueios} ${p.bloqueios === 1 ? 'empresa' : 'empresas'}</small>` : ''}<small>${esc(p.telefone)}</small><small>${p.municipio ? `${esc(p.municipio)}/${esc(p.uf)}${p.avisos ? '' : ', avisos desligados'}` : 'Sem município, não recebe avisos'}</small></div>${bt(p.aprovado ? 'bloquear' : 'liberar', p.id, p.aprovado ? 'Bloquear' : 'Liberar', !p.aprovado)}</div>${zap(p.telefone) ? `<div class="acoes">${link(zap(p.telefone, `Olá, ${p.nome}! Aqui é do Levaí.`), 'Chamar no WhatsApp')}</div>` : ''}</article>`).join('') || vazio('Nenhum entregador cadastrado.');
    $('aRest').innerHTML = res.map(p => `<article><div class="cab"><div><strong>${esc(p.nome)}</strong><small>${p.feitas} entregas, ${esc(p.telefone)}</small></div><span class="preco">${R$(p.saldo)}</span></div><div class="acoes">${bt('credito', p.id, 'Adicionar crédito')}</div></article>`).join('') || vazio('Nenhum restaurante cadastrado.');
    lista('aCorridas', d.corridas.slice(0, 15), 'admin', 'Nenhuma corrida ainda.');
  },
};

function mostrar(tela) { for (const s of document.querySelectorAll('main>section')) s.hidden = s.id !== tela; $('conta').hidden = tela === 'login'; $('barra').hidden = !['restaurante', 'entregador'].includes(tela); }
function erroGeral(t) { $('erroGeral').textContent = t || ''; $('erroGeral').hidden = !t; }

async function atualizar() {
  const minha = ++vez;
  try {
    const novo = await fonte.painel();
    if (minha !== vez) return;
    erroGeral('');
    const txt = JSON.stringify(novo);
    if (txt === ultimo) return;
    const antes = d?.eu.id === novo.eu.id ? new Map(d.corridas.map(c => [c.id, c.status])) : null;
    ultimo = txt; d = novo;
    mostrar(d.eu.tipo); telas[d.eu.tipo]();
    if (d.eu.tipo === 'entregador') {
      const n = d.corridas.filter(c => c.status === 'aberta').length;
      document.title = (n ? `(${n}) ` : '') + 'Levaí entregas';
      if (antes && d.corridas.some(c => c.status === 'aberta' && !antes.has(c.id))) { toast('Nova corrida disponível'); navigator.vibrate?.(200); tocar(); }
    } else document.title = 'Levaí entregas';
    if (d.eu.tipo === 'restaurante' && antes) for (const c of d.corridas) {
      const era = antes.get(c.id); if (!era || era === c.status) continue;
      if (c.status === 'aceita') { toast(`${c.entregador.nome} aceitou o pedido ${c.codigo}`); tocar(); }
      if (c.status === 'entregue') { toast(`Pedido ${c.codigo} entregue por ${c.entregador.nome}`); tocar(); }
    }
  } catch (e) { if (minha === vez) erroGeral('Não consegui atualizar: ' + e.message); }
}

// ---------- Som e notificação ----------
// O som toca com a página aberta. A notificação chega com a tela fechada e depende da chave em config.js.
let som = false, audio;
try { som = localStorage.getItem('levai-som') === '1'; } catch { /* sem armazenamento */ }
const preparar = () => { if (som) { try { audio ||= new AudioContext(); audio.resume(); } catch { /* sem áudio */ } } };
document.addEventListener('pointerdown', preparar);
function tocar() {
  if (!som || audio?.state !== 'running') return;
  for (const [i, f] of [880, 1175, 880, 1175].entries()) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.18;
    o.frequency.value = f; g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.18);
  }
}
const mostrarSom = () => { $('btnAvisos').textContent = som ? 'Desligar som e avisos' : 'Ligar som e avisos'; $('avisosTxt').textContent = som ? 'Som ligado neste aparelho.' : 'Ouça um toque a cada novidade.'; };
async function inscrever() {
  const chave = window.CONFIG?.VAPID_PUBLICA;
  if (fonte.demo) return 'Som ligado. No site publicado, o aviso também chega com a tela fechada.';
  if (!chave) return 'Som ligado.';
  if (!('serviceWorker' in navigator && 'PushManager' in window)) return 'Som ligado. No iPhone, adicione o site à Tela de Início e ligue os avisos por lá.';
  if (await Notification.requestPermission() !== 'granted') return 'Som ligado. O navegador bloqueou as notificações. Libere nas configurações dele.';
  await navigator.serviceWorker.register('sw.js'); const reg = await navigator.serviceWorker.ready;
  const bin = Uint8Array.from(atob(chave.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const s = (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bin })).toJSON();
  await fonte.acao('salvar_inscricao', { p_endpoint: s.endpoint, p_p256dh: s.keys.p256dh, p_auth: s.keys.auth });
  return 'Som e notificações ligados';
}
async function desinscrever() {
  if (fonte.demo || !('serviceWorker' in navigator)) return;
  const s = await (await navigator.serviceWorker.getRegistration())?.pushManager?.getSubscription();
  if (s) { await fonte.acao('remover_inscricao', { p_endpoint: s.endpoint }); await s.unsubscribe(); }
}
const gravarSom = v => { som = v; try { localStorage.setItem('levai-som', v ? '1' : '0'); } catch { /* idem */ } mostrarSom(); };
$('btnAvisos').onclick = async () => {
  const ligar = !som; gravarSom(ligar); $('btnAvisos').disabled = true;
  try {
    if (ligar) { preparar(); await audio?.resume(); tocar(); toast(await inscrever()); } else { await desinscrever(); toast('Som e avisos desligados'); }
  } catch (x) { toast((ligar ? 'Som ligado, mas a notificação falhou: ' : 'Não consegui desligar: ') + x.message); } finally { $('btnAvisos').disabled = false; }
};
mostrarSom();

async function agir(nome, args, ok) { const r = await fonte.acao(nome, args); await atualizar(); toast(typeof ok === 'function' ? ok(r) : ok); }

// Janela única para confirmar ações e preencher campos.
function abrir({ titulo, texto = '', campos = [], sim, fazer }) {
  $('dTit').textContent = titulo; $('dTxt').textContent = texto; $('dErro').textContent = ''; $('dSim').textContent = sim;
  $('dCampos').innerHTML = campos.map(c => `<label for="d_${c.id}">${c.nome}</label>` + (c.opcoes ? `<select id="d_${c.id}">${opcoes(c.opcoes, c.valor)}</select>` : `<input id="d_${c.id}" value="${esc(c.valor)}" maxlength="200"${c.num ? ' inputmode="decimal"' : ''}>`)).join('');
  confirmar = () => fazer(Object.fromEntries(campos.map(c => [c.id, $('d_' + c.id).value.trim()])));
  $('dlg').showModal();
}
$('dNao').onclick = () => $('dlg').close();
$('fDlg').onsubmit = async e => {
  e.preventDefault(); $('dSim').disabled = true; $('dErro').textContent = '';
  try { await confirmar(); $('dlg').close(); } catch (x) { $('dErro').textContent = x.message; } finally { $('dSim').disabled = false; }
};
const exigir = (v, m) => { if (Number.isNaN(v)) throw new Error(m); return v; };

const OK = { aceitar_corrida: 'Corrida aceita', coletar_corrida: 'Coleta registrada', marcar_pago: 'Pagamento registrado', trocar_entregador: 'Corrida de volta para a lista', abrir_corrida: 'Corrida aberta para todos' };
document.querySelector('main').addEventListener('click', async e => {
  const b = e.target.closest('[data-acao]'); if (!b) return;
  const { acao, id } = b.dataset, c = d.corridas.find(c => c.id === id), p = d.perfis?.find(p => p.id === id);
  const confirma = (titulo, texto, sim, ok) => abrir({ titulo, texto, sim, fazer: () => agir(acao, { p_id: id }, ok) });
  if (acao === 'favoritar') {
    try { await agir(acao, { p_id: id, p_favorito: !!b.dataset.fav }, b.dataset.fav ? 'Motoboy adicionado aos favoritos' : 'Motoboy removido dos favoritos'); } catch (x) { toast(x.message); }
    return;
  }
  if (acao === 'avaliar') {
    const nota = +b.dataset.nota;
    try { await agir('avaliar_corrida', { p_id: id, p_nota: nota, p_motivos: c.motivos }, `Nota ${nota} registrada`); document.querySelector(`[data-id="${id}"][data-nota="${nota}"]`)?.focus({ preventScroll: true }); } catch (x) { toast(x.message); }
    return;
  }
  if (acao === 'motivo') {
    const m = b.dataset.motivo, l = c.motivos.includes(m) ? c.motivos.filter(x => x !== m) : [...c.motivos, m];
    try { await agir('avaliar_corrida', { p_id: id, p_nota: c.nota, p_motivos: l }, 'Motivo atualizado'); document.querySelector(`[data-id="${id}"][data-motivo="${m}"]`)?.focus({ preventScroll: true }); } catch (x) { toast(x.message); }
    return;
  }
  if (acao === 'bloquear_motoboy') {
    const sim = !!b.dataset.sim, nome = b.dataset.nome;
    return abrir({ titulo: sim ? `Bloquear ${nome}?` : `Desbloquear ${nome}?`, texto: sim ? 'Ele deixa de ver e aceitar suas próximas corridas e não recebe aviso do bloqueio. Uma corrida em andamento continua.' : 'Ele volta a ver suas corridas.', sim: sim ? 'Bloquear' : 'Desbloquear', fazer: () => agir(acao, { p_id: id, p_bloquear: sim }, sim ? 'Motoboy bloqueado' : 'Motoboy desbloqueado') });
  }
  if (acao === 'trocar_entregador') return confirma('Chamar outro motoboy?', `${c.entregador.nome} passou dos 10 minutos. A corrida volta para a lista sem nova taxa, e ele não a vê mais.`, 'Chamar outro', OK[acao]);
  if (acao === 'marcar_pago' && !c.valor) return abrir({ titulo: 'Quanto você pagou?', texto: `Frete pago direto a ${c.entregador.nome}.`, campos: [{ id: 'valor', nome: 'Valor em reais', valor: '', num: 1 }], sim: 'Registrar', fazer: v => agir(acao, { p_id: id, p_valor: exigir(centavos(v.valor), 'Digite o valor como 8,00.') }, OK[acao]) });
  if (acao === 'copiar') { try { await navigator.clipboard.writeText(c.entregador.pix); toast('Chave Pix copiada'); } catch { toast('Copie a chave: ' + c.entregador.pix); } return; }
  if (acao === 'cancelar_corrida') return confirma('Cancelar corrida?', c.entregador ? `${c.entregador.nome} já aceitou. ${Date.now() - new Date(c.aceita_em) < 120000 ? 'Se cancelar em até 2 minutos do aceite, a taxa volta para o seu crédito.' : `Passaram 2 minutos do aceite, então a taxa de ${R$(c.comissao)} não volta.`} Se o motoboy não puder ir, peça para ele tocar em Desistir: a corrida volta para a lista sem custo.` : c.taxa_paga ? `A taxa de ${R$(c.comissao)} já foi cobrada no primeiro aceite e não volta.` : 'Nenhuma taxa será cobrada.', 'Cancelar corrida', 'Corrida cancelada');
  if (acao === 'adm_cancelar') return confirma('Cancelar corrida?', 'A taxa do app volta para o crédito da empresa. Frete já pago precisa ser acertado entre eles.', 'Cancelar corrida', 'Corrida cancelada');
  if (acao === 'desistir_corrida') return confirma('Desistir da corrida?', 'Ela volta para a lista dos outros entregadores.', 'Desistir', 'Corrida devolvida');
  if (acao === 'entregar_corrida') return confirma('Confirmar entrega?', c.forma === 'cliente' ? `Confirme só depois de receber ${R$(c.valor)} do cliente.` : c.pago ? 'A empresa já registrou o pagamento do frete.' : `A empresa verá que ainda precisa pagar ${c.valor ? R$(c.valor) : 'o frete'} direto a você.`, c.forma === 'cliente' ? 'Recebi e entreguei' : 'Confirmar', 'Entrega concluída');
  if (acao === 'bloquear') return abrir({ titulo: `Bloquear ${p.nome}?`, texto: 'Não poderá aceitar novas corridas.', sim: 'Bloquear', fazer: () => agir('adm_situacao', { p_id: id, p_aprovado: false }, 'Entregador bloqueado') });
  if (acao === 'credito') return abrir({ titulo: `Crédito para ${p.nome}`, texto: 'Lance depois de confirmar o Pix do restaurante. Use valor negativo para corrigir um lançamento.', campos: [{ id: 'valor', nome: 'Valor em reais', valor: '50,00', num: 1 }], sim: 'Adicionar', fazer: v => agir('adm_credito', { p_id: id, p_valor: exigir(centavos(v.valor), 'Digite um valor como 50,00.') }, 'Crédito lançado') });
  b.disabled = true;
  try { await (acao === 'liberar' ? agir('adm_situacao', { p_id: id, p_aprovado: true }, 'Entregador liberado') : agir(acao, { p_id: id }, OK[acao])); }
  catch (x) { await atualizar(); toast(x.message); } finally { b.disabled = false; }
});

$('btnComissao').onclick = () => abrir({ titulo: 'Taxa por corrida', texto: 'Vale para as próximas corridas. As que já foram chamadas mantêm a taxa antiga.', campos: [{ id: 'valor', nome: 'Valor em reais', valor: (d.comissao / 100).toFixed(2).replace('.', ','), num: 1 }], sim: 'Salvar', fazer: v => agir('adm_comissao', { p_valor: exigir(centavos(v.valor), 'Digite um valor como 0,50.') }, 'Taxa atualizada') });
$('btnLimite').onclick = () => abrir({ titulo: 'Entregas ao mesmo tempo', texto: 'Quantas corridas cada motoboy pode levar juntas.', campos: [{ id: 'n', nome: 'Limite', valor: String(d.limite), opcoes: ['1', '2', '3', '4', '5'].map(x => [x, x]) }], sim: 'Salvar', fazer: v => agir('adm_limite', { p_valor: +v.n }, 'Limite atualizado') });
$('btnDados').onclick = () => {
  const eu = d.eu, campos = [{ id: 'nome', nome: 'Nome', valor: eu.nome }, { id: 'telefone', nome: 'WhatsApp com DDD', valor: eu.telefone }];
  if (eu.tipo === 'restaurante') campos.push({ id: 'endereco', nome: 'Endereço de coleta', valor: eu.endereco });
  if (eu.tipo === 'entregador') campos.push({ id: 'pix', nome: 'Chave Pix para receber', valor: eu.pix }, { id: 'avisos', nome: 'Receber aviso de corrida nova no meu município', valor: eu.avisos ? 's' : 'n', opcoes: [['s', 'Sim'], ['n', 'Não']] });
  if (eu.tipo !== 'admin') campos.splice(2, 0, { id: 'municipio', nome: 'Município', valor: eu.municipio }, { id: 'uf', nome: 'UF', valor: eu.uf, opcoes: ufs });
  abrir({ titulo: 'Meus dados', campos, sim: 'Salvar', fazer: v => { if (!v.nome) throw new Error('Informe o nome.'); if (eu.tipo !== 'admin' && !(v.municipio && v.uf)) throw new Error('Informe município e UF.'); if (eu.tipo !== 'admin' && !numero(v.telefone)) throw new Error(TEL_RUIM); return agir('salvar_perfil', { p_nome: v.nome, p_telefone: v.telefone, p_endereco: v.endereco ?? eu.endereco, p_pix: v.pix ?? eu.pix, p_municipio: v.municipio ?? eu.municipio, p_uf: v.uf ?? eu.uf, p_avisos: v.avisos ? v.avisos === 's' : eu.avisos }, 'Dados salvos'); } });
};

const publicado = fav => n => `Corrida publicada${fav ? ' para seus favoritos' : ''}. ${avisos(n)}${n && fonte.demo ? ' (simulado)' : ''}`;
// Um toque: usa o cadastro da empresa. Destino e frete ficam para a retirada.
$('btnRapido').onclick = async () => {
  const fav = d.favoritos.some(f => f.aprovado); $('btnRapido').disabled = true;
  try { await agir('criar_corrida', { p_destino: '', p_bairro: '', p_cliente: '', p_telefone: '', p_valor: null, p_obs: '', p_forma: 'empresa', p_municipio: d.eu.municipio, p_uf: d.eu.uf, p_favoritos: fav }, publicado(fav)); }
  catch (x) { toast(x.message); } finally { $('btnRapido').disabled = false; }
};
$('fCorrida').onsubmit = async e => {
  e.preventDefault(); const b = e.submitter || e.target.querySelector('.forte'), v = id => $(id).value.trim(), fav = !$('boxFav').hidden && v('favPrimeiro') === 's'; b.disabled = true;
  try {
    await agir('criar_corrida', { p_destino: v('destino'), p_bairro: v('bairro'), p_cliente: v('cliente'), p_telefone: v('telCliente'), p_valor: v('valor') ? exigir(centavos(v('valor')), 'Digite o valor como 8,00.') : null, p_obs: v('obs'), p_forma: v('forma'), p_municipio: v('municipio'), p_uf: v('uf'), p_favoritos: fav }, publicado(fav));
    const manter = ['valor', 'forma', 'municipio', 'uf', 'favPrimeiro'].map(i => [i, $(i).value]); e.target.reset(); for (const [i, x] of manter) $(i).value = x; notaForma();
  } catch (x) { toast(x.message); } finally { b.disabled = false; }
};

$('valor').oninput = $('forma').onchange = () => notaForma();

$('fFav').onsubmit = async e => {
  e.preventDefault(); const b = e.target.querySelector('.forte'); b.disabled = true;
  try { await agir('favoritar_telefone', { p_telefone: $('favTel').value }, nome => `${nome} entrou nos favoritos`); e.target.reset(); } catch (x) { toast(x.message); } finally { b.disabled = false; }
};

function trocarModo(m) {
  modo = m; const novo = m === 'cadastrar';
  $('soCadastro').hidden = !novo; $('cNome').required = $('cTel').required = $('cMun').required = $('cUf').required = novo; $('btnLogin').textContent = novo ? 'Criar conta' : 'Entrar';
  $('senha').autocomplete = novo ? 'new-password' : 'current-password';
  for (const b of document.querySelectorAll('[data-modo]')) b.setAttribute('aria-pressed', b.dataset.modo === m);
}
for (const b of document.querySelectorAll('[data-modo]')) b.onclick = () => trocarModo(b.dataset.modo);
$('cTipo').onchange = () => { const ent = $('cTipo').value === 'entregador'; $('cEndBox').hidden = ent; $('cPixBox').hidden = !ent; };
$('fLogin').onsubmit = async e => {
  e.preventDefault(); $('btnLogin').disabled = true; erroGeral('');
  try {
    if (modo === 'cadastrar' && !numero($('cTel').value)) throw new Error(TEL_RUIM);
    if (modo === 'entrar') await fonte.entrar($('email').value, $('senha').value);
    else if (!await fonte.cadastrar($('email').value, $('senha').value, { tipo: $('cTipo').value, nome: $('cNome').value, telefone: $('cTel').value, endereco: $('cEnd').value, municipio: $('cMun').value, uf: $('cUf').value, pix: $('cPix').value })) {
      trocarModo('entrar'); toast('Conta criada. Confirme pelo link enviado ao seu e-mail.'); return;
    }
    $('senha').value = ''; await atualizar();
  } catch (x) { erroGeral(x.message); } finally { $('btnLogin').disabled = false; }
};
$('btnSair').onclick = async () => { try { await desinscrever(); } catch { /* sai mesmo assim */ } await fonte.sair(); location.reload(); };

function trocarPapel(p) {
  papelDemo = p; fonte.papel(p);
  for (const b of document.querySelectorAll('[data-papel]')) b.setAttribute('aria-pressed', b.dataset.papel === p);
  if (p === 'restaurante' && !$('vFinanceiro').hidden) abrirMes();
  return atualizar();
}
for (const b of document.querySelectorAll('[data-papel]')) b.onclick = () => trocarPapel(b.dataset.papel);
$('btnZerar').onclick = () => { fonte.zerar(); trocarPapel(papelDemo); toast('Exemplos restaurados'); };

(async () => {
  try {
    const cfg = window.CONFIG || {};
    if (cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) {
      fonte = await criarSupabase(cfg); trocarModo('entrar');
      if (await fonte.logado()) await atualizar(); else mostrar('login');
    } else { fonte = criarDemo(); $('demo').hidden = false; $('btnSair').hidden = true; await trocarPapel('restaurante'); }
    setInterval(() => { if (d && (som || !document.hidden)) atualizar(); }, 6000);
    document.addEventListener('visibilitychange', () => { if (d && !document.hidden) atualizar(); });
  } catch (x) { erroGeral(x.message); }
})();
}
