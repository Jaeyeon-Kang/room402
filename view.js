// 화면 그리기. 어떤 방식으로 진행되든(실시간, 직접 재생) 같은 함수로 그린다.
import { NAME, ROOM, STAT, WD, hhmm, HOUR } from './engine.js';
import { ART, W, H, SPOT, BED, LABEL } from './plan.js';

export const $ = id => document.getElementById(id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const ICON = { zen: '⚡', kai: '🌩️' };
export const clock = t => { const [h, m] = hhmm(t).split(':'); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}:${m}`; };
const dayName = t => WD[new Date(t - 5 * HOUR).getUTCDay()] + '요일';
const atEnd = box => box.scrollHeight - box.scrollTop - box.clientHeight < 90;
export const toEnd = box => { box.scrollTop = box.scrollHeight; };

// ── 집 그림 ──
$('plan').querySelector('svg').innerHTML = ART + Object.entries(LABEL).map(([k, [x, y]]) => `<text id="n-${k}" x="${x}" y="${y}"></text>`).join('');
$('stats').innerHTML = ['zen', 'kai'].map(id => `<div class="who ${id}"><h2>${ICON[id]} ${NAME[id]}</h2>${Object.entries(STAT).filter(([, s]) => s[0] === id).map(([k, s]) => `<div class="g"><span>${s[1]}</span><div class="bar${k === 'trust' ? ' cut' : ''}"><i id="b-${k}"></i></div><b id="v-${k}"></b><em id="e-${k}"></em></div>`).join('')}</div>`).join('');
for (const [id, el] of [['zen', 'tz'], ['kai', 'tk']]) $(el).innerHTML = ICON[id];
const RISKY = { fear: v => v >= 65, fatigue: v => v >= 75, restraint: v => v <= 25 }; // 막대 색을 바꿔 알릴 만한 때
const SKYICON = { 맑음: '☀️', 흐림: '☁️', 비: '🌧️', 폭우: '⛈️' };
const SKY = h => (h < 5 ? '#4a4180' : h < 7 ? '#f3bd9c' : h < 16 ? '#a9daf0' : h < 19 ? '#f2a57c' : h < 21 ? '#8577bf' : '#4a4180');
/** was: 바로 앞 장면의 스탯. 마지막 장면에서 바뀐 만큼을 막대 끝에 적는다 */
export function drawWorld(S, was) {
  const h = new Date(S.t).getUTCHours(), night = h < 5 || h >= 19, wet = /비|폭우/.test(S.weather), storm = S.weather === '폭우';
  $('clock').innerHTML = `<b>${S.day}일째 ${dayName(S.t)}</b><span>${clock(S.t)} ${SKYICON[S.weather] ?? ''} ${esc(S.weather)}</span>`;
  $('sky').style.backgroundColor = !wet ? SKY(h) : night ? (storm ? '#2b2d40' : '#3b3d55') : storm ? '#8596a5' : '#a9bccb'; $('sky').classList.toggle('storm', storm);
  $('n-out').textContent = '집 밖'; $('k-out').setAttribute('opacity', night ? .4 : wet ? .16 : 0);
  for (const [k, r] of Object.entries(S.rooms)) {
    $('n-' + k).textContent = ROOM[k][0] + (r.locked ? ' 🔒' : '');
    $('k-' + k).setAttribute('opacity', r.light ? 0 : night ? .55 : wet ? .16 : 0); $('l-' + k).setAttribute('opacity', r.light ? 1 : 0);
    $('d-' + k)?.classList.toggle('shut', r.locked);
  }
  $('tv').style.fill = S.tv ? '#8fd0ff' : '#3d3a4e'; $('glow').setAttribute('opacity', S.tv ? .75 : 0); $('wash').style.fill = S.washer ? '#5bb8e8' : '#8b97ab';
  for (const [id, el, i] of [['zen', $('tz'), 0], ['kai', $('tk'), 1]]) {
    const a = S.ag[id], [x, y] = a.asleep ? BED[a.loc] ?? SPOT[a.loc][i] : SPOT[a.door ? 'door' : a.loc][i];
    el.style.left = x / W * 100 + '%'; el.style.top = y / H * 100 + '%'; el.classList.toggle('zz', a.asleep);
  }
  $('where').innerHTML = ['zen', 'kai'].map(id => { const a = S.ag[id]; return `<p><b>${ICON[id]} ${NAME[id]}</b> ${a.door ? '현관문 앞' : a.loc === 'out' ? (a.out?.work ? '회사' : a.out?.at ? esc(a.out.at) : '외출 중') : a.asleep ? '자는 중' : a.loc === id ? '자기 방' : ROOM[a.loc][0]}</p>`; }).join('') + '<svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5 6 6.5l5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  for (const k of Object.keys(STAT)) { const v = S.ag[STAT[k][0]].stats[k]; const d = was ? v - was[k] : 0; $('b-' + k).style.width = v + '%'; $('b-' + k).classList.toggle('risky', !!RISKY[k]?.(v)); $('v-' + k).textContent = v; $('e-' + k).textContent = d ? (d > 0 ? '+' : '−') + Math.abs(d) : ''; }
}
// 좁은 화면: 집 그림을 손가락을 따라 스르륵 접고 편다. 손잡이를 눌러도 된다
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const clip = $('clip'), full = () => $('plan').offsetHeight; let folded = false, drag = null, slid = false;
/** 보이는 높이를 px로 맞춘다. 그림은 아래쪽이 붙은 채로 밀려 올라간다. */
const open = h => { clip.style.height = h + 'px'; $('plan').style.transform = `translateY(${h - full()}px)`; };
function fold(on, slide = true) {
  folded = on; clip.classList.toggle('slide', slide); open(clip.offsetHeight); clip.offsetHeight; open(on ? 0 : full());
  $('fold').setAttribute('aria-expanded', !on); $('fold').setAttribute('aria-label', on ? '집 그림 펴기' : '집 그림 접기'); store.set('room402.fold', on ? '1' : '');
}
const narrow = matchMedia('(max-width:899px)');
const fit = () => { if (!full()) return; clip.classList.remove('slide'); if (narrow.matches) open(folded ? 0 : full()); else clip.style.height = $('plan').style.transform = ''; };
folded = store.get('room402.fold') === '1'; fit(); addEventListener('resize', fit);
$('sky').addEventListener('pointerdown', e => { slid = false; if (narrow.matches) drag = { y: e.clientY, h: clip.offsetHeight, at: e.timeStamp, last: e.clientY, v: 0 }; });
addEventListener('pointermove', e => {
  if (!drag) return; const d = e.clientY - drag.y; if (!slid && Math.abs(d) < 10) return;
  slid = true; clip.classList.remove('slide'); drag.v = (e.clientY - drag.last) / Math.max(1, e.timeStamp - drag.at); drag.last = e.clientY; drag.at = e.timeStamp; open(Math.max(0, Math.min(full(), drag.h + d)));
});
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (drag && slid) fold(Math.abs(drag.v) > .25 ? drag.v < 0 : clip.offsetHeight < full() / 2); drag = null; }); // 휙 밀면 그 방향으로, 천천히 놓으면 가까운 쪽으로
$('fold').onclick = () => { if (!slid) fold(!folded); };
$('where').onclick = () => { if (!slid) $('where').setAttribute('aria-expanded', $('stats').classList.toggle('open')); };
let sayTimer;
export function bubble(ev) {
  const el = $('say'); clearTimeout(sayTimer); if (!ev?.line) { el.hidden = true; return; }
  const [x, y] = SPOT[ev.loc][ev.who === 'zen' ? 0 : 1];
  el.textContent = ev.line; el.className = ev.who; el.hidden = false; el.style.left = Math.max(28, Math.min(72, x / W * 100)) + '%'; el.style.top = y / H * 100 - 7 + '%';
  sayTimer = setTimeout(() => { el.hidden = true; }, 5000);
}

// ── 지금: 장면을 메신저처럼 쌓는다 ──
let last = {};
const NOTE = { memo: '👜 오늘 밖에서', past: '🌙 떠오른 장면', hint: '❗ 문득' };
/** 시각은 10분 넘게 지났을 때만, 이름은 사람이 바뀔 때만 적는다. 속마음을 꺼 두었으면 속마음뿐인 장면은 아예 그리지 않는다 */
export function addScene(ev) {
  if (document.body.classList.contains('mute')) { ev = { ...ev, thought: null, memo: null, past: null, hint: null }; if (!ev.line && !ev.text && !ev.gesture) return; }
  const box = $('now'), stick = atEnd(box); let html = '';
  if (ev.day !== last.day) html += `<li class="day pin">${ev.day}일째 ${dayName(ev.t)}</li>`;
  if (ev.day !== last.day || ev.t - last.t > 10 * 60e3) { html += `<li class="tm">${clock(ev.t)}</li>`; last.who = null; }
  last.day = ev.day; last.t = ev.t;
  if (ev.who === 'sys') { html += `<li class="sys">${esc(ev.text)}</li>`; last.who = null; }
  else {
    const quiet = !ev.line && !ev.thought && !ev.gesture && !ev.memo && !ev.past && !ev.hint;
    const acts = [ev.text, ev.gesture].filter(Boolean).map(esc).join(' '), note = k => (ev[k] ? `<p class="note ${k}"><b>${NOTE[k]}</b>${esc(ev[k])}</p>` : '');
    if (quiet) { html += `<li class="sys">${ICON[ev.who]} ${NAME[ev.who]}, ${acts}</li>`; last.who = null; }
    else {
      const head = last.who !== ev.who; last.who = ev.who;
      html += `<li class="m ${ev.who}${head ? ' new' : ''}"><i class="av">${head ? ICON[ev.who] : ''}</i><div>${head ? `<b class="n">${NAME[ev.who]}</b>` : ''}${ev.line ? `<p class="l${ev.type === 'mutter' ? ' alone' : ''}">${ev.type === 'message' ? '<small>문자</small> ' : ev.type === 'mutter' ? '<small>혼잣말</small> ' : ''}${esc(ev.line)}</p>` : ''}${acts ? `<p class="a">${acts}</p>` : ''}${note('memo')}${note('past')}${note('hint')}${ev.thought ? `<p class="th">${esc(ev.thought)}</p>` : ''}</div></li>`;
    }
  }
  $('log').insertAdjacentHTML('beforeend', html);
  while ($('log').children.length > 420) $('log').firstChild.remove();
  if (stick) toEnd(box); else $('down').hidden = $('now').hidden;
}
export function clearScenes() { $('log').textContent = ''; last = {}; $('down').hidden = true; }
$('now').addEventListener('scroll', () => { if (atEnd($('now'))) $('down').hidden = true; }, { passive: true });
$('down').onclick = () => { toEnd($('now')); $('down').hidden = true; };

// ── 대화: 말한 것만 [날, 시각, 누구, 말, 문자 여부] ──
let shown = 300;
export function drawTalk(all, how) {
  const box = $('talk'), stick = how === 'open' || (!how && atEnd(box)), was = box.scrollHeight - box.scrollTop; if (how === 'open') shown = 300; if (how === 'older') shown += 400;
  let p = null; const list = all.slice(-shown);
  box.innerHTML = '<ol class="feed">' + (all.length > shown ? '<li class="sys"><button data-older>이전 대화 더 보기</button></li>' : '') + (list.length ? '' : '<li class="blank">아직 나눈 말이 없어요.</li>') + list.map(x => {
    const [day, t, who, text, msg] = x, nd = p?.[0] !== day, gap = nd || t - p[1] > 10 * 60e3, head = gap || p[2] !== who; p = x;
    return `${nd ? `<li class="day pin">${day}일째 ${dayName(t)}</li>` : ''}${gap ? `<li class="tm">${clock(t)}</li>` : ''}<li class="m ${who}${head ? ' new' : ''}"><i class="av">${head ? ICON[who] : ''}</i><div>${head ? `<b class="n">${NAME[who]}</b>` : ''}<p class="l">${msg ? '<small>문자</small> ' : ''}${esc(text)}</p></div></li>`;
  }).join('') + '</ol>';
  if (how === 'older') box.scrollTop = box.scrollHeight - was; else if (stick) toEnd(box);
}
/** 말과 속마음을 글로 쭉 보여 준다. 글을 골라 놓은 동안에는 다시 그리지 않는다. rows: [일째, 시각, 누구, 말, 0 말·1 문자·2 혼잣말, 속마음, 행동, 밖의 일, 떠오른 장면, 문득] */
let lines = 400;
export function drawLog(rows, mem, how) {
  const box = $('text'), pre = $('plain'), stick = how === 'open' || (!how && atEnd(box)), was = box.scrollHeight - box.scrollTop; if (how === 'open') lines = 400; if (how === 'older') lines += 600;
  if (!how && String(getSelection()) && box.contains(getSelection().anchorNode)) return;
  $('oldlog').hidden = rows.length <= lines; pre.textContent = rows.length ? logText(rows.slice(-lines), mem) : '아직 기록이 없어요.';
  if (how === 'older') box.scrollTop = box.scrollHeight - was; else if (stick) toEnd(box);
}
/** 말과 행동, 속마음을 글로 옮긴다 */
export function logText(rows, mem = []) {
  let day = 0;
  /** 하루가 끝난 자리에 그날의 일기와 다짐, 수치를 붙인다 */
  const close = n => { const m = mem.find(x => x.day === n); return !m ? '' : `\n── ${n}일째를 돌아보며 ──\n` + ['zen', 'kai'].map(id => `\n${NAME[id]}의 일기: ${m[id] ?? '(없음)'}${[['마음먹었던 일은', m[id + 'Past']], ...(m[id + 'Goal'] ?? []).map(g => ['마음먹은 것', g]), ['수치', m.st && Object.entries(STAT).filter(([, s]) => s[0] === id).map(([k, s]) => `${s[1]} ${m.st[k]}`).join(', ')]].map(([k, v]) => (v ? `\n   ${k}: ${v}` : '')).join('')}`).join('\n') + '\n'; };
  return rows.map(([d, t, who, text, kind, thought, act, memo, past, hint]) => {
    const top = d === day ? '' : `${day ? close(day) + '\n' : ''}── ${d}일째 ${dayName(t)} ──\n`; day = d;
    if (who === 'sys') return `${top}\n${clock(t)} ${act}`;
    return `${top}\n${clock(t)} ${NAME[who]}${text ? `${kind === 1 ? ' (문자)' : kind === 2 ? ' (혼잣말)' : ''}: ${text}` : ''}${[['행동', act], ['오늘 밖에서', memo], ['떠오른 장면', past], ['문득', hint], ['속마음', thought]].map(([k, v]) => (v ? `\n   ${k}: ${v}` : '')).join('')}`;
  }).join('\n') + '\n' + close(day);
}

// ── 일기 ──
export function drawDiary(mem, mind, traces = []) {
  const now = ['zen', 'kai'].filter(id => mind?.[id]?.self || mind?.[id]?.view).map(id => `<div class="${id}"><b>${ICON[id]} ${NAME[id]}</b>${[['요즘의 나', mind[id].self], [`${NAME[id === 'zen' ? 'kai' : 'zen']}를 보는 눈`, mind[id].view], ['마음먹은 것', mind[id].goal?.join('\n')]].map(([k, v]) => (v ? `<h4>${k}</h4><p>${esc(v).replace(/\n/g, '<br>')}</p>` : '')).join('')}</div>`).join('');
  const entry = (m, id) => `<div class="${id}"><b>${ICON[id]} ${NAME[id]}의 일기</b><p>${m[id] ? esc(m[id]) : '아직 쓰지 않았어요.'}</p>${m[id + 'Event'] ? `<h4>기억에 남은 일</h4><p>${esc(m[id + 'Event'])}</p>` : ''}${m[id + 'Past'] ? `<h4>마음먹었던 일은</h4><p>${esc(m[id + 'Past'])}</p>` : ''}</div>`;
  $('diary').innerHTML = (now ? `<section class="dy"><h3>지금 두 사람의 마음</h3><div class="di">${now}</div>${traces.length ? `<h4>집에 남아 있는 것</h4><ul>${traces.map(([r, t]) => `<li>${ROOM[r][0]}: ${esc(t)}</li>`).join('')}</ul>` : ''}</section>` : '') + (mem.length ? [...mem].reverse().map(m => `<section class="dy"><h3>${m.day}일째</h3><div class="di">${entry(m, 'zen')}${entry(m, 'kai')}</div><h4>그날 있었던 일</h4><ul>${m.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul></section>`).join('') : '<p class="blank">하루가 끝나면 두 사람이 같은 날을<br>어떻게 다르게 적었는지 여기에 쌓여요.</p>');
}

// ── 연결 상태와 기록 ──
const WHY = { overloaded: '서버가 붐벼요', minute: '1분 사용량을 넘었어요', daily: '이 AI의 오늘 무료 사용량을 다 썼어요', no_free: '무료로 쓸 수 없는 AI예요', no_credit: '충전한 금액을 다 썼어요', no_model: '쓸 수 없는 AI예요', bad_key: '키가 맞지 않아요', invalid_json: '답이 깨져서 왔어요', refused: '빈 답이 왔어요', network: '인터넷 연결이 끊겼어요', rate_limited: 'Claude 사용 한도에 걸렸어요', not_granted: 'Claude 사용을 허용하지 않았어요', session_expired: '로그인이 풀렸어요', };
const why = c => (WHY[c.code] ?? '알 수 없는 오류예요') + (c.status ? ` (${c.status})` : '');
const wall = t => new Date(t).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
export function drawCalls(calls, note) {
  const end = calls.at(-1), good = calls.findLast(c => c.ok), today = calls.filter(c => new Date(c.t).toDateString() === new Date().toDateString()), n = today.filter(c => c.ok).length;
  const state = !end ? ['', '아직 시작 전이에요'] : end.ok || (note && !/bad_key/.test(end.code)) ? ['ok', '잘 연결되어 있어요'] : ['bad', '지금은 답을 못 받고 있어요'];
  $('state').innerHTML = `<h3><i class="${state[0]}"></i>${state[1]}</h3><p>${note ? note + '<br>' : ''}${end && !end.ok ? `마지막 시도: ${esc(why(end))}<br>` : ''}${good ? `마지막 성공 ${wall(good.t)}, ` : ''}오늘 성공 ${n}번, 실패 ${today.length - n}번</p>`;
  $('copy').hidden = !end;
  $('calls').innerHTML = [...calls].reverse().slice(0, 60).map(c => `<div class="c"><b class="${c.ok ? 'ok' : 'bad'}">${c.ok ? '성공' : '실패'}</b><span>${esc(c.what ?? '')}${c.ok ? '' : `<br>${esc(why(c))}`}</span><small>${wall(c.t)}${c.ms ? `, ${(c.ms / 1000).toFixed(1)}초` : ''}${c.model ? `, ${esc(c.model)}` : ''}</small></div>`).join('');
}
export const callsText = calls => calls.slice(-60).map(c => `${new Date(c.t).toLocaleString('ko-KR')} ${c.ok ? '성공' : '실패'} ${c.what ?? ''} ${c.model} ${(c.ms / 1000).toFixed(1)}초 ${c.ok ? '' : `${c.code} ${c.status ?? ''} ${c.msg ?? ''}`}`).join('\n');

// ── 탭 ──
export let tab = 'now'; let onTab = () => {};
export const whenTab = f => { onTab = f; };
export function setTab(t) {
  tab = t; document.body.dataset.tab = t;
  for (const b of $('tabs').children) b.setAttribute('aria-selected', b.dataset.t === t);
  for (const id of ['now', 'talk', 'text', 'diary', 'more']) $(id).hidden = id !== t;
  $('down').hidden = true; onTab(t); if (t === 'now') { fit(); toEnd($('now')); }
}
$('tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) setTab(b.dataset.t); };
$('help').onclick = () => $('hdlg').showModal();
document.addEventListener('click', e => { if (e.target.closest('[data-help]')) $('hdlg').showModal(); const x = e.target.closest('[data-x]'); if (x) x.closest('dialog').close(); });
