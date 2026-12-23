// 시작점. 서버가 써 둔 이야기가 있으면 실시간으로 보여 주고, 없으면 이 화면에서 직접 돌린다.
import { Engine, facts, HOUR } from './engine.js';
import { AiMind } from './ai.js';
import * as gemini from './gemini.js';
import { $, addScene, bubble, callsText, clearScenes, drawCalls, drawDiary, drawTalk, drawWorld, esc, setTab, tab, toEnd, whenTab } from './view.js';
import { liveCalls, loadLive, startLive } from './live.js';

const KEY = 'room402.v1', GKEY = 'room402.gemini', TKEY = 'room402.talk', CKEY = 'room402.calls';
const box = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
// claude.ai 안에서는 Claude를, 그 밖(Vercel 등)에서는 보는 사람이 넣은 Gemini 키를 쓴다.
const own = !window.claude; document.body.dataset.host = own ? 'own' : 'cl';
let gem = own ? box.get(GKEY) : null, E, mind, sample = null, playing = false, busy = false, note = null, ended = 0, live = false;
let store = null, storeOpen = false, dirty = false, saving = false, talk = [], calls = box.get(CKEY) ?? [];

// ── 지금 화면의 맨 아래: 시작, 준비 중, 끝남, 오류를 모두 이 자리에서 알린다 ──
const HELP = '<button type="button" class="link" data-help>사용법 보기</button>';
const KEYFORM = `<h2>젠이츠와 카이가쿠가 사는 402호</h2><p>AI 둘이 각자 한 사람씩 맡아서 알아서 살아가요. 시작하려면 구글의 무료 AI 키가 필요해요.</p>
<form id="key" autocomplete="off"><ol><li><b><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">구글 AI Studio 열기</a></b><p>로그인한 뒤 API 키를 복사해요.</p></li><li><label for="gkey"><b>복사한 키 붙여 넣기</b></label><input id="gkey" type="password" autocomplete="off" spellcheck="false"><p id="kmsg" role="status" hidden></p></li></ol>
<button class="go" id="kok">연결하고 시작</button><p class="fine">키는 이 브라우저에만 저장되고 구글로만 전송돼요.</p></form>${HELP}`;
const INTRO = `<h2>젠이츠와 카이가쿠가 사는 402호</h2><p>AI 둘이 각자 한 사람씩 맡아서 알아서 살아가요. 우리는 지켜보기만 하면 돼요.</p><button class="go" data-play>시작</button>${HELP}`;
function draw() {
  const S = E.S, fresh = !S.log.length, noKey = own && !gem, first = noKey || (fresh && !playing && !note);
  drawWorld(S);
  $('start').hidden = !first; const kind = noKey ? 'key' : 'intro'; if (first && $('start').dataset.v !== kind) { $('start').dataset.v = kind; $('start').innerHTML = noKey ? KEYFORM : INTRO; }
  $('play').hidden = first; $('play').textContent = playing ? '일시정지' : '이어보기'; $('play').classList.toggle('on', !playing);
  $('krow').hidden = !gem; const stick = $('now').scrollHeight - $('now').scrollTop - $('now').clientHeight < 90;
  const card = (t, b) => `<div class="card"><p>${t}</p>${b ? `<button class="go" data-play>${b}</button>` : ''}</div>`;
  $('cta').innerHTML = first ? '' : note?.bad ? card(`<b class="bad">${esc(note.text)}</b>`, playing ? '' : '다시 시도') : note ? `<div class="card wait"><p class="dots"><i></i><i></i><i></i></p><p>${esc(note.text)}</p></div>`
    : playing ? '<p class="dots" aria-label="진행 중"><i></i><i></i><i></i></p>' : ended ? card(`${ended}일째가 끝났어요.`, `${S.day}일째 보기`) : card('여기서 멈춰 있어요.', '이어보기');
  if (first && !document.activeElement?.closest('#start')) $('now').scrollTop = 0; else if (stick) toEnd($('now'));
}
const tell = (text, bad) => { note = text ? { text, bad } : null; draw(); };

