// Envia as notificações para os celulares. Só o banco chama esta função, com o segredo no cabeçalho.
// As chaves ficam no Vault: a função as lê com a credencial interna do projeto e as cria na primeira chamada.
import webpush from 'npm:web-push@3.6.7';

const URL_BASE = Deno.env.get('SUPABASE_URL'), CHAVE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const rest = async (caminho: string, method: string, corpo?: unknown) => {
  const r = await fetch(`${URL_BASE}/rest/v1/${caminho}`, { method, headers: { apikey: CHAVE!, Authorization: `Bearer ${CHAVE}`, 'Content-Type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined });
  if (!r.ok) throw new Error(`${caminho.split('?')[0]}: ${r.status}`);
  return r.status === 204 ? null : r.json().catch(() => null);
};
let chaves: { segredo: string; publica: string; privada: string; contato: string } | undefined;
async function lerChaves() {
  if (chaves) return chaves;
  let k = await rest('rpc/levai_chaves', 'POST', {});
  if (!k?.segredo) throw new Error('sem segredo');
  if (!k.privada) {
    const n = webpush.generateVAPIDKeys();
    await rest('rpc/levai_guardar_chaves', 'POST', { p_publica: n.publicKey, p_privada: n.privateKey });
    k = await rest('rpc/levai_chaves', 'POST', {});
  }
  webpush.setVapidDetails(k.contato, k.publica, k.privada);
  return chaves = k;
}

Deno.serve(async (req) => {
  const senha = req.headers.get('x-levai-segredo');
  if (!senha || senha !== (await lerChaves())!.segredo) return new Response('negado', { status: 401 });
  const { inscricoes = [], titulo, texto, espera = 0 } = await req.json();
  const corpo = JSON.stringify({ titulo, texto });
  const enviar = async () => {
    if (espera) await new Promise((r) => setTimeout(r, Math.min(espera, 20) * 1000));
    const r = await Promise.allSettled(inscricoes.map((i) => webpush.sendNotification(i, corpo, { TTL: 300, urgency: 'high' })));
    // 404 e 410: o aparelho cancelou as notificações. Apaga a inscrição.
    const mortas = inscricoes.filter((_, n) => r[n].status === 'rejected' && [404, 410].includes(r[n].reason?.statusCode));
    await Promise.allSettled(mortas.map((i) => rest(`inscricoes?endpoint=eq.${encodeURIComponent(i.endpoint)}`, 'DELETE')));
    const falhas = r.filter((x) => x.status === 'rejected').map((x) => x.reason?.statusCode ? `${x.reason.statusCode} ${String(x.reason.body).slice(0, 80)}` : x.reason?.message);
    const saldo = { enviadas: r.length - falhas.length, removidas: mortas.length, falhas };
    console.log(JSON.stringify(saldo));
    return saldo;
  };
  if (!espera) return Response.json(await enviar());
  EdgeRuntime.waitUntil(enviar());
  return Response.json({ agendada: true });
});
