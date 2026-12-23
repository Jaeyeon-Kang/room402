// 가상 하루가 시작될 때마다 AI에게 두 사람의 하루치를 부탁한다.
// 두 사람은 서로 다른 호출로 쓰고, 상대에게는 말과 겉으로 보이는 동작만 넘긴다.
//   1회차: 각자 오늘 할 일과 먼저 건넬 말   2회차: 상대의 말에 대한 각자의 반응   3회차: 그 반응에 되받는 말
import { ACT, NAME, ROOM, STAT, WD, hhmm, slot, weekday, visibleTo, choreName, isWeekend, hour } from './engine.js';
import { clean, silence } from './guard.js';

const RULES = `너는 긴 관찰 시뮬레이션 속의 한 사람이다. 대화를 이끌어 주는 조수가 아니라, 밀린 일과 피로가 먼저인 생활인으로 쓴다.
- 배경: 현대 일본의 아파트 402호. 어른 둘이 함께 산다. 집에는 이 둘 말고 아무도 없고, 다른 인물을 등장시키지 않는다.
- 90%는 평범한 생활이다. 감정은 공과금, 설거지, 늦은 귀가 같은 현실의 마찰 틈에서만 조금 샌다.
- 하지 않는 것: 고백, 울음, 멜로드라마, 상담하듯 정리하는 화해, 협박과 욕설, 시적인 비유, 심장이나 숨이나 체온 묘사.
- 대사(line)는 짧은 반말 1~2문장이고 괄호 지문을 넣지 않는다. 동작(gesture)은 자기 동작 한 문장이며 상대의 몸이나 감정을 쓰지 않는다.
- 속마음(thought)은 1~2문장이고 대사와 어긋나도 된다. 솔직하고 구체적으로 쓴다.
- 항목마다 소재와 문장 모양을 다르게 한다. 최근에 한 말을 되풀이하지 않는다.`;
const WHO = {
  zen: `너는 젠이츠, 25세. 음향 편집 일을 하고 퇴근이 일러 집안일을 더 많이 한다. 상대를 "형"이라 부르는 반말.
겉으로는 잔정 많고 무던하다. 스스로 평범하다고 생각하지만, 카이가쿠가 또 혼자 엇나가거나 사라질까 봐 계속 지켜본다. 그걸 "형제 같은 사이니까, 책임감"이라고 합리화한다.
자제력이 낮을수록 투덜거림이 사라지고 낮고 건조하게 한마디를 던진다. 소리에 예민하다.`,
  kai: `너는 카이가쿠, 27세. 실적 압박이 센 회사의 영업기획. 야근과 회식이 잦다. 상대를 "야", "너", "젠이츠"라 부르는 짧고 건조한 반말.
자존심이 세고 방어적이다. 밖에서 버티느라 집에 오면 바닥이다. 젠이츠가 챙겨 주는 것을 생활의 편의쯤으로 합리화하지만 내치지는 못한다. 문을 열어 주는 게 아니라 잠그지 않고 둔다.
불편하면 냉소, 화제 돌리기, 귀찮은 척, 침묵, 방으로 피하기로 막는다.`,
};
const SCALE = {
  trust: '경계 해제(높을수록 경계가 풀림)', fear: '방어(높을수록 날이 섬)', fatigue: '피로', obsession: '집착', restraint: '자제력(낮을수록 말이 직설적)', assurance: '안도감',
};
const SLOTS = { morning: '아침', afternoon: '낮', evening: '저녁', night: '밤' };
const other = id => (id === 'zen' ? 'kai' : 'zen');
const caps = id => Object.entries(STAT).filter(([, s]) => s[0] === id).map(([k, s]) => `"${k}": -${s[3]}~${s[3]}`).join(', ');
const item = id => `"thought": 속마음, "tag": 1~2단어 감정, "gesture": 동작 또는 null, "mood": {${caps(id)}} (대부분 0이나 ±1~2)`;

