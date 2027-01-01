{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const R$ = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const centavos = t => { const s = String(t).replace(/[R$\s]/g, ''); const n = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s; return /^-?\d+(\.\d{1,2})?$/.test(n) ? Math.round(n * 100) : NaN; };
const hora = d => new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const zap = t => { const n = String(t || '').replace(/\D/g, ''); return n.length < 10 ? '' : 'https://wa.me/' + (n.length > 11 ? n : '55' + n); };
const mapa = e => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e);
const link = (url, txt) => url ? `<a class="bt" target="_blank" rel="noopener" href="${esc(url)}">${txt}</a>` : '';
const bt = (acao, id, txt, forte) => `<button data-acao="${acao}" data-id="${esc(id)}"${forte ? ' class="forte"' : ''}>${txt}</button>`;
const vazio = t => `<p class="vazio">${t}</p>`;
const STATUS = { aberta: 'Procurando entregador', aceita: 'Entregador a caminho da coleta', coletada: 'Saiu para entrega', entregue: 'Entregue', cancelada: 'Cancelada' };
const ATIVAS = ['aberta', 'aceita', 'coletada'];
const UFS = 'AC,AL,AP,AM,BA,CE,DF,ES,GO,MA,MT,MS,MG,PA,PB,PR,PE,PI,RJ,RN,RS,RO,RR,SC,SP,SE,TO'.split(',');
const opcoes = (l, v) => l.map(([k, t]) => `<option value="${k}"${k === v ? ' selected' : ''}>${t}</option>`).join('');
const ufs = [['', 'UF'], ...UFS.map(u => [u, u])];
for (const s of document.querySelectorAll('.uf')) s.innerHTML = opcoes(ufs);
let fonte, d, ultimo = '', modo = 'entrar', papelDemo = 'restaurante', vez = 0, tempoToast, confirmar;

const toast = t => { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(tempoToast); tempoToast = setTimeout(() => $('toast').hidden = true, 4000); };

const avisos = (n, c) => n ? `Aviso por e-mail para ${n} ${n === 1 ? 'entregador' : 'entregadores'} de ${esc(c.municipio)}` : `Nenhum entregador de ${esc(c.municipio)} recebeu aviso por e-mail`;

