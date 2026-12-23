import { Engine, NAME, ROOM, STAT, WD, hhmm, hour, weekday, facts, HOUR } from './engine.js';
import { AiMind } from './ai.js';
import * as gemini from './gemini.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const KEY = 'room402.v1', GKEY = 'room402.gemini';
// claude.ai 안에서는 Claude를, 그 밖(Vercel 등)에서는 보는 사람이 넣은 Gemini 키를 쓴다.
const own = !window.claude;
let gem = null; if (own) try { gem = JSON.parse(localStorage.getItem(GKEY)); } catch {}
let E, mind, sample = null, playing = false, busy = false, store = null, storeOpen = false, dirty = false, saving = false;

// ── 평면도 ──
const BOX = { kai: [120, 14, 180, 170], zen: [300, 14, 180, 170], bath: [480, 14, 146, 170], entrance: [120, 184, 110, 222], kitchen: [230, 184, 150, 222], living: [380, 184, 246, 222] };
const SPOT = { kai: [[165, 130], [245, 130]], zen: [[345, 130], [425, 130]], bath: [[530, 140], [585, 140]], entrance: [[175, 285], [175, 345]], kitchen: [[270, 335], [335, 335]], living: [[450, 318], [545, 318]], out: [[55, 175], [55, 265]] };
const DRAW = `<g fill="none" stroke="var(--wall)" stroke-width="2.5" opacity=".62">
<rect x="134" y="46" width="66" height="52" rx="4"/><path d="M134 62h66"/><rect x="234" y="46" width="54" height="24"/><circle cx="261" cy="84" r="9"/>
<rect x="400" y="46" width="66" height="52" rx="4"/><path d="M400 62h66"/><rect x="314" y="46" width="62" height="24"/><path d="M322 46v24M368 46v24"/>
<rect x="494" y="46" width="62" height="40" rx="16"/><rect x="578" y="46" width="34" height="38"/><circle id="wash" cx="595" cy="66" r="11"/>
<path d="M134 236h34M134 250h34M134 264h34"/>
<rect x="244" y="226" width="122" height="34"/><circle cx="264" cy="243" r="9"/><circle cx="290" cy="243" r="9"/><rect x="322" y="232" width="34" height="22" rx="4"/><rect x="250" y="372" width="34" height="26"/>
<rect x="410" y="222" width="110" height="10"/><rect x="420" y="352" width="110" height="38" rx="8"/><path d="M475 352v38"/><rect x="560" y="226" width="50" height="50" rx="25"/></g>
<rect id="tv" x="416" y="216" width="98" height="7"/>`;
$('plan').querySelector('svg').innerHTML = Object.entries(BOX).map(([k, [x, y, w, h]]) => `<rect class="rm" id="r-${k}" x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('') + DRAW +
  `<g fill="none" stroke="var(--wall)" stroke-width="7" stroke-linejoin="round">${Object.values(BOX).map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('')}</g>` +
  // 문: 벽을 끊고 문짝을 그린다. 잠기면 닫힌다.
  [['kai', 206, 184, 1], ['zen', 316, 184, 1], ['bath', 496, 184, 1], ['entrance', 120, 300, 0], ['kitchen', 230, 300, 0], ['living', 380, 300, 0]].map(([k, x, y, flat]) => `<path d="M${x} ${y}${flat ? 'h36' : 'v36'}" stroke="var(--off)" stroke-width="8"/><path id="d-${k}" data-o="M${x} ${y}${flat ? 'l10 30' : 'l24 14'}" data-c="M${x} ${y}${flat ? 'h36' : 'v36'}" stroke="var(--red)" stroke-width="4"/>`).join('');
for (const [k, [x, y]] of Object.entries({ ...BOX, out: [8, 14] })) { const n = document.createElement('span'); n.className = 'nm' + (k === 'out' ? ' o' : ''); n.id = 'n-' + k; n.style.cssText = `left:${(x + 11) / 6.4}%;top:${(y + 9) / 4.2}%`; n.textContent = ROOM[k][0]; $('plan').append(n); }

const SKY = h => (h < 5 ? '#4a4180' : h < 7 ? '#f5b48c' : h < 16 ? '#a9daf0' : h < 19 ? '#f49a6c' : h < 21 ? '#8577bf' : '#4a4180');
let sayTimer;
function drawPlan() {
  const S = E.S, h = hour(S), night = h < 5 || h >= 19, wet = /비|폭우/.test(S.weather);
  $('sky').style.setProperty('--s', wet && !night ? '#9fb3c4' : SKY(h)); $('sky').style.color = night ? '#fff' : '#17171a'; $('sky').style.setProperty('--off', night ? '#6a6399' : wet ? '#e4e8ec' : '#fff');
  $('plan').classList.toggle('rain', wet);
  for (const [k, r] of Object.entries(S.rooms)) {
    $('r-' + k).style.fill = r.light ? 'var(--lit)' : 'var(--off)';
    $('n-' + k).classList.toggle('on', r.light); $('n-' + k).textContent = ROOM[k][0] + (r.locked ? ' 🔒' : '');
    const door = $('d-' + k); if (door) door.setAttribute('d', r.locked ? door.dataset.c : door.dataset.o);
  }
  $('tv').style.fill = S.tv ? 'var(--red)' : 'var(--wall)'; $('wash').style.fill = S.washer ? 'var(--red)' : 'none';
  for (const [id, el, i] of [['zen', $('tz'), 0], ['kai', $('tk'), 1]]) { const a = S.ag[id], [x, y] = SPOT[a.loc][i]; el.style.left = x / 6.4 + '%'; el.style.top = y / 4.2 + '%'; el.classList.toggle('zz', a.asleep); }
}
function say(ev) {
  const el = $('say'); clearTimeout(sayTimer);
  if (!ev?.line) { el.hidden = true; return; }
  const [x, y] = SPOT[ev.loc][ev.who === 'zen' ? 0 : 1];
  el.textContent = ev.line; el.hidden = false; el.style.left = Math.max(24, Math.min(72, x / 6.4)) + '%'; el.style.top = y / 4.2 - 6 + '%';
  sayTimer = setTimeout(() => { el.hidden = true; }, 4500);
}

// ── 로그 ──
let lastDay = 0;
function addEvent(ev) {
  const box = $('log'), stick = box.scrollHeight - box.scrollTop - box.clientHeight < 90; let html = '';
  if (ev.day !== lastDay) { lastDay = ev.day; html += `<li class="day">Day ${ev.day}</li>`; }
  if (ev.who === 'sys') html += `<li class="pill"><span>${hhmm(ev.t)} ${esc(ev.text)}</span></li>`;
  else {
    const act = [ev.gesture, ev.text].filter(Boolean).map(esc).join(' '), s = [];
    if (ev.memo) s.push(`<p>밖에서: ${esc(ev.memo)}</p>`);
    if (ev.past) s.push(`<p class="x">${esc(ev.past)}</p>`);
    if (ev.hint && ev.who === 'kai') s.push(`<p class="x">${esc(ev.hint)}</p>`);
    if (ev.thought) s.push(`<p>${esc(ev.thought)}</p>`);
    html += `<li class="e ${ev.who}"><time>${hhmm(ev.t)}</time><div><span class="n">${NAME[ev.who]}</span><span class="r">${ROOM[ev.loc][0]}${ev.type === 'message' ? ' · 휴대폰' : ''}</span>${ev.line ? `<p class="l">${esc(ev.line)}</p>` : ''}${act ? `<p class="a">${act}</p>` : ''}${s.length ? `<div class="s">${s.join('')}</div>` : ''}</div></li>`;
  }
  box.insertAdjacentHTML('beforeend', html);
  while (box.children.length > 260) box.firstChild.remove();
  if (stick) box.scrollTop = box.scrollHeight;
}
function redrawLog() { $('log').textContent = ''; lastDay = 0; E.S.log.forEach(addEvent); $('log').scrollTop = $('log').scrollHeight; }

// ── 상태와 버튼 ──
$('stats').innerHTML = [['zen', 'z', '⚡'], ['kai', 'k', '🌩️']].map(([id, c, icon]) => `<div class="who ${c}"><h2>${icon} ${NAME[id]}</h2>${Object.entries(STAT).filter(([, s]) => s[0] === id).map(([k, s]) => `<div class="g"><span>${s[1]}</span><div class="bar"><i id="b-${k}"></i></div><b id="v-${k}"></b></div>`).join('')}</div>`).join('');
const tell = html => { $('wait').innerHTML = html ?? ''; };
function draw() {
  const S = E.S, fresh = !S.turns, noKey = own && !gem;
  drawPlan();
  $('clock').textContent = `Day ${S.day} · ${WD[weekday(S)]}요일 ${hhmm(S.t)} · ${S.weather}`;
  for (const k of Object.keys(STAT)) { const v = S.ag[STAT[k][0]].stats[k]; $('b-' + k).style.width = v + '%'; $('v-' + k).textContent = v; }
  $('play').textContent = playing ? '일시정지' : fresh ? '시작' : own || mind.ready ? '계속' : '다음 날 보기';
  $('krow').hidden = !gem; $('ctl').hidden = noKey;
  const empty = noKey || (fresh && !S.log.length); $('start').hidden = !empty; $('log').hidden = empty;
  if (empty && $('start').dataset.v !== String(noKey)) { $('start').dataset.v = noKey; $('start').innerHTML = noKey ? KEYFORM : '<h2>젠이츠와 카이가쿠의 하루를 지켜보세요</h2><p>시작을 누르면 AI가 두 사람이 되어 말하고 움직입니다. 서로의 속마음은 모르고, 보는 사람에게만 보입니다.</p>'; }
}
const KEYFORM = `<h2>AI를 연결하면 시작됩니다</h2><p>구글 제미나이가 젠이츠와 카이가쿠가 되어 말하고 움직입니다. 무료 키로 됩니다.</p>
<ol><li><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">구글 AI Studio</a>에서 API 키를 복사합니다.</li><li>아래에 붙여 넣습니다.</li></ol>
<form id="key" autocomplete="off"><label for="gkey">제미나이 API 키<input id="gkey" type="password" autocomplete="off" spellcheck="false"></label><button class="go" id="kok">연결하고 시작</button></form>
<p id="kmsg" role="status"></p><p class="note">키는 이 브라우저에만 저장되고 구글로만 전송됩니다. 무료로 쓰는 동안에는 구글이 주고받은 내용을 제품 개선에 쓸 수 있습니다.</p>`;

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
  not_granted: 'Claude 사용을 허용해야 시작할 수 있습니다.', sampling_disabled: '이 계정에서는 Claude를 부를 수 없습니다.', rate_limited: 'Claude 사용 한도에 걸렸습니다. 잠시 뒤에 다시 눌러 주세요.',
  session_expired: '다시 로그인한 뒤 눌러 주세요.', refused: 'AI가 이번 장면을 쓰지 않았습니다. 다시 누르면 새로 부탁합니다.', bad_key: '키가 맞지 않습니다. 설정에서 키를 지우고 다시 넣어 주세요.',
  no_model: '이 키로 쓸 수 있는 모델이 없습니다.', no_free: '이 키에는 무료 한도가 없습니다.', minute: '구글의 분당 한도에 계속 걸립니다. 몇 분 뒤에 눌러 주세요.', overloaded: '구글 서버가 붐빕니다. 잠시 뒤에 눌러 주세요.', network: '구글에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.',
};
const fail = e => tell(`<b>${esc(e?.code === 'daily' ? `오늘 쓸 수 있는 무료 한도를 다 썼습니다. ${gemini.resetTime()}쯤 다시 찹니다.` : COPY[e?.code] ?? '답을 받지 못했습니다. 다시 눌러 주세요.')}</b>`);
const keep = () => { try { gem ? localStorage.setItem(GKEY, JSON.stringify(gem)) : localStorage.removeItem(GKEY); } catch {} };
/** 고른 모델을 못 쓰면 목록의 다음 모델로 넘어간다. */
async function askGemini(p, alive) {
  for (;;) {
    const model = gem?.model;
    try { return await gemini.ask(gem, p, (why, s) => alive() && tell(why === 'minute' ? `구글의 분당 한도를 기다리는 중 (${s}초)` : `다시 시도하는 중 (${s}초 뒤)`), alive); }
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
  const m = mind; if (!m.ready) tell(`두 사람이 Day ${E.S.day}의 하루를 떠올리는 중입니다. 1분쯤 걸릴 수 있습니다.`);
  try { await m.prepare(); return m === mind; } catch (e) { if (m === mind) { setMind(); fail(e); } return false; }
}
function endDay(day) {
  const S = E.S;
  S.mem.push({ day, facts: facts(S, day), zenFacts: facts(S, day, 'zen'), kaiFacts: facts(S, day, 'kai'), zen: null, kai: null, spike: S.fired.some(f => S.t - f.t < 24 * HOUR) });
  if (S.mem.length > 60) S.mem.shift();
  setMind(); if (!own) tell(`Day ${day}의 하루가 끝났습니다.`); setTimeout(push, 50);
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
  $('days').innerHTML = E.S.mem.length ? [...E.S.mem].reverse().map(m => `<article class="dy"><h3>Day ${m.day}</h3><ul>${m.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul><div class="di">${[['zen', 'z'], ['kai', 'k']].map(([i, c]) => `<p class="${c}"><b>${NAME[i]}</b>${m[i] ? esc(m[i]) : '다음 날이 시작되면 씁니다.'}</p>`).join('')}</div></article>`).join('') : '<p>하루가 끝나면 두 사람이 같은 날을 어떻게 다르게 적었는지 여기에 쌓입니다.</p>';
  $('dlg').showModal();
};
$('set').onclick = () => $('sdlg').showModal();
for (const b of document.querySelectorAll('[data-x]')) b.onclick = () => b.closest('dialog').close();
$('secret').onchange = e => { $('log').classList.toggle('pub', !e.target.checked); save(); };
$('kdel').onclick = () => { gem = null; keep(); playing = false; setMind(); tell(null); draw(); save(); $('sdlg').close(); };
let sure; $('reset').onclick = e => {
  const b = e.currentTarget, calm = () => { b.classList.remove('sure'); b.textContent = '처음부터'; };
  clearTimeout(sure);
  if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = '정말 지우기'; sure = setTimeout(calm, 4000); return; }
  calm(); playing = false; open(Engine.fresh().S); tell(null); draw(); save(); push(); $('sdlg').close();
};
$('start').addEventListener('submit', async e => {
  e.preventDefault(); const key = $('gkey').value.trim(), msg = t => { $('kmsg').textContent = t; }; if (!key) return msg('키를 붙여 넣어 주세요.');
  $('kok').disabled = true; $('kok').textContent = '확인하는 중'; msg('');
  try { const list = await gemini.models(key); if (!list.length) throw { code: 'no_model' }; gem = { key, list, model: list[0] }; keep(); playing = true; draw(); run(); }
  catch (x) { $('kok').disabled = false; $('kok').textContent = '연결하고 시작'; msg(x?.code === 'bad_key' ? '키가 맞지 않습니다. 앞뒤가 잘리지 않았는지 확인해 주세요.' : COPY[x?.code] ?? '확인하지 못했습니다. 잠시 뒤에 다시 해 주세요.'); }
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