// ── 저장: 매 턴 이 기기에, 가끔 계정 저장소에 ──
const pack = (n = 200) => ({ S: { ...E.S, log: E.S.log.slice(-n) }, thoughts: $('secret').checked, playing, ended, at: Date.now() });
function save() { dirty = true; box.set(KEY, pack()); }
async function push() {
  if (!store || !storeOpen || !dirty || saving) return;
  saving = true; dirty = false;
  try { const p = pack(90); await store.set({ at: p.at, json: JSON.stringify(p) }); } catch { dirty = true; }
  saving = false;
}
// 예전 샘플 대사로만 돌린 기록은 이어받지 않는다
const good = p => (p?.S?.v === 1 && (p.S.deck || p.S.mem.some(m => m.zen)) ? p : null);
const spoken = ev => [ev.day, ev.t, ev.who, ev.line, ev.type === 'message' ? 1 : 0];
function open(S) {
  E = new Engine(S);
  const old = (box.get(TKEY) ?? []).filter(x => x[1] <= S.t), last = old.at(-1)?.[1] ?? 0; talk = old.concat(S.log.filter(e => e.line && e.t > last).map(spoken));
  E.onEvent = ev => { addScene(ev); bubble(ev); if (ev.line) { talk.push(spoken(ev)); talk = talk.slice(-2000); box.set(TKEY, talk); if (tab === 'talk') show('talk'); } };
  setMind(); clearScenes(); S.log.forEach(addScene); if (tab !== 'now') show(tab, 'open');
}
function load(p) { open(p.S); ended = p.ended ?? 0; $('secret').checked = p.thoughts !== false; thoughts(); return p.playing && (own ? !!gem : mind.ready === 3); }
function show(t, how) {
  if (t === 'talk') drawTalk(talk, how); if (t === 'diary') drawDiary(E.S.mem);
  if (t === 'more') drawCalls(calls);
}

// ── AI 부르기 ──
const COPY = {
  not_granted: 'Claude를 써도 된다고 허용해야 볼 수 있어요.', sampling_disabled: '이 계정에서는 Claude를 쓸 수 없어요.', rate_limited: 'Claude 사용 한도에 걸렸어요. 잠시 뒤에 다시 눌러 주세요.',
  session_expired: '다시 로그인한 뒤 눌러 주세요.', refused: 'AI가 이번 장면을 쓰지 않았어요. 다시 누르면 새로 부탁해요.', bad_key: '키가 맞지 않아요. 더보기에서 키를 지우고 다시 넣어 주세요.', no_model: '이 키로 쓸 수 있는 AI가 없어요. 다른 키를 넣어 주세요.',
  no_free: '이 키로는 무료로 쓸 수 없어요. 다른 키를 넣어 주세요.', minute: '구글이 잠깐 쉬어 가라고 해요. 몇 분 뒤에 눌러 주세요.', overloaded: '구글 AI가 한참 동안 모두 붐벼요. 몇 분 뒤에 눌러 주세요.', network: '구글에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.',
};
const fail = e => tell(e?.code === 'daily' ? `오늘 무료 사용량을 다 썼어요. ${gemini.resetTime()}쯤 다시 볼 수 있어요.` : COPY[e?.code] ?? '답을 받지 못했어요. 다시 눌러 주세요.', true);
function logCall(c) { calls.push(c); calls = calls.slice(-200); box.set(CKEY, calls); if (tab === 'more') show('more'); }
const askGemini = (p, what, alive) => gemini.ask(gem, p, { alive, onLog: c => logCall({ ...c, what }), onWait: s => alive() && tell(`구글 AI가 지금 다 붐벼요. ${s}초 뒤에 다시 시도해요.`) });
async function askClaude(p, what) {
  if (!sample) throw { code: 'sampling_disabled' };
  const t = Date.now();
  try { const r = await sample.json(p, { cache: false }); logCall({ t, ms: Date.now() - t, model: 'Claude', what, ok: 1 }); return r; }
  catch (e) { logCall({ t, ms: Date.now() - t, model: 'Claude', what, code: e?.code, msg: e?.message }); throw e; }
}
function setMind() {
  const m = mind = new AiMind(E, (p, what) => own ? askGemini(p, what, () => m === mind) : askClaude(p, what), {
    onRound: () => { if (m === mind) { tell(null); save(); } }, onFail: e => { if (m === mind && m.ready) fail(e); },
  });
}
/** 오늘 하루치를 AI에게 부탁한다. claude.ai에서는 버튼을 눌렀을 때만 불린다. */
async function ensureDay() {
  if (mind.ready === 3) return true;
  const m = mind; if (!m.ready) tell(`${E.S.day}일째 하루를 준비하고 있어요. 1분쯤 걸려요.`);
  try { await m.prepare(); return m === mind; } catch (e) { if (m === mind) { setMind(); playing = false; fail(e); } return false; }
}