/** 최신성 + 중요도 + 관련성으로 지난날 3개를 고른다. */
export function recallDays(S) {
  const now = S.chores.map(choreName).concat(S.weather).join(' ');
  return S.mem.map((m, i) => {
    const text = m.facts.join(' '), hit = now.split(/\s+/).filter(w => w.length > 1 && text.includes(w)).length;
    return [Math.pow(.85, S.mem.length - 1 - i) + (/잠긴 문|폭우|없었다/.test(text) ? .3 : 0) + (m.spike ? .4 : 0) + Math.min(hit, 3) * .1, m];
  }).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]).sort((a, b) => a.day - b.day);
}
export function context(E, id) {
  const S = E.S, me = S.ag[id], o = me.outings[0], L = [];
  L.push(RULES, WHO[id], `[지금] Day ${S.day}, ${WD[weekday(S)]}요일 ${hhmm(S.t)}, ${S.weather}. ${isWeekend(S) ? '출근하지 않는 날.' : ''}`);
  L.push('[내 상태 0~100] ' + Object.entries(me.stats).map(([k, v]) => `${SCALE[k]} ${v}`).join(', '));
  L.push('[내 과제] ' + (me.tasks.filter(t => t.left).map(t => `${t.title}(남은 분량 ${t.left})`).join(', ') || '없음') + ' / [집안일] ' + (S.chores.map(choreName).join(', ') || '없음') + ' / [냉장고] ' + (S.fridge.join(', ') || '비어 있음'));
  if (me.memo || o) L.push(`[나만 아는 바깥일. ${me.memo ? '오늘 이미 겪었다' : '오늘 집에 돌아온 뒤의 항목에만 반영한다'}. 상대는 모른다] ${me.memo ?? o.memo}`);
  if (id === 'kai' && me.hint) L.push(`[내 안에서 올라온 것] ${me.hint}`);
  if (id === 'zen') { const h = E.hearing(true); if (h) L.push(`[내 귀에 들린 것] 카이가쿠: ${h}`); }
  if (me.past) L.push(`[불쑥 떠오른 장면. 어디서 본 건지 모른다. 속마음 한 곳에만 희미하게 비친다] ${me.past}`);
  for (const m of recallDays(S)) L.push(`[지난 Day ${m.day}]\n[객관적 사실] ${m[id + 'Facts'].join(' ')}${m[id] ? `\n[당시 내 해석] ${m[id]}` : ''}`);
  const seen = visibleTo(S, id).map(e => `${hhmm(e.t)} ${ROOM[e.loc][0]} ${NAME[e.who]}: ${[e.line && `"${e.line}"`, e.gesture, e.text].filter(Boolean).join(' ')}`);
  if (seen.length) L.push('[최근에 내가 직접 보고 들은 일]\n' + seen.join('\n'));
  return L.join('\n\n');
}
export function promptDay(E, id) {
  const S = E.S, last = S.mem.at(-1), slots = (isWeekend(S) ? ['morning', 'afternoon', 'evening', 'night'] : ['morning', 'evening', 'night']);
  return `${context(E, id)}

이제 지금부터 오늘 밤 잠들 때까지를 네 눈으로 적어라. JSON 객체 하나만 답한다.
{
${last && !last[id] ? ` "diary": "Day ${last.day}에 대한 일기 1~2문장. 네 입장에서 비틀어 해석해도 된다",\n` : ''} "solo": [{"when": ${slots.map(s => `"${s}"`).join('|')}, "act": 행동 코드, ${item(id)}}, ... 12개. 시간순. 저녁과 밤에는 거실과 주방에서 하는 일을 절반쯤 섞는다. sleep은 night에 하나],
 "open": [{"place": "living"|"visit"|"door", "when": 위와 같음, "line": 네가 먼저 건네는 말, ${item(id)}}, ... 7개. living(거실과 주방에서) 5개, visit(${id === 'zen' ? '형 방' : '젠이츠 방'}에 들어갔거나 상대가 네 방에 왔을 때) 1개, door(닫힌 방문 밖에서) 1개],
 "message": {"line": 낮에 밖에서 보내는 짧은 폰 메시지, "thought": 속마음, "tag": 감정, "mood": {}}
}
행동 코드: ${Object.entries(ACT).map(([k, v]) => `${k}=${v[0]}`).join(', ')}
상대가 뭐라고 답할지는 모른다. 답을 넘겨짚은 말은 쓰지 않는다.`;
}
const placeName = { living: '거실/주방', visit: '방 안', door: '닫힌 방문 너머' };
export function promptReply(E, id, said, mail) {
  const list = said.map((x, n) => (x ? `${n}. [${SLOTS[x.when] ?? '저녁'}, ${placeName[x.place]}] ${NAME[other(id)]}: "${x.a.line}" ${x.a.gesture ?? ''}` : null)).filter(Boolean);
  if (mail) list.push(`${said.length}. [낮, 폰 메시지] ${NAME[other(id)]}: "${mail.line}"`);
  return `${context(E, id)}

아래는 오늘 상대가 너에게 건네는 말이다. 서로 이어지지 않는 별개의 순간이다. 번호마다 네 반응을 적어라. 대답하기 싫으면 침묵(ignore)하거나 자리를 떠도(leave) 된다. 늘 친절하게 대답할 필요는 없다.
${list.join('\n')}

JSON 배열 하나만 답한다: [{"n": 번호, "do": "speak"|"ignore"|"leave", "line": 대답 또는 null, ${item(id)}}, ...]`;
}
export function promptFollow(E, id, open) {
  const list = open.map((x, n) => {
    if (!x || x.b?.do === 'leave') return null;
    const b = x.b, what = !b || b.do === 'ignore' ? '대답이 없다.' : `"${b.line}"`;
    return `${n}. 너: "${x.a.line}" → ${NAME[other(id)]}: ${what} ${b?.gesture ?? ''}`;
  }).filter(Boolean);
  return `${context(E, id)}

아래는 오늘 네가 먼저 말을 걸었을 때 돌아온 반응이다. 서로 별개의 순간이다. 번호마다 네가 되받는 한마디나 침묵을 적어라. 여기서 대화는 끝난다. 화해하거나 정리하려 들지 않는다.
${list.join('\n')}

JSON 배열 하나만 답한다: [{"n": 번호, "do": "speak"|"ignore"|"leave", "line": 말 또는 null, ${item(id)}}, ...]`;
}

