// 백그라운드 실행기. 깃헙이 30분마다 부르고, 앞으로 두 시간 치 이야기를 미리 써 둔다.
// 결과(state.json, live.json, talk.json)는 live 브랜치에 저장되고, 사이트는 그 파일을 읽어 시각에 맞춰 보여 준다.
import fs from 'node:fs';
import { Engine, facts, weekday } from '../engine.js';
import { AiMind } from '../ai.js';
import * as gemini from '../gemini.js';

const DIR = process.env.LIVE_DIR ?? 'data', KEY = process.env.GEMINI_API_KEY?.trim();
const DAY = 24 * 60e3;       // 402호의 하루 = 실제 24분
const AHEAD = 5 * DAY;       // 이만큼 앞서 써 둔다
const MOST = 6, LIMIT = 15 * 60e3; // 한 번에 쓰는 날 수와 시간의 상한
const say = t => console.log(new Date().toISOString().slice(11, 19), t);

const read = (f, or) => { try { return JSON.parse(fs.readFileSync(`${DIR}/${f}.json`, 'utf8')); } catch { return or; } };
const write = (f, v) => fs.writeFileSync(`${DIR}/${f}.json`, JSON.stringify(v));
const pick = ({ n, day, t, who, loc, type, text, line, gesture, thought, memo, past, hint }) => ({ n, day, t, who, loc, type, text, line, gesture, thought, memo, past, hint: who === 'kai' ? hint : undefined });
/** 화면을 그리는 데 필요한 집 상태만 남긴다 */
const snap = S => ({
  zen: [S.ag.zen.loc, +S.ag.zen.asleep, +!!S.ag.zen.out?.work], kai: [S.ag.kai.loc, +S.ag.kai.asleep, +!!S.ag.kai.out?.work],
  light: Object.keys(S.rooms).filter(r => S.rooms[r].light), lock: Object.keys(S.rooms).filter(r => S.rooms[r].locked),
  tv: +S.tv, wash: +!!S.washer, w: S.weather, st: { ...S.ag.zen.stats, ...S.ag.kai.stats },
});

/** 하루를 써서 [이벤트, 집 상태] 목록으로 돌려준다. 세 번의 부탁 중 하나라도 실패하면 그날은 버린다. */
async function writeDay(S, list, calls) {
  const E = new Engine(S), out = []; let failed = null;
  E.onEvent = ev => out.push([pick(ev), snap(S)]);
  const mind = new AiMind(E, (p, what) => gemini.ask({ key: KEY, list }, p, { onLog: c => { calls.push({ ...c, what: `${S.day}일째 ${what}` }); say(`${c.ok ? '성공' : `실패 ${c.code} ${c.status ?? ''}`} ${c.model} ${what}`); }, onWait: s => say(`모두 붐벼서 ${s}초 기다림`) }), { onFail: e => { failed = e; } });
  await mind.prepare(); await mind.until(3);
  if (mind.ready < 3) throw failed ?? { code: 'incomplete' };
  const day = S.day;
  while (await E.tick(mind)) { if (out.length) out.at(-1)[1] = snap(S); }
  S.mem.push({ day, facts: facts(S, day), zenFacts: facts(S, day, 'zen'), kaiFacts: facts(S, day, 'kai'), zen: null, kai: null, spike: S.fired.some(f => S.t - f.t < 864e5) });
  S.mem = S.mem.slice(-90); delete S.deck;
  return out.filter(([e]) => e.day === day);
}
/** 읽을 시간과 이야기 속 공백에 비례해 실제 시각을 나눈다 */
function timing(out, from) {
  const w = out.map(([e], i) => { if (!i) return 0; const [p] = out[i - 1]; return 3 + .06 * ((p.line?.length ?? 0) + (p.thought?.length ?? 0) + (p.gesture?.length ?? 0)) + Math.min(6, 1.2 * Math.sqrt((e.t - p.t) / 60e3)); });
  const all = w.reduce((a, b) => a + b, 0) || 1; let at = 0;
  return w.map(x => Math.round(from + (at += x) / all * DAY * .94));
}

fs.mkdirSync(DIR, { recursive: true });
if (!KEY) { say('GEMINI_API_KEY가 아직 없습니다. 저장소 설정의 Secrets에 넣으면 다음 실행부터 시작합니다.'); process.exit(0); }
let state = read('state', null) ?? { S: Engine.fresh().S, until: 0 };
const live = read('live', { v: 1, days: [], mem: [], calls: [] }), talk = read('talk', []), began = Date.now();
let made = 0, error = null, list = [];
try {
  list = await gemini.models(KEY); if (!list.length) throw { code: 'no_model' };
  while (state.until < Date.now() + AHEAD && made < MOST && Date.now() - began < LIMIT) {
    const S = structuredClone(state.S), day = S.day, wd = weekday(S), out = await writeDay(S, list, live.calls);
    const from = Math.max(state.until, Date.now()), at = timing(out, from);
    state = { S, until: from + DAY };
    live.days.push({ day, wd, from, to: from + DAY, f: out.map(([e, s], i) => [at[i], e, s]) });
    out.forEach(([e], i) => { if (e.line) talk.push([at[i], e.day, e.t, e.who, e.line, +(e.type === 'message')]); });
    live.mem.push({ at: from + DAY, day }); made++; say(`${day}일째 완성, 장면 ${out.length}개`);
  }
} catch (e) { error = e?.code ?? String(e); say(`멈춤: ${error} ${e?.msg ?? ''}`); if (!e?.code) console.error(e); live.calls.push({ t: Date.now(), ms: 0, model: '', what: '이번 회차 중단', code: error, msg: e?.msg }); }
for (const m of live.mem) Object.assign(m, (({ facts, zen, kai }) => ({ facts, zen, kai }))(state.S.mem.find(x => x.day === m.day) ?? m));
live.mem = live.mem.slice(-90); live.calls = live.calls.slice(-80); live.updated = Date.now(); live.until = state.until;
live.days = live.days.filter(d => d.to > Date.now() - 5 * DAY);
write('state', state); write('live', live); write('talk', talk.slice(-5000));
say(`새로 쓴 날 ${made}일, 앞으로 ${Math.max(0, Math.round((state.until - Date.now()) / 60e3))}분 치 준비됨`);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'changed=true\n');
process.exit(0);
