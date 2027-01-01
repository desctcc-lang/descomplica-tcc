// Envia as notificações para os celulares. Só o banco chama esta função, com o segredo no cabeçalho.
import webpush from 'npm:web-push@3.6.7';

const env = (n: string) => Deno.env.get(n) ?? '';
webpush.setVapidDetails(env('VAPID_CONTATO'), env('VAPID_PUBLICA'), env('VAPID_PRIVADA'));

Deno.serve(async (req) => {
  const segredo = env('LEVAI_SEGREDO');
  if (!segredo || req.headers.get('x-levai-segredo') !== segredo) return new Response('negado', { status: 401 });
  const { inscricoes, titulo, texto } = await req.json();
  const corpo = JSON.stringify({ titulo, texto });
  const r = await Promise.allSettled(inscricoes.map((i) => webpush.sendNotification(i, corpo, { TTL: 300, urgency: 'high' })));
  // 404 e 410: o aparelho cancelou as notificações. Apaga a inscrição.
  const mortas = inscricoes.filter((_, n) => r[n].status === 'rejected' && [404, 410].includes(r[n].reason?.statusCode));
  const chave = env('SUPABASE_SERVICE_ROLE_KEY');
  await Promise.allSettled(mortas.map((i) => fetch(`${env('SUPABASE_URL')}/rest/v1/inscricoes?endpoint=eq.${encodeURIComponent(i.endpoint)}`, {
    method: 'DELETE', headers: { apikey: chave, Authorization: `Bearer ${chave}` } })));
  return Response.json({ enviadas: r.filter((x) => x.status === 'fulfilled').length, removidas: mortas.length });
});
