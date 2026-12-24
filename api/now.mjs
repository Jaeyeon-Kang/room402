// 방금 저장된 기록을 바로 읽는다. 공개 주소로 읽으면 깃헙이 최대 5분 전 것을 줄 때가 있다.
export async function GET(req) {
  const f = new URL(req.url, 'http://x').searchParams.get('f'); if (!['live', 'talk', 'log'].includes(f)) return new Response(null, { status: 400 });
  if (!process.env.WAKE_TOKEN) return new Response(null, { status: 503 });
  const tag = req.headers.get('if-none-match');
  const r = await fetch(`https://api.github.com/repos/Jaeyeon-Kang/room402/contents/${f}.json?ref=live`, { headers: { authorization: `Bearer ${process.env.WAKE_TOKEN}`, accept: 'application/vnd.github.raw+json', 'user-agent': 'room402', ...(tag && { 'if-none-match': tag }) } });
  if (!r.ok && r.status !== 304) return new Response(null, { status: 502 });
  return new Response(r.status === 304 ? null : await r.text(), { status: r.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-cache', ...(r.headers.get('etag') && { etag: r.headers.get('etag') }) } });
}