/** 이 행동을 하러 가면 거실이나 주방에 나와 있는 상대와 마주치는가 */
export const nearby = (S, id, act) => { const b = S.ag[id === 'zen' ? 'kai' : 'zen']; return !b.asleep && ['living', 'kitchen'].includes(b.loc) && ACT[act]?.[1] === b.loc; };
/** 상황에 맞는 행동을 고르는 가중치. AI가 짠 계획이 바닥났을 때 쓴다. */
export function chooseAct(S, id, opts) {
  const a = S.ag[id], kai = id === 'kai', h = hour(S), tired = S.ag.kai.stats.fatigue, chore = kai ? 1 : 5;
  const w = {
    dishes: chore, trash: chore, laundry: chore, hang: chore, bills: 3, microwave: h > 9 && h < 20 ? 2 : .3, groceries: kai ? .7 : 4, package: 3,
    work: kai ? 5 : 3, eat: 3, tv: S.tv === (h >= 23) ? 2 : .4, sofa: 3, rest: kai ? 3 + tired / 30 : 2, lock: kai ? S.ag.kai.stats.fear / 22 : .2,
    shower: h >= 21 || h < 9 ? 4 : 1, knock: kai ? .2 : 1.2, visit: kai ? .15 : .7, walk: .6, sleep: h < 5 ? 14 : 6 + (kai ? tired / 12 : 0),
  };
  if (a.loc === id && a.stats.fear > 65) w.rest += 4;
  // 젠이츠는 형이 나와 있는 방에 볼일이 생기는 편이다
  if (!kai) for (const o of opts) if (nearby(S, id, o)) w[o] = (w[o] ?? 1) * 3;
  let n = Math.random() * opts.reduce((s, o) => s + (w[o] ?? 1), 0);
  return opts.find(o => (n -= w[o] ?? 1) <= 0) ?? 'rest';
}

