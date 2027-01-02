{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const R$ = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const centavos = t => { const s = String(t).replace(/[R$\s]/g, ''); const n = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s; return /^-?\d+(\.\d{1,2})?$/.test(n) ? Math.round(n * 100) : NaN; };
const hora = d => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
// Número com DDD (10 ou 11 dígitos), com ou sem o 55 do Brasil.
const numero = t => { const n = String(t || '').replace(/\D/g, '').replace(/^0(?=[1-9])/, '').replace(/^55(?=0?\d{10,11}$)/, '').replace(/^0(?=[1-9])/, ''); return /^\d{10,11}$/.test(n) ? '55' + n : ''; };
const zap = (t, msg) => { const n = numero(t); return n && `https://wa.me/${n}${msg ? '?text=' + encodeURIComponent(msg) : ''}`; };
// Telefone do cliente: monta (00) 00000-0000 enquanto a pessoa digita ou cola, e só aceita completo.
const digitos = t => { const n = String(t).replace(/\D/g, '').replace(/^0+/, ''); return (n.length > 11 ? n.replace(/^550?/, '') : n).slice(0, 11); };
const mascara = n => n.length < 3 ? n && `(${n}` : `(${n.slice(0, 2)}) ${n.slice(2, 7)}${n.length > 7 ? '-' + n.slice(7) : ''}`;
const telCompleto = t => /^\([1-9][1-9]\) \d{5}-\d{4}$/.test(t);
const TEL_CLIENTE = 'Digite o telefone do cliente completo: (00) 00000-0000.';
$('telCliente').addEventListener('input', e => {
  const c = e.target, antes = digitos(c.value.slice(0, c.selectionStart)).length, noFinal = c.selectionStart === c.value.length;
  c.value = mascara(digitos(c.value)); c.setCustomValidity('');
  if (noFinal) return;
  let i = 0, n = 0; while (n < antes && i < c.value.length) if (/\d/.test(c.value[i++])) n++;
  c.setSelectionRange(i, i);
});
$('telCliente').addEventListener('blur', e => e.target.setCustomValidity(e.target.value && !telCompleto(e.target.value) ? TEL_CLIENTE : ''));
const TEL_RUIM = 'Informe o WhatsApp com DDD, como (21) 99999-9999.';
const mapa = e => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e);
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const fone = t => { const n = numero(t); return n && 'tel:+' + n; };
// Três atalhos do mesmo tamanho, com ícone em cima.
const atalho = (url, icone, txt) => url ? `<a href="${esc(url)}"${url.startsWith('tel:') ? '' : ' target="_blank" rel="noopener"'}>${ic(icone)}${txt}</a>` : '';
const atalhos = (...l) => l.some(Boolean) ? `<div class="atalhos">${l.join('')}</div>` : '';
const menuMais = itens => itens ? `<details class="mais"><summary aria-label="Mais opções">${ic('pontos')}</summary><div>${itens}</div></details>` : '';
const iniciais = n => esc(String(n).trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase());
const avatar = n => `<span class="avatar" aria-hidden="true">${iniciais(n)}</span>`;
const bt = (acao, id, txt, forte) => `<button data-acao="${acao}" data-id="${esc(id)}"${forte === 1 ? ' class="forte"' : ''}>${txt}</button>`;
const vazio = t => `<p class="vazio">${t}</p>`;
const MOTIVOS = ['Demorou para buscar', 'Demorou na entrega', 'Errou ou não achou o endereço', 'Bag suja', 'Roupa inadequada', 'Calçado aberto', 'Atendimento ruim'];
const preco = c => c.valor ? R$(c.valor) : 'A combinar';
const contagem = m => Object.entries(m || {}).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} (${n})`).join(', ');
const ATIVAS = ['aberta', 'aceita', 'coletada'];
const opcoes = (l, v) => l.map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${t}</option>`).join('');
const limpo = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// Estado e município andam juntos: o município só abre depois do estado e mostra só as cidades dele.
const ufs = [['', 'Escolha'], ...Object.entries(window.MUNICIPIOS).map(([u, [nome]]) => [u, nome])];
function listarMunicipios(uf, atual = '') {
  const m = $(uf.dataset.mun), nomes = uf.value ? window.MUNICIPIOS[uf.value][1].split('|') : [];
  // Cadastro antigo, digitado à mão: acha a cidade sem ligar para acento ou maiúscula e, se não achar, mantém o que estava.
  const certo = nomes.find(n => limpo(n) === limpo(atual).trim()) || atual;
  m.innerHTML = opcoes([['', uf.value ? 'Escolha' : 'Escolha antes o estado'], ...(certo && !nomes.includes(certo) ? [certo] : []), ...nomes].map(n => Array.isArray(n) ? n : [n, n]), certo);
  m.disabled = !uf.value;
}
const porLugar = (uf, sigla, municipio) => { uf.value = sigla || ''; listarMunicipios(uf, sigla ? municipio : ''); };
document.addEventListener('change', e => { if (e.target.dataset?.mun) listarMunicipios(e.target); });
for (const s of document.querySelectorAll('.uf')) { s.innerHTML = opcoes(ufs); listarMunicipios(s); }

let fonte, d, ultimo = '', modo = 'entrar', papelDemo = 'restaurante', vez = 0, confirmar;

function flutuar(el, ms) {
  // Camada superior: aparece mesmo com um painel aberto.
  clearTimeout(el.tempo); try { el.hidePopover(); } catch { /* já fechado */ }
  el.showPopover(); el.tempo = setTimeout(() => el.hidePopover(), ms);
}
const toast = t => { $('toast').textContent = t; flutuar($('toast'), 4000); };
const festejar = () => flutuar($('feito'), 1100);

const avisos = n => n ? `Aviso enviado para ${n} ${n === 1 ? 'motoboy' : 'motoboys'}` : 'Ela já aparece para os motoboys que estão com o site aberto';

