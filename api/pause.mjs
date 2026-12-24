// 일시정지: 워크플로를 꺼서 예약 실행까지 모두 멈추고, 돌던 실행은 그만두게 한다. 다시 켜면 멈춘 순간부터 이어진다.
const API = 'https://api.github.com/repos/Jaeyeon-Kang/room402/actions/';
const gh = (path, method = 'GET', body) => fetch(API + path, { method, body: body && JSON.stringify(body), headers: { authorization: `Bearer ${process.env.WAKE_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'room402' } });
const off = () => Response.json({ error: 'no_token' }, { status: 503 }), bad = r => Response.json({ error: 'github', status: r.status }, { status: 502 });

export async function GET() {
  if (!process.env.WAKE_TOKEN) return off();
  const r = await gh('workflows/live.yml'); return r.ok ? Response.json({ paused: (await r.json()).state !== 'active' }) : bad(r);
}
export async function POST(req) {
  if (!process.env.WAKE_TOKEN) return off();
  const { on } = await req.json().catch(() => ({})); if (typeof on !== 'boolean') return new Response(null, { status: 400 });
  const r = await gh(`workflows/live.yml/${on ? 'disable' : 'enable'}`, 'PUT'); if (!r.ok) return bad(r);
  if (on) { const runs = await gh('workflows/live.yml/runs?per_page=10'); if (runs.ok) await Promise.all((await runs.json()).workflow_runs.filter(x => x.status !== 'completed').map(x => gh(`runs/${x.id}/cancel`, 'POST'))); }
  else await gh('workflows/live.yml/dispatches', 'POST', { ref: 'main', inputs: { watch: '1' } });
  return Response.json({ paused: on });
}