function cartao(c, tipo) {
  const ativa = ATIVAS.includes(c.status), e = c.entregador, r = c.restaurante;
  const noSaldo = c.forma === 'saldo', deve = c.status === 'entregue' && !c.pago;
  const falta = noSaldo ? { restaurante: 'Entregue, paga pelo saldo', entregador: 'Entregue, aguardando repasse do app', admin: 'Entregue, falta repassar' }[tipo] : 'Entregue, falta o Pix da empresa';
  const situacao = c.status === 'entregue' ? (c.pago ? (c.forma === 'cliente' ? 'Entregue, frete pago pelo cliente' : 'Entregue e paga') : falta) : STATUS[c.status];
  const forma = noSaldo ? (c.status === 'aberta' ? 'Pagamento pelo saldo, já reservado' : c.status === 'cancelada' ? 'Saldo liberado' : 'Pagamento pelo saldo, já descontado') : c.forma === 'pix' ? 'Pagamento por Pix direto da empresa' : tipo === 'entregador' && c.status !== 'entregue' ? `Receba ${R$(c.valor)} do cliente na entrega` : 'Cobrança do cliente na entrega';
  let acoes = '';
  if (tipo === 'restaurante') {
    if (e && ativa) acoes += link(zap(e.telefone), 'WhatsApp do entregador');
    if (['aberta', 'aceita'].includes(c.status)) acoes += bt('cancelar_corrida', c.id, 'Cancelar');
    if (deve && !noSaldo) acoes += (e?.pix ? bt('copiar', c.id, 'Copiar Pix') : '') + bt('marcar_pago', c.id, 'Já paguei', 1);
  } else if (tipo === 'entregador') {
    if (c.status === 'aberta') acoes = bt('aceitar_corrida', c.id, 'Aceitar corrida', 1);
    if (c.status === 'aceita') acoes = bt('coletar_corrida', c.id, 'Peguei o pedido', 1) + link(mapa(r.endereco), 'Mapa da coleta') + link(zap(r.telefone), 'WhatsApp do restaurante') + bt('desistir_corrida', c.id, 'Desistir');
    if (c.status === 'coletada') acoes = bt('entregar_corrida', c.id, 'Entreguei', 1) + link(mapa(`${c.destino}, ${c.bairro}, ${c.municipio} ${c.uf}`), 'Mapa da entrega') + link(zap(c.telefone), 'WhatsApp do cliente');
  } else if (ativa) acoes = bt('adm_cancelar', c.id, 'Cancelar e devolver saldo');
  const pessoa = e ? `<small>Entregador: ${esc(e.nome)}${tipo === 'restaurante' && deve && !noSaldo && e.pix ? `. Pix: ${esc(e.pix)}` : ''}</small>` : '';
  const passo = { aberta: 1, aceita: 2, coletada: 3 }[c.status];
  return `<article><div class="cab"><div><strong>${situacao}</strong><small>Corrida ${c.codigo}, ${hora(c.criada)}</small><small>${forma}</small>${tipo !== 'entregador' && c.status === 'aberta' ? `<small>${avisos(c.avisados, c)}</small>` : ''}${tipo === 'entregador' ? '' : pessoa}${tipo === 'admin' ? `<small>Comissão: ${R$(c.comissao)}</small>` : ''}</div><span class="preco">${R$(c.valor)}</span></div>` +
    (passo ? `<div class="etapas" aria-hidden="true">${[1, 2, 3, 4].map(i => `<i${i <= passo ? ' class="ok"' : ''}></i>`).join('')}</div>` : '') +
    `<ul class="rota"><li>${esc(r.nome)}<small>${esc(r.endereco)}</small></li><li>${esc(c.bairro)}, ${esc(c.municipio)}/${esc(c.uf)}<small>${c.destino ? `${esc(c.destino)}, ${esc(c.cliente)}` : 'Endereço completo depois de aceitar'}</small></li></ul>` +
    (c.obs ? `<p class="nota">Observação: ${esc(c.obs)}</p>` : '') + (acoes ? `<div class="acoes">${acoes}</div>` : '') + '</article>';
}
const lista = (id, l, tipo, txt) => { $(id).innerHTML = l.length ? l.map(c => cartao(c, tipo)).join('') : vazio(txt); };

const falta = c => c.forma === 'pix' && c.status === 'entregue' && !c.pago;
function notaForma() {
  const v = centavos($('valor').value), taxa = R$(d.comissao);
  const semSaldo = `No aceite, o app desconta do seu saldo só a taxa de ${taxa}. Sem saldo, ela fica em aberto até o limite de R$ 10,00.`;
  $('rNota').textContent = $('forma').value === 'saldo'
    ? `No aceite, o app desconta ${v > 0 ? `${R$(v + d.comissao)}: ${R$(v)} do frete e ${taxa} de taxa` : `o frete e a taxa de ${taxa}`}. Se a corrida for cancelada antes da coleta, o valor volta.`
    : $('forma').value === 'pix' ? `Você paga o entregador depois da entrega. ${semSaldo}`
    : `O entregador recebe ${v > 0 ? R$(v) : 'o frete'} do cliente na entrega. Avise o cliente antes. ${semSaldo}`;
}