// Média de estrelas do entregador, com a quantidade de notas.
const media = p => p.nota_qtd ? `★ ${(p.nota_soma / p.nota_qtd).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} (${p.nota_qtd} ${p.nota_qtd === 1 ? 'nota' : 'notas'})` : 'Sem notas';
const estrelas = c => `<div class="estrelas"><p>${c.nota ? `Sua nota para ${esc(c.entregador.nome)}: ${c.nota} de 5` : `Como foi a entrega de ${esc(c.entregador.nome)}?`}</p><div>${[1, 2, 3, 4, 5].map(n => `<button data-acao="avaliar" data-id="${esc(c.id)}" data-nota="${n}" aria-label="Dar ${n} ${n === 1 ? 'estrela' : 'estrelas'}"${n <= c.nota ? ' class="cheia"' : ''}>${n <= c.nota ? '★' : '☆'}</button>`).join('')}</div>${c.nota && c.nota < 5 ? `<p>O que faltou?</p><div class="motivos">${MOTIVOS.map(m => `<button data-acao="motivo" data-id="${esc(c.id)}" data-motivo="${m}" aria-pressed="${c.motivos.includes(m)}">${m}</button>`).join('')}</div>` : ''}</div>`;
const favorito = e => d.favoritos?.some(f => f.id === e.id);
const soHora = x => new Date(x).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
// Prazo de 15 minutos para buscar (o mesmo de banco.sql), único momento em que a empresa pode cancelar depois do aceite, e quantas entregas o motoboy leva junto.
const PRAZO = 15 * 60000;
const prazo = c => c.status !== 'aceita' ? '' : c.atrasada ? 'Passou do prazo de 15 minutos para buscar' : `Busca até ${soHora(+new Date(c.aceita_em) + PRAZO)}`;
const outras = c => c.outras ? `Está com mais ${c.outras} ${c.outras === 1 ? 'entrega' : 'entregas'} ao mesmo tempo` : '';
const podePagar = c => c.forma === 'empresa' && ['aceita', 'coletada', 'entregue'].includes(c.status) && !c.pago;
const ESTADO = { aberta: ['relogio', 'Aguardando motoboy'], aceita: ['moto', 'Indo buscar'], coletada: ['sacola', 'Em entrega'], entregue: ['certo', 'Entregue'], cancelada: ['xis', 'Cancelado'], expirada: ['xis', 'Expirou sem motoboy'] };
const pilula = c => c.atrasada ? `<span class="pilula s-atraso">${ic('relogio')}Atrasado</span>` : `<span class="pilula s-${c.status}">${ic(ESTADO[c.status][0])}${ESTADO[c.status][1]}</span>`;
const trilha = c => { const n = ['aberta', 'aceita', 'coletada', 'entregue'].indexOf(c.status); return `<div class="trilha" aria-hidden="true">${['aberta', 'aceita', 'coletada', 'entregue'].map((k, i) => `<i class="${i <= n ? 'ok' : ''}${i === n ? ' agora' : ''}">${ic(ESTADO[k][0])}</i>`).join('')}</div>`; };
// Contagem dos 15 minutos para buscar, atualizada a cada segundo.
const restante = fim => { const s = Math.max(0, Math.ceil((fim - Date.now()) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const contagemBusca = c => { const fim = +new Date(c.aceita_em) + PRAZO; return `<b class="conta" data-fim="${fim}">${restante(fim)}</b>`; };
setInterval(() => { for (const x of document.querySelectorAll('[data-fim]')) x.textContent = restante(+x.dataset.fim); }, 1000);
const lugar = c => c.destino || c.bairro ? esc([c.destino, c.bairro, c.cliente].filter(Boolean).join(', ')) : c.cliente ? esc(c.cliente) : 'Destino informado na retirada';

// Um botão principal, três atalhos iguais e o resto no menu de três pontos.
const principal = c => c.atrasada && !c.pago ? bt('trocar_entregador', c.id, 'Chamar outro motoboy', 1) : podePagar(c) ? bt('marcar_pago', c.id, 'Já paguei o frete', 1) : c.exclusiva ? bt('abrir_corrida', c.id, 'Abrir para todos agora') : '';
const atalhosEmpresa = c => c.entregador && c.status !== 'cancelada' ? atalhos(
  atalho(zap(c.entregador.telefone, `Olá, ${c.entregador.nome}! Aqui é ${c.restaurante.nome}, sobre o pedido ${c.codigo} do Levaí.`), 'conversa', 'WhatsApp'),
  atalho(fone(c.entregador.telefone), 'fone', 'Ligar'),
  podePagar(c) && c.entregador.pix ? `<button data-acao="copiar" data-id="${esc(c.id)}">${ic('pix')}Copiar Pix</button>` : '') : '';
const linkCliente = c => c.entregador && ['aceita', 'coletada'].includes(c.status) ? `<button class="cheio comIcone" data-acao="ver_cliente" data-id="${esc(c.id)}">${ic('mapa')}Enviar acompanhamento ao cliente</button>` : '';
const maisEmpresa = c => {
  const e = c.entregador, travado = e && d.bloqueados.some(b => b.id === e.id);
  return menuMais((c.atrasada && podePagar(c) ? bt('marcar_pago', c.id, 'Já paguei o frete') : '') +
    (e ? `<button data-acao="favoritar" data-id="${esc(e.id)}" data-fav="${favorito(e) ? '' : 1}">${favorito(e) ? 'Remover dos favoritos' : 'Favoritar motoboy'}</button><button data-acao="bloquear_motoboy" data-id="${esc(e.id)}" data-nome="${esc(e.nome)}" data-sim="${travado ? '' : 1}">${travado ? 'Desbloquear motoboy' : 'Bloquear motoboy'}</button>` : '') +
    (c.status === 'aberta' || c.atrasada ? `<button class="perigo" data-acao="cancelar_corrida" data-id="${esc(c.id)}">Cancelar corrida</button>` : c.status === 'aceita' ? `<p class="nota">Cancelar: só se o motoboy não buscar até ${soHora(+new Date(c.aceita_em) + PRAZO)}</p>` : c.status === 'coletada' ? '<p class="nota">O pedido já saiu para entrega e não pode ser cancelado</p>' : ''));
};
// Os dois endereços da corrida, sempre separados: onde buscar e onde entregar.
// Antes do aceite (oculto), o motoboy vê só o bairro do destino. "vez" marca a parada de agora: 'coleta' ou 'levar'.
function trajeto(c, { oculto, vez, botoes = {} } = {}) {
  const r = c.restaurante, cidade = `${c.municipio}/${c.uf}`, sem = !c.destino && !c.bairro;
  const parada = (k, icone, rotulo, nome, linhas) => `<section class="parada p-${k}${vez ? vez === k ? ' agora' : ' outra' : ''}"><h3>${ic(icone)}${rotulo}${vez === k ? '<span>Agora</span>' : ''}</h3><strong>${nome}</strong>${linhas.filter(Boolean).map(l => `<p>${l}</p>`).join('')}${botoes[k] || ''}</section>`;
  return `<div class="trajeto">${parada('coleta', 'loja', 'Coleta', esc(r.nome), [esc(r.endereco), r.municipio ? esc(`${r.municipio}/${r.uf}`) : ''])}${oculto
    ? parada('levar', 'mapa', 'Levar para', esc(c.bairro || cidade), [c.bairro ? esc(cidade) : '', sem ? 'A empresa informa o endereço na retirada' : 'Cliente e endereço completo aparecem quando você aceitar'])
    : parada('levar', 'mapa', 'Levar para', esc(c.cliente) || 'Cliente não informado', [esc(c.destino), esc([c.bairro, cidade].filter(Boolean).join(', ')), c.destino ? '' : 'Pergunte o endereço à empresa na retirada'])}</div>`;
}

const CARTAO = {
  // Início da empresa: quem vem, em que etapa está e quanto tempo falta.
  empresa(c) {
    const e = c.entregador;
    const quem = e ? `${avatar(e.nome)}<div><strong>${esc(e.nome)}</strong><small>${media(e)}</small></div>` : `<span class="avatar procura" aria-hidden="true">${ic('relogio')}</span><div><strong>Procurando motoboy</strong><small>${c.exclusiva ? `Só favoritos até ${soHora(c.libera_em)}` : avisos(c.avisados)}</small></div>`;
    return `<article><div class="linha">${pilula(c)}<small>Pedido ${c.codigo}, ${soHora(c.criada)}</small>${maisEmpresa(c)}</div>
      <div class="quem">${quem}${c.status === 'aceita' && !c.atrasada ? `<p class="tempoBusca">${contagemBusca(c)}<small>para buscar</small></p>` : ''}</div>${trilha(c)}
      ${outras(c) ? `<p class="alerta">${outras(c)}</p>` : ''}
      <div class="entrega"><span>${lugar(c)}</span><b class="preco">${preco(c)}</b></div>${c.forma === 'empresa' ? c.pago ? '<small>Frete já pago</small>' : '' : '<small>O cliente paga o frete na entrega</small>'}
      ${principal(c)}${linkCliente(c)}${atalhosEmpresa(c)}</article>`;
  },
  aberta(c) {
    if (c.status !== 'aberta') return `<article class="ocupada"><span>${esc(c.restaurante.nome)}<small>${esc(c.bairro) || 'Destino na retirada'}</small></span><span>Indisponível<small>Já aceita</small></span></article>`;
    return `<article><div class="linha"><span class="pilula s-aberta">${ic('relogio')}Disponível</span><small>Corrida ${c.codigo}, ${soHora(c.criada)}</small><b class="preco">${preco(c)}</b></div>
      ${c.exclusiva ? `<p class="alerta">Você é favorito. Prioridade até ${soHora(c.libera_em)}</p>` : ''}${trajeto(c, { oculto: true })}<p class="nota">${c.forma === 'empresa' ? 'A empresa paga o frete na retirada' : 'Você recebe o frete do cliente na entrega'}</p>${bt('aceitar_corrida', c.id, 'Aceitar corrida', 1)}</article>`;
  },
  ganho: c => `<article><div class="linha">${pilula(c)}<small>Corrida ${c.codigo}, ${hora(c.entregue)}</small><b class="preco">${preco(c)}</b></div><p>${esc(c.restaurante.nome)}</p><p class="${c.pago ? 'nota' : 'alerta'}">${c.pago ? 'Frete recebido' : 'Falta a empresa pagar'}</p>${c.pago ? '' : atalhos(atalho(zap(c.restaurante.telefone, `Olá! Aqui é ${d.eu.nome}, sobre o frete da corrida ${c.codigo} do Levaí.`), 'conversa', 'WhatsApp'), atalho(fone(c.restaurante.telefone), 'fone', 'Ligar'))}</article>`,
  admin: c => `<article><div class="linha">${pilula(c)}<small>Corrida ${c.codigo}, ${hora(c.criada)}</small>${ATIVAS.includes(c.status) ? menuMais(`<button class="perigo" data-acao="adm_cancelar" data-id="${esc(c.id)}">Cancelar corrida</button>`) : ''}</div>${trajeto(c)}<div class="entrega"><span>${c.entregador ? esc(c.entregador.nome) : 'Sem motoboy'}<small>${c.gratuita ? 'Sem taxa, pioneira' : `Taxa: ${R$(c.comissao)}`}</small></span><b class="preco">${preco(c)}</b></div></article>`,
};

// Modo corrida: a tela mostra uma corrida e só o próximo passo.
let foco = '';
function modoCorrida() {
  const l = d.corridas.filter(c => c.minha && ['aceita', 'coletada'].includes(c.status)).sort((a, b) => new Date(a.aceita_em) - new Date(b.aceita_em));
  if (!l.length) { $('eFoco').innerHTML = `<div class="nada"><span class="avatar procura" aria-hidden="true">${ic('moto')}</span><h1>Nenhuma corrida em andamento</h1><button class="forte" data-ir="corridas">Ver corridas disponíveis</button></div>`; return; }
  const c = l.find(c => c.id === foco) || l[0], r = c.restaurante, busca = c.status === 'aceita'; foco = c.id;
  const botoes = {
    coleta: busca ? atalhos(atalho(mapa([r.endereco, r.municipio, r.uf].filter(Boolean).join(', ')), 'mapa', 'Mapa'), atalho(zap(r.telefone), 'conversa', 'WhatsApp'), atalho(fone(r.telefone), 'fone', 'Ligar')) : '',
    levar: busca ? '' : atalhos(c.destino ? atalho(mapa([c.destino, c.bairro, c.municipio, c.uf].filter(Boolean).join(', ')), 'mapa', 'Mapa') : '', atalho(zap(c.telefone || r.telefone), 'conversa', c.telefone ? 'Cliente' : 'Empresa'), atalho(fone(c.telefone || r.telefone), 'fone', c.telefone ? 'Ligar' : 'Ligar para empresa')),
  };
  $('eFoco').innerHTML = (l.length > 1 ? `<div class="segmento" role="group" aria-label="Suas corridas">${l.map(x => `<button data-foco="${esc(x.id)}" aria-pressed="${x === c}">Corrida ${x.codigo}</button>`).join('')}</div>` : '') +
    `<article class="foco"><div class="linha">${pilula(c)}<small>Corrida ${c.codigo}</small>${busca && !c.pago ? menuMais(bt('desistir_corrida', c.id, 'Desistir da corrida')) : ''}</div>${trilha(c)}
    <h1>${busca ? 'Busque o pedido' : 'Entregue ao cliente'}</h1>
    ${busca ? c.atrasada ? '<p class="alerta">Passou do prazo de 15 minutos. A empresa já pode cancelar ou chamar outro motoboy.</p>' : `<p class="tempoBusca grande">${contagemBusca(c)}<small>para buscar</small></p>` : ''}
    ${trajeto(c, { vez: busca ? 'coleta' : 'levar', botoes })}
    <div class="entrega"><span>${c.pago ? 'Frete já pago pela empresa' : c.forma === 'empresa' ? 'A empresa paga na retirada' : 'Receba do cliente na entrega'}</span><b class="preco">${preco(c)}</b></div>${c.obs ? `<p class="alerta">${esc(c.obs)}</p>` : ''}</article>
    <div class="passo">${busca ? bt('coletar_corrida', c.id, 'Peguei o pedido', 1) : bt('entregar_corrida', c.id, 'Entreguei', 1)}</div>`;
}
const lista = (id, l, tipo, txt) => { $(id).innerHTML = l.map(CARTAO[tipo]).join('') || vazio(txt); };

const antiga = (a, b) => new Date(a.criada) - new Date(b.criada);
const falta = c => c.forma === 'empresa' && ['coletada', 'entregue'].includes(c.status) && !c.pago;
function notaForma() {
  const v = centavos($('valor').value), frete = v > 0 ? R$(v) : 'o frete';
  $('valor').required = $('forma').value === 'cliente';
  $('rNota').textContent = ($('forma').value === 'empresa' ? `Você paga ${frete} direto ao motoboy quando ele buscar o pedido.` : `O motoboy recebe ${frete} do cliente na entrega. Avise o cliente antes.`) +
    (d.eu.gratis && d.comissao ? ` Corrida sem taxa: você ainda tem ${d.eu.gratis} grátis.` : ` O site cobra da empresa só a taxa de ${R$(d.comissao)}, no aceite. Ela volta se o motoboy desistir ou se você cancelar porque ele não buscou o pedido em 15 minutos. Antes desse prazo, não dá para cancelar depois do aceite. Sem crédito, ela fica em aberto até o limite de R$ 2,00.`);
}

// ---------- Painel de pedidos da empresa ----------
const ETAPAS = ['aberta', 'aceita', 'coletada', 'entregue'];
const FILTROS = { aberta: c => c.status === 'aberta', aceita: c => c.status === 'aceita', coletada: c => c.status === 'coletada', entregue: c => c.status === 'entregue', pagar: falta, avaliar: c => c.status === 'entregue' && !c.nota, perdida: c => ['cancelada', 'expirada'].includes(c.status) };
const NOMES = { ...Object.fromEntries(ETAPAS.map(k => [k, ESTADO[k][1]])), pagar: 'Frete a pagar', avaliar: 'Entregas para avaliar', perdida: 'Cancelados ou expirados' };
const abertos = new Set();
let filtro = '';

function pedido(c) {
  const e = c.entregador, nivel = { aberta: 0, aceita: 1, coletada: 2, entregue: 3 }[c.status];
  let passos = [['Pedido publicado', c.criada], ['Motoboy aceitou', c.aceita_em], ['Pedido coletado', c.coletada_em], ['Entregue ao cliente', c.entregue]];
  if (nivel === undefined) passos = [...passos.filter(p => p[1]), [ESTADO[c.status][1], null, 1]];
  const linha = passos.map(([t, q, f], i) => `<li class="${q || f ? 'ok' : ''}${i === (nivel ?? passos.length - 1) ? ' agora' : ''}">${t}<small>${q ? hora(q) : f ? 'Sem entrega' : 'Ainda não'}</small></li>`).join('');
  const frete = c.status !== 'entregue' ? (c.forma === 'empresa' ? c.pago ? 'Pago pela sua empresa' : 'Sua empresa paga na retirada' : 'O cliente paga na entrega') : c.forma === 'cliente' ? 'Pago pelo cliente' : c.pago ? 'Pago pela sua empresa' : 'Falta sua empresa pagar';
  const taxa = c.gratuita ? 'Grátis, corrida de empresa pioneira' : nivel >= 1 ? `${R$(c.comissao)}, cobrada no aceite` : nivel === 0 ? c.taxa_paga ? `${R$(c.comissao)}, já cobrada, vale para o próximo motoboy` : `${R$(c.comissao)}, cobrada só no aceite` : c.taxa_cobrada ? `${R$(c.comissao)}, cobrada por cancelamento depois do prazo` : 'Não cobrada';
  const dados = [['Motoboy', e ? `${esc(e.nome)}<br>${media(e)}` : 'Nenhum'], ['Telefone do motoboy', esc(e?.telefone) || 'Não informado'], ['Cliente', esc(c.cliente) || 'Não informado'], ['Telefone do cliente', esc(c.telefone) || 'Não informado'], ['Endereço da entrega', c.destino || c.bairro ? esc([c.destino, c.bairro, `${c.municipio}/${c.uf}`].filter(Boolean).join(', ')) : 'Informado na retirada'], ['Frete', `${preco(c)}. ${frete}`], ['Taxa do site', taxa], ['Observação', esc(c.obs) || 'Nenhuma']];
  if (c.status === 'aceita') dados.splice(1, 0, ['Prazo para buscar', prazo(c)]);
  if (c.entregue) dados.splice(1, 0, ['Tempo do aceite à entrega', `${Math.round((new Date(c.entregue) - new Date(c.aceita_em)) / 60000)} minutos`]);
  if (outras(c)) dados.splice(1, 0, ['Atenção', outras(c)]);
  if (podePagar(c) && e?.pix) dados.splice(2, 0, ['Chave Pix do motoboy', esc(e.pix)]);
  return `<details class="pedido" data-pedido="${esc(c.id)}"${abertos.has(c.id) ? ' open' : ''}><summary><span><strong>${esc(c.cliente) || 'Chamada rápida'}</strong><small>Pedido ${c.codigo}, ${hora(c.criada)}</small></span><b class="preco">${preco(c)}</b><span class="estado">${pilula(c)}<small>${falta(c) ? 'Frete a pagar' : e ? esc(e.nome) : esc(c.bairro)}</small></span></summary>` +
    `<div class="dentro"><ol class="tempo">${linha}</ol><dl class="ficha">${dados.map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>${c.status === 'entregue' && e ? estrelas(c) : ''}<div class="fundo">${principal(c)}${linkCliente(c)}${atalhosEmpresa(c)}${maisEmpresa(c)}</div></div></details>`;
}

function painelEmpresa() {
  const periodo = $('periodo').value, r = d.resumo[periodo], n = { hoje: 1, d7: 7, d30: 30 }[periodo];
  const marca = k => `data-filtro="${k}" aria-pressed="${filtro === k}"`;
  $('pEtapas').innerHTML = ETAPAS.map(k => `<button class="s-${k}" ${marca(k)}>${ic(ESTADO[k][0])}<b>${r[k]}</b><span>${ESTADO[k][1]}</span></button>`).join('');
  $('pOutros').innerHTML = `<button ${marca('')}>Todos: ${r.total}</button><button ${marca('pagar')}>Frete a pagar: ${r.pagar}</button><button ${marca('avaliar')}>Para avaliar: ${r.avaliar}</button><button ${marca('perdida')}>Perdidos: ${r.perdida}</button>`;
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
// ---------- Recarga de crédito ----------
// Monta o Pix Copia e Cola (padrão BR Code do Banco Central), já com o valor.
const semAcento = (t, n) => String(t).normalize('NFD').replace(/[^\x20-\x7e]/g, '').trim().slice(0, n);
function codigoPix({ chave, nome, cidade }, valor) {
  const f = (id, v) => id + String(v.length).padStart(2, '0') + v;
  const s = f('00', '01') + f('26', f('00', 'br.gov.bcb.pix') + f('01', chave)) + f('52', '0000') + f('53', '986') + (valor ? f('54', (valor / 100).toFixed(2)) : '') + f('58', 'BR') + f('59', semAcento(nome, 25)) + f('60', semAcento(cidade, 15)) + f('62', f('05', '***')) + '6304';
  let crc = 0xffff;
  for (const c of s) { crc ^= c.charCodeAt(0) << 8; for (let i = 0; i < 8; i++) crc = (crc & 0x8000 ? crc << 1 ^ 0x1021 : crc << 1) & 0xffff; }
  return s + crc.toString(16).toUpperCase().padStart(4, '0');
}
// Deixa a chave no formato que o Pix exige, conforme o tipo.
function chavePix(tipo, t) {
  const n = t.replace(/\D/g, '');
  if (tipo === 'doc' && /^(\d{11}|\d{14})$/.test(n)) return n;
  if (tipo === 'fone' && numero(t)) return '+' + numero(t);
  if (tipo === 'email' && /^\S+@\S+\.\S+$/.test(t)) return t.toLowerCase();
  if (tipo === 'aleatoria' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(t)) return t.toLowerCase();
  throw new Error('Confira a chave Pix: ela não combina com o tipo escolhido.');
}
const tipoPix = c => /^\+/.test(c) ? 'fone' : /@/.test(c) ? 'email' : /^\d+$/.test(c) ? 'doc' : 'aleatoria';
const cobre = v => { const n = d.comissao ? Math.floor(v / d.comissao) : 0; return n > 0 ? `Cobre ${n} ${n === 1 ? 'corrida' : 'corridas'}` : ''; };
const valorRecarga = () => { const v = centavos($('recValor').value); if (!(v >= 1000 && v <= 100000)) throw new Error('A recarga vai de R$ 10,00 a R$ 1.000,00.'); return v; };
function notaRecarga() {
  const v = centavos($('recValor').value), livre = d.eu.saldo - d.reservado;
  for (const b of document.querySelectorAll('[data-valor]')) b.setAttribute('aria-pressed', +b.dataset.valor === v);
  $('recCobre').textContent = v >= 1000 && v <= 100000 ? `${livre < 0 ? `Quita ${R$(-livre)} em taxas e sobra ${R$(v + livre)}. ` : ''}${cobre(v + livre) ? cobre(v + livre) + (livre > 0 ? ', somando o crédito que você já tem.' : '.') : ''}` || 'Valor pronto para pagar.' : 'A recarga vai de R$ 10,00 a R$ 1.000,00.';
}
function telaRecarga() {
  const p = d.recargas.find(r => r.situacao === 'pendente'), SIT = { pendente: 'Em conferência', confirmada: 'Confirmada', recusada: 'Pix não localizado' };
  $('fRec').hidden = !!p || !d.pix.chave; $('recFora').hidden = !!p || !!d.pix.chave; $('recPend').hidden = !p;
  if (p) $('recPend').innerHTML = `<div class="espera">${ic('relogio')}<div><strong>${R$(p.valor)} em conferência</strong><p>Você avisou em ${hora(p.criado)}. O crédito entra assim que o Levaí confirmar o Pix.</p></div></div>${numero(d.pix.telefone) ? `<a class="forte cheio" target="_blank" rel="noopener" href="${esc(zap(d.pix.telefone, `Olá! Aqui é ${d.eu.nome}. Fiz uma recarga de ${R$(p.valor)} no Levaí. Segue o comprovante.`))}">${ic('conversa')}Enviar comprovante</a>` : ''}<button type="button" class="link" id="recCancelar">Cancelar este aviso</button>`;
  $('recDest').textContent = fonte.demo ? 'Demonstração: não faça nenhum pagamento.' : `Recebedor: ${d.pix.nome}. Chave: ${d.pix.chave}`;
  $('recLista').innerHTML = d.recargas.map(r => `<p class="rec r-${r.situacao}"><span>${hora(r.criado)}<small>${SIT[r.situacao]}</small></span><b>${R$(r.valor)}</b></p>`).join('') || 'Nenhuma recarga ainda.';
  notaRecarga();
}
function abrirRecarga() { for (const x of document.querySelectorAll('dialog[open]')) x.close(); telaRecarga(); $('shRecarga').showModal(); }
document.addEventListener('click', e => { if (e.target.closest('[data-recarga]')) abrirRecarga(); });
$('recValor').oninput = notaRecarga;
$('shRecarga').addEventListener('click', async e => {
  const v = e.target.closest('[data-valor]');
  if (v) { $('recValor').value = (v.dataset.valor / 100).toFixed(2).replace('.', ','); return notaRecarga(); }
  if (e.target.closest('#recCancelar')) { try { await agir('cancelar_recarga', undefined, 'Aviso cancelado'); } catch (x) { toast(x.message); } }
});
$('recCopiar').onclick = async () => {
  let c; try { c = codigoPix(d.pix, valorRecarga()); } catch (x) { return toast(x.message); }
  if (fonte.demo) return toast('Na demonstração, o código Pix não é copiado.');
  try { await navigator.clipboard.writeText(c); toast('Código copiado. Cole no aplicativo do seu banco'); } catch { toast('Não consegui copiar. Use a chave: ' + d.pix.chave); }
};
$('fRec').onsubmit = async e => {
  e.preventDefault(); const b = e.submitter; if (b) b.disabled = true;
  try { await agir('pedir_recarga', { p_valor: valorRecarga() }, 'Aviso enviado. O crédito entra após a conferência'); $('shRecarga').scrollTop = 0; } catch (x) { toast(x.message); } finally { if (b) b.disabled = false; }
};
const erroChamada = x => { if (/em taxas em aberto/.test(x.message)) abrirRecarga(); toast(x.message); };
let caixa, editando = null;
function categorias(atual) { const l = CATS[$('lTipo').value]; $('lCat').innerHTML = opcoes(l.map(x => [x, x]), atual || l[0]); }
function limparLanc() { editando = null; const t = $('lTipo').value; $('fLanc').reset(); $('lTipo').value = t; categorias(); $('lSalvar').textContent = 'Lançar'; $('tLanc').textContent = 'Novo lançamento'; }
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
  $('fNumeros').innerHTML = [[entrou < saiu ? 'Faltou' : 'Sobrou', Math.abs(entrou - saiu)], ['Entrou', entrou], ['Saiu', saiu]].map(([t, v]) => `<div><dt>${t}</dt><dd>${R$(v)}</dd></div>`).join('');
  const soma = {};
  for (const l of caixa.lancamentos) { const k = l.tipo + l.categoria; (soma[k] ||= { ...l, valor: 0 }).valor += l.valor; }
  const linhas = [...Object.values(soma), { tipo: 'saida', categoria: 'Fretes pagos (automático)', valor: caixa.fretes }, { tipo: 'saida', categoria: 'Taxas do site (automático)', valor: caixa.taxas }].filter(x => x.valor).sort((a, b) => a.tipo.localeCompare(b.tipo) || b.valor - a.valor);
  $('fCats').innerHTML = linhas.map(x => `<tr><td>${esc(x.categoria)}</td><td>${sinal(x.tipo, x.valor)}</td></tr>`).join('') || '<tr><td colspan="2">Nada lançado neste mês.</td></tr>';
  $('fLista').innerHTML = caixa.lancamentos.map(l => `<div class="lanc"><div><strong>${esc(l.categoria)}</strong><small>${dataBr(l.dia)}${l.descricao ? `. ${esc(l.descricao)}` : ''}</small></div><b>${sinal(l.tipo, l.valor)}</b><div><button class="link" data-lanc="editar" data-id="${esc(l.id)}">Editar</button><button class="link" data-lanc="excluir" data-id="${esc(l.id)}">Excluir</button></div></div>`).join('') || vazio('Lance a primeira entrada ou saída.');
  $('fCopiar').hidden = !linhas.length;
}
$('mes').onchange = () => abrirMes();
$('lTipo').onchange = () => categorias();
$('lNovo').onclick = () => { limparLanc(); $('shLanc').showModal(); };
for (const b of document.querySelectorAll('[data-caixa]')) b.onclick = () => { for (const x of document.querySelectorAll('[data-caixa]')) x.setAttribute('aria-pressed', x === b); $('cxCats').hidden = b.dataset.caixa !== 'cats'; $('cxLancs').hidden = b.dataset.caixa === 'cats'; };
categorias();
$('fLanc').onsubmit = async e => {
  e.preventDefault(); $('lSalvar').disabled = true;
  try {
    const dia = $('lDia').value || null;
    await fonte.acao('salvar_lancamento', { p_id: editando, p_tipo: $('lTipo').value, p_categoria: $('lCat').value, p_descricao: $('lDesc').value.trim(), p_valor: exigir(centavos($('lValor').value), 'Digite o valor como 120,00.'), p_dia: dia });
    toast(editando ? 'Lançamento alterado' : 'Lançamento salvo'); limparLanc(); $('shLanc').close();
    $('mes').value = (dia || new Date().toLocaleDateString('sv')).slice(0, 7); await abrirMes();
  } catch (x) { toast(x.message); } finally { $('lSalvar').disabled = false; }
};
$('fLista').onclick = e => {
  const b = e.target.closest('[data-lanc]'); if (!b) return;
  const l = caixa.lancamentos.find(l => l.id === b.dataset.id);
  if (b.dataset.lanc === 'excluir') return abrir({ titulo: 'Excluir lançamento?', texto: `${l.categoria}, ${R$(l.valor)}, ${dataBr(l.dia)}.`, sim: 'Excluir', fazer: async () => { await fonte.acao('excluir_lancamento', { p_id: l.id }); if (editando === l.id) limparLanc(); await abrirMes(); toast('Lançamento excluído'); } });
  editando = l.id; $('lTipo').value = l.tipo; categorias(l.categoria); $('lValor').value = (l.valor / 100).toFixed(2).replace('.', ','); $('lDesc').value = l.descricao; $('lDia').value = l.dia;
  $('lSalvar').textContent = 'Salvar alteração'; $('tLanc').textContent = 'Editar lançamento'; $('shLanc').showModal();
};
$('fCopiar').onclick = async () => {
  // Texto que começa com = + - @ viraria fórmula na planilha.
  const txt = x => String(x).replace(/[\t\n\r]/g, ' ').replace(/^[=+\-@]/, "'$&"), num = v => (v / 100).toFixed(2).replace('.', ',');
  const l = [['Data', 'Tipo', 'Categoria', 'Descrição', 'Valor'], ...caixa.lancamentos.map(x => [dataBr(x.dia), x.tipo === 'entrada' ? 'Entrada' : 'Saída', txt(x.categoria), txt(x.descricao), num(x.tipo === 'entrada' ? x.valor : -x.valor)]), ['', 'Saída', 'Fretes pagos', '', num(-caixa.fretes)], ['', 'Saída', 'Taxas do site', '', num(-caixa.taxas)]];
  try { await navigator.clipboard.writeText(l.map(x => x.join('\t')).join('\n')); toast('Copiado. Cole na sua planilha'); } catch { toast('O navegador bloqueou a cópia.'); }
};

$('periodo').onchange = $('busca').oninput = () => painelEmpresa();
document.querySelector('[data-tela=pedidos]').addEventListener('click', e => {
  const b = e.target.closest('[data-filtro]'); if (!b) return;
  const k = b.dataset.filtro; filtro = filtro === k ? '' : k; painelEmpresa();
  document.querySelector(`[data-filtro="${k}"]`).focus({ preventScroll: true });
});
$('pLista').addEventListener('toggle', e => { const id = e.target.dataset?.pedido; if (id) abertos[e.target.open ? 'add' : 'delete'](id); }, true);
// ---------- Menu ----------
const MENU = {
  restaurante: [['inicio', 'casa', 'Início'], ['pedidos', 'lista', 'Pedidos'], ['chamar', 'moto', 'Chamar'], ['motoboys', 'gente', 'Motoboys'], ['caixa', 'carteira', 'Caixa']],
  entregador: [['corridas', 'lista', 'Corridas'], ['andamento', 'moto', 'Em andamento'], ['ganhos', 'carteira', 'Ganhos'], ['perfil', 'pessoa', 'Perfil']],
  admin: [['inicio', 'grafico', 'Início'], ['motoboys', 'moto', 'Motoboys'], ['empresas', 'loja', 'Empresas'], ['corridas', 'lista', 'Corridas']],
};
const onde = { restaurante: 'inicio', entregador: 'corridas', admin: 'inicio' };
let menuDe = '';
function desenharMenu() {
  const t = d.eu.tipo;
  if (menuDe !== t) { menuDe = t; $('menu').className = 'm' + MENU[t].length; $('menu').innerHTML = MENU[t].map(([k, i, n]) => `<button data-ir="${k}"${k === 'chamar' ? ' class="chamar"' : ''}><span>${ic(i)}</span>${n}<em hidden></em></button>`).join(''); }
  const conta = t === 'restaurante' ? { pedidos: d.resumo.tudo.pagar } : t === 'entregador' ? { corridas: d.corridas.filter(c => c.status === 'aberta').length, andamento: d.corridas.filter(c => c.minha && ['aceita', 'coletada'].includes(c.status)).length } : { empresas: d.recargas.length };
  for (const b of $('menu').children) {
    const k = b.dataset.ir, n = conta[k]; if (k === onde[t]) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    b.lastElementChild.hidden = !n; b.lastElementChild.textContent = n || '';
  }
  for (const v of $(t).querySelectorAll('[data-tela]')) v.hidden = v.dataset.tela !== onde[t];
}
function ir(k) {
  if (k === 'chamar') return $('shChamar').showModal();
  onde[d.eu.tipo] = k; desenharMenu(); scrollTo(0, 0);
  if (k === 'caixa') abrirMes();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ir],[data-foco],[data-ajuda],[data-fechar]');
  for (const m of document.querySelectorAll('.mais[open]')) if (!m.contains(e.target) || e.target.closest('.mais button')) m.open = false;
  if (e.target.matches('dialog.folha') && e.target.id !== 'dlg') { // toque fora do painel fecha
    const q = e.target.getBoundingClientRect();
    if (e.clientY < q.top || e.clientY > q.bottom || e.clientX < q.left || e.clientX > q.right) e.target.close();
    return;
  }
  if (!b) return;
  if (b.dataset.ir) ir(b.dataset.ir);
  else if (b.dataset.foco) { foco = b.dataset.foco; modoCorrida(); }
  else if (b.dataset.ajuda) abrir({ ...AJUDA[b.dataset.ajuda](), sim: 'Entendi', fazer: () => {} });
  else b.closest('dialog').close();
});
const AJUDA = {
  caixa: () => ({ titulo: 'Caixa grátis para sempre', texto: 'Você pode controlar as entradas e saídas da sua empresa sem pagar nada, mesmo sem chamar motoboy. Os fretes que você pagar entram sozinhos. Só a sua empresa vê estes valores no site.' }),
  credito: () => ({ titulo: 'Crédito para taxas', texto: `Serve só para a taxa de ${R$(d.comissao)} por corrida, descontada no aceite.${d.eu.gratis ? ` Você tem ${d.eu.gratis} corridas grátis, que são usadas antes do crédito.` : ''} Sem crédito, as taxas ficam em aberto até R$ 2,00. O frete nunca passa pelo site. Para pôr crédito, toque em Recarregar.` }),
  rapido: () => ({ titulo: 'Chamada em um toque', texto: 'O motoboy vai ao seu endereço cadastrado e tem 15 minutos para buscar. Destino e frete você informa na retirada. Se ele atrasar, você chama outro sem nova taxa.' }),
  favoritos: () => ({ titulo: 'Como funcionam os favoritos', texto: 'Eles veem suas corridas primeiro. Se nenhum aceitar em 1 minuto, a corrida abre para os demais. O motoboy precisa ter cadastro no Levaí. Você também pode favoritar pelo menu de três pontos do pedido.' }),
};

const telas = {
  restaurante() {
    const livre = d.eu.saldo - d.reservado;
    $('rSaldo').textContent = R$(Math.abs(livre));
    $('rSaldoTxt').textContent = livre < 0 ? 'Taxas a acertar' : 'Crédito para taxas'; $('rCobre').textContent = d.recargas.some(r => r.situacao === 'pendente') ? 'Recarga em conferência' : livre > 0 ? cobre(livre) : ''; if ($('shRecarga').open) telaRecarga(); $('rNome').textContent = d.eu.nome;
    const q = (k, v, t, f) => `<button data-quadro="${f}"><b>${v}</b><span>${t}</span></button>`;
    $('rQuadros').innerHTML = q('mes', R$(d.mes.fretes), `em fretes pagos neste mês, ${d.mes.n} ${d.mes.n === 1 ? 'entrega' : 'entregas'}`, '') + q('pagar', d.resumo.tudo.pagar, 'fretes a pagar', 'pagar') + q('avaliar', d.resumo.tudo.avaliar, 'entregas para avaliar', 'avaliar');
    $('rPioneira').hidden = !d.eu.gratis; $('rPioneira').innerHTML = `<b>${d.eu.gratis}</b><span><strong>${d.eu.gratis === 1 ? 'corrida grátis' : 'corridas grátis'}</strong><small>Benefício de empresa pioneira. O frete do motoboy continua normal.</small></span>`;
    if (!$('municipio').value && !$('uf').value) porLugar($('uf'), d.eu.uf, d.eu.municipio);
    notaForma();
    // Quem está vindo buscar aparece primeiro.
    const vez = { aceita: 0, aberta: 1, coletada: 2 };
    lista('rAtivas', d.corridas.filter(c => ATIVAS.includes(c.status)).sort((a, b) => vez[a.status] - vez[b.status] || antiga(a, b)), 'empresa', 'Nenhum motoboy a caminho agora.');
    painelEmpresa();
    $('bloqBox').hidden = !d.bloqueados.length;
    $('lBloq').innerHTML = d.bloqueados.map(f => `<article><div class="quem">${avatar(f.nome)}<div><strong>${esc(f.nome)}</strong><small>${media(f)}</small></div></div><button data-acao="bloquear_motoboy" data-id="${esc(f.id)}" data-nome="${esc(f.nome)}" data-sim="">Desbloquear</button></article>`).join('');
    $('boxFav').hidden = !d.favoritos.some(f => f.aprovado);
    $('lFav').innerHTML = d.favoritos.map(f => `<article><div class="quem">${avatar(f.nome)}<div><strong>${esc(f.nome)}</strong><small>${media(f)}</small></div>${menuMais(`<button data-acao="favoritar" data-id="${esc(f.id)}" data-fav="">Remover dos favoritos</button>`)}</div>${f.aprovado ? '' : '<p class="alerta">Cadastro bloqueado, não recebe corridas</p>'}${atalhos(atalho(zap(f.telefone, `Olá, ${f.nome}! Aqui é ${d.eu.nome}, pelo Levaí.`), 'conversa', 'WhatsApp'), atalho(fone(f.telefone), 'fone', 'Ligar'))}</article>`).join('') || vazio('Nenhum favorito ainda.');
  },
  entregador() {
    $('eHoje').textContent = R$(d.ganho_hoje);
    const e = d.eu, pontos = contagem(d.motivos);
    $('eNumeros').innerHTML = [['Hoje', R$(d.ganho_hoje)], ['A receber', R$(d.a_receber)], ['Entregas feitas', d.feitas]].map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
    $('ePerfil').innerHTML = `<div class="rosto">${avatar(e.nome)}<h1>${esc(e.nome)}</h1><p>${media(e)}</p></div>${pontos ? `<p class="aviso">Pontos a melhorar, segundo as empresas: ${esc(pontos)}.</p>` : ''}
      <dl class="cartao ficha">${[['WhatsApp', e.telefone], ['Chave Pix', e.pix], ['Município', e.municipio && `${e.municipio}/${e.uf}`], ['Avisos de corrida', e.avisos ? 'Ligados' : 'Desligados']].map(([t, v]) => `<div><dt>${t}</dt><dd>${esc(v) || 'Não informado'}</dd></div>`).join('')}</dl><button class="forte cheio" data-dados>Editar meus dados</button>`;
    $('eAviso').hidden = d.eu.aprovado;
    const abertas = d.corridas.filter(c => c.status === 'aberta').sort(antiga), hoje = diaDe(Date.now());
    // Abertas por ordem de publicação; as já aceitas por outros vão para o fim, por ordem de aceite.
    const ocupadas = d.corridas.filter(c => c.status !== 'aberta' && !c.minha).sort((a, b) => new Date(a.aceita_em) - new Date(b.aceita_em));
    lista('eAbertas', [...abertas, ...ocupadas], 'aberta', 'Nenhuma corrida hoje. A lista atualiza sozinha.');
    modoCorrida();
    lista('eFim', d.corridas.filter(c => c.minha && c.status === 'entregue' && (falta(c) || diaDe(c.entregue) === hoje)), 'ganho', 'Suas entregas de hoje aparecem aqui.');
  },
  admin() {
    $('btnComissao').textContent = `Taxa: ${R$(d.comissao)}`;
    $('btnLimite').textContent = `Limite: ${d.limite} por motoboy`;
    $('btnPix').textContent = d.pix.chave ? `Pix das recargas: ${d.pix.chave}` : 'Cadastrar Pix das recargas'; $('btnPix').classList.toggle('forte', !d.pix.chave);
    $('aRecBox').hidden = !d.recargas.length;
    $('aRec').innerHTML = d.recargas.map(r => `<article><div class="quem">${avatar(r.empresa)}<div><strong>${esc(r.empresa)}</strong><small>Avisou em ${hora(r.criado)}</small></div><b class="preco">${R$(r.valor)}</b></div>${bt('rec_sim', r.id, 'Confirmar recarga', 1)}<div class="dois">${bt('rec_nao', r.id, 'Não recebi')}${zap(r.telefone) ? `<a class="botao" target="_blank" rel="noopener" href="${esc(zap(r.telefone, `Olá, ${r.empresa}! Aqui é do Levaí, sobre a sua recarga de ${R$(r.valor)}.`))}">WhatsApp</a>` : ''}</div></article>`).join('');
    $('aVagas').textContent = d.vagas ? `Vagas de empresa pioneira: restam ${d.vagas}.` : 'As vagas de empresa pioneira acabaram.';
    $('aNumeros').innerHTML = [['Comissão neste mês', R$(d.com_mes)], ['Hoje', R$(d.com_hoje)], ['Desde o início', R$(d.com_total)]].map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
    const maior = Math.max(1, ...d.dias.map(x => x.valor));
    $('aDias').innerHTML = d.dias.map(x => `<div class="dia"><span>${new Date(x.dia + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit' })}</span><i><u style="width:${x.valor / maior * 100}%"></u></i><span>${x.n} ${x.n === 1 ? 'entrega' : 'entregas'}</span><b>${R$(x.valor)}</b></div>`).join('');
    const ent = d.perfis.filter(p => p.tipo === 'entregador').sort((a, b) => a.aprovado - b.aprovado), res = d.perfis.filter(p => p.tipo === 'restaurante');
    $('aEnt').innerHTML = ent.map(p => `<article><div class="quem">${avatar(p.nome)}<div><strong>${esc(p.nome)}</strong><small>${media(p)}, ${p.feitas} entregas</small></div>${p.aprovado ? menuMais(`<button class="perigo" data-acao="bloquear" data-id="${esc(p.id)}">Bloquear motoboy</button>`) : ''}</div>
      <p class="nota">${p.municipio ? `${esc(p.municipio)}/${esc(p.uf)}${p.avisos ? '' : ', avisos desligados'}` : 'Sem município, não recebe avisos'}. ${esc(p.telefone)}</p>${contagem(p.motivos) ? `<p class="nota">Reclamações: ${esc(contagem(p.motivos))}</p>` : ''}${p.bloqueios ? `<p class="alerta">Bloqueado por ${p.bloqueios} ${p.bloqueios === 1 ? 'empresa' : 'empresas'}</p>` : ''}
      ${p.aprovado ? '' : bt('liberar', p.id, 'Desbloquear motoboy', 1)}${atalhos(atalho(zap(p.telefone, `Olá, ${p.nome}! Aqui é do Levaí.`), 'conversa', 'WhatsApp'), atalho(fone(p.telefone), 'fone', 'Ligar'))}</article>`).join('') || vazio('Nenhum motoboy cadastrado.');
    $('aRest').innerHTML = res.map(p => `<article><div class="quem">${avatar(p.nome)}<div><strong>${esc(p.nome)}</strong><small>${p.feitas} entregas</small>${p.pioneira ? `<small>Pioneira, restam ${p.gratis} grátis</small>` : ''}</div><p class="tempoBusca"><b>${R$(p.saldo)}</b><small>${p.saldo < 0 ? 'a acertar' : 'de crédito'}</small></p>${menuMais(`<button data-acao="pioneira" data-id="${esc(p.id)}">${p.pioneira ? 'Retirar vaga de pioneira' : 'Dar vaga de pioneira'}</button>`)}</div>${bt('credito', p.id, 'Adicionar crédito', 1)}${atalhos(atalho(zap(p.telefone, `Olá, ${p.nome}! Aqui é do Levaí.`), 'conversa', 'WhatsApp'), atalho(fone(p.telefone), 'fone', 'Ligar'))}</article>`).join('') || vazio('Nenhuma empresa cadastrada.');
    lista('aCorridas', d.corridas.slice(0, 15), 'admin', 'Nenhuma corrida ainda.');
  },
};

let publico = true; // capa e cadastro: a atualização automática fica parada
function mostrar(tela) {
  publico = ['capa', 'login'].includes(tela); $('btnEntrar').hidden = tela !== 'capa';
  for (const s of document.querySelectorAll('main>section')) s.hidden = s.id !== tela; $('conta').hidden = $('menu').hidden = publico; $('btnAvisos').hidden = tela === 'admin'; $('btnDados').hidden = tela === 'entregador'; document.body.classList.toggle('comMenu', !publico); }
function erroGeral(t) { $('erroGeral').textContent = t || ''; $('erroGeral').hidden = !t; }

const vistos = {};
// Corrida cancelada depois do aceite: o aviso cobre a tela do motoboy e só sai quando ele toca em Entendi,
// mesmo que a página tenha ficado fechada na hora do cancelamento.
let cientes = []; try { cientes = JSON.parse(localStorage.getItem('levai-cancelamentos')) || []; } catch { /* sem armazenamento */ }
let avisadas = '';
function avisarCancelamento() {
  const l = d.eu.tipo !== 'entregador' ? [] : d.corridas.filter(c => c.minha && c.status === 'cancelada' && !cientes.includes(c.id) && Date.now() - new Date(c.aceita_em) < 12 * 36e5);
  const ids = l.map(c => c.id).join(); if (ids === avisadas) return;
  const antes = avisadas.split(','), nova = l.some(c => !antes.includes(c.id)); avisadas = ids;
  if (!l.length) { $('shCancelada').close(); return; }
  $('tCanc').textContent = l.length > 1 ? `${l.length} corridas canceladas` : 'Corrida cancelada';
  $('cancLista').innerHTML = l.map(c => `<article><p><b>Corrida ${c.codigo}, ${esc(c.restaurante.nome)}</b></p><p>${c.coletada_em ? 'Não faça a entrega. Combine a devolução do pedido com a empresa.' : 'Não vá até a loja buscar o pedido.'}</p>${atalhos(atalho(zap(c.restaurante.telefone, `Olá! Aqui é ${d.eu.nome}, sobre a corrida ${c.codigo} do Levaí, que foi cancelada.`), 'conversa', 'WhatsApp'), atalho(fone(c.restaurante.telefone), 'fone', 'Ligar'))}</article>`).join('');
  if (!$('shCancelada').open) $('shCancelada').showModal();
  if (nova) { navigator.vibrate?.([400, 150, 400, 150, 400]); tocar(); }
}
$('shCancelada').addEventListener('cancel', e => e.preventDefault());
$('shCancelada').addEventListener('close', () => { if (d && !publico) guiar(); });
$('cancOk').onclick = () => {
  cientes = [...cientes, ...avisadas.split(',')].slice(-100);
  try { localStorage.setItem('levai-cancelamentos', JSON.stringify(cientes)); } catch { /* vale só nesta visita */ }
  avisarCancelamento();
};
async function atualizar() {
  const minha = ++vez;
  try {
    const novo = await fonte.painel();
    if (minha !== vez) return;
    erroGeral('');
    const txt = JSON.stringify(novo);
    if (txt === ultimo) return;
    // Guarda por conta: na demonstração, a empresa vê ao voltar o que o motoboy fez.
    const antes = vistos[novo.eu.id]; vistos[novo.eu.id] = new Map([...novo.corridas.map(c => [c.id, c.status]), ...(novo.recargas || []).map(r => ['rec' + r.id, r.situacao])]);
    ultimo = txt; d = novo;
    mostrar(d.eu.tipo); telas[d.eu.tipo](); desenharMenu(); avisarCancelamento(); guiar();
    if (d.eu.tipo === 'entregador') {
      const n = d.corridas.filter(c => c.status === 'aberta').length;
      document.title = (n ? `(${n}) ` : '') + 'Levaí entregas';
      if (antes && d.corridas.some(c => c.status === 'aberta' && !antes.has(c.id))) { toast('Nova corrida disponível'); navigator.vibrate?.(200); tocar(); }
    } else document.title = 'Levaí entregas';
    if (d.eu.tipo === 'restaurante' && antes) for (const r of d.recargas) if (antes.get('rec' + r.id) === 'pendente' && r.situacao !== 'pendente') toast(r.situacao === 'confirmada' ? `Recarga de ${R$(r.valor)} confirmada` : `O Pix de ${R$(r.valor)} não foi localizado. Fale com o Levaí`);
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
const mostrarSom = () => { const t = som ? 'Desligar som e avisos' : 'Ligar som e avisos'; $('btnAvisos').setAttribute('aria-pressed', som); $('btnAvisos').setAttribute('aria-label', t); $('btnAvisos').title = t; };
const LIGADAS = 'Som e notificações ligados';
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
  return LIGADAS;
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
    if (ligar) { preparar(); await audio?.resume(); tocar(); const r = await inscrever(); if (noIphone && !instalado && !fonte.demo) guiaInstalar(); else if (!fonte.demo && permissao() === 'denied') guiaNegado(); else toast(r); } else { await desinscrever(); toast('Som e avisos desligados'); }
  } catch (x) { toast((ligar ? 'Som ligado, mas a notificação falhou: ' : 'Não consegui desligar: ') + x.message); } finally { $('btnAvisos').disabled = false; }
};
mostrarSom();

// ---------- Primeiro acesso em cada aparelho ----------
// iPhone: só entrega notificação ao site instalado na Tela de Início. No navegador, mostra como instalar; pelo ícone, liga os avisos.
// Android: oferece instalar, com um toque quando o navegador permite, e liga os avisos mesmo sem instalar.
// Computador: só liga os avisos.
const noIphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const noAndroid = /Android/.test(navigator.userAgent), aparelho = noIphone ? 'iPhone' : noAndroid ? 'celular' : 'computador';
const instalado = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const permissao = () => 'Notification' in window && 'PushManager' in window ? Notification.permission : 'sem';
let fazerGuia, instalador;
addEventListener('beforeinstallprompt', e => { if (!noAndroid) return; e.preventDefault(); instalador = e; if ($('shGuia').open && $('shGuia').dataset.passo === 'instalar') guiaInstalar(); });
function abrirGuia(titulo, html, botao, fazer, passo = '') {
  $('shGuia').dataset.passo = passo;
  $('tGuia').textContent = titulo; $('guiaTxt').innerHTML = html; $('guiaOk').textContent = botao; fazerGuia = fazer;
  if (!$('shGuia').open) $('shGuia').showModal();
}
$('guiaOk').onclick = () => fazerGuia ? fazerGuia() : $('shGuia').close();
const passos = l => `<ol class="roteiro">${l.map(([i, t]) => `<li><p>${t}</p>${i ? ic(i) : ''}</li>`).join('')}</ol>`;
const guiaIphone = () => abrirGuia('Instale o Levaí no seu iPhone', `<p>Sem instalar, o iPhone não avisa com a tela bloqueada. Leva menos de 1 minuto.</p>${passos([
  ['partilhar', 'Toque em <b>Compartilhar</b>, na barra do navegador. Se não achar, toque antes nos <b>três pontos</b>.'],
  ['somar', 'Role a lista, toque em <b>Adicionar à Tela de Início</b> e depois em <b>Adicionar</b>.'],
  ['casa', 'Abra o Levaí pelo <b>ícone novo</b> e entre com o mesmo e-mail e senha.'],
  ['sino', 'Toque em <b>Ligar avisos</b> e em <b>Permitir</b>.']])}<p class="nota">Não aparece Adicionar à Tela de Início? Abra este endereço no Safari: <b>${esc(location.host)}</b></p>`, 'Entendi');
// Instalar é opcional no Android: depois do guia, vem o convite para ligar os avisos.
const seguirAvisos = () => { if (d.eu.tipo !== 'admin' && permissao() === 'default') guiaAvisos(); else $('shGuia').close(); };
const guiaAndroid = () => instalador
  ? abrirGuia('Instale o Levaí no seu celular', `<div class="quem"><span class="avatar" aria-hidden="true">${ic('casa')}</span><p>O Levaí vira um aplicativo na sua tela inicial, sem passar pela loja.</p></div>`, 'Instalar agora', async () => {
    const i = instalador; instalador = null; i.prompt(); await i.userChoice; seguirAvisos();
  }, 'instalar')
  : abrirGuia('Instale o Levaí no seu celular', `${passos([
    ['pontos', 'No Chrome, toque nos <b>três pontos</b>, no canto de cima.'],
    ['somar', 'Toque em <b>Adicionar à tela inicial</b> ou em <b>Instalar app</b> e confirme.'],
    ['casa', 'Abra o Levaí pelo <b>ícone novo</b> e entre na sua conta.']])}<p class="nota">Abriu pelo Instagram ou Facebook? Abra este endereço no Chrome: <b>${esc(location.host)}</b></p>`, 'Continuar', seguirAvisos, 'instalar');
const guiaInstalar = () => noIphone ? guiaIphone() : guiaAndroid();
const guiaNegado = () => abrirGuia(`Libere os avisos no ${aparelho}`, passos(noAndroid ? [
  ['', instalado ? 'Segure o dedo no <b>ícone do Levaí</b> e toque em <b>Informações do app</b>.' : 'Toque no <b>ícone à esquerda do endereço</b> do site e em <b>Permissões</b>.'],
  ['', 'Toque em <b>Notificações</b> e ligue a permissão.'], ['', 'Volte para cá e toque no <b>sino</b>, no topo da tela.']] : !noIphone ? [
  ['', 'Clique no <b>ícone à esquerda do endereço</b> do site. No Safari do Mac, abra <b>Ajustes</b> e <b>Sites</b>.'],
  ['', 'Procure <b>Notificações</b> e escolha <b>Permitir</b>.'], ['', 'Recarregue a página e clique no <b>sino</b>, no topo.']] : [['', 'Abra os <b>Ajustes</b> do iPhone.'], ['', 'Toque em <b>Notificações</b> e depois em <b>Levaí</b>.'], ['', 'Ligue <b>Permitir Notificações</b> e volte para cá.'], ['', 'Toque no <b>sino</b>, no topo da tela.']]), 'Entendi');
const fechada = noIphone || noAndroid ? 'mesmo com a tela bloqueada' : 'mesmo com a página fechada';
const guiaAvisos = () => abrirGuia(noIphone || noAndroid ? 'Ligue os avisos' : 'Ligue os avisos neste computador', `<div class="quem"><span class="avatar" aria-hidden="true">${ic('sino')}</span><p>${d.eu.tipo === 'entregador' ? `Receba as corridas novas ${fechada}.` : `Saiba quando o motoboy aceitar e entregar, ${fechada}.`}</p></div><p class="nota">${noIphone || noAndroid ? `O ${aparelho} vai perguntar. Toque em Permitir.` : 'O navegador vai perguntar, perto do endereço do site. Clique em Permitir. Deixe o navegador em execução para receber.'}</p>`, 'Ligar avisos', async () => {
  $('guiaOk').disabled = true;
  try {
    gravarSom(true); preparar(); const r = await inscrever();
    if (permissao() === 'denied') return guiaNegado();
    $('shGuia').close(); toast(r);
  } catch (x) { $('shGuia').close(); toast('Não consegui ligar os avisos: ' + x.message); } finally { $('guiaOk').disabled = false; }
});
let guiado = '';
function guiar() {
  if (fonte.demo || guiado === d.eu.id || document.querySelector('dialog[open]')) return; guiado = d.eu.id;
  const p = permissao(), dono = d.eu.tipo === 'admin';
  const instalar = (noIphone || noAndroid) && !instalado, chave = `levai-guia-${instalar ? 'instalar' : 'avisos'}`;
  // Ao entrar de novo na conta, o aparelho volta a receber sem precisar tocar no sino.
  if (p === 'granted') { if (som && !dono) inscrever().catch(() => {}); if (!instalar || noAndroid) return; }
  if (!instalar && (dono || p === 'sem')) return;
  // Uma vez por dia, até a pessoa instalar ou ligar os avisos.
  try { const hoje = new Date().toLocaleDateString('sv'); if (localStorage.getItem(chave) === hoje) return; localStorage.setItem(chave, hoje); } catch { /* mostra sempre */ }
  if (instalar) guiaInstalar(); else if (p === 'denied') guiaNegado(); else guiaAvisos();
}
// O dono testa no próprio aparelho: inscreve, pede o aviso ao banco e tem 10 segundos para bloquear a tela.
$('btnTeste').onclick = async () => {
  $('btnTeste').disabled = true;
  try {
    if (noIphone && !instalado && !fonte.demo) return guiaInstalar();
    const r = await inscrever(); if (r !== LIGADAS) return toast(r.replace('Som ligado. ', ''));
    await fonte.acao('testar_aviso', {}); toast('Bloqueie a tela agora. O aviso chega em cerca de 10 segundos.');
  } catch (x) { toast('O teste falhou: ' + x.message); } finally { $('btnTeste').disabled = false; }
};

async function agir(nome, args, ok) { const r = await fonte.acao(nome, args); await atualizar(); toast(typeof ok === 'function' ? ok(r) : ok); }

// Janela única para confirmar ações e preencher campos.
function abrir({ titulo, texto = '', campos = [], sim, fazer }) {
  $('dTit').textContent = titulo; $('dTxt').textContent = texto; $('dErro').textContent = ''; $('dSim').textContent = sim;
  $('dCampos').innerHTML = campos.map(c => `<label for="d_${c.id}">${c.nome}</label>` + (c.opcoes ? `<select id="d_${c.id}"${c.mun ? ` data-mun="${c.mun}"` : ''}>${opcoes(c.opcoes, c.valor)}</select>` : `<input id="d_${c.id}" value="${esc(c.valor)}" maxlength="200"${c.num ? ' inputmode="decimal"' : ''}>`)).join('');
  confirmar = () => fazer(Object.fromEntries(campos.map(c => [c.id, $('d_' + c.id).value.trim()])));
  $('dNao').hidden = sim === 'Entendi'; $('dlg').showModal();
}
$('dNao').onclick = () => $('dlg').close();
$('fDlg').onsubmit = async e => {
  e.preventDefault(); $('dSim').disabled = true; $('dErro').textContent = '';
  try { await confirmar(); $('dlg').close(); } catch (x) { $('dErro').textContent = x.message; } finally { $('dSim').disabled = false; }
};
const exigir = (v, m) => { if (Number.isNaN(v)) throw new Error(m); return v; };

const OK = { aceitar_corrida: 'Corrida aceita', coletar_corrida: 'Coleta registrada', marcar_pago: 'Pagamento registrado', trocar_entregador: 'Corrida de volta para a lista', abrir_corrida: 'Corrida aberta para todos' };
document.querySelector('main').addEventListener('click', async e => {
  if (e.target.closest('[data-dados]')) return $('btnDados').click();
  const q = e.target.closest('[data-quadro]');
  if (q) { filtro = q.dataset.quadro; $('periodo').value = filtro ? 'tudo' : 'd30'; painelEmpresa(); return ir('pedidos'); }
  const b = e.target.closest('[data-acao]'); if (!b) return;
  const { acao, id } = b.dataset, c = d.corridas.find(c => c.id === id), p = d.perfis?.find(p => p.id === id);
  const confirma = (titulo, texto, sim, ok) => abrir({ titulo, texto, sim, fazer: () => agir(acao, { p_id: id }, ok) });
  if (acao === 'ver_cliente') { try { await verCliente(c); } catch (x) { toast(x.message); } return; }
  if (acao === 'pioneira') return abrir({ titulo: p.pioneira ? `Retirar a vaga de ${p.nome}?` : `Dar vaga de pioneira a ${p.nome}?`, texto: p.pioneira ? `Ela perde as ${p.gratis} corridas grátis que restam, e a vaga fica livre para outra empresa.` : 'Ela ganha 50 corridas sem taxa.', sim: p.pioneira ? 'Retirar' : 'Dar vaga', fazer: () => agir('adm_pioneira', { p_id: id, p_pioneira: !p.pioneira }, p.pioneira ? 'Vaga retirada' : 'Empresa pioneira adicionada') });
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
  if (acao === 'trocar_entregador') return confirma('Chamar outro motoboy?', `${c.entregador.nome} passou dos 15 minutos. A corrida volta para a lista sem nova taxa, e ele não a vê mais.`, 'Chamar outro', OK[acao]);
  if (acao === 'marcar_pago' && !c.valor) return abrir({ titulo: 'Quanto você pagou?', texto: `Frete pago direto a ${c.entregador.nome}.`, campos: [{ id: 'valor', nome: 'Valor em reais', valor: '', num: 1 }], sim: 'Registrar', fazer: v => agir(acao, { p_id: id, p_valor: exigir(centavos(v.valor), 'Digite o valor como 8,00.') }, OK[acao]) });
  if (acao === 'copiar') { try { await navigator.clipboard.writeText(c.entregador.pix); toast('Chave Pix copiada'); } catch { toast('Copie a chave: ' + c.entregador.pix); } return; }
  if (acao === 'cancelar_corrida') {
    const taxa = c.pago ? (c.gratuita ? 'O frete já foi pago, então esta corrida grátis não volta.' : c.comissao ? `O frete já foi pago, então a taxa de ${R$(c.comissao)} não volta.` : '') : c.gratuita ? 'A corrida grátis volta para você.' : c.taxa_paga && c.comissao ? `A taxa de ${R$(c.comissao)} volta para o seu crédito.` : 'Nenhuma taxa será cobrada.';
    return confirma('Cancelar corrida?', c.entregador ? `${c.entregador.nome} não buscou o pedido em 15 minutos. ${taxa}${c.pago ? ' Combine com ele a devolução do frete.' : ' Se ainda precisa da entrega, toque em Chamar outro motoboy.'}` : taxa, 'Cancelar corrida', 'Corrida cancelada');
  }
  if (acao === 'adm_cancelar') return confirma('Cancelar corrida?', 'A taxa do app volta para o crédito da empresa. Frete já pago precisa ser acertado entre eles.', 'Cancelar corrida', 'Corrida cancelada');
  if (acao === 'desistir_corrida') return confirma('Desistir da corrida?', 'Ela volta para a lista dos outros motoboys.', 'Desistir', 'Corrida devolvida');
  if (acao === 'entregar_corrida') return confirma('Confirmar entrega?', c.forma === 'cliente' ? `Confirme só depois de receber ${R$(c.valor)} do cliente.` : c.pago ? 'A empresa já registrou o pagamento do frete.' : `A empresa verá que ainda precisa pagar ${c.valor ? R$(c.valor) : 'o frete'} direto a você.`, c.forma === 'cliente' ? 'Recebi e entreguei' : 'Confirmar', () => { festejar(); return 'Entrega concluída'; });
  if (acao === 'bloquear') return abrir({ titulo: `Bloquear ${p.nome}?`, texto: 'Não poderá aceitar novas corridas.', sim: 'Bloquear', fazer: () => agir('adm_situacao', { p_id: id, p_aprovado: false }, 'Motoboy bloqueado') });
  if (acao === 'rec_sim' || acao === 'rec_nao') {
    const r = d.recargas.find(r => String(r.id) === id), sim = acao === 'rec_sim';
    return abrir({ titulo: sim ? `Confirmar ${R$(r.valor)} de ${r.empresa}?` : 'Não recebeu este Pix?', texto: sim ? 'Veja antes no extrato do seu banco se o valor entrou. Comprovante sozinho pode ser falso.' : `${r.empresa} verá que o Pix não foi localizado, e o crédito não muda.`, sim: sim ? 'O Pix entrou, confirmar' : 'Recusar', fazer: () => agir('adm_recarga', { p_id: r.id, p_confirmar: sim }, sim ? 'Crédito liberado' : 'Recarga recusada') });
  }
  if (acao === 'credito') return abrir({ titulo: `Crédito para ${p.nome}`, texto: 'Para acerto fora do pedido de recarga. Confira o Pix antes. Use valor negativo para corrigir um lançamento.', campos: [{ id: 'valor', nome: 'Valor em reais', valor: '50,00', num: 1 }], sim: 'Adicionar', fazer: v => agir('adm_credito', { p_id: id, p_valor: exigir(centavos(v.valor), 'Digite um valor como 50,00.') }, 'Crédito lançado') });
  b.disabled = true;
  try { await (acao === 'liberar' ? agir('adm_situacao', { p_id: id, p_aprovado: true }, 'Motoboy desbloqueado') : agir(acao, { p_id: id }, OK[acao])); if (acao === 'aceitar_corrida') { foco = id; ir('andamento'); festejar(); } }
  catch (x) { await atualizar(); toast(x.message); } finally { b.disabled = false; }
});

$('btnComissao').onclick = () => abrir({ titulo: 'Taxa por corrida', texto: 'Vale para as próximas corridas. As que já foram chamadas mantêm a taxa antiga.', campos: [{ id: 'valor', nome: 'Valor em reais', valor: (d.comissao / 100).toFixed(2).replace('.', ','), num: 1 }], sim: 'Salvar', fazer: v => agir('adm_comissao', { p_valor: exigir(centavos(v.valor), 'Digite um valor como 0,50.') }, 'Taxa atualizada') });
$('btnPix').onclick = () => abrir({ titulo: 'Pix das recargas', texto: 'As empresas pagam nesta conta. Prefira uma conta de empresa (PJ).', campos: [
  { id: 'tipo', nome: 'Tipo de chave', valor: tipoPix(d.pix.chave), opcoes: [['doc', 'CPF ou CNPJ'], ['fone', 'Celular'], ['email', 'E-mail'], ['aleatoria', 'Chave aleatória']] },
  { id: 'chave', nome: 'Chave Pix', valor: d.pix.chave }, { id: 'nome', nome: 'Nome do titular da conta', valor: d.pix.nome }, { id: 'cidade', nome: 'Cidade do titular', valor: d.pix.cidade }], sim: 'Salvar',
  fazer: v => { if (!semAcento(v.nome, 25) || !semAcento(v.cidade, 15)) throw new Error('Informe o nome do titular e a cidade.'); return agir('adm_pix', { p_pix: chavePix(v.tipo, v.chave), p_nome: v.nome, p_cidade: v.cidade }, 'Pix salvo'); } });
$('btnLimite').onclick = () => abrir({ titulo: 'Entregas ao mesmo tempo', texto: 'Quantas corridas cada motoboy pode levar juntas.', campos: [{ id: 'n', nome: 'Limite', valor: String(d.limite), opcoes: ['1', '2', '3', '4', '5'].map(x => [x, x]) }], sim: 'Salvar', fazer: v => agir('adm_limite', { p_valor: +v.n }, 'Limite atualizado') });
$('btnDados').onclick = () => {
  const eu = d.eu, campos = [{ id: 'nome', nome: 'Nome', valor: eu.nome }, { id: 'telefone', nome: 'WhatsApp com DDD', valor: eu.telefone }];
  if (eu.tipo === 'restaurante') campos.push({ id: 'endereco', nome: 'Endereço de coleta', valor: eu.endereco });
  if (eu.tipo === 'entregador') campos.push({ id: 'pix', nome: 'Chave Pix para receber', valor: eu.pix }, { id: 'avisos', nome: 'Receber aviso de corrida nova no meu município', valor: eu.avisos ? 's' : 'n', opcoes: [['s', 'Sim'], ['n', 'Não']] });
  if (eu.tipo !== 'admin') campos.splice(2, 0, { id: 'uf', nome: 'Estado', valor: eu.uf, opcoes: ufs, mun: 'd_municipio' }, { id: 'municipio', nome: 'Município', valor: '', opcoes: [] });
  abrir({ titulo: { restaurante: 'Dados da empresa', entregador: 'Dados do motoboy', admin: 'Meus dados' }[eu.tipo], campos, sim: 'Salvar', fazer: v => { if (!v.nome) throw new Error('Informe o nome.'); if (eu.tipo !== 'admin' && !(v.municipio && v.uf)) throw new Error('Escolha o estado e o município.'); if (eu.tipo !== 'admin' && !numero(v.telefone)) throw new Error(TEL_RUIM); return agir('salvar_perfil', { p_nome: v.nome, p_telefone: v.telefone, p_endereco: v.endereco ?? eu.endereco, p_pix: v.pix ?? eu.pix, p_municipio: v.municipio ?? eu.municipio, p_uf: v.uf ?? eu.uf, p_avisos: v.avisos ? v.avisos === 's' : eu.avisos }, 'Dados salvos'); } });
  if (eu.tipo !== 'admin') porLugar($('d_uf'), eu.uf, eu.municipio);
};

const publicado = fav => n => `Corrida publicada${fav ? ' para seus favoritos' : ''}. ${avisos(n)}${n && fonte.demo ? ' (simulado)' : ''}`;
// Um toque: usa o cadastro da empresa. Destino e frete ficam para a retirada.
$('btnRapido').onclick = $('btnRapido2').onclick = async e => {
  const b = e.currentTarget, fav = d.favoritos.some(f => f.aprovado); b.disabled = true;
  try { await agir('criar_corrida', { p_destino: '', p_bairro: '', p_cliente: '', p_telefone: '', p_valor: null, p_obs: '', p_forma: 'empresa', p_municipio: d.eu.municipio, p_uf: d.eu.uf, p_favoritos: fav }, publicado(fav)); publicou(); }
  catch (x) { erroChamada(x); } finally { b.disabled = false; }
};
const publicou = () => { if ($('shChamar').open) $('shChamar').close(); ir('inicio'); };
$('btnForm').onclick = () => $('shChamar').showModal();
$('fCorrida').onsubmit = async e => {
  e.preventDefault(); const b = e.submitter || e.target.querySelector('.forte'), v = id => $(id).value.trim(), fav = !$('boxFav').hidden && v('favPrimeiro') === 's'; b.disabled = true;
  try {
    await agir('criar_corrida', { p_destino: v('destino'), p_bairro: v('bairro'), p_cliente: v('nomeCliente'), p_telefone: !v('telCliente') || telCompleto(v('telCliente')) ? v('telCliente') : exigir(NaN, TEL_CLIENTE), p_valor: v('valor') ? exigir(centavos(v('valor')), 'Digite o valor como 8,00.') : null, p_obs: v('obs'), p_forma: v('forma'), p_municipio: v('municipio'), p_uf: v('uf'), p_favoritos: fav }, publicado(fav));
    const manter = ['valor', 'forma', 'municipio', 'uf', 'favPrimeiro'].map(i => [i, $(i).value]); e.target.reset(); for (const [i, x] of manter) $(i).value = x; notaForma(); publicou();
  } catch (x) { erroChamada(x); } finally { b.disabled = false; }
};

$('valor').oninput = $('forma').onchange = () => notaForma();

$('fFav').onsubmit = async e => {
  e.preventDefault(); const b = e.target.querySelector('.forte'); b.disabled = true;
  try { await agir('favoritar_telefone', { p_telefone: $('favTel').value }, nome => `${nome} entrou nos favoritos`); e.target.reset(); } catch (x) { toast(x.message); } finally { b.disabled = false; }
};

function trocarModo(m) {
  modo = m; const novo = m === 'cadastrar'; $('logTit').textContent = novo ? 'Crie sua conta' : 'Entre na sua conta';
  $('soCadastro').hidden = !novo; $('cNome').required = $('cTel').required = $('cMun').required = $('cUf').required = novo; $('btnLogin').textContent = novo ? 'Criar conta' : 'Entrar';
  $('senha').autocomplete = novo ? 'new-password' : 'current-password';
  for (const b of document.querySelectorAll('[data-modo]')) b.setAttribute('aria-pressed', b.dataset.modo === m);
}
for (const b of document.querySelectorAll('[data-modo]')) b.onclick = () => trocarModo(b.dataset.modo);
const tipoConta = () => document.querySelector('[name=cTipo]:checked')?.value;
for (const r of document.querySelectorAll('[name=cTipo]')) r.onchange = () => { const ent = tipoConta() === 'entregador'; $('cEndBox').hidden = ent; $('cPixBox').hidden = !ent; $('cNomeTxt').textContent = ent ? 'Seu nome' : 'Nome da empresa'; };
$('fLogin').onsubmit = async e => {
  e.preventDefault(); $('btnLogin').disabled = true; erroGeral('');
  try {
    if (modo === 'cadastrar' && !tipoConta()) throw new Error('Escolha se você é empresa ou motoboy.');
    if (fonte.demo) { const t = tipoConta() || 'restaurante'; await trocarPapel(t); toast(`Na demonstração, você entrou como ${t === 'entregador' ? 'motoboy' : 'empresa'} de exemplo`); return; }
    if (modo === 'cadastrar' && !numero($('cTel').value)) throw new Error(TEL_RUIM);
    if (modo === 'entrar') await fonte.entrar($('email').value, $('senha').value);
    else if (!await fonte.cadastrar($('email').value, $('senha').value, { tipo: tipoConta(), nome: $('cNome').value, telefone: $('cTel').value, endereco: $('cEnd').value, municipio: $('cMun').value, uf: $('cUf').value, pix: $('cPix').value })) {
      trocarModo('entrar'); toast('Conta criada. Confirme pelo link enviado ao seu e-mail.'); return;
    }
    $('senha').value = ''; await atualizar();
  } catch (x) { erroGeral(x.message); toast(x.message); } finally { $('btnLogin').disabled = false; }
};
$('btnSair').onclick = async () => { try { await desinscrever(); } catch { /* sai mesmo assim */ } await fonte.sair(); location.reload(); };

function trocarPapel(p) {
  papelDemo = p; fonte.papel(p); ultimo = ''; $('btnInicio').setAttribute('aria-pressed', false);
  for (const b of document.querySelectorAll('[data-papel]')) b.setAttribute('aria-pressed', b.dataset.papel === p);
  scrollTo(0, 0);
  if (p === 'restaurante' && onde.restaurante === 'caixa') abrirMes();
  return atualizar();
}
for (const b of document.querySelectorAll('[data-papel]')) b.onclick = () => trocarPapel(b.dataset.papel);
// ---------- Entrada aberta ----------
// A capa não pede login. O cadastro abre com o perfil já escolhido.
function irCapa() {
  for (const b of document.querySelectorAll('[data-papel]')) b.setAttribute('aria-pressed', false);
  $('btnInicio').setAttribute('aria-pressed', true); erroGeral(''); document.title = 'Levaí entregas';
  mostrar('capa'); scrollTo(0, 0);
}
function irConta(k) {
  if ($('login').hidden) history.pushState({ conta: 1 }, ''); // o botão voltar do celular retorna à capa
  for (const b of document.querySelectorAll('[data-papel]')) b.setAttribute('aria-pressed', false);
  $('fLogin').noValidate = fonte.demo; $('demoCad').hidden = !fonte.demo;
  trocarModo(k === 'entrar' ? 'entrar' : 'cadastrar');
  const r = document.querySelector(`[name=cTipo][value=${k}]`); if (r) { r.checked = true; r.onchange(); }
  mostrar('login'); scrollTo(0, 0);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-conta]'); if (b) irConta(b.dataset.conta); });
addEventListener('popstate', () => { if (!$('login').hidden) irCapa(); });
$('btnInicio').onclick = irCapa;
$('btnVoltar').onclick = () => history.state?.conta ? history.back() : irCapa();
$('btnMarca').onclick = () => { if (!$('cliente').hidden) return; if (publico) irCapa(); else ir(MENU[d.eu.tipo][0][0]); };
$('btnZerar').onclick = () => { fonte.zerar(); trocarPapel(papelDemo); toast('Exemplos restaurados'); };

// ---------- Acompanhamento do cliente ----------
// O cliente abre o link sem login. O código fica depois do #, fora dos registros do servidor.
const PEDIDO = {
  preparo: ['relogio', 's-aberta', 'Pedido em preparo', 'Assim que o motoboy sair, esta página avisa.'],
  saiu: ['moto', 's-coletada', 'Saiu para entrega', ''],
  entregue: ['certo', 's-entregue', 'Pedido entregue', 'Obrigado pela preferência!'],
  cancelado: ['xis', 's-cancelada', 'Entrega cancelada', 'Fale com a empresa para saber mais.'] };
function telaCliente(p) {
  if (!p) return '<div class="nada"><h1>Link encerrado</h1><p>Este acompanhamento não está mais disponível. Fale com a empresa.</p></div>';
  const [i, cor, titulo, texto] = PEDIDO[p.estado], feito = p.estado === 'entregue';
  const passos = ['saiu', 'entregue'].includes(p.estado) ? `<ol class="tempo"><li class="ok${feito ? '' : ' agora'}">Saiu para entrega<small>${hora(p.saiu)}</small></li><li class="${feito ? 'ok agora' : ''}">Entregue<small>${feito ? hora(p.entregue) : 'Ainda não'}</small></li></ol>` : '';
  return `<div class="cliente ${cor}"><span class="selo">${ic(i)}</span><p>${esc(p.empresa)}, pedido ${p.codigo}</p><h1>${titulo}</h1><p>${p.estado === 'saiu' ? `${esc(p.motoboy)} está com a sua entrega.` : texto}</p></div>${passos ? `<div class="cartao">${passos}</div>` : ''}${atalhos(atalho(zap(p.telefone, `Olá! Quero falar sobre o pedido ${p.codigo}.`), 'conversa', 'Falar com a empresa'))}`;
}
async function verCliente(c) {
  $('cliTela').innerHTML = telaCliente(await fonte.acompanhar(c.rastreio));
  const url = location.href.split('#')[0] + '#p=' + c.rastreio, msg = `Olá${c.cliente ? `, ${c.cliente}` : ''}! Seu pedido da ${c.restaurante.nome} saiu para entrega. Acompanhe aqui: ${url}`;
  $('cliNota').hidden = !fonte.demo; $('cliAcoes').hidden = fonte.demo;
  $('cliZap').href = zap(c.telefone, msg) || 'https://wa.me/?text=' + encodeURIComponent(msg);
  $('cliCopiar').onclick = async () => { try { await navigator.clipboard.writeText(url); toast('Link copiado'); } catch { toast('O navegador bloqueou a cópia.'); } };
  $('shCliente').showModal();
}
async function paginaCliente(codigo) {
  $('menu').hidden = $('conta').hidden = true;
  for (const s of document.querySelectorAll('main>section')) s.hidden = s.id !== 'cliente';
  const ver = async () => {
    try { const p = await fonte.acompanhar(codigo); $('cliente').innerHTML = telaCliente(p); document.title = p ? `${PEDIDO[p.estado][2]}, ${p.empresa}` : 'Levaí entregas'; erroGeral(''); }
    catch { erroGeral('Não consegui atualizar. Tentando de novo.'); }
  };
  await ver(); setInterval(() => { if (!document.hidden) ver(); }, 15000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ver(); });
}

