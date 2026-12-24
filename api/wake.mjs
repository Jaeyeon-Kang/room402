// 누가 사이트를 보고 있으면 402호를 깨운다. 토큰(WAKE_TOKEN)은 Vercel 설정에만 있고 화면으로 나가지 않는다.
const API = 'https://api.github.com/repos/Jaeyeon-Kang/room402/actions/workflows/live.yml/';
const gh = (path, body) => fetch(API + path, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: { authorization: `Bearer ${process.env.WAKE_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'room402' } });

export async function POST() {
  if (!process.env.WAKE_TOKEN) return Response.json({ state: 'no_token' }, { status: 503 });
  const runs = await gh('runs?per_page=5'); if (!runs.ok) return Response.json({ state: 'error', status: runs.status }, { status: 502 });
  if ((await runs.json()).workflow_runs.some(r => r.status !== 'completed')) return Response.json({ state: 'awake' });
  const go = await gh('dispatches', { ref: 'main', inputs: { watch: '1' } });
  return Response.json({ state: go.ok ? 'waking' : 'error', status: go.status }, { status: go.ok ? 200 : 502 });
}
