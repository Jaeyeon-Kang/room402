import { Engine, NAME, ROOM, STAT, WD, hhmm, hour, weekday, facts, HOUR } from './engine.js';
import { AiMind } from './ai.js';
import * as gemini from './gemini.js';

const $ = id => document.getElementById(id);
const ICON = { zen: '⚡', kai: '🌩️' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const KEY = 'room402.v1', GKEY = 'room402.gemini';
// claude.ai 안에서는 Claude를, 그 밖(Vercel 등)에서는 보는 사람이 넣은 Gemini 키를 쓴다.
const own = !window.claude;
document.body.dataset.host = own ? 'own' : 'cl';
let gem = null; if (own) try { gem = JSON.parse(localStorage.getItem(GKEY)); } catch {}
let E, mind, sample = null, playing = false, busy = false, store = null, storeOpen = false, dirty = false, saving = false;

// ── 집 그림 ──
const BOX = { kai: [110, 8, 182, 178], zen: [300, 8, 182, 178], bath: [490, 8, 142, 178], entrance: [110, 194, 112, 218], kitchen: [230, 194, 150, 218], living: [388, 194, 244, 218] };
const SPOT = { kai: [[160, 140], [240, 140]], zen: [[350, 140], [430, 140]], bath: [[528, 146], [594, 146]], entrance: [[166, 285], [166, 350]], kitchen: [[270, 340], [340, 340]], living: [[450, 312], [560, 312]], out: [[52, 180], [52, 262]] };
$('plan').querySelector('svg').innerHTML = Object.entries(BOX).map(([k, [x, y, w, h]]) => `<rect class="rm" id="r-${k}" x="${x}" y="${y}" width="${w}" height="${h}" rx="14"/>`).join('') +
  `<g fill="none" stroke="#1f1d2b" stroke-width="2.5" stroke-linejoin="round" opacity=".32"><rect x="124" y="46" width="66" height="50" rx="7"/><path d="M124 62h66"/><rect x="222" y="46" width="56" height="24" rx="4"/><circle cx="250" cy="84" r="8"/>
<rect x="402" y="46" width="66" height="50" rx="7"/><path d="M402 62h66"/><rect x="314" y="46" width="62" height="24" rx="4"/><circle cx="345" cy="84" r="8"/><rect x="502" y="46" width="62" height="40" rx="18"/><rect x="580" y="46" width="38" height="40" rx="6"/>
<path d="M124 240h38M124 254h38"/><rect x="244" y="232" width="122" height="36" rx="6"/><circle cx="264" cy="250" r="9"/><circle cx="290" cy="250" r="9"/><rect x="322" y="239" width="34" height="22" rx="5"/>
<rect x="410" y="352" width="120" height="44" rx="12"/><path d="M470 352v44"/><circle cx="590" cy="375" r="22"/></g>
<circle id="wash" cx="599" cy="66" r="11" fill="none" stroke="#1f1d2b" stroke-width="2.5" stroke-opacity=".4"/><rect id="tv" x="420" y="232" width="110" height="9" rx="4"/>`;
for (const [k, [x, y]] of Object.entries({ ...BOX, out: [4, 8] })) { const n = document.createElement('span'); n.className = 'nm'; n.id = 'n-' + k; n.style.cssText = `left:${(x + 13) / 6.4}%;top:${(y + 11) / 4.2}%`; $('plan').append(n); }

const SKY = h => (h < 5 ? '#4a4180' : h < 7 ? '#f5b48c' : h < 16 ? '#a9daf0' : h < 19 ? '#f49a6c' : h < 21 ? '#8577bf' : '#4a4180');
let sayTimer;
function drawPlan() {
  const S = E.S, h = hour(S), night = h < 5 || h >= 19, wet = /비|폭우/.test(S.weather);
  $('sky').style.setProperty('--s', wet && !night ? '#a9bccb' : SKY(h)); $('sky').style.setProperty('--off', night ? '#7d76b3' : wet ? '#eef1f4' : '#fff');
  $('plan').style.color = night ? '#fff' : '#1f1d2b'; $('plan').classList.toggle('rain', wet);
  for (const k of ['out', ...Object.keys(S.rooms)]) {
    const r = S.rooms[k], n = $('n-' + k); n.textContent = ROOM[k][0] + (r?.locked ? ' 🔒' : '');
    if (r) { $('r-' + k).style.fill = r.light ? '#ffd84a' : 'var(--off)'; n.classList.toggle('on', r.light); }
  }
  $('tv').style.fill = S.tv ? '#3fa9e0' : '#1f1d2b55'; $('wash').style.fill = S.washer ? '#8fd3f0' : 'none';
  for (const [id, el, i] of [['zen', $('tz'), 0], ['kai', $('tk'), 1]]) { const a = S.ag[id], [x, y] = SPOT[a.loc][i]; el.style.left = x / 6.4 + '%'; el.style.top = y / 4.2 + '%'; el.classList.toggle('zz', a.asleep); }
  $('where').innerHTML = ['zen', 'kai'].map(id => { const a = S.ag[id]; return `<p><b>${ICON[id]} ${NAME[id]}</b> ${a.loc === 'out' ? (a.out?.work ? '회사에 있어요' : '밖에 나갔어요') : a.asleep ? '자고 있어요' : `${a.loc === id ? '자기 방' : ROOM[a.loc][0]}<span>에 있어요</span>`}</p>`; }).join('');
}
function say(ev) {
  const el = $('say'); clearTimeout(sayTimer);
  if (!ev?.line) { el.hidden = true; return; }
  const [x, y] = SPOT[ev.loc][ev.who === 'zen' ? 0 : 1];
  el.textContent = ev.line; el.className = ev.who; el.hidden = false; el.style.left = Math.max(30, Math.min(70, x / 6.4)) + '%'; el.style.top = y / 4.2 - 8 + '%';
  sayTimer = setTimeout(() => { el.hidden = true; }, 4500);
}

// ── 대화 ──
let lastDay = 0;
const clock = t => { const [h, m] = hhmm(t).split(':'); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${m}`; };
function addEvent(ev) {
  const box = $('log'), stick = box.scrollHeight - box.scrollTop - box.clientHeight < 120; let html = '';
  if (ev.day !== lastDay) { lastDay = ev.day; html += `<li class="day">${ev.day}일째</li>`; }
  if (ev.who === 'sys') html += `<li class="sys">${clock(ev.t)} ${esc(ev.text)}</li>`;
  else {
    const act = [ev.gesture, ev.text].filter(Boolean).map(esc).join(' '), box = (name, t) => (t ? `<p class="s"><b>${name}</b>${esc(t)}</p>` : '');
    html += `<li class="m ${ev.who}"><div class="h"><b>${NAME[ev.who]}</b><span>${ev.type === 'message' ? '문자' : ROOM[ev.loc][0]}</span><time>${clock(ev.t)}</time></div>${ev.line ? `<p class="l">${esc(ev.line)}</p>` : ''}${act ? `<p class="a">${act}</p>` : ''}${box('밖에서 있었던 일', ev.memo)}${box('떠오른 장면', ev.past)}${ev.who === 'kai' ? box('문득', ev.hint) : ''}${box('속마음', ev.thought)}</li>`;
  }
  box.insertAdjacentHTML('beforeend', html);
  while (box.children.length > 260) box.firstChild.remove();
  if (stick) box.scrollTop = box.scrollHeight;
}
function redrawLog() { $('log').textContent = ''; lastDay = 0; E.S.log.forEach(addEvent); $('log').scrollTop = $('log').scrollHeight; }

// ── 상태와 버튼 ──
$('stats').innerHTML = [['zen', 'z'], ['kai', 'k']].map(([id, c]) => `<div class="who ${c}"><h2>${ICON[id]} ${NAME[id]}</h2>${Object.entries(STAT).filter(([, s]) => s[0] === id).map(([k, s]) => `<div class="g"><span>${s[1]}</span><div class="bar"><i id="b-${k}"></i></div><b id="v-${k}"></b></div>`).join('')}</div>`).join('');
const tell = html => { $('wait').innerHTML = html ?? ''; };
function draw() {
  const S = E.S, fresh = !S.turns, noKey = own && !gem;
  drawPlan();
  $('clock').innerHTML = `<b>${S.day}일째</b>${WD[weekday(S)]}요일 ${clock(S.t)}<span>${S.weather}</span>`;
  for (const k of Object.keys(STAT)) { const v = S.ag[STAT[k][0]].stats[k]; $('b-' + k).style.width = v + '%'; $('v-' + k).textContent = v; }
  $('play').textContent = playing ? '일시정지' : fresh ? '시작' : own || mind.ready ? '계속' : '다음 날 보기';
  $('krow').hidden = !gem; $('ctl').hidden = noKey;
  const empty = noKey || (fresh && !S.log.length); $('start').hidden = !empty; $('log').hidden = empty;
  if (empty && $('start').dataset.v !== String(noKey)) { $('start').dataset.v = noKey; $('start').innerHTML = noKey ? KEYFORM : INTRO; }
}
const MORE = '<button type="button" class="link" data-help>사용법 자세히 보기</button>';
const INTRO = `<h2>젠이츠와 카이가쿠가 사는 402호</h2><p>AI 둘이 각자 한 사람씩 맡아서 알아서 살아가요. 우리는 지켜보기만 하면 돼요.</p>
<ol><li><b>아래 "시작"을 눌러요</b><p>첫 장면이 나오기까지 1분쯤 걸려요.</p></li><li><b>두 사람의 하루를 구경해요</b><p>색칠된 말풍선은 한 말, 점선 상자는 속마음이에요.</p></li><li><b>멈추고 싶을 때 "일시정지"</b><p>창을 닫아도 멈춘 곳부터 이어져요.</p></li></ol>${MORE}`;
const KEYFORM = `<h2>젠이츠와 카이가쿠가 사는 402호</h2><p>AI 둘이 각자 한 사람씩 맡아서 알아서 살아가요. 시작하려면 구글의 무료 AI 키가 필요해요.</p>
<form id="key" autocomplete="off"><ol><li><b><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">구글 AI Studio 열기</a></b><p>로그인한 뒤 API 키를 복사해요.</p></li>
<li><label for="gkey"><b>복사한 키 붙여 넣기</b></label><input id="gkey" type="password" autocomplete="off" spellcheck="false"><p id="kmsg" role="status" hidden></p></li>
<li><button class="go" id="kok">연결하고 시작</button><p>키는 이 브라우저에만 저장되고 구글로만 전송돼요.</p></li></ol></form>${MORE}`;

// ── 저장: 매 턴 이 기기에, 가끔 계정 저장소에 ──
const pack = (n = 200) => ({ S: { ...E.S, log: E.S.log.slice(-n) }, secret: $('secret').checked, playing, at: Date.now() });
function save() { dirty = true; try { localStorage.setItem(KEY, JSON.stringify(pack())); } catch {} }
async function push() {
  if (!store || !storeOpen || !dirty || saving) return;
  saving = true; dirty = false;
  try { const p = pack(90); await store.set({ at: p.at, json: JSON.stringify(p) }); } catch { dirty = true; }
  saving = false;
}
// 예전 샘플 대사로만 돌린 기록(deck 없음)은 이어받지 않는다
const read = s => { try { const p = JSON.parse(s); return p?.S?.v === 1 && p.S.deck ? p : null; } catch { return null; } };
function open(S) { E = new Engine(S); E.onEvent = ev => { addEvent(ev); say(ev); }; setMind(); redrawLog(); }
function load(p) { open(p.S); $('secret').checked = p.secret !== false; $('log').classList.toggle('pub', !$('secret').checked); return p.playing && (own ? !!gem : mind.ready === 3); }

// ── 진행 ──
const COPY = {
  not_granted: 'Claude를 써도 된다고 허용해야 시작할 수 있어요.', sampling_disabled: '이 계정에서는 Claude를 쓸 수 없어요.', rate_limited: 'Claude 사용 한도에 걸렸어요. 잠시 뒤에 다시 눌러 주세요.',
  session_expired: '다시 로그인한 뒤 눌러 주세요.', refused: 'AI가 이번 장면을 쓰지 않았어요. 다시 누르면 새로 부탁해요.', bad_key: '키가 맞지 않아요. 설정에서 키를 지우고 다시 넣어 주세요.',
  no_model: '이 키로 쓸 수 있는 AI가 없어요. 다른 키를 넣어 주세요.', no_free: '이 키로는 무료로 쓸 수 없어요. 다른 키를 넣어 주세요.', minute: '구글이 잠깐 쉬어 가라고 해요. 몇 분 뒤에 눌러 주세요.', overloaded: '구글 서버가 붐벼요. 잠시 뒤에 눌러 주세요.', network: '구글에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.',
};
const fail = e => tell(`<b>${esc(e?.code === 'daily' ? `오늘 무료 사용량을 다 썼어요. ${gemini.resetTime()}쯤 다시 쓸 수 있어요.` : COPY[e?.code] ?? '답을 받지 못했어요. 다시 눌러 주세요.')}</b>`);
const keep = () => { try { gem ? localStorage.setItem(GKEY, JSON.stringify(gem)) : localStorage.removeItem(GKEY); } catch {} };
/** 고른 모델을 못 쓰면 목록의 다음 모델로 넘어간다. */
async function askGemini(p, alive) {
  for (;;) {
    const model = gem?.model;
    try { return await gemini.ask(gem, p, (why, s) => alive() && tell(why === 'minute' ? `구글 사용량이 다시 찰 때까지 ${s}초 기다려요` : `${s}초 뒤에 다시 시도해요`), alive); }
    catch (e) {
      if (!['no_free', 'no_model'].includes(e?.code) || !gem) throw e;
      if (gem.model === model) { gem.list = gem.list.filter(m => m !== model); if (!gem.list.length) throw e; gem.model = gem.list[0]; keep(); }
    }
  }
}
function setMind() {
  const eng = E, m = mind = new AiMind(eng, p => own ? askGemini(p, () => m === mind) : sample ? sample.json(p, { cache: false }) : Promise.reject({ code: 'sampling_disabled' }), {
    onRound: () => { if (m === mind) { tell(null); save(); } }, onFail: e => { if (m === mind && m.ready) fail(e); },
  });
}
/** 오늘 하루치를 AI에게 부탁한다. claude.ai에서는 버튼을 눌렀을 때만 불린다. */
async function ensureDay() {
  if (mind.ready === 3) return true;
  const m = mind; if (!m.ready) tell(`AI가 ${E.S.day}일째 하루를 준비하고 있어요. 1분쯤 걸려요.`);
  try { await m.prepare(); return m === mind; } catch (e) { if (m === mind) { setMind(); fail(e); } return false; }
}
function endDay(day) {
  const S = E.S;
  S.mem.push({ day, facts: facts(S, day), zenFacts: facts(S, day, 'zen'), kaiFacts: facts(S, day, 'kai'), zen: null, kai: null, spike: S.fired.some(f => S.t - f.t < 24 * HOUR) });
  if (S.mem.length > 60) S.mem.shift();
  setMind(); if (!own) tell(`${day}일째 하루가 끝났어요.`); setTimeout(push, 50);
}
const nap = ms => new Promise(r => setTimeout(r, ms));
/** 읽을 글이 길수록 오래 머문다. */
const pace = ev => Math.min(6500, 1300 + 50 * ((ev?.line?.length ?? 0) + (ev?.thought?.length ?? 0)));
async function run() {
  if (busy) return; busy = true; const eng = E; draw();
  while (playing && eng === E) {
    if (!mind.ready && !(await ensureDay())) { if (eng === E) playing = false; break; }
    if (mind.ready < 3) ensureDay();
    if (!playing || eng !== E) break;
    const day = E.S.day, more = await eng.tick(mind);
    if (eng !== E) break;
    if (!more) { endDay(day); if (!own) playing = false; }
    draw(); save();
    for (let left = more ? pace(E.S.log.at(-1)) : 300; left > 0 && playing; left -= 100) await nap(100);
  }
  busy = false; draw(); save(); push(); if (eng !== E && playing) run();
}
$('play').onclick = () => { playing = !playing; tell(null); draw(); save(); if (playing) run(); };

// ── 일기, 설정, 키 ──
$('diary').onclick = () => {
  $('days').innerHTML = E.S.mem.length ? [...E.S.mem].reverse().map(m => `<section><h3>${m.day}일째</h3><ul>${m.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul><div class="di">${[['zen', 'z'], ['kai', 'k']].map(([i, c]) => `<p class="${c}"><b>${NAME[i]}의 일기</b>${m[i] ? esc(m[i]) : '다음 날이 시작되면 써요.'}</p>`).join('')}</div></section>`).join('') : '<section><p>아직 일기가 없어요. 하루가 끝나면 두 사람이 같은 날을 어떻게 다르게 적었는지 여기에 쌓여요.</p></section>';
  $('dlg').showModal();
};
for (const b of [$('help'), $('start')]) b.addEventListener('click', e => { if (b === $('help') || e.target.closest('[data-help]')) $('hdlg').showModal(); });
$('set').onclick = () => $('sdlg').showModal();
for (const b of document.querySelectorAll('[data-x]')) b.onclick = () => b.closest('dialog').close();
$('secret').onchange = e => { $('log').classList.toggle('pub', !e.target.checked); save(); };
$('kdel').onclick = () => { gem = null; keep(); playing = false; setMind(); tell(null); draw(); save(); $('sdlg').close(); };
let sure; $('reset').onclick = e => {
  const b = e.currentTarget, calm = () => { b.classList.remove('sure'); b.textContent = '다시 시작'; };
  clearTimeout(sure);
  if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = '정말 지우기'; sure = setTimeout(calm, 4000); return; }
  calm(); playing = false; open(Engine.fresh().S); tell(null); draw(); save(); push(); $('sdlg').close();
};
$('start').addEventListener('submit', async e => {
  e.preventDefault(); const key = $('gkey').value.trim(), msg = t => { $('kmsg').textContent = t; $('kmsg').hidden = !t; }; if (!key) return msg('키를 붙여 넣어 주세요.');
  $('kok').disabled = true; $('kok').textContent = '확인하는 중'; msg('');
  try { const list = await gemini.models(key); if (!list.length) throw { code: 'no_model' }; gem = { key, list, model: list[0] }; keep(); playing = true; draw(); run(); }
  catch (x) { $('kok').disabled = false; $('kok').textContent = '연결하고 시작'; msg(x?.code === 'bad_key' ? '키가 맞지 않아요. 앞뒤가 잘리지 않았는지 확인해 주세요.' : COPY[x?.code] ?? '확인하지 못했어요. 잠시 뒤에 다시 해 주세요.'); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) push(); });
setInterval(push, 60e3);

// ── 시작: 저장된 상태를 먼저 복원한다 ──
function begin(go) { playing = go; draw(); $('log').scrollTop = $('log').scrollHeight; if (go) run(); }
let local = null; try { local = read(localStorage.getItem(KEY)); } catch {}
const cap = n => Promise.resolve(window.claude?.use?.(n)).catch(() => null);
cap('sample').then(s => { sample = s ?? null; });
if (local) begin(load(local)); else { open(Engine.fresh().S); begin(false); }
(async () => {
  const [db, user] = await Promise.all([cap('db'), cap('user')]); if (!db || !user) return;
  const id = await user.id(); if (!id) return;
  store = db.doc('data/users/' + id + '/room402');
  const snap = await store.get(); if (!snap.exists && snap.metadata?.fromCache) return;
  storeOpen = true; const p = snap.exists ? read(snap.data().json) : null;
  if (p && (local ? p.at > local.at && p.S.seq !== E.S.seq : !E.S.turns && !busy)) begin(load(p));
})().catch(() => {});
