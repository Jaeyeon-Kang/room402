import { createHash } from 'node:crypto';
// 구글 Gemini 연결. 다른 회사 모델을 쓰려면 같은 모양(models, ask)의 파일을 만들고 LLM_PROVIDER에 그 이름을 넣는다.
const BASE = 'https://generativelanguage.googleapis.com/v1beta/';
const nap = ms => new Promise(r => setTimeout(r, ms));
// 부르는 모델과 값(100만 토큰에 몇 달러, [넣는 글, 나오는 글]). 여기 없는 모델은 부르지 않는다. 앞에 있는 것부터 쓴다.
// 3.8은 2026년 말까지 반값이다
const PRICE = { 'gemini-3-flash-preview': [.5, 3], 'gemini-3.8-flash': Date.now() < Date.UTC(2027, 0, 1) ? [.75, 3.75] : [1.5, 7.5], 'gemini-3.1-flash-lite': [.25, 1.5], 'gemini-3.5-flash-lite': [.3, 2.5] };
/** hit: 앞서 보낸 것과 앞부분이 같아서 십 분의 일 값만 내는 글 */
const cost = (m, put, out, hit = 0) => { const [a, b] = PRICE[m] ?? [4, 20]; return ((put - hit * .9) * a + out * b) / 1e6; };
const ver = m => +(m.match(/^gem\w+-([\d.]+)/)?.[1] ?? 0), lite = m => m.includes('-lite');
/** 혼자 있는 조용한 순간에 쓰는 가벼운 모델인가 */
export const light = lite;

