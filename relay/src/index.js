// The + button's messenger. The page sends the passcode and the wanted set; this starts the Claude task.
// The Claude token stays here as a secret, because anything inside a public web page can be read by everyone.
const same = async (a, b) => {
  const [x, y] = await Promise.all([a, b].map(async (s) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))));
  return x.reduce((d, v, i) => d | (v ^ y[i]), 0) === 0;
};
export default {
  async fetch(req, env) {
    const head = { 'Access-Control-Allow-Origin': new URL(env.SITE).origin, 'Cache-Control': 'no-store', Vary: 'Origin' };
    const say = (status, state) => Response.json({ state }, { status, headers: head });
    if (req.method !== 'POST') return say(405, 'post only');
    if (!env.ROUTINE_TOKEN || !env.PASSCODE) return say(500, 'not set up');
    let ask; try { ask = JSON.parse((await req.text()).slice(0, 1000)); } catch { return say(400, 'bad request'); }
    if (!(await same(String(ask?.code ?? '').trim(), env.PASSCODE.trim()))) return say(401, 'wrong passcode');
    const { date, n } = ask, age = (Date.now() - Date.parse(date)) / 864e5;
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || !(age > -1 && age < 3) || !Number.isInteger(n) || n < 2 || n > 9) return say(400, 'bad request');
    // only the next set in line: the one before it must be out, and this one must not be
    const out = async (name) => (await fetch(`${env.SITE}editions/${name}.json?t=${Date.now()}`, { method: 'HEAD' })).ok;
    if (await out(`${date}.${n}`)) return say(200, 'ready');
    if (!(await out(n === 2 ? date : `${date}.${n - 1}`))) return say(409, 'too early');
    const r = await fetch(env.FIRE_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.ROUTINE_TOKEN.trim()}`, 'anthropic-version': '2023-06-01', 'anthropic-beta': 'experimental-cc-routine-2026-04-01', 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: `set ${date}.${n}` })
    });
    if (r.ok) return say(200, 'started');
    console.log('Claude answered', r.status, (await r.text()).slice(0, 300));
    return say(r.status === 429 ? 429 : 502, r.status === 429 ? 'limit' : r.status === 401 ? 'token refused' : 'could not start');
  }
};