const telas = {
  restaurante() {
    const livre = d.eu.saldo - d.reservado;
    $('rSaldo').textContent = R$(Math.abs(livre));
    $('rSaldoTxt').textContent = (livre < 0 ? 'em taxas a acertar' : 'de saldo livre') + (d.reservado ? `, ${R$(d.reservado)} reservados` : '');
    if (!$('municipio').value && !$('uf').value) { $('municipio').value = d.eu.municipio; $('uf').value = d.eu.uf; }
    notaForma();
    lista('rAtivas', d.corridas.filter(c => ATIVAS.includes(c.status)), 'restaurante', 'Nenhuma corrida em andamento.');
    const fim = d.corridas.filter(c => !ATIVAS.includes(c.status)).sort((a, b) => falta(b) - falta(a));
    lista('rFim', fim.slice(0, 20), 'restaurante', 'As corridas encerradas aparecem aqui.');
  },
  entregador() {
    $('eHoje').textContent = R$(d.ganho_hoje);
    $('eTxt').textContent = `hoje, ${R$(d.a_receber)} a receber`;
    $('eAviso').hidden = d.eu.aprovado;
    const abertas = d.corridas.filter(c => c.status === 'aberta');
    lista('eAbertas', abertas, 'entregador', 'Nenhuma corrida aberta agora. A lista atualiza sozinha.');
    lista('eMinhas', d.corridas.filter(c => ['aceita', 'coletada'].includes(c.status)), 'entregador', 'Aceite uma corrida para começar.');
    lista('eFim', d.corridas.filter(c => c.status === 'entregue').slice(0, 10), 'entregador', 'Suas entregas aparecem aqui.');
  },
  admin() {
    $('btnComissao').textContent = `Taxa por corrida: ${R$(d.comissao)}`;
    $('aNumeros').innerHTML = [['Comissão neste mês', R$(d.com_mes)], ['Hoje', R$(d.com_hoje)], ['Desde o início', R$(d.com_total)], ['A repassar', R$(d.repasses)]].map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
    $('aDias').innerHTML = d.dias.map(x => `<tr><td>${new Date(x.dia + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' })}</td><td>${x.n}</td><td>${R$(x.valor)}</td></tr>`).join('');
    const ent = d.perfis.filter(p => p.tipo === 'entregador').sort((a, b) => a.aprovado - b.aprovado), res = d.perfis.filter(p => p.tipo === 'restaurante');
    $('aEnt').innerHTML = ent.map(p => `<article><div class="cab"><div><strong>${esc(p.nome)}</strong><small>${p.aprovado ? 'Liberado' : 'Não liberado'}, ${p.feitas} entregas</small><small>${esc(p.telefone)}</small><small>${p.municipio ? `${esc(p.municipio)}/${esc(p.uf)}${p.avisos ? '' : ', avisos desligados'}` : 'Sem município, não recebe avisos'}</small></div>${bt(p.aprovado ? 'bloquear' : 'liberar', p.id, p.aprovado ? 'Bloquear' : 'Liberar', !p.aprovado)}</div>${p.a_repassar ? `<div class="acoes">${bt('repassar', p.id, `Repassar ${R$(p.a_repassar)}`, 1)}</div>` : ''}</article>`).join('') || vazio('Nenhum entregador cadastrado.');
    $('aRest').innerHTML = res.map(p => `<article><div class="cab"><div><strong>${esc(p.nome)}</strong><small>${p.feitas} entregas, ${esc(p.telefone)}</small></div><span class="preco">${R$(p.saldo)}</span></div><div class="acoes">${bt('credito', p.id, 'Adicionar saldo')}</div></article>`).join('') || vazio('Nenhum restaurante cadastrado.');
    lista('aCorridas', d.corridas.slice(0, 15), 'admin', 'Nenhuma corrida ainda.');
  },
};

function mostrar(tela) { for (const s of document.querySelectorAll('main>section')) s.hidden = s.id !== tela; $('conta').hidden = tela === 'login'; }
function erroGeral(t) { $('erroGeral').textContent = t || ''; $('erroGeral').hidden = !t; }

async function atualizar() {
  const minha = ++vez;
  try {
    const novo = await fonte.painel();
    if (minha !== vez) return;
    erroGeral('');
    const txt = JSON.stringify(novo);
    if (txt === ultimo) return;
    const antes = d?.eu.id === novo.eu.id ? new Set(d.corridas.map(c => c.id)) : null;
    ultimo = txt; d = novo;
    mostrar(d.eu.tipo); telas[d.eu.tipo]();
    if (d.eu.tipo === 'entregador') {
      const n = d.corridas.filter(c => c.status === 'aberta').length;
      document.title = (n ? `(${n}) ` : '') + 'Levaí entregas';
      if (antes && d.corridas.some(c => c.status === 'aberta' && !antes.has(c.id))) { toast('Nova corrida disponível'); navigator.vibrate?.(200); }
    } else document.title = 'Levaí entregas';
  } catch (e) { if (minha === vez) erroGeral('Não consegui atualizar: ' + e.message); }
}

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

