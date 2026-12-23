import { Engine, NAME, ROOM, STAT, WD, hhmm, hour, weekday, facts, choreName, MIN, HOUR } from './engine.js';
import { library, diary } from './lines.js';
import { AiMind } from './ai.js';
import * as gemini from './gemini.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const KEY = 'room402.v1', GKEY = 'room402.gemini';
// claude.ai 안에서는 Claude를, 그 밖(Vercel 등)에서는 보는 사람이 넣은 Gemini 키를 쓴다.
const own = !window.claude;
let gem = null; if (own) try { gem = JSON.parse(localStorage.getItem(GKEY)); } catch {}
let E, mind = library, sample = null, playing = false, busy = false, mode = 'lib', store = null, storeOpen = false, dirty = false, saving = false, skip = false, hadLocal = false;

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
  sayTimer = setTimeout(() => { el.hidden = true; }, Math.max(1500, +$('speed').value * 1.6));
}

// ── 로그 ──
let lastDay = 0;
const signed = n => (n > 0 ? '+' : '') + n;
function addEvent(ev) {
  const box = $('log'), stick = box.scrollHeight - box.scrollTop - box.clientHeight < 90; let html = '';
  if (ev.day !== lastDay) { lastDay = ev.day; html += `<li class="day">Day ${ev.day}</li>`; }
  if (ev.who === 'sys') html += `<li class="pill"><span>${hhmm(ev.t)} ${esc(ev.text)}</span></li>`;
  else {
    const act = [ev.gesture, ev.text].filter(Boolean).map(esc).join(' '), s = [];
    if (ev.memo) s.push(`<p>혼자만 아는 일: ${esc(ev.memo)}</p>`);
    if (ev.past) s.push(`<p class="x">떠오른 장면: ${esc(ev.past)}</p>`);
    if (ev.hint) s.push(`<p class="x">${ev.who === 'zen' ? '들리는 것: ' : ''}${esc(ev.hint)}</p>`);
    if (ev.thought) s.push(`<p>${esc(ev.thought)}</p>`);
    const d = Object.entries(ev.delta ?? {}).map(([k, v]) => `${STAT[k][1]} ${signed(v)}`).join(' · ');
    if (ev.tag || d) s.push(`<small>${[esc(ev.tag), d].filter(Boolean).join(' · ')}</small>`);
    html += `<li class="e ${ev.who}"><time>${hhmm(ev.t)}</time><div><span class="n">${NAME[ev.who]}</span><span class="r">${ROOM[ev.loc][0]}${ev.type === 'message' ? ' · 휴대폰' : ''}${ev.ai ? ' · AI' : ''}</span>${ev.line ? `<p class="l">${esc(ev.line)}</p>` : ''}${act ? `<p class="a">${act}</p>` : ''}${s.length ? `<div class="s">${s.join('')}</div>` : ''}</div></li>`;
  }
  box.insertAdjacentHTML('beforeend', html);
  while (box.children.length > 260) box.firstChild.remove();
  if (stick) box.scrollTop = box.scrollHeight;
}
function redrawLog() { $('log').textContent = ''; lastDay = 0; E.S.log.forEach(addEvent); $('log').scrollTop = $('log').scrollHeight; }

