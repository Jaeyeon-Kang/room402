// 실시간 보기: 깃헙이 미리 써 둔 이야기를 시각에 맞춰 보여 준다. 화면을 꺼도 이야기는 서버에서 계속된다.
import { ROOM } from './engine.js';
import { $, addScene, bubble, clearScenes, drawCalls, drawDiary, drawTalk, drawWorld, esc, tab, toEnd, whenTab } from './view.js';

const BASE = 'https://raw.githubusercontent.com/Jaeyeon-Kang/room402/live/';
const get = async f => { const r = await fetch(`${BASE}${f}.json`, { cache: 'no-cache' }); return r.ok ? r.json() : null; };
export const loadLive = () => get('live').then(d => (d?.v === 1 && d.days.length ? d : null)).catch(() => null);

let data, talk = [], at = 0, said = 0, now = null;
const world = (day, t, s) => ({
  day, t, weather: s.w, tv: s.tv, washer: s.wash, rooms: Object.fromEntries(Object.keys(ROOM).filter(r => r !== 'out').map(r => [r, { light: s.light.includes(r), locked: s.lock.includes(r) }])),
  ag: Object.fromEntries(['zen', 'kai'].map(id => [id, { loc: s[id][0], asleep: !!s[id][1], out: { work: !!s[id][2] }, stats: s.st }])),
});
/** at 이후 지금까지의 장면을 모두 보여 준다. 오래 비웠다 돌아와도 한 번에 따라잡는다. */
function catchUp() {
  const until = Date.now(), due = data.days.flatMap(d => d.f).filter(f => f[0] > at && f[0] <= until);
  if (due.length) {
    for (const [, ev] of due) addScene(ev);
    const [t, ev, s] = due.at(-1); at = t; now = world(ev.day, ev.t, s); drawWorld(now); if (due.length < 3) bubble(ev);
  }
  const heard = talk.filter(x => x[0] <= until).length; if (heard !== said) { said = heard; if (tab === 'talk') show('talk'); }
  const next = data.days.some(d => d.f.some(f => f[0] > until));
  $('cta').innerHTML = next ? '<p class="dots" aria-label="진행 중"><i></i><i></i><i></i></p>' : `<p>${now ? '다음 이야기를 쓰는 중이에요. 다 쓰면 저절로 이어져요.' : '첫날을 쓰는 중이에요. 다 쓰면 저절로 시작돼요.'}</p>`;
}
function show(t, how) {
  if (t === 'talk') drawTalk(talk.filter(x => x[0] <= Date.now()).map(x => x.slice(1)), how);
  if (t === 'diary') drawDiary(data.mem.filter(m => m.at <= Date.now()));
  if (t === 'more') { const m = Math.round((data.until - Date.now()) / 60e3); drawCalls(data.calls, m > 0 ? `앞으로 ${m}분 치 이야기가 준비되어 있어요.` : '다음 이야기를 기다리고 있어요.'); }
}
export async function startLive(first) {
  data = first; document.body.dataset.host = 'live'; clearScenes(); $('start').hidden = true;
  whenTab(t => show(t, 'open')); $('talk').onclick = e => { if ('older' in e.target.dataset) show('talk', 'older'); };
  talk = (await get('talk').catch(() => null)) ?? []; catchUp(); toEnd($('now')); if (tab !== 'now') show(tab, 'open');
  setInterval(catchUp, 1000);
  const refresh = async () => { const [d, k] = await Promise.all([loadLive(), get('talk').catch(() => null)]); if (d && d.updated >= data.updated) data = d; if (k) talk = k; if (tab === 'more' || tab === 'diary') show(tab); };
  setInterval(refresh, 4 * 60e3);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { catchUp(); refresh().then(catchUp); } });
}
export const liveCalls = () => data?.calls ?? [];