const OK = { aceitar_corrida: 'Corrida aceita', coletar_corrida: 'Coleta registrada', marcar_pago: 'Pagamento registrado' };
document.querySelector('main').addEventListener('click', async e => {
  const b = e.target.closest('[data-acao]'); if (!b) return;
  const { acao, id } = b.dataset, c = d.corridas.find(c => c.id === id), p = d.perfis?.find(p => p.id === id);
  const confirma = (titulo, texto, sim, ok) => abrir({ titulo, texto, sim, fazer: () => agir(acao, { p_id: id }, ok) });
  if (acao === 'copiar') { try { await navigator.clipboard.writeText(c.entregador.pix); toast('Chave Pix copiada'); } catch { toast('Copie a chave: ' + c.entregador.pix); } return; }
  if (acao === 'cancelar_corrida') return confirma('Cancelar corrida?', c.entregador ? `${c.entregador.nome} já aceitou. Avise que você cancelou. O valor descontado volta para o seu saldo.` : 'O valor reservado volta para o seu saldo livre.', 'Cancelar corrida', 'Corrida cancelada');
  if (acao === 'adm_cancelar') return confirma('Cancelar corrida?', 'O que foi descontado volta para o saldo da empresa. O entregador não recebe por esta corrida.', 'Cancelar corrida', 'Corrida cancelada');
  if (acao === 'repassar') return abrir({ titulo: `Repassar ${R$(p.a_repassar)}`, texto: `Faça o Pix para ${p.nome}, chave ${p.pix || 'não cadastrada'}, e confirme aqui depois.`, sim: 'Já fiz o Pix', fazer: () => agir('adm_repassar', { p_id: id, p_valor: p.a_repassar }, 'Repasse registrado') });
  if (acao === 'desistir_corrida') return confirma('Desistir da corrida?', 'Ela volta para a lista dos outros entregadores.', 'Desistir', 'Corrida devolvida');
  if (acao === 'entregar_corrida') return confirma('Confirmar entrega?', c.forma === 'saldo' ? `${R$(c.valor)} já saíram do saldo da empresa e entram no seu repasse.` : c.forma === 'cliente' ? `Confirme só depois de receber ${R$(c.valor)} do cliente.` : `A empresa verá que precisa pagar ${R$(c.valor)} a você por Pix.`, c.forma === 'cliente' ? 'Recebi e entreguei' : 'Confirmar', 'Entrega concluída');
  if (acao === 'bloquear') return abrir({ titulo: `Bloquear ${p.nome}?`, texto: 'Não poderá aceitar novas corridas.', sim: 'Bloquear', fazer: () => agir('adm_situacao', { p_id: id, p_aprovado: false }, 'Entregador bloqueado') });
  if (acao === 'credito') return abrir({ titulo: `Saldo para ${p.nome}`, texto: 'Lance depois de confirmar o Pix do restaurante. Use valor negativo para corrigir um lançamento.', campos: [{ id: 'valor', nome: 'Valor em reais', valor: '50,00', num: 1 }], sim: 'Adicionar', fazer: v => agir('adm_credito', { p_id: id, p_valor: exigir(centavos(v.valor), 'Digite um valor como 50,00.') }, 'Saldo lançado') });
  b.disabled = true;
  try { await (acao === 'liberar' ? agir('adm_situacao', { p_id: id, p_aprovado: true }, 'Entregador liberado') : agir(acao, { p_id: id }, OK[acao])); }
  catch (x) { await atualizar(); toast(x.message); } finally { b.disabled = false; }
});

