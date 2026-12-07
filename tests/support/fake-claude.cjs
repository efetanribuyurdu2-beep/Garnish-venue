// A stand-in for the Claude Messages API, for tests/e2e/translate.cjs: answers each text in each language it asks
// for as "[ru] <the English or the Turkish>", refuses a text containing REFUSE, and shows what it was sent on
// GET /requests. Start: node tests/support/fake-claude.cjs (port 4020, or PORT).
const http = require('http');
const seen = [];
http
  .createServer((req, res) => {
    if (req.method === 'GET' && req.url === '/requests') return res.end(JSON.stringify(seen));
    if (req.method === 'DELETE' && req.url === '/requests') return seen.splice(0), res.end('[]');
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const r = JSON.parse(body || '{}');
      seen.push({ url: req.url, headers: { 'anthropic-beta': req.headers['anthropic-beta'], 'x-api-key': req.headers['x-api-key'], authorization: req.headers.authorization }, body: r });
      const ask = JSON.parse(r.messages?.[0]?.content ?? '{}');
      const refuse = (ask.texts ?? []).some((t) => (t.tr + (t.en ?? '')).includes('REFUSE'));
      const texts = (ask.texts ?? []).map((t) => ({ id: t.id, ...Object.fromEntries(Object.keys(ask.languages).map((l) => [l, t.translate_to.includes(l) ? `[${l}] ${t.en ?? t.tr}` : ''])) }));
      res.setHeader('content-type', 'application/json');
      res.end(
        JSON.stringify({
          id: 'msg_fake',
          type: 'message',
          role: 'assistant',
          model: r.model,
          content: refuse ? [] : [{ type: 'text', text: JSON.stringify({ texts }) }],
          stop_reason: refuse ? 'refusal' : 'end_turn',
          stop_sequence: null,
          usage: { input_tokens: 10, output_tokens: 10 },
        }),
      );
    });
  })
  .listen(Number(process.env.PORT ?? 4020), '127.0.0.1');
