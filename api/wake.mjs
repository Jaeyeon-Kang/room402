// 누가 사이트를 보고 있으면 402호를 깨운다. ?away를 붙이면 보는 사람 없이 그사이 시간만 따라잡게 한다(10분에 한 번쯤). 토큰(WAKE_TOKEN)은 Vercel 설정에만 있고 화면으로 나가지 않는다.
const API = 'https://api.github.com/repos/Jaeyeon-Kang/room402/actions/workflows/live.yml/';
const gh = (path, body) => fetch(API + path, { method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), headers: { authorization: `Bearer ${process.env.WAKE_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'room402' } });

export async function POST(req) {
  if (!process.env.WAKE_TOKEN) return Response.json({ state: 'no_token' }, { status: 503 });
  const away = new URL(req.url).searchParams.has('away'), runs = await gh('runs?per_page=5'); if (!runs.ok) return Response.json({ state: 'error', status: runs.status }, { status: 502 });
  // 도는 실행이 끝나 갈 때쯤 다음 실행을 미리 줄 세워서 끊기지 않게 한다
  const all = (await runs.json()).workflow_runs, on = all.filter(r => r.status !== 'completed');
  if (away && all.some(r => r.status !== 'completed' || Date.now() - Date.parse(r.updated_at) < 8 * 60e3)) return Response.json({ state: 'awake' });
  if (on.length > 1 || (on.length && Date.now() - Date.parse(on[0].run_started_at) < 4 * 60e3)) return Response.json({ state: 'awake' });
  const go = await gh('dispatches', { ref: 'main', inputs: away ? {} : { watch: '1' } });
  return Response.json({ state: go.ok ? 'waking' : 'error', status: go.status }, { status: go.ok ? 200 : 502 });
}
