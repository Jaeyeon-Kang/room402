// 사건 버튼: 누른 것을 깃헙의 '사건 일으키기' 목록에 올린다. 402호가 그 목록을 읽어 다음 순간에 넣는다. 토큰은 Vercel 설정에만 있고 화면으로 나가지 않는다.
// 어떤 사건이 있는지는 .github/workflows/event.yml에 적혀 있고, 없는 것을 보내면 깃헙이 받지 않는다.
export async function POST(req) {
  if (!process.env.WAKE_TOKEN) return Response.json({ error: 'no_token' }, { status: 503 });
  const { event, text } = await req.json().catch(() => ({})), line = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (typeof event !== 'string' || (event === 'say') !== !!line || line.length > 80) return Response.json({ error: 'bad' }, { status: 400 });
  const r = await fetch('https://api.github.com/repos/Jaeyeon-Kang/room402/actions/workflows/event.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main', inputs: { event, text: line } }), headers: { authorization: `Bearer ${process.env.WAKE_TOKEN}`, accept: 'application/vnd.github+json', 'user-agent': 'room402' } });
  return Response.json({ ok: r.ok }, { status: r.ok ? 200 : 502 });
}