async function call(key, path, body, patience = 45e3, method = body ? 'POST' : 'GET') {
  let r; const stop = new AbortController(), timer = setTimeout(() => stop.abort(), patience);
  try { r = await fetch(BASE + path, { signal: stop.signal, method, headers: { 'x-goog-api-key': key, ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body) }); }
  catch { throw stop.signal.aborted ? { code: 'overloaded', slow: true, msg: `${patience / 1e3}초 동안 답이 없음` } : { code: 'network' }; }
  finally { clearTimeout(timer); }
  const j = await r.json().catch(() => ({}));
  if (r.ok) return j;
  const text = JSON.stringify(j.error ?? {}), wait = parseFloat(text.match(/"retryDelay":"([\d.]+)s/)?.[1]) * 1e3, about = { status: r.status, msg: String(j.error?.message ?? '').slice(0, 200) };
  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED|UNAUTHENTICATED/.test(text)) throw { code: 'bad_key', ...about };
  if (/prepa|credits? .{0,20}(deplet|exhaust|run out)/i.test(about.msg)) throw { code: 'no_credit', ...about };
  if (r.status === 404) throw { code: 'no_model', ...about };
  if (r.status === 429) throw { code: /limit: 0\b/.test(text) ? 'no_free' : /PerDay/i.test(text) ? 'daily' : 'minute', rest: (wait || 60e3) + 1e3, ...about };
  throw { code: r.status >= 500 ? 'overloaded' : 'upstream_error', ...about };
}
/** 키를 확인하고, 값을 아는 모델만 시도할 순서로 돌려준다. */
export async function models(key) {
  const j = await call(key, 'models?pageSize=1000');
  const names = (j.models ?? []).map(m => m.name.replace('models/', '')); return Object.keys(PRICE).filter(m => names.includes(m));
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
/** 매번 똑같이 보내는 글(성격, 규칙)을 구글에 10분씩 맡겨 두고 십 분의 일 값에 쓴다. 맡기는 값도 함께 센다. 맡기지 못하면 평소처럼 통째로 보낸다. */
export const kept = {}; // 맡겨 둔 글: { name, until }. name이 없으면 그때까지 맡기지 않는다. 실행이 바뀌어도 이어 쓰도록 밖에서 저장한다
const HOLD = 10 * 60e3;
async function keep(key, model, text) {
  const id = `${model} ${createHash('sha1').update(text).digest('hex').slice(0, 12)}`, old = kept[id], left = (old?.until ?? 0) - Date.now();
  if (left > (old?.name ? 3 * 60e3 : 0)) return { id, name: old.name, usd: 0 };
  const more = old?.name && left > 10e3, ttl = `${HOLD / 1e3}s`, rent = n => n * HOLD / 36e5 / 1e6; // 맡기는 값: 100만 토큰에 한 시간 1달러
  try {
    const j = await call(key, more ? old.name : 'cachedContents', more ? { ttl } : { model: `models/${model}`, systemInstruction: { parts: [{ text }] }, ttl }, 15e3, more ? 'PATCH' : 'POST'), n = j.usageMetadata?.totalTokenCount ?? text.length;
    kept[id] = { name: j.name, until: Date.now() + HOLD }; return { id, name: j.name, usd: rent(n) + (more ? 0 : cost(model, n, 0)) };
  } catch { kept[id] = { until: Date.now() + HOLD }; return { id, usd: 0 }; }
}
const MOST = 4000; // 답 하나의 최대 토큰. 지금까지 가장 긴 답이 1,730이고, 이보다 길면 어차피 20초를 넘겨 버려졌다. 두지 않으면 가끔 6만 5천까지 끝없이 쓰고, 기다리다 끊어도 그 값이 다 나간다
const busy = {}; // 모델별: 이 시각까지 쉬게 둠, 연속으로 붐빈 횟수
/** prompt는 글 하나이거나 { system: 그가 누구인지, turns: 살아온 흐름 }이다.
 * 한 모델이 붐비거나 한도에 걸리면 곧바로 다음 모델로 넘어간다. 전부 막혔을 때만 기다린다. */
export async function ask({ key, list, safety }, prompt, { onWait, onLog, alive = () => true, hold = false } = {}) {
  let last, broken = 0;
  for (let n = 0; n < 24; n++) {
    const ready = m => Math.max(rest[m] ?? 0, Date.now()), model = list.reduce((a, b) => (ready(b) < ready(a) ? b : a)), wait = Math.max(rest[model] ?? 0, 0) - Date.now();
    if (wait > 15 * 60e3) throw { code: 'daily' };
    if (wait > 1000) onWait?.(Math.ceil(wait / 1e3));
    await nap(wait);
    if (!alive()) throw { code: 'cancelled' };
    const box = hold && prompt.system ? await keep(key, model, prompt.system) : null; let use = { usd: box?.usd || undefined }; const from = Date.now(), log = e => onLog?.({ t: from, model, ms: Date.now() - from, ...use, ...(e ? { code: e.code, status: e.status, msg: e.msg } : { ok: 1 }) });
    try {
      const j = await call(key, `models/${model}:generateContent`, { ...(box?.name ? { cachedContent: box.name } : prompt.system && { systemInstruction: { parts: [{ text: prompt.system }] } }), contents: (prompt.turns ?? [{ role: 'user', text: prompt }]).map(x => ({ role: x.role, parts: [{ text: x.text }] })), generationConfig: { responseMimeType: 'application/json', maxOutputTokens: MOST, ...(!lite(model) && ver(model) >= 3 && { thinkingConfig: { thinkingLevel: 'low' } }) }, ...(safety && { safetySettings: safety }) }, lite(model) ? 45e3 : 20e3); // 답은 늘 8초 안에 왔다. 그보다 길면 끝없이 쓰고 있는 것이다
      const u = j.usageMetadata ?? {}, put = u.promptTokenCount ?? 0, out = (u.candidatesTokenCount ?? 0) + (u.thoughtsTokenCount ?? 0); use = { put, hit: u.cachedContentTokenCount, out, usd: cost(model, put, out, u.cachedContentTokenCount) + (box?.usd ?? 0) };
      const text = (j.candidates?.[0]?.content?.parts ?? []).filter(p => !p.thought).map(p => p.text ?? '').join('');
      if (!text) throw { code: 'refused', msg: j.promptFeedback?.blockReason ?? j.candidates?.[0]?.finishReason };
      const value = parse(text); busy[model] = 0; log(); return value;
    } catch (x) {
      const e = last = x?.code ? x : { code: 'upstream_error', msg: String(x) }; if (e.slow) use = { usd: cost(model, Math.ceil(JSON.stringify(prompt).length / 2), MOST) + (box?.usd ?? 0) }; log(e); // 기다리다 끊은 답도 돈이 나갔다고 친다
      if (box?.name && [400, 403, 404].includes(e.status)) { kept[box.id] = { until: Date.now() + HOLD }; continue; } // 맡겨 둔 글이 사라졌으면 통째로 다시 보낸다
      if (e.code === 'bad_key' || e.code === 'no_credit') throw e;
      if (e.code === 'overloaded') { busy[model] = (busy[model] ?? 0) + 1; rest[model] = Date.now() + (e.slow ? 60e3 : Math.min(60e3, 4e3 * 2 ** busy[model])); }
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