// ── 관찰자 패널 ──
$('stats').innerHTML = [['zen', 'z', '젠이츠'], ['kai', 'k', '카이가쿠']].map(([id, c, n]) => `<div class="who ${c}"><h2>${n}</h2>${Object.entries(STAT).filter(([, s]) => s[0] === id).map(([k, s]) => `<div class="g"><span>${s[1]}</span><div class="bar">${k === 'trust' ? '<u style="left:40%"></u><u style="left:70%"></u>' : ''}<i id="b-${k}"></i></div><b id="v-${k}"></b></div>`).join('')}<p class="note" id="nt-${id}"></p></div>`).join('');
const ENVB = { blackout: '정전', downpour: '폭우', package: '택배 도착', washer: '세탁기 종료', bill: '고지서', water: '단수 공지' };
$('env').innerHTML = Object.entries(ENVB).map(([k, n]) => `<button data-e="${k}">${n}</button>`).join('');
function drawPanel() {
  const S = E.S;
  $('clock').textContent = `Day ${S.day} · ${WD[weekday(S)]}요일 ${hhmm(S.t)} · ${S.weather}`;
  for (const k of Object.keys(STAT)) { const v = S.ag[STAT[k][0]].stats[k]; $('b-' + k).style.width = v + '%'; $('v-' + k).textContent = v; }
  const cd = E.cooldown(), last = S.fired.at(-1);
  $('nt-kai').textContent = `빨간 선(40, 70)을 넘으면 방어가 치솟습니다. ${S.queue.length ? `${S.queue[0]} 돌파분 대기 중, ` : ''}${cd ? `쿨다운 ${Math.ceil(cd / HOUR)}시간 남음.` : last ? `지금까지 ${S.fired.length}번.` : '아직 없음.'}`;
  $('nt-zen').textContent = S.ag.zen.stats.restraint < 45 ? '자제력이 낮아 말이 직설적입니다.' : '자제력이 45 아래로 내려가면 말투가 달라집니다.';
  const list = S.chores.map(choreName).concat(...['zen', 'kai'].map(i => S.ag[i].tasks.filter(t => t.left).map(t => `${NAME[i]}: ${t.title} (${t.left})`)));
  $('todo').innerHTML = list.map(x => `<li>${esc(x)}</li>`).join('') || '<li>없음</li>';
  $('env').querySelector('[data-e=washer]').disabled = !S.washer;
}
function drawControls() {
  const ai = mode === 'ai', need = ai && mind.ready < 1;
  $('play').textContent = playing ? '일시정지' : need && !own ? 'AI로 하루 보기' : '재생';
  $('conn').hidden = !own; $('conn').textContent = gem ? 'AI 설정' : 'AI 연결';
  for (const b of $('mode').children) b.setAttribute('aria-pressed', b.dataset.m === mode);
  $('step').disabled = $('next').disabled = playing || busy;
  $('modenote').textContent = ai && own ? `AI가 젠이츠와 카이가쿠가 되어 직접 말을 지어냅니다. 일시정지할 때까지 계속됩니다. (${gem?.model})` : ai ? 'AI가 젠이츠와 카이가쿠가 되어 직접 말을 지어냅니다. 버튼을 한 번 누르면 하루치가 나오고, 내 Claude 사용량을 씁니다.' : '정해진 대사 중에서 골라 나오는 맛보기입니다. AI가 아니라서 무료이고, 일시정지할 때까지 계속됩니다.';
}
function draw() { drawPlan(); drawPanel(); drawControls(); }
const tell = html => { $('wait').innerHTML = html ?? ''; $('wait').hidden = !html; };

// ── 저장: 매 턴 이 기기에, 가끔 계정 저장소에 ──
const pack = (n = 200) => ({ S: { ...E.S, log: E.S.log.slice(-n) }, mode, speed: $('speed').value, secret: $('secret').checked, playing, at: Date.now() });
function save() { dirty = true; try { localStorage.setItem(KEY, JSON.stringify(pack())); } catch {} }
async function push() {
  if (!store || !storeOpen || !dirty || saving) return;
  saving = true; dirty = false;
  try { const p = pack(90); await store.set({ at: p.at, json: JSON.stringify(p) }); $('save').textContent = '저장됨'; }
  catch { $('save').textContent = '이 기기에만 저장 중'; }
  saving = false;
}
function load(p) {
  E = new Engine(p.S); attach(); mode = p.mode === 'ai' ? 'ai' : 'lib'; $('speed').value = p.speed ?? '1800'; $('secret').checked = p.secret !== false; $('log').classList.toggle('pub', !$('secret').checked);
  setMind(); redrawLog(); draw(); if (own && mode === 'ai' && !gem) { mode = 'lib'; setMind(); draw(); }
  return p.playing && (mode === 'lib' || own || mind.ready === 3);
}
function attach() { E.onEvent = ev => { addEvent(ev); if (ev.line || ev.type !== 'jump') say(ev); }; }

