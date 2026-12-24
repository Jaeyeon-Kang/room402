// 구글 Gemini 연결. 다른 회사 모델을 쓰려면 같은 모양(models, ask)의 파일을 만들고 LLM_PROVIDER에 그 이름을 넣는다.
const BASE = 'https://generativelanguage.googleapis.com/v1beta/';
const nap = ms => new Promise(r => setTimeout(r, ms));
const ver = m => +(m.match(/^gem\w+-([\d.]+)/)?.[1] ?? 0), lite = m => m.includes('-lite'), gemma = m => m.startsWith('gemma'), grade = m => (gemma(m) ? 3 : lite(m) ? 2 : m.includes('helium') ? 1 : 0); // 헬륨은 답이 20초 넘게 걸려서 뒤로 둔다. 젬마는 더 느리지만 하루 한도가 넉넉해서, 다른 모델이 다 떨어졌을 때 쓴다

async function call(key, path, body, patience = 45e3) {
  let r; const stop = new AbortController(), timer = setTimeout(() => stop.abort(), patience);
  try { r = await fetch(BASE + path, { signal: stop.signal, method: body ? 'POST' : 'GET', headers: { 'x-goog-api-key': key, ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body) }); }
  catch { throw stop.signal.aborted ? { code: 'overloaded', slow: true, msg: `${patience / 1e3}초 동안 답이 없음` } : { code: 'network' }; }
  finally { clearTimeout(timer); }
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const text = JSON.stringify(j.error ?? {}), wait = parseFloat(text.match(/"retryDelay":"([\d.]+)s/)?.[1]) * 1e3, about = { status: r.status, msg: String(j.error?.message ?? '').slice(0, 200) };
  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED|UNAUTHENTICATED/.test(text)) throw { code: 'bad_key', ...about };
  if (r.status === 404) throw { code: 'no_model', ...about };
  if (r.status === 429) throw { code: /limit: 0\b/.test(text) ? 'no_free' : /PerDay/i.test(text) ? 'daily' : 'minute', rest: (wait || 60e3) + 1e3, ...about };
  throw { code: r.status >= 500 ? 'overloaded' : 'upstream_error', ...about };
}
/** 키를 확인하고, 무료로 답하는 모델을 시도할 순서(성능 좋은 최신 모델 먼저, Flash-Lite는 마지막)로 돌려준다. */
export async function models(key) {
  const j = await call(key, 'models?pageSize=1000');
  return (j.models ?? []).filter(m => m.supportedGenerationMethods?.includes('generateContent')).map(m => m.name.replace('models/', ''))
    .filter(m => /^gemini-[\d.]+-flash(-lite)?$|^gemini-3-flash-preview$|^gemini-4-(hydrogen|helium)$|^gemini-flash(-lite)?-latest$|^gemma-4-.*-it$/.test(m)).sort((a, b) => grade(a) - grade(b) || ver(b) - ver(a));
}
function parse(text) {
  text = text.replace(/([:,[]\s*)\+(?=\d)/g, '$1'); // +2처럼 쓴 숫자
  for (const t of [text, text.replace(/^[^]*?```(?:json)?\s*|\s*```[^]*$/g, ''), text.slice(text.search(/[[{]/), Math.max(text.lastIndexOf('}'), text.lastIndexOf(']')) + 1)]) try { return JSON.parse(t); } catch {}
  throw { code: 'invalid_json', msg: `${text.slice(0, 60)} … ${text.slice(-140)}` };
}
/** 하루 한도는 태평양 시간 자정에 다시 찬다. */
export function resetAt(now = new Date()) {
  const la = new Date(now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  return now.getTime() + 864e5 - (la.getHours() * 36e5 + la.getMinutes() * 6e4 + la.getSeconds() * 1e3);
}
export const resetTime = () => new Date(resetAt()).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });

export const rest = {}; // 실행이 끝나도 하루 한도를 기억하도록 밖에서 저장한다
const busy = {}, nextAt = {}; // 모델별: 이 시각까지 쉬게 둠, 연속으로 붐빈 횟수, 분당 한도를 지키는 다음 시각
/** prompt는 글 하나이거나 { system: 그가 누구인지, turns: 살아온 흐름 }이다.
 * 한 모델이 붐비거나 한도에 걸리면 곧바로 다음 모델로 넘어간다. 전부 막혔을 때만 기다린다. */
export async function ask({ key, list, safety }, prompt, { onWait, onLog, alive = () => true } = {}) {
  let last, broken = 0;
  for (let n = 0; n < 24; n++) {
    const ready = m => Math.max(rest[m] ?? 0, nextAt[m] ?? 0, Date.now()), model = list.reduce((a, b) => (ready(b) < ready(a) ? b : a)), wait = Math.max(rest[model] ?? 0, 0) - Date.now();
    if (wait > 15 * 60e3) throw last ?? { code: 'daily' };
    if (wait > 1000) onWait?.(Math.ceil(wait / 1e3));
    const at = Math.max(Date.now(), rest[model] ?? 0, nextAt[model] ?? 0); nextAt[model] = at + (grade(model) >= 2 ? 4200 : 12500); await nap(at - Date.now());
    if (!alive()) throw { code: 'cancelled' };
    const from = Date.now(), log = e => onLog?.({ t: from, model, ms: Date.now() - from, ...(e ? { code: e.code, status: e.status, msg: e.msg } : { ok: 1 }) });
    try {
      const j = await call(key, `models/${model}:generateContent`, { ...(prompt.system && { systemInstruction: { parts: [{ text: prompt.system }] } }), contents: (prompt.turns ?? [{ role: 'user', text: prompt }]).map(x => ({ role: x.role, parts: [{ text: x.text }] })), generationConfig: { responseMimeType: 'application/json', ...(grade(model) < 2 && ver(model) >= 3 && { thinkingConfig: { thinkingLevel: 'low' } }) }, ...(safety && { safetySettings: safety }) }, gemma(model) ? 100e3 : lite(model) ? 45e3 : 30e3); // 큰 모델은 오래 생각하면 대화가 끊긴다
      const text = (j.candidates?.[0]?.content?.parts ?? []).filter(p => !p.thought).map(p => p.text ?? '').join('');
      if (!text) throw { code: 'refused', msg: j.promptFeedback?.blockReason ?? j.candidates?.[0]?.finishReason };
      const value = parse(text); busy[model] = 0; log(); return value;
    } catch (x) {
      const e = last = x?.code ? x : { code: 'upstream_error', msg: String(x) }; log(e);
      if (e.code === 'bad_key') throw e;
      if (e.code === 'overloaded') { busy[model] = (busy[model] ?? 0) + 1; rest[model] = Date.now() + (e.slow ? 5 * 60e3 : Math.min(60e3, 4e3 * 2 ** busy[model])); }
      else if (e.code === 'minute') rest[model] = Date.now() + e.rest;
      else if (e.code === 'daily') rest[model] = resetAt();
      else if (e.code === 'no_free' || e.code === 'no_model') rest[model] = Date.now() + 864e5;
      else if (e.status === 400) rest[model] = Date.now() + 36e5; // 이 모델이 받지 않는 요청
      else if (e.code === 'network') { if (++broken > 3) throw e; await nap(3000); }
      else { if (++broken > 2) throw e; rest[model] = Date.now() + 2000; } // 빈 답이나 깨진 답은 다른 모델에게 다시 부탁한다
    }
  }
  throw last;
}
