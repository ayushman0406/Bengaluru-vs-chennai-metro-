import { routes } from './routes/index.js';

/* A small JSON router over node:http: no framework, since the API is a dozen read-only endpoints. */

function send(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  res.end(payload);
}

export function createApp(deps) {
  const table = routes(deps);
  return async function handle(req, res) {
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
    const candidates = table.filter(([, pattern]) => (typeof pattern === 'string' ? pattern === path : pattern.test(path)));
    if (!candidates.length) return send(res, 404, { error: `no endpoint ${path}` });
    const route = candidates.find(([method]) => method === req.method || (method === 'GET' && req.method === 'HEAD'));
    if (!route) {
      res.setHeader('allow', candidates.map(([method]) => method).join(', '));
      return send(res, 405, { error: `${req.method} is not supported on ${path}` });
    }
    const [, pattern, handler] = route;
    try {
      const body = await handler({ query: url.searchParams, headers: req.headers, match: typeof pattern === 'string' ? null : path.match(pattern) });
      send(res, 200, body);
    } catch (err) {
      const status = err.status ?? 500;
      if (status >= 500) console.error(`${req.method} ${path}:`, err);
      send(res, status, { error: status >= 500 ? 'internal error' : err.message });
    }
  };
}