$('btnComissao').onclick = () => abrir({ titulo: 'Taxa por corrida', texto: 'Vale para as próximas corridas. As que já foram chamadas mantêm a taxa antiga.', campos: [{ id: 'valor', nome: 'Valor em reais', valor: (d.comissao / 100).toFixed(2).replace('.', ','), num: 1 }], sim: 'Salvar', fazer: v => agir('adm_comissao', { p_valor: exigir(centavos(v.valor), 'Digite um valor como 0,50.') }, 'Taxa atualizada') });
$('btnDados').onclick = () => {
  const eu = d.eu, campos = [{ id: 'nome', nome: 'Nome', valor: eu.nome }, { id: 'telefone', nome: 'WhatsApp com DDD', valor: eu.telefone }];
  if (eu.tipo === 'restaurante') campos.push({ id: 'endereco', nome: 'Endereço de coleta', valor: eu.endereco });
  if (eu.tipo === 'entregador') campos.push({ id: 'pix', nome: 'Chave Pix para receber', valor: eu.pix }, { id: 'avisos', nome: 'Receber e-mail de corrida nova no meu município', valor: eu.avisos ? 's' : 'n', opcoes: [['s', 'Sim'], ['n', 'Não']] });
  if (eu.tipo !== 'admin') campos.splice(2, 0, { id: 'municipio', nome: 'Município', valor: eu.municipio }, { id: 'uf', nome: 'UF', valor: eu.uf, opcoes: ufs });
  abrir({ titulo: 'Meus dados', campos, sim: 'Salvar', fazer: v => { if (!v.nome) throw new Error('Informe o nome.'); if (eu.tipo !== 'admin' && !(v.municipio && v.uf)) throw new Error('Informe município e UF.'); return agir('salvar_perfil', { p_nome: v.nome, p_telefone: v.telefone, p_endereco: v.endereco ?? eu.endereco, p_pix: v.pix ?? eu.pix, p_municipio: v.municipio ?? eu.municipio, p_uf: v.uf ?? eu.uf, p_avisos: v.avisos ? v.avisos === 's' : eu.avisos }, 'Dados salvos'); } });
};

$('fCorrida').onsubmit = async e => {
  e.preventDefault(); const b = e.submitter || e.target.querySelector('.forte'), v = id => $(id).value.trim(); b.disabled = true;
  try {
    await agir('criar_corrida', { p_destino: v('destino'), p_bairro: v('bairro'), p_cliente: v('cliente'), p_telefone: v('telCliente'), p_valor: exigir(centavos(v('valor')), 'Digite o valor como 8,00.'), p_obs: v('obs'), p_forma: v('forma'), p_municipio: v('municipio'), p_uf: v('uf') }, n => `Corrida publicada. ${n ? `${n} ${n === 1 ? 'entregador avisado' : 'entregadores avisados'} por e-mail${fonte.demo ? ' (simulado)' : ''}` : 'Nenhum aviso por e-mail enviado'}`);
    const manter = ['valor', 'forma', 'municipio', 'uf'].map(i => [i, $(i).value]); e.target.reset(); for (const [i, x] of manter) $(i).value = x; notaForma();
  } catch (x) { toast(x.message); } finally { b.disabled = false; }
};

$('valor').oninput = $('forma').onchange = () => notaForma();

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
    if (modo === 'entrar') await fonte.entrar($('email').value, $('senha').value);
    else if (!await fonte.cadastrar($('email').value, $('senha').value, { tipo: $('cTipo').value, nome: $('cNome').value, telefone: $('cTel').value, endereco: $('cEnd').value, municipio: $('cMun').value, uf: $('cUf').value, pix: $('cPix').value })) {
      trocarModo('entrar'); toast('Conta criada. Confirme pelo link enviado ao seu e-mail.'); return;
    }
    $('senha').value = ''; await atualizar();
  } catch (x) { erroGeral(x.message); } finally { $('btnLogin').disabled = false; }
};
$('btnSair').onclick = async () => { await fonte.sair(); location.reload(); };

function trocarPapel(p) {
  papelDemo = p; fonte.papel(p);
  for (const b of document.querySelectorAll('[data-papel]')) b.setAttribute('aria-pressed', b.dataset.papel === p);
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
    setInterval(() => { if (d && !document.hidden) atualizar(); }, 6000);
    document.addEventListener('visibilitychange', () => { if (d && !document.hidden) atualizar(); });
  } catch (x) { erroGeral(x.message); }
})();
}