// ── 진행 ──
const nap = ms => new Promise(r => setTimeout(r, ms));
const pace = ev => Math.min(6500, 1300 + 50 * ((ev?.line?.length ?? 0) + (ev?.thought?.length ?? 0))); // 읽을 글이 길수록 오래 머문다
function endDay(day) {
  const S = E.S;
  S.mem.push({ day, facts: facts(S, day), zenFacts: facts(S, day, 'zen'), kaiFacts: facts(S, day, 'kai'), zen: null, kai: null, spike: S.fired.some(f => S.t - f.t < 24 * HOUR) });
  if (S.mem.length > 60) S.mem.shift();
  setMind(); if (!own) { playing = false; ended = day; } if (tab === 'diary') show('diary'); setTimeout(push, 50);
}
async function run() {
  if (busy) return; busy = true; const eng = E;
  while (playing && eng === E) {
    if (!mind.ready && !(await ensureDay())) { if (eng === E) playing = false; break; }
    if (mind.ready < 3) ensureDay();
    if (!playing || eng !== E) break;
    const day = E.S.day, more = await eng.tick(mind);
    if (eng !== E) break;
    if (!more) endDay(day);
    draw(); save();
    for (let left = more ? pace(E.S.log.at(-1)) : 300; left > 0 && playing; left -= 100) await nap(100);
  }
  busy = false; draw(); save(); push(); if (eng !== E && playing) run();
}
function toggle() { playing = !playing; if (playing) ended = 0; note = null; draw(); toEnd($('now')); save(); if (playing) run(); }
$('play').onclick = toggle;
$('now').addEventListener('click', e => { if (e.target.closest('[data-play]')) toggle(); });
$('talk').onclick = e => { if ('older' in e.target.dataset) show('talk', 'older'); };

// ── 더보기 ──
const thoughts = () => document.body.classList.toggle('mute', !$('secret').checked);
$('secret').onchange = () => { thoughts(); if (!live) save(); };
$('copy').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(callsText(live ? liveCalls() : calls)); b.textContent = '복사했어요'; } catch { b.textContent = '복사하지 못했어요'; } setTimeout(() => { b.textContent = '기록 복사'; }, 2500); };
$('kdel').onclick = () => { gem = null; box.set(GKEY, null); playing = false; note = null; setMind(); save(); draw(); setTab('now'); };
let sure; $('reset').onclick = e => {
  const b = e.currentTarget, calm = () => { b.classList.remove('sure'); b.textContent = '다시 시작'; };
  clearTimeout(sure);
  if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = '정말 지우기'; sure = setTimeout(calm, 4000); return; }
  calm(); playing = false; ended = 0; note = null; box.set(TKEY, null); open(Engine.fresh().S); draw(); save(); push(); setTab('now');
};
$('start').addEventListener('submit', async e => {
  e.preventDefault(); const key = $('gkey').value.trim(), msg = t => { $('kmsg').textContent = t; $('kmsg').hidden = !t; }; if (!key) return msg('키를 붙여 넣어 주세요.');
  $('kok').disabled = true; $('kok').textContent = '확인하는 중'; msg('');
  try { const list = await gemini.models(key); if (!list.length) throw { code: 'no_model' }; gem = { key, list }; box.set(GKEY, gem); playing = true; draw(); run(); }
  catch (x) { $('kok').disabled = false; $('kok').textContent = '연결하고 시작'; msg(x?.code === 'bad_key' ? '키가 맞지 않아요. 앞뒤가 잘리지 않았는지 확인해 주세요.' : COPY[x?.code] ?? '확인하지 못했어요. 잠시 뒤에 다시 해 주세요.'); }
});

// ── 여는 순서: 실시간 이야기가 있으면 그것부터, 없으면 저장된 곳부터 ──
const cap = n => Promise.resolve(window.claude?.use?.(n)).catch(() => null);
async function boot() {
  setTab('now');
  const found = own ? await loadLive() : null;
  if (found) { live = true; return startLive(found); }
  whenTab(t => show(t, 'open'));
  const begin = go => { playing = go; draw(); if ($('start').hidden) toEnd($('now')); if (go) run(); }, local = good(box.get(KEY));
  cap('sample').then(s => { sample = s ?? null; });
  if (gem) gemini.models(gem.key).then(list => { if (gem && list.length) { gem.list = list; box.set(GKEY, gem); } }).catch(() => {}); // 모델은 수시로 바뀐다
  if (local) begin(load(local)); else { open(Engine.fresh().S); begin(false); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) push(); }); setInterval(push, 60e3);
  if (own) setInterval(async () => { if (await loadLive()) location.reload(); }, 60e3); // 서버가 쓰기 시작하면 실시간으로 바꾼다
  const [db, user] = await Promise.all([cap('db'), cap('user')]); if (!db || !user) return;
  const id = await user.id(); if (!id) return;
  store = db.doc('data/users/' + id + '/room402');
  const snap = await store.get(); if (!snap.exists && snap.metadata?.fromCache) return;
  storeOpen = true; let p = null; try { p = snap.exists ? good(JSON.parse(snap.data().json)) : null; } catch {}
  if (p && (local ? p.at > local.at && p.S.seq !== E.S.seq : !E.S.turns && !busy)) begin(load(p));
}
boot().catch(() => {});

// ── 새 버전이 올라오면 저절로 새로고침한다 ──
if (own) {
  const page = () => fetch('./', { cache: 'no-store' }).then(r => (r.ok ? r.text() : null)).catch(() => null);
  page().then(first => { if (!first) return; const check = async () => { const t = await page(); if (t && t !== first && !document.querySelector('dialog[open]')) location.reload(); }; setInterval(check, 10 * 60e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); });
}
