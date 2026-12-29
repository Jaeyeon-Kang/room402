// 402호를 지켜보는 화면. 세계는 서버(live/run.mjs)에서 돌아가고, 여기서는 그 기록을 바로 보여 주기만 한다.
import { logRow, ROOM, World } from './engine.js';
import { $, addScene, bubble, callsText, clearScenes, drawCalls, drawDiary, drawLog, drawTalk, drawWorld, logText, setTab, tab, toEnd, whenTab } from './view.js';

const BASE = 'https://raw.githubusercontent.com/Jaeyeon-Kang/room402/live/';
const raw = f => fetch(`${BASE}${f}.json`, { cache: 'no-cache' }).then(r => (r.ok ? r.json() : r.status === 404 ? 'none' : null)).catch(() => null);
/** 방금 저장된 것을 바로 읽고, 그 길이 막혀 있으면 공개 주소로 읽는다 */
let direct = true;
const get = async f => { if (direct) { const r = await fetch(`api/now?f=${f}`, { cache: 'no-cache' }).catch(() => null); if (r?.ok) return r.json(); if (r?.status === 503 || r?.status === 404) direct = false; } return raw(f); };
let data = null, talk = [], at = 0, said = 0, lost = false;

const world = (ev, s) => ({
  day: ev.day, t: ev.t, weather: s.w, tv: s.tv, washer: s.wash, rooms: Object.fromEntries(Object.keys(ROOM).filter(r => r !== 'out').map(r => [r, { light: s.light.includes(r), locked: s.lock.includes(r) }])),
  ag: Object.fromEntries(['zen', 'kai'].map(id => [id, { loc: s[id][0], asleep: !!s[id][1], out: { work: !!s[id][2], at: s.trip }, door: !!s[id][3], stats: s.st }])),
});
const ago = ms => { const m = Math.floor(ms / 60e3); return m < 1 ? '' : m < 60 ? `${m}분 전` : `${Math.floor(m / 60)}시간 ${m % 60 ? `${m % 60}분 ` : ''}전`; };
/** 지금까지 일어난 장면을 모두 보여 준다. 오래 비웠다 돌아와도 한 번에 따라잡는다. */
function catchUp() {
  const now = Date.now(), due = data ? data.f.filter(f => f[0] > at && f[0] <= now) : [];
  for (const [, ev] of due) addScene(ev);
  if (due.length) { const [t, ev, s] = due.at(-1); at = t; drawWorld(world(ev, s), data.f[data.f.indexOf(due.at(-1)) - 1]?.[2].st); if (due.length < 3) bubble(ev); }
  const heard = talk.length + (data?.f.at(-1)?.[1].n ?? 0); if (heard !== said) { said = heard; if (tab === 'talk' || tab === 'text') show(tab); }
  const quiet = at ? ago(now - at) : '', dots = '<p class="dots"><i></i><i></i><i></i></p>', live = at && now - at < 90e3 && !paused; $('badge').hidden = !live;
  const html = lost && !data ? '<p>이야기를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>' : !at ? `<div class="card wait">${dots}<p>402호의 첫날을 준비하고 있어요.<br>준비되면 저절로 시작돼요.</p></div>` : live ? dots + (quiet ? `<p>마지막 장면 ${quiet}</p>` : '') : `<p>${paused ? '일시정지했어요. 둘의 시간도 멈춰 있어요.<br>위쪽의 ▶를 누르면 여기서부터 이어져요.' : `마지막 장면 ${quiet || '방금'}`}${paused ? '' : data?.rest > now ? (data.why === 'budget' ? '<br>오늘 쓰기로 한 금액을 다 썼어요. 밤 12시가 지나면 다시 이어져요.' : data.why === 'no_credit' ? '<br>충전한 금액을 다 썼어요. 충전하면 다시 이어져요.' : data.why === 'daily' ? '<br>오늘 쓸 수 있는 AI 횟수를 다 썼어요. 오후 5시쯤 다시 이어져요.' : '<br>AI가 잠깐 막혔어요. 10분쯤 뒤에 다시 이어져요.') : waking ? '<br>402호를 깨우고 있어요. 30초쯤 걸려요.' : '<br>서버가 깨어나기를 기다리고 있어요. 그사이 있었던 일이 이어서 나와요.'}</p>`;
  if ($('cta').dataset.v !== html) { $('cta').dataset.v = html; $('cta').innerHTML = html; }
}
/** 말과 행동, 속마음을 처음부터 모두. 저장된 기록에, 그 뒤로 방금 올라온 장면을 잇는다. 오래 켜 두어 그 사이가 비면 기록을 다시 읽는다. */
let log = null;
const older = () => (log?.at(-1)?.[0] ?? 0) > (data?.f.at(-1)?.[1].n ?? 0) + 60; // 첫날부터 다시 시작하기 전의 기록
const holed = () => !log || older() || (data?.f[0]?.[1].n ?? 0) > (log.at(-1)?.[0] ?? 0) + 1;
const loadLog = async () => { if (holed()) { const d = await get('log'); if (Array.isArray(d)) log = d; else if (d === 'none') log = []; } };
const rows = () => { const base = older() ? [] : log ?? [], last = base.at(-1)?.[0] ?? 0; return [...base.map(x => x.slice(1)), ...(data?.f ?? []).map(f => f[1]).filter(e => e.n > last).map(logRow).filter(Boolean).map(x => x.slice(1))]; };
async function save() {
  await loadLog();
  const file = new File([logText(rows(), data?.mem)], '402호 로그.txt', { type: 'text/plain' });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
}
/** text가 아직 오는 중이어도 된다. 아이폰은 누른 바로 그때 복사를 시작해야 허락한다 */
async function copy(b, text) { const was = b.textContent; try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': Promise.resolve(text).then(t => new Blob([t], { type: 'text/plain' })) })]); b.textContent = '복사했어요'; } catch { b.textContent = '복사하지 못했어요'; } setTimeout(() => { b.textContent = was; }, 2000); }
function show(t, how) {
  if (t === 'talk') drawTalk(talk.map(x => x.slice(1)), how);
  if (t === 'text') { drawLog(rows(), data?.mem, how); if (holed()) loadLog().then(() => drawLog(rows(), data?.mem, how)); }
  if (t === 'diary') drawDiary((data?.mem ?? []).filter(m => m.at <= Date.now()), data?.mind, data?.traces);
  if (t === 'more') drawCalls(data?.calls ?? [], data ? `마지막으로 진행된 때: ${ago(Date.now() - data.updated) || '방금'}${data.spend ? `<br>오늘 쓴 돈: 약 ${data.spend.usd.toFixed(2)}달러 (하루에 ${data.spend.cap}달러까지)<br>지금까지 쓴 돈: 약 ${data.spend.all.toFixed(2)}달러` : ''}` : '');
}
let polled = 0;
async function refresh() {
  polled = Date.now();
  const [d, k] = await Promise.all([get('live'), get('talk')]); lost = d === null;
  if (d?.v === 2 && d.updated >= (data?.updated ?? 0)) {
    if (data && !d.f.some(f => f[0] === data.f[0]?.[0]) && d.f[0]?.[1].n <= data.f[0]?.[1].n) { clearScenes(); at = 0; log = null; } // 세계가 새로 시작됐다
    data = d;
  }
  if (Array.isArray(k)) talk = k;
  catchUp(); if (tab === 'more' || tab === 'diary') show(tab);
}

/** 보고 있는 동안 서버를 깨워 둔다. 탭이 뒤에 가 있으면 10분마다 깨워서 그사이 시간을 살게 한다. */
let called = 0, waking = false, paused = false, asking = false;
function setPaused(v) { paused = v; $('pause').hidden = false; document.body.classList.toggle('paused', v); $('pause').setAttribute('aria-label', v ? '이어서 진행' : '일시정지'); $('pause').lastElementChild.textContent = v ? '이어서 진행' : '일시정지'; catchUp(); }
/** 서버를 통째로 멈추거나 다시 돌린다 */
$('pause').onclick = async () => {
  const on = !paused; asking = $('pause').disabled = true;
  const r = await fetch('api/pause', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ on }) }).then(r => r.json()).catch(() => null);
  asking = $('pause').disabled = false; if (typeof r?.paused !== 'boolean') { $('pause').lastElementChild.textContent = '다시 눌러 주세요'; return; }
  waking = !on; called = Date.now(); setPaused(on);
};
async function wake() {
  const away = document.hidden; if (!direct || !data || asking || Date.now() - called < (away ? 10 * 60e3 : 20e3)) return;
  called = Date.now(); const p = await fetch('api/pause', { cache: 'no-store' }).then(r => r.json()).catch(() => null); if (asking) return; if (typeof p?.paused === 'boolean') setPaused(p.paused);
  if (paused || Date.now() < (data.rest ?? 0)) return;
  const r = await fetch(`api/wake${away ? '?away=1' : ''}`, { method: 'POST' }).then(r => r.json()).catch(() => null);
  waking = ['waking', 'awake'].includes(r?.state); catchUp();
}

