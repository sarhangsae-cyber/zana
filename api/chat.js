export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { messages, image, password } = req.body || {};
  if (!process.env.APP_PASSWORD || password !== process.env.APP_PASSWORD) return res.status(401).end();
  if (!Array.isArray(messages) || !messages.length) return res.status(400).end();
  const list = messages.slice(-11).map(m => ({ role: m.role, content: m.content }));
  if (image) {
    const last = list[list.length - 1];
    last.content = [
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: image } },
      { type: 'text', text: last.content }
    ];
  }
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({ model: 'claude-sonnet-5-6', max_tokens: 4000, messages: list })
  });
  if (!r.ok) return res.status(r.status === 429 ? 429 : 502).end();
  const data = await r.json();
  res.json({
    text: data.content.filter(b => b.type === 'text').map(b => b.text).join(''),
    truncated: data.stop_reason === 'max_tokens'
  });
}
