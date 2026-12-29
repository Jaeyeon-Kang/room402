// 백그라운드 실행기. 깨어날 때마다 지난번에 멈춘 순간부터 지금까지를 한 순간씩 살게 한다. 지금보다 앞서 가지 않는다.
// 결과(state.json, live.json, talk.json)는 live 브랜치에 저장되고, 사이트는 있는 그대로 바로 보여 준다.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { logRow, TODO, World } from '../engine.js';
import { closeDay, decide } from '../agent.js';

// AI 갈아 끼우기: LLM_PROVIDER(연결 파일 이름), LLM_MODELS(쉼표로 구분한 모델 순서), LLM_SAFETY(안전 필터 설정 JSON). 비워 두면 Gemini 기본값
const { LLM_PROVIDER, LLM_MODELS, LLM_SAFETY } = process.env, llm = await import(`../${LLM_PROVIDER || 'gemini'}.js`), safety = LLM_SAFETY ? JSON.parse(LLM_SAFETY) : undefined;

const DIR = process.env.LIVE_DIR ?? 'data', KEY = (process.env.LLM_API_KEY || process.env.GEMINI_API_KEY)?.trim();
const WORLD = 14;              // 올리면 첫날부터 새로 시작한다
const MIN = 60e3;
const WATCH = !!process.env.WATCH; // 누가 보고 있어서 깨운 실행
const LIMIT = (WATCH ? 5 : 16) * MIN; // 한 번 실행하는 최대 시간. 보고 있으면 화면이 끝나기 전에 다음 실행을 부른다
const CAP = 10, IDLE = CAP * .4; // 하루에 쓸 돈(달러). 보는 사람이 없을 때는 IDLE까지만 쓰고 나머지는 볼 때를 위해 남긴다
const say = t => console.log(new Date().toISOString().slice(11, 19), t);
const read = (f, or) => { try { return JSON.parse(fs.readFileSync(`${DIR}/${f}.json`, 'utf8')); } catch { return or; } };
const write = (f, v) => fs.writeFileSync(`${DIR}/${f}.json`, JSON.stringify(v));

/** 화면에 필요한 것만 남긴다 */
const pick = ({ n, day, t, who, loc, type, text, line, gesture, thought, memo, past, hint }) => ({ n, day, t, who, loc, type, text, line, gesture, thought, memo, past, hint: who === 'kai' ? hint : undefined });
const snap = S => ({
  ...Object.fromEntries(['zen', 'kai'].map(id => { const a = S.ag[id]; return [id, [a.loc, +a.asleep, +!!a.out?.work, +!!a.door]]; })),
  light: Object.keys(S.rooms).filter(r => S.rooms[r].light), lock: Object.keys(S.rooms).filter(r => S.rooms[r].locked), tv: +S.tv, wash: +!!S.washer, w: S.weather, trip: S.trip?.where, st: { ...S.ag.zen.stats, ...S.ag.kai.stats },
});
/** 이야기 속 시간이 실제로 얼마나 걸리는가. 같이 있을 때 오가는 말은 실제와 같은 속도, 조용한 시간은 절반, 둘 다 없거나 자면 건너뛴다. */
const mode = W => (W.hears() ? 'near' : !W.awakeHome().length ? 'empty' : 'alone');
function pace(gap, how) {
  if (WATCH) return Math.min(gap, { near: 8e3, alone: 8e3, empty: 1e3 }[how]); // 보고 있을 때: 한 장면에 8초, 둘 다 자거나 나가 있으면(AI를 부르지 않는다) 바로 건너뛴다
  if (how === 'empty') return Math.min(gap / 2, 4 * MIN);
  const free = how === 'near' ? 2 * MIN : MIN; return Math.min(gap, free) + Math.max(0, gap - free) / 2;
}

