/* ANOTAÇÃO DO PROJETO
 * PROXY SERVERLESS DA VERCEL: encaminha as requisições /api ao backend no Render e repassa status, cabeçalhos e cookies.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

export default async function handler(req, res) {
  const apiOrigin = process.env.RENDER_API_URL?.replace(/\/$/, '');
  if (!apiOrigin) return res.status(503).json({ message: 'API ainda não configurada.' });
  try {
    const headers = new Headers();
    for (const [key, value] of Object.entries(req.headers)) {
      if (['host', 'connection', 'content-length'].includes(key.toLowerCase()) || value == null) continue;
      headers.set(key, Array.isArray(value) ? value.join(', ') : String(value));
    }
    let body;
    if (!['GET', 'HEAD'].includes(req.method)) body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {});
    const upstream = await fetch(`${apiOrigin}${req.url}`, { method: req.method, headers, body, redirect: 'manual' });
    const setCookies = upstream.headers.getSetCookie?.() || [];
    if (setCookies.length) res.setHeader('set-cookie', setCookies);
    for (const name of ['content-type', 'cache-control', 'location']) {
      const value = upstream.headers.get(name);
      if (value) res.setHeader(name, value);
    }
    res.status(upstream.status);
    return res.send(Buffer.from(await upstream.arrayBuffer()));
  } catch (error) {
    console.error('Falha no proxy da API:', error.message);
    return res.status(502).json({ message: 'Não foi possível conectar à API.' });
  }
}
