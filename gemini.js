// 구글 Gemini 연결. 키는 이 브라우저에만 저장되고, 요청은 브라우저에서 구글로 바로 간다.
const BASE = 'https://generativelanguage.googleapis.com/v1beta/';
const nap = ms => new Promise(r => setTimeout(r, ms));
const ver = m => +m.match(/gemini-([\d.]+)/)[1], lite = m => m.endsWith('-lite');

async function call(key, path, body) {
  let r;
  try { r = await fetch(BASE + path, { method: body ? 'POST' : 'GET', headers: { 'x-goog-api-key': key, ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body) }); }
  catch { throw { code: 'network', retry: 5e3 }; }
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const text = JSON.stringify(j.error ?? {}), wait = parseFloat(text.match(/"retryDelay":"([\d.]+)s/)?.[1]) * 1e3;
  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED|UNAUTHENTICATED/.test(text)) throw { code: 'bad_key' };
  if (r.status === 404) throw { code: 'no_model' };
  if (r.status === 429) throw /limit: 0\b/.test(text) ? { code: 'no_free' } : /PerDay/i.test(text) ? { code: 'daily' } : { code: 'minute', retry: (wait || 60e3) + 1e3 };
  throw r.status >= 500 ? { code: 'overloaded', retry: 10e3 } : { code: 'upstream_error' };
}
/** 키를 확인하고, 쓸 수 있는 Flash 계열 모델을 추천순(최신 Flash-Lite 먼저)으로 돌려준다. */
export async function models(key) {
  const j = await call(key, 'models?pageSize=1000');
  return (j.models ?? []).filter(m => m.supportedGenerationMethods?.includes('generateContent')).map(m => m.name.replace('models/', ''))
    .filter(m => /^gemini-[\d.]+-flash(-lite)?$/.test(m)).sort((a, b) => lite(b) - lite(a) || ver(b) - ver(a)).slice(0, 8);
}
function parse(text) {
  for (const t of [text, text.replace(/^[^]*?```(?:json)?\s*|\s*```[^]*$/g, ''), text.slice(text.search(/[[{]/), Math.max(text.lastIndexOf('}'), text.lastIndexOf(']')) + 1)]) try { return JSON.parse(t); } catch {}
  throw { code: 'invalid_json', retry: 1e3 };
}
let nextAt = 0;
/** 분당 한도에 맞춰 간격을 두고 보낸다. 잠깐의 오류만 최대 3번 다시 시도하고, 하루 한도나 키 문제는 바로 알린다. */
export async function ask({ key, model }, prompt, onWait, alive = () => true) {
  for (let n = 0; ; n++) {
    const at = Math.max(Date.now(), nextAt); nextAt = at + (lite(model) ? 4200 : 12500); await nap(at - Date.now());
    if (!alive()) throw { code: 'cancelled' };
    try {
      const j = await call(key, `models/${model}:generateContent`, { contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json' } });
      const text = (j.candidates?.[0]?.content?.parts ?? []).filter(p => !p.thought).map(p => p.text ?? '').join('');
      if (!text) throw { code: 'refused' };
      return parse(text);
    } catch (e) {
      if (!e?.code) throw { code: 'upstream_error' };
      if (!e.retry || n >= 3) throw e;
      onWait?.(e.code, Math.round(e.retry / 1e3)); nextAt = Math.max(nextAt, Date.now() + e.retry);
    }
  }
}
/** 하루 한도는 태평양 시간 자정에 다시 찬다. 보는 사람의 시각으로 바꿔 돌려준다. */
export function resetTime(now = new Date()) {
  const la = new Date(now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  const left = 864e5 - (la.getHours() * 36e5 + la.getMinutes() * 6e4 + la.getSeconds() * 1e3);
  return new Date(now.getTime() + left).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
}