(async () => {
  try {
    const cfg = window.CONFIG || {};
    if (cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY) {
      fonte = await criarSupabase(cfg); trocarModo('entrar');
      const codigo = location.hash.match(/^#p=([0-9a-f-]{36})$/)?.[1];
      if (codigo) return await paginaCliente(codigo);
      fonte.vagas().then(n => { for (const v of document.querySelectorAll('.vagas')) { v.hidden = !n; v.textContent = `Ganhe 50 corridas sem taxa. ${n === 1 ? 'Resta 1 vaga' : `Restam ${n} vagas`} para empresas pioneiras.`; } }).catch(() => {});
      if (await fonte.logado()) await atualizar(); else irCapa();
    } else { fonte = criarDemo(); $('demo').hidden = false; $('btnSair').hidden = true;
      // Na demonstração, a tela do dono só aparece em endereço terminado em #dono.
      const aba = document.querySelector('[data-papel=admin]'), abrirDono = () => { const sim = location.hash === '#dono'; aba.hidden = !sim; if (sim) return trocarPapel('admin'); if (papelDemo === 'admin') papelDemo = 'restaurante'; irCapa(); };
      addEventListener('hashchange', abrirDono); await abrirDono(); }
    setInterval(() => { if (d && !publico && (som || !document.hidden)) atualizar(); }, 6000);
    document.addEventListener('visibilitychange', () => { if (d && !publico && !document.hidden) atualizar(); });
  } catch (x) { erroGeral(x.message); }
})();
}