/** 사건 일으키기. 누른 것은 서버에 쌓이고, 402호가 다음 순간에 꺼내 일으킨다 */
async function cause(event, text) {
  const all = $('cause').querySelectorAll('button'), note = $('caused'); all.forEach(b => { b.disabled = true; }); note.textContent = '보내는 중이에요.';
  const r = await fetch('api/event', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ event, text }) }).then(r => r.json()).catch(() => null);
  all.forEach(b => { b.disabled = false; }); note.textContent = !r?.ok ? '보내지 못했어요. 다시 눌러 주세요.' : paused ? '넣어 뒀어요. 위쪽의 ▶를 누르면 일어나요.' : '넣었어요. 다음 장면에 일어나요.'; return !!r?.ok;
}
$('cause').onclick = e => { const b = e.target.closest('[data-e]'); if (b) cause(b.dataset.e); };
$('cause').onsubmit = async e => { e.preventDefault(); const el = $('happen'), text = el.value.trim(); if (text && await cause('say', text)) el.value = ''; };

const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const thoughts = () => document.body.classList.toggle('mute', !$('secret').checked);
$('secret').checked = store.get('room402.thoughts') !== 'off'; thoughts();
$('secret').onchange = () => { thoughts(); clearScenes(); at = 0; catchUp(); store.set('room402.thoughts', $('secret').checked ? 'on' : 'off'); };
$('copy').onclick = e => copy(e.currentTarget, callsText(data?.calls ?? []));
$('talk').onclick = e => { if ('older' in e.target.dataset) show('talk', 'older'); };
$('oldlog').onclick = () => show('text', 'older'); $('savelog').onclick = save; $('copylog').onclick = e => copy(e.currentTarget, loadLog().then(() => logText(rows(), data?.mem)));

setTab('now'); whenTab(t => show(t, 'open')); drawWorld(World.fresh(() => 0).S); catchUp();
refresh().then(() => { wake(); toEnd($('now')); if (tab !== 'now') show(tab, 'open'); });
setInterval(catchUp, 1000); setInterval(() => { if (!document.hidden && (direct || Date.now() - polled > 60e3)) refresh(); wake(); }, 8e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { catchUp(); refresh().then(wake); } });

// 새 버전이 올라오면 저절로 새로고침한다
const page = () => fetch('./', { cache: 'no-store' }).then(r => (r.ok ? r.text() : null)).catch(() => null);
page().then(first => { if (!first) return; const check = async () => { const t = await page(); if (t && t !== first && !document.querySelector('dialog[open]')) location.reload(); }; setInterval(check, 10 * 60e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); });