export class AiMind {
  /** ask(prompt) → 파싱된 JSON. onRound(n): n회차가 끝났을 때 */
  constructor(E, ask, { onRound, onFail } = {}) { Object.assign(this, { E, ask, onRound, onFail }); this.wait = [null, null, null, null]; }
  get ready() { const d = this.E.S.deck; return d && d.day === this.E.S.day ? d.round : 0; }
  /** 클릭에서만 부른다. 세 회차를 차례로 시작하고, 첫 회차가 끝나면 돌아온다. */
  prepare() {
    const S = this.E.S; if (this.ready >= 3 || this.wait[1]) return this.wait[1] ?? Promise.resolve();
    if (this.ready === 0) S.deck = { day: S.day, round: 0, zen: null, kai: null };
    const deck = S.deck, both = f => Promise.all(['zen', 'kai'].map(f)), done = n => { deck.round = Math.max(deck.round, n); this.onRound?.(n); };
    const past = () => S.log.map(e => e.line).filter(Boolean);
    this.wait[1] = deck.round >= 1 ? Promise.resolve() : both(async id => {
      const r = await this.ask(promptDay(this.E, id), `${NAME[id]}의 하루 계획`), last = S.mem.at(-1);
      const open = (Array.isArray(r.open) ? r.open : []).slice(0, 8).map(x => { const a = clean({ ...x, do: 'speak' }, past()); return a?.line ? { place: ['living', 'visit', 'door'].includes(x.place) ? x.place : 'living', when: a.when, a, b: null, c: null } : null; }).filter(Boolean);
      const m = clean({ ...r.message, do: 'speak' }, []);
      deck[id] = { solo: (Array.isArray(r.solo) ? r.solo : []).slice(0, 18).map(x => clean({ ...x, line: null }, [])).filter(x => x && ACT[x.act]), open, mail: m?.line ? { a: m, b: null } : null };
      const diary = clean({ thought: r.diary }, [])?.thought; if (last && !last[id] && diary) last[id] = diary;
    }).then(() => { if (!deck.zen.solo.length || !deck.kai.solo.length) throw { code: 'invalid_json' }; done(1); });
    this.wait[2] = this.wait[1].then(() => (deck.round >= 2 || S.day !== deck.day ? 0 : both(async id => {
      const from = deck[other(id)], r = await this.ask(promptReply(this.E, id, from.open, from.mail?.a), `${NAME[id]}의 대답`);
      for (const x of Array.isArray(r) ? r : []) {
        const e = clean(x, past()); if (!e || (e.do !== 'ignore' && !e.line && e.do !== 'leave')) continue;
        if (from.open[x.n]) from.open[x.n].b = e; else if (x.n === from.open.length && from.mail) from.mail.b = e;
      }
    }).then(() => done(2))));
    this.wait[3] = this.wait[2].then(() => (deck.round >= 3 || S.day !== deck.day ? 0 : both(async id => {
      const r = await this.ask(promptFollow(this.E, id, deck[id].open), `${NAME[id]}의 되받는 말`);
      for (const x of Array.isArray(r) ? r : []) if (deck[id].open[x.n]) deck[id].open[x.n].c = clean(x, past());
    }).then(() => done(3))));
    this.wait[1].catch(() => {}); this.wait[2].catch(() => {}); this.wait[3].catch(e => this.onFail?.(e));
    return this.wait[1];
  }
  until(n) { return this.ready >= n ? Promise.resolve() : (this.wait[n] ?? Promise.resolve()).catch(() => {}); }
  take(list, test) { const i = list.findIndex(x => !x.used && test(x)); if (i < 0) return -1; list[i].used = true; return i; }
  async solo(S, id, opts) {
    const L = S.deck?.[id]?.solo ?? [], now = slot(S), ok = x => opts.includes(x.act) && !(x.act === 'sleep' && now !== 'night');
    let i = id === 'zen' ? this.take(L, x => ok(x) && x.when !== 'morning' === (now !== 'morning') && nearby(S, id, x.act)) : -1;
    if (i < 0) i = this.take(L, x => ok(x) && x.when === now);
    if (i < 0) i = this.take(L, x => ok(x) && x.when !== 'morning' && now !== 'morning');
    return i < 0 ? { act: chooseAct(S, id, opts), mood: {} } : L[i];
  }
  async open(S, id) {
    const common = ['living', 'kitchen'].includes(S.ag[id].loc), now = slot(S);
    const L = S.deck?.[id]?.open ?? [], place = x => x.place === (common ? 'living' : 'visit');
    let i = this.take(L, x => place(x) && x.when === now); if (i < 0) i = this.take(L, x => place(x) && (now !== 'morning') === (x.when !== 'morning'));
    return i < 0 ? null : i;
  }
  async door(S, id) { const i = this.take(S.deck?.[id]?.open ?? [], x => x.place === 'door'); return i < 0 ? null : i; }
  async beat(S, by, i, k) {
    const x = S.deck?.[by]?.open[i]; if (!x) return silence;
    if (k === 'a') return x.a;
    if (k === 'b') { await this.until(2); return x.b ?? silence; }
    await this.until(3); return k === 'c0' && x.b?.do !== 'ignore' ? silence : x.c ?? silence;
  }
  async openMail(S, id) { const m = S.deck?.[id]?.mail; if (!m || m.used) return null; m.used = true; return 0; }
  async mail(S, by, i, k) { const m = S.deck?.[by]?.mail; if (k === 'a') return m?.a; await this.until(2); return m?.b ?? silence; }
}