// ── 진행 ──
const COPY = {
  not_granted: 'Claude 사용을 허용하지 않아 AI 모드를 쓸 수 없습니다. 샘플 모드는 계속 볼 수 있습니다.', sampling_disabled: '이 계정에서는 AI 모드를 쓸 수 없습니다.',
  rate_limited: 'Claude 사용 한도에 걸렸습니다. 잠시 뒤에 다시 눌러 주세요.', session_expired: '다시 로그인한 뒤 눌러 주세요.', refused: 'Claude가 이번 장면을 쓰지 않았습니다. 다시 누르면 새로 부탁합니다.', invalid_json: '답이 깨져서 왔습니다. 다시 눌러 주세요.',
  bad_key: '키가 맞지 않습니다. AI 설정에서 키를 다시 확인해 주세요.', no_model: '이 모델을 쓸 수 없습니다. AI 설정에서 다른 모델을 골라 주세요.', no_free: '이 모델은 무료 한도가 없습니다. AI 설정에서 다른 모델을 골라 주세요.',
  minute: '구글의 분당 한도에 계속 걸립니다. 몇 분 뒤에 재생을 눌러 주세요.', overloaded: '구글 서버가 붐빕니다. 잠시 뒤에 재생을 눌러 주세요.', network: '구글에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.',
};
const fail = e => { tell(`<b>${esc(e?.code === 'daily' ? `오늘 쓸 수 있는 구글 한도를 다 썼습니다. ${gemini.resetTime()}쯤 다시 찹니다.` : own && e?.code === 'refused' ? '구글이 이번 장면을 쓰지 않았습니다. 다시 누르면 새로 부탁합니다.' : COPY[e?.code] ?? '연결이 끊겼습니다. 다시 눌러 주세요.')}</b>`); };
function setMind() {
  if (mode !== 'ai') { mind = library; return; }
  const eng = E;
  const m = mind = new AiMind(eng, p => own ? gemini.ask(gem, p, (why, s) => { if (eng === E) tell(why === 'minute' ? `구글의 분당 한도를 기다리는 중 (${s}초)` : `다시 시도하는 중 (${s}초 뒤)`); }, () => m === mind && eng === E) : (sample ? sample.json(p, { cache: false }) : Promise.reject({ code: 'sampling_disabled' })), {
    onRound: n => { if (eng !== E) return; tell(n < 3 ? `두 사람이 ${n === 1 ? '상대의 말에 어떻게 반응할지' : '무슨 말로 되받을지'} 생각하는 중` : null); save(); },
    onFail: e => { if (eng === E && mind.ready >= 1) { fail(e); } },
  });
}
/** 클릭에서만 불린다. AI 모드면 오늘 하루치를 먼저 부탁한다. */
async function ensureDay() {
  if (mode !== 'ai' || mind.ready === 3) return true;
  const eng = E, m = mind;
  if (m.ready < 1) tell('두 사람이 오늘 하루를 각자 떠올리는 중. 1분쯤 걸릴 수 있습니다.');
  try { await m.prepare(); return eng === E && m === mind; }
  catch (e) { if (eng === E && m === mind) { setMind(); fail(e); } return false; }
}
async function tick() {
  const eng = E, S = E.S, day = S.day, more = await eng.tick(mind);
  if (eng !== E) return false;
  if (!more) endDay(day);
  draw(); save(); return more;
}
function endDay(day) {
  const S = E.S, ai = mode === 'ai', d = ai ? { zen: null, kai: null } : diary(S, day);
  S.mem.push({ day, facts: facts(S, day), zenFacts: facts(S, day, 'zen'), kaiFacts: facts(S, day, 'kai'), ...d, ai, spike: S.fired.some(f => S.t - f.t < 24 * HOUR) });
  if (S.mem.length > 60) S.mem.shift();
  if (ai) { setMind(); tell(`Day ${day} 종료. ${own ? '재생하면 다음 날로 이어집니다.' : '다시 누르면 다음 날로 이어집니다.'}`); }
  setTimeout(push, 50);
}
const pause = ms => new Promise(r => setTimeout(r, ms));
async function run() {
  if (busy) return; busy = true; const eng = E; draw();
  if (!(await ensureDay()) && eng === E) playing = false;
  while (playing && eng === E) {
    const more = await tick();
    if (!more && mode === 'ai' && eng === E && !(own && playing && await ensureDay())) { playing = false; break; }
    for (let left = +$('speed').value; left > 0 && playing; left -= 100) await pause(Math.min(100, left));
  }
  busy = false; drawControls(); if (eng !== E && playing) run();
}
$('play').onclick = async () => {
  if (playing) { playing = false; drawControls(); save(); push(); return; }
  if (busy) { playing = true; drawControls(); return; } // 돌던 루프가 이어받는다
  playing = true; drawControls();
  if (!(await ensureDay())) { playing = false; drawControls(); return; }
  if (playing) { if (mind === library) tell(null); save(); run(); } else drawControls();
};
async function manual(all) {
  if (playing || busy) return; busy = true; drawControls();
  if (await ensureDay()) { const eng = E; if (mode === 'lib') tell(null); if (all) while (eng === E && await tick()) await pause(12); else await tick(); }
  busy = false; drawControls(); push(); if (playing) run();
}
$('step').onclick = () => manual(false); $('next').onclick = () => manual(true);
$('mode').onclick = e => {
  const m = e.target.dataset.m; if (!m || m === mode) return;
  if (m === 'ai' && own && !gem) return openKey();
  if (m === 'ai' && !own && !sample) { tell(`<b>${COPY.sampling_disabled}</b>`); return; }
  playing = false; mode = m; setMind(); tell(m === 'ai' && mind.ready < 1 ? own ? '재생을 누르면 지금부터 AI가 말합니다.' : '빨간 버튼을 누르면 지금부터 오늘 밤까지 AI가 말합니다.' : null); drawControls(); save();
};
// ── Gemini 키 (claude.ai 밖에서만) ──
const keep = () => { try { gem ? localStorage.setItem(GKEY, JSON.stringify(gem)) : localStorage.removeItem(GKEY); } catch {} };
const kmsg = (t, bad) => { $('kmsg').textContent = t ?? ''; $('kmsg').classList.toggle('bad', !!bad); };
function fillModels(list) {
  $('gml').hidden = !list?.length; $('gmodel').replaceChildren(...(list ?? []).map((m, i) => new Option(m + (i === 0 ? ' (추천)' : ''), m)));
  if (gem) $('gmodel').value = gem.model;
}
function openKey() { $('gkey').value = gem?.key ?? ''; $('kdel').hidden = !gem; fillModels(gem?.list); kmsg(gem ? '연결되어 있습니다.' : ''); $('kdlg').showModal(); }
$('conn').onclick = openKey; $('kclose').onclick = () => $('kdlg').close();
$('gmodel').onchange = e => { gem.model = e.target.value; keep(); drawControls(); };
$('kdel').onclick = () => { gem = null; keep(); playing = false; mode = 'lib'; setMind(); tell(null); draw(); save(); $('kdlg').close(); };
$('key').onsubmit = async e => {
  e.preventDefault(); const key = $('gkey').value.trim(); if (!key) return kmsg('키를 붙여 넣어 주세요.', true);
  $('kok').disabled = true; kmsg('확인하는 중');
  try {
    const list = await gemini.models(key); if (!list.length) throw { code: 'no_model' };
    gem = { key, list, model: list.includes(gem?.model) ? gem.model : list[0] }; keep(); fillModels(list); $('kdel').hidden = false;
    playing = false; mode = 'ai'; setMind(); tell('AI가 연결되었습니다. 재생을 누르면 지금부터 AI가 말합니다.'); draw(); save(); $('kdlg').close();
  } catch (x) { kmsg(x?.code === 'bad_key' ? '키가 맞지 않습니다. 앞뒤가 잘리지 않았는지 확인해 주세요.' : COPY[x?.code] ?? '확인하지 못했습니다. 잠시 뒤에 다시 해 주세요.', true); }
  $('kok').disabled = false;
};
$('speed').onchange = save;
$('secret').onchange = e => { $('log').classList.toggle('pub', !e.target.checked); save(); };
$('env').onclick = e => { const k = e.target.dataset.e; if (!k) return; E.envEvent(k); draw(); save(); };
let sure; $('reset').onclick = e => {
  const b = e.currentTarget;
  if (!b.classList.contains('sure')) { b.classList.add('sure'); b.textContent = '정말 지울까요? 한 번 더'; sure = setTimeout(() => { b.classList.remove('sure'); b.textContent = '초기화'; }, 4000); return; }
  clearTimeout(sure); b.classList.remove('sure'); b.textContent = '초기화';
  const go = playing && mode === 'lib'; E = Engine.fresh(); attach(); setMind(); redrawLog(); tell(null); playing = go; draw(); save(); push(); if (go) run();
};
$('mem').onclick = () => {
  $('days').innerHTML = E.S.mem.length ? [...E.S.mem].reverse().map(m => `<article class="dy"><h3>Day ${m.day}</h3><ul>${m.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul><div class="di">${[['zen', 'z'], ['kai', 'k']].map(([i, c]) => `<p class="${c}"><b>${NAME[i]}의 일기</b>${m[i] ? esc(m[i]) : '다음 날이 시작되면 씁니다.'}</p>`).join('')}</div></article>`).join('') : '<p>하루가 끝나면(새벽 5시) 객관적 사실과 두 사람의 일기가 여기에 쌓입니다. "다음 날"을 누르면 바로 볼 수 있습니다.</p>';
  $('dlg').showModal();
};
$('close').onclick = () => $('dlg').close();
document.addEventListener('visibilitychange', () => { if (document.hidden) push(); });
setInterval(push, 60e3);