fs.mkdirSync(DIR, { recursive: true });
if (!KEY) { say('GEMINI_API_KEY가 아직 없습니다. 저장소 설정의 Secrets에 넣으면 다음 실행부터 시작합니다.'); process.exit(0); }
const old = read('state', null), keep = old?.world === WORLD;
const st = keep ? old : { world: WORLD, S: World.fresh().S, at: 0, t: 0 }; // at: 마지막 장면의 실제 시각, t: 그 장면의 이야기 속 시각
const live = keep ? read('live', null) : { v: 2, f: [], mem: [], calls: [] }, talk = keep ? read('talk', []) : [], log = keep ? read('log', []) : []; // log: 말과 행동, 속마음을 처음부터 모두 남긴 기록
const today = () => new Date(Date.now() + 540 * MIN).toISOString().slice(0, 10), spend = old?.spend ?? { day: today(), usd: 0, all: 0 }; // 한국 날짜로 센다. 세계를 새로 시작해도 이어 센다
function pay(usd = 0) { if (spend.day !== today()) { spend.day = today(); spend.usd = 0; } spend.usd += usd; spend.all += usd; return spend.usd; }
const W = new World(st.S), began = Date.now(); let turns = 0, error = null; const used = { put: 0, hit: 0 };
if (st.at > began) { for (const x of [...live.f, ...talk]) x[0] = Math.min(x[0], began); for (const m of live.mem) m.at = Math.min(m.at, began); st.at = began; } // 앞서 가 있던 이야기는 지금 다 보여 준다
if (st.at) st.at = Math.max(st.at, WATCH ? began : began - 12 * 60 * MIN); // 반나절 넘게 못 깨어났으면 그 앞은 건너뛴다
/** 다음 순간이 실제로 언제 오는가 */
const due = () => (st.turn || st.close || !st.t ? 0 : st.at + pace(Math.min(W.S.ag.zen.wake, W.S.ag.kai.wake, W.due()[0]) - st.t, st.how));
/** 사람이 누른 사건을 누른 차례대로 가져온다(.github/workflows/event.yml의 실행 목록). st.event: 어디까지 가져왔는지 */
st.event ??= old?.event ?? 0; let looked = 0;
async function gather() {
  const { GITHUB_REPOSITORY: repo, GITHUB_TOKEN: token, GITHUB_API_URL: api } = process.env; if (!repo || !token || Date.now() - looked < 10e3) return; looked = Date.now();
  const r = await fetch(`${api}/repos/${repo}/actions/workflows/event.yml/runs?per_page=30`, { headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(5e3) }).then(r => (r.ok ? r.json() : null)).catch(() => null);
  for (const { id, display_title: t } of (r?.workflow_runs ?? []).filter(x => x.id > st.event).reverse()) {
    const k = t.split('|')[0].trim(), text = t.slice(t.indexOf('|') + 1).replace(/\s+/g, ' ').trim().slice(0, 80); st.event = id;
    if (TODO.includes(k) && (k !== 'say' || text)) { W.S.todo.push(k === 'say' ? { k, text } : { k }); say(`사건: ${k}`); }
  }
}
let saved = Date.now();
function flush(end) {
  if (!keep && !turns) return; // 새 세계는 첫 장면이 나온 뒤에야 옛 기록을 대신한다. 한도가 차기 전에는 옛 기록을 그대로 둔다
  for (const m of live.mem) Object.assign(m, (({ facts, zen, kai, zenEvent, kaiEvent, zenPast, kaiPast, zenGoal, kaiGoal, st }) => ({ facts, zen, kai, zenEvent, kaiEvent, zenPast, kaiPast, zenGoal, kaiGoal, st }))(W.S.mem.find(x => x.day === m.day) ?? m));
  live.f = live.f.filter(f => f[0] > Date.now() - 14 * 60 * MIN).slice(-900); live.mem = live.mem.slice(-90); live.calls = live.calls.slice(-80); live.updated = Date.now(); live.rest = error === 'budget' ? (pay() >= CAP ? Date.parse(today()) + 900 * MIN : 0) : error === 'daily' && llm.resetAt ? llm.resetAt() : error ? Date.now() + 10 * MIN : 0; live.why = live.rest ? error : null; live.spend = { ...spend, cap: CAP }; st.spend = spend; delete live.until; delete live.next; // 막혔으면 10분 뒤에나 다시 깨우게 한다
  live.mind = Object.fromEntries(['zen', 'kai'].map(id => [id, { self: W.S.self?.[id], view: W.S.view[id], goal: [W.S.goals[id]?.next?.text, W.S.goals[id]?.hold?.text].filter(Boolean) }]));
  live.traces = W.S.traces.map(x => [x.room, x.text]);
  st.S = W.S; st.rest = Object.fromEntries(Object.entries(llm.rest ?? {}).filter(([, t]) => t > Date.now() + 5 * MIN)); st.kept = Object.fromEntries(Object.entries(llm.kept ?? {}).filter(([, k]) => k.until > Date.now())); write('state', st); write('live', live); write('talk', talk.slice(-6000));
  if (end) { const from = log.at(-1)?.[0] ?? 0; for (const e of W.S.log) { const row = e.n > from && logRow(e); if (row) log.push(row); } write('log', log.slice(-12000)); }
  if (process.env.SAVE) execFileSync('bash', ['live/save.sh'], { stdio: 'inherit' }); saved = Date.now();
}
W.onEvent = ev => {
  st.at = Math.round(Math.max(st.at + (st.t ? pace(ev.t - st.t, st.how) : 0), live.f.length ? 0 : Date.now())); st.t = ev.t; st.how = mode(W);
  live.f.push([st.at, pick(ev), snap(W.S)]);
  if (ev.line && ev.type !== 'mutter') talk.push([st.at, ev.day, ev.t, ev.who, ev.line, +(ev.type === 'message')]);
};
try {
  Object.assign(llm.rest ?? {}, st.rest); Object.assign(llm.kept ?? {}, st.kept);
  const list = LLM_MODELS ? LLM_MODELS.split(',').map(m => m.trim()) : await llm.models(KEY); if (!list.length) throw { code: 'no_model' };
  const small = list.filter(m => llm.light?.(m)), main = list.filter(m => !small.includes(m)); // 큰 모델은 중요한 순간에만 쓴다. 일기는 오래 남으므로 다른 모델에게 맡기지 않고 풀릴 때까지 기다린다
  const pickList = how => (!small.length || !main.length ? list : how === 'diary' ? main.slice(0, 1) : how ? list : small);
  const ask = (p, what, how) => { if (pay() >= (WATCH ? CAP : IDLE)) throw { code: 'budget', msg: `오늘 ${spend.usd.toFixed(3)}달러` }; return llm.ask({ key: KEY, list: pickList(how), safety }, p, { hold: WATCH, alive: () => Date.now() - began < LIMIT + 2 * MIN, onLog: c => { pay(c.usd); used.put += c.put ?? 0; used.hit += c.hit ?? 0; live.calls.push({ ...c, what }); if (!c.ok) say(`실패 ${c.code} ${c.status ?? ''} ${c.model} ${c.msg ?? ''}`); }, onWait: s => say(`모두 붐벼서 ${s}초 기다림`) }); };
  while (Date.now() - began < LIMIT) {
    // 부탁이 실패하면 그 순간을 지어내지 않고, 다음 실행 때 같은 순간부터 다시 묻는다
    if (st.close) { await closeDay(W, st.close, ask); live.mem.push({ at: st.at, day: st.close }); say(`${st.close}일째를 돌아봄`); st.close = 0; continue; }
    if (!st.turn) {
      const wait = due() - Date.now(); // 아직 오지 않은 순간은 정하지 않는다
      if (wait > 0) {
        if (!WATCH) { say('지금까지 따라잡음'); break; }
        flush(); await new Promise(r => setTimeout(r, wait)); continue;
      }
      await gather(); const day = W.S.day; st.turn = W.advance(); if (!st.turn) { st.close = day; continue; }
    }
    const turn = await decide(W, st.turn, ask); W.resolve(st.turn, turn); st.turn = null; st.how = mode(W); turns++;
    if (live.f.length) live.f.at(-1)[2] = snap(W.S);
    if (Date.now() - saved > 20e3) flush(); // 따라잡는 동안에도 진행된 데까지 바로 보이게
  }
} catch (e) { error = e?.code ?? String(e); say(`멈춤: ${error} ${e?.msg ?? ''}`); if (!e?.code) console.error(e); if (error === 'cancelled') error = null; else if (error !== 'budget') live.calls.push({ t: Date.now(), ms: 0, model: '', what: '이번 회차 중단', code: error, msg: e?.msg }); }
flush(true);
say(`보낸 글 ${used.put}, 그중 깎인 것 ${used.hit}`); say(`쓴 돈: 오늘 ${spend.usd.toFixed(4)}달러, 모두 ${spend.all.toFixed(4)}달러`);
say(`판단 ${turns}번, 이야기 속 ${W.S.day}일째 ${new Date(W.S.t).toISOString().slice(11, 16)}`);
process.exit(0);
