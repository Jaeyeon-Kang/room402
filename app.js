// 402호를 지켜보는 화면. 세계는 서버(live/run.mjs)에서 돌아가고, 여기서는 그 기록을 바로 보여 주기만 한다.
import { ROOM, World } from './engine.js';
import { $, addScene, bubble, callsText, clearScenes, drawCalls, drawDiary, drawTalk, drawWorld, setTab, tab, toEnd, whenTab } from './view.js';

const BASE = 'https://raw.githubusercontent.com/Jaeyeon-Kang/room402/live/';
const get = f => fetch(`${BASE}${f}.json`, { cache: 'no-cache' }).then(r => (r.ok ? r.json() : r.status === 404 ? 'none' : null)).catch(() => null);
let data = null, talk = [], at = 0, said = 0, lost = false;

const world = (ev, s) => ({
  day: ev.day, t: ev.t, weather: s.w, tv: s.tv, washer: s.wash, rooms: Object.fromEntries(Object.keys(ROOM).filter(r => r !== 'out').map(r => [r, { light: s.light.includes(r), locked: s.lock.includes(r) }])),
  ag: Object.fromEntries(['zen', 'kai'].map(id => [id, { loc: s[id][0], asleep: !!s[id][1], out: { work: !!s[id][2] }, stats: s.st }])),
});
const ago = ms => { const m = Math.floor(ms / 60e3); return m < 1 ? '' : m < 60 ? `${m}분 전` : `${Math.floor(m / 60)}시간 ${m % 60 ? `${m % 60}분 ` : ''}전`; };
/** 지금까지 일어난 장면을 모두 보여 준다. 오래 비웠다 돌아와도 한 번에 따라잡는다. */
function catchUp() {
  const now = Date.now(), due = data ? data.f.filter(f => f[0] > at && f[0] <= now) : [];
  for (const [, ev] of due) addScene(ev);
  if (due.length) { const [t, ev, s] = due.at(-1); at = t; drawWorld(world(ev, s)); if (due.length < 3) bubble(ev); }
  const heard = talk.filter(x => x[0] <= now).length; if (heard !== said) { said = heard; if (tab === 'talk') show('talk'); }
  const quiet = at ? ago(now - at) : '', dots = '<p class="dots"><i></i><i></i><i></i></p>', live = at && now - at < 10 * 60e3; $('badge').hidden = !live;
  const html = lost && !data ? '<p>이야기를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>' : !at ? `<div class="card wait">${dots}<p>402호의 첫날을 준비하고 있어요.<br>준비되면 저절로 시작돼요.</p></div>` : live ? dots + (quiet ? `<p>마지막 장면 ${quiet}</p>` : '') : `<p>마지막 장면 ${quiet}<br>서버가 깨어나기를 기다리고 있어요. 그사이 있었던 일이 이어서 나와요.</p>`;
  if ($('cta').dataset.v !== html) { $('cta').dataset.v = html; $('cta').innerHTML = html; }
}
function show(t, how) {
  if (t === 'talk') drawTalk(talk.filter(x => x[0] <= Date.now()).map(x => x.slice(1)), how);
  if (t === 'diary') drawDiary((data?.mem ?? []).filter(m => m.at <= Date.now()));
  if (t === 'more') drawCalls(data?.calls ?? [], data ? `마지막으로 진행된 때: ${ago(Date.now() - data.updated) || '방금'}` : '');
}
async function refresh() {
  const [d, k] = await Promise.all([get('live'), get('talk')]); lost = d === null;
  if (d?.v === 2 && d.updated >= (data?.updated ?? 0)) {
    if (data && !d.f.some(f => f[0] === data.f[0]?.[0]) && d.f[0]?.[1].n <= data.f[0]?.[1].n) { clearScenes(); at = 0; } // 세계가 새로 시작됐다
    data = d;
  }
  if (Array.isArray(k)) talk = k;
  catchUp(); if (tab === 'more' || tab === 'diary') show(tab);
}

const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const thoughts = () => document.body.classList.toggle('mute', !$('secret').checked);
$('secret').checked = store.get('room402.thoughts') !== 'off'; thoughts();
$('secret').onchange = () => { thoughts(); store.set('room402.thoughts', $('secret').checked ? 'on' : 'off'); };
$('copy').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(callsText(data?.calls ?? [])); b.textContent = '복사했어요'; } catch { b.textContent = '복사하지 못했어요'; } setTimeout(() => { b.textContent = '기록 복사'; }, 2500); };
$('talk').onclick = e => { if ('older' in e.target.dataset) show('talk', 'older'); };

setTab('now'); whenTab(t => show(t, 'open')); drawWorld(World.fresh(() => 0).S); catchUp();
refresh().then(() => { toEnd($('now')); if (tab !== 'now') show(tab, 'open'); });
setInterval(catchUp, 1000); setInterval(refresh, 60e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { catchUp(); refresh(); } });

// 새 버전이 올라오면 저절로 새로고침한다
const page = () => fetch('./', { cache: 'no-store' }).then(r => (r.ok ? r.text() : null)).catch(() => null);
page().then(first => { if (!first) return; const check = async () => { const t = await page(); if (t && t !== first && !document.querySelector('dialog[open]')) location.reload(); }; setInterval(check, 10 * 60e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); }); });