// ── 시작: 저장된 상태를 먼저 복원한 뒤 이어서 돌린다 ──
const read = s => { try { const p = JSON.parse(s); return p?.S?.v === 1 ? p : null; } catch { return null; } };
let local = null; try { local = read(localStorage.getItem(KEY)); } catch {}
hadLocal = !!local;
const cap = n => Promise.resolve(window.claude?.use?.(n)).catch(() => null);
cap('sample').then(s => { sample = s ?? null; });
const remote = (async () => {
  const [db, user] = await Promise.all([cap('db'), cap('user')]); if (!db || !user) return null;
  const id = await user.id(); if (!id) return null;
  store = db.doc('data/users/' + id + '/room402');
  const snap = await store.get(); if (snap.exists || !snap.metadata?.fromCache) storeOpen = true;
  return snap.exists ? read(snap.data().json) : null;
})().catch(() => null);
if (local) begin(load(local));
else { const quick = await Promise.race([remote, pause(2500)]); if (quick) begin(load(quick)); else { E = Engine.fresh(); attach(); redrawLog(); begin(true); } }
remote.then(p => { if (p && (!hadLocal || p.at > local.at) && p.S.seq !== E.S.seq && (hadLocal || E.S.day === 1)) { const was = playing; playing = false; const go = load(p); if (go || (was && mode === 'lib')) { playing = true; if (!busy) run(); } draw(); } });
function begin(go) { playing = go; draw(); if (go) run(); }
