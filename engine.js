// 402호의 세계(GM). 시간, 공간, 물건, 출근 일정, 스탯의 한계만 다룬다. AI 호출은 없다.
// 두 사람이 무엇을 하고 말할지는 여기서 정하지 않는다. 무작위는 날씨나 바깥일처럼 본인이 고를 수 없는 것에만 쓴다.
import { similar } from './guard.js';

export const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
export const NAME = { zen: '젠이츠', kai: '카이가쿠', sys: '시스템' };
export const ROOM = {
  living: ['거실', '거실로'], kitchen: ['주방', '주방으로'], zen: ['젠이츠 방', '젠이츠 방으로'],
  kai: ['카이가쿠 방', '카이가쿠 방으로'], bath: ['욕실', '욕실로'], entrance: ['현관', '현관으로'], out: ['집 밖', '밖으로'],
};
export const WD = '일월화수목금토';
// [주인, 이름, 초기값이자 기준선, 턴당 제한, 하루 상한]
export const STAT = {
  trust: ['kai', '마음 열림', 20, 5, 5], fear: ['kai', '경계심', 40, 5, 25], fatigue: ['kai', '피로', 30, 5, 25],
  obsession: ['zen', '집착', 35, 5, 5], restraint: ['zen', '자제력', 75, 6, 20], assurance: ['zen', '안도', 25, 5, 5],
};
/** 관계에 관한 것. 순간마다 바뀌지 않고, 하루를 돌아볼 때 한 번 본인이 정한다. */
export const SLOW = ['trust', 'obsession', 'assurance'];
/** 끝으로 갈수록 더 밀기 어렵다. 가운데로 돌아오는 쪽은 그대로 둔다. */
const resist = (v, w) => { const room = w < 0 ? v : 100 - v; return room < 8 ? 0 : room < 15 ? Math.trunc(w * .5) : w; };
export const SPIKE_HINT = '문득 든 불편한 생각: 요즘 얘한테 너무 마음을 놓은 것 아닌가. 약점 잡히기 전에 적당히 거리를 둬야 한다.';

const WORK = {
  kai: [['회의에서 후배 기획안이 채택됐다.', { fatigue: 30 }], ['보고서 수치를 세 번 고쳤다. 야근했다.', { fatigue: 30 }],
    ['거래처 접대 술자리. 약간 취했다.', { fatigue: 22 }], ['팀장이 실적표를 보고 아무 말도 하지 않았다.', { fatigue: 28 }],
    ['퇴근하고 헬스장에서 한 시간 뛰었다.', { fatigue: 12 }], ['동기들과 맥주 한 잔 했다. 나쁘지 않았다.', { fatigue: 5 }],
    ['오전에 급한 일이 다 정리돼서 오후가 조용했다.', { fatigue: 8 }], ['몇 달 끌던 계약이 이쪽 조건대로 끝났다.', { fatigue: 5 }]],
  zen: [['편집본이 한 번에 통과됐다.', { restraint: 10 }], ['별일 없는 하루였다. 정시에 나왔다.', { restraint: 5 }],
    ['퇴근길 전철이 밀려 내내 서서 왔다.', { restraint: -5 }], ['수정 요청이 네 번 들어왔다.', { restraint: -10 }],
    ['퇴근 전에 회사에서 술을 한 잔 얻어 마셨다.', { restraint: -12 }]],
};
const LEISURE = {
  kai: [['바람이 생각보다 시원했다.', { fatigue: -6 }], ['걷다 보니 머리가 조금 비었다.', { fatigue: -4 }], ['비탈길에서 발목을 살짝 접질렸다.', { fatigue: 8 }]],
  zen: [['상점가가 한산했다.', { restraint: 5 }], ['한 정거장을 걸었다.', { restraint: 5 }], ['줄이 길어서 한참 서 있었다.', { restraint: -5 }]],
};
// 전생 기억. 평소에는 어디에도 노출하지 않고 트리거가 있을 때만 꺼낸다.
// 전생의 조각. 0: 복숭아, 1: 떨어지던 밤(천둥, 악몽), 2~4: 감정이 크게 흔들릴 때
export const PAST = {
  zen: [
    '복숭아나무가 늘어선 산. 등을 돌리고 먼저 내려가던 사람을 끝까지 부르지 못했다.',
    '끝없이 겹쳐진 방들 사이로 떨어지던 밤. 번개 같은 것이 번쩍였고, 마주 선 것은 낯익은 얼굴이었다.',
    '방금까지 누가 서 있던 자리에 재만 날렸다. 손에 쥔 것이 지나치게 가벼웠다.',
    '누가 떠나고 비어 버린 방. 개어 둔 옷가지만 남아 있었고, 아무도 그 이름을 꺼내지 않았다.',
    '밥상에 놓인 그릇 셋. 하나는 끝까지 식은 채였다.',
  ],
  kai: [
    '복숭아를 바닥에 던졌던 기억. 노인의 목소리와, 자꾸 따라오던 발소리.',
    '끝없이 떨어지던 기억. 마지막에 본 것은 저를 내려다보던 노란 머리였다.',
    '이마를 땅에 대고 엎드려 있던 밤. 살 수만 있으면 뭐든 하겠다고 빌었다.',
    '산길을 내려가는데 등 뒤에서 누가 울면서 따라왔다. 돌아보지 않았다.',
    '노인이 두 사람의 이름을 나란히 불렀다. 왜 나 하나로는 모자라냐고 묻지 못했다.',
  ],
};
const POOL = { peach: [0], night: [1], feel: [2, 3, 4] };
// 젠이츠에게만 들리는 단서. 같은 상태라도 들을 때마다 표현이 바뀐다.
const HEAR = {
  tense: ['대답이 평소보다 한 박자 늦고 목소리가 조금 낮다.', '말이 짧게 끊기고 목소리에 힘이 들어가 있다.', '움직이다 멈추는 듯 소리가 띄엄띄엄 난다.'],
  tired: ['발걸음과 문 닫는 소리가 평소보다 무겁다.', '발을 끄는 소리가 난다.', '물건 내려놓는 소리가 평소보다 거칠다.'],
  soft: ['말끝의 날이 평소보다 조금 덜 서 있다.', '목소리가 평소보다 조금 풀려 있다.', '문 여닫는 소리가 평소보다 조용하다.'],
};
/** 로그 한 줄: [번호, 일째, 시각, 누구, 말, 0 말·1 문자·2 혼잣말, 속마음, 행동, 밖의 일, 떠오른 장면, 문득] */
export const logRow = e => {
  const act = [e.text, e.gesture].filter(Boolean).join(' ') || null; if (!e.line && !e.thought && !act) return null;
  return [e.n, e.day, e.t, e.who, e.line ?? null, e.type === 'message' ? 1 : e.type === 'mutter' ? 2 : 0, e.thought ?? null, act, e.memo ?? null, e.past ?? null, (e.who === 'kai' && e.hint) || null];
};
const wet = S => /비|폭우/.test(S.weather), clockIn = (S, a, b) => hour(S) >= a && hour(S) < b;
// 집에 생기는 일: 장소, 문장, 다시 생기기까지의 날수, 생길 수 있는 때
export const ENV = {
  downpour: ['living', '폭우가 쏟아진다. 가까운 곳에서 천둥이 친다.', 8], rain: ['living', '비가 내리기 시작했다.', 1, S => !wet(S)],
  package: ['entrance', '문 앞에 택배 상자가 놓여 있다.', 5, S => clockIn(S, 8, 21)], bill: ['entrance', '우편함에 가스요금 고지서가 들어 있다.', 14, S => clockIn(S, 8, 21)],
  water: ['entrance', '단수 공지가 붙어 있다. %.', 14, S => clockIn(S, 8, 21) && !S.cut.water], blackout: ['living', '정전이 됐다. 조명과 가전이 모두 꺼졌다. 두 시간쯤 걸린다는 안내 방송이 나온다.', 14, S => !S.cut.power],
  sick: [null, null, 20, S => !S.ag.zen.sick && !S.ag.kai.sick], dead: ['entrance', '도어락에서 건전지가 다 됐다는 경고음이 길게 울리더니 꺼졌다. 이제 밖에서는 문을 열 수 없다.', 20, S => !S.dead],
  boiler: ['living', '보일러에 오류 표시가 떴다. 따뜻한 물이 나오지 않는다.', 25, S => !S.boiler && !S.visit], gas: ['entrance', '가스 안전 점검 안내문이 붙어 있다. %. 한 사람은 집에 있어야 한다.', 30, S => clockIn(S, 8, 21) && !S.visit],
  wrong: ['entrance', '문 앞에 302호로 가야 할 택배가 잘못 와 있다.', 15, S => clockIn(S, 8, 21)], whose: ['entrance', '문 앞에 택배가 와 있는데, 받는 사람 칸이 번져서 둘 중 누구 것인지 알 수 없다.', 18, S => clockIn(S, 8, 21)],
  breeze: ['living', '창문 너머로 바람이 선선하게 들어온다. 집 안 공기가 오랜만에 쾌적하다.', 7, S => !wet(S)], smell: ['living', '어디선가 저녁 짓는 냄새가 잠깐 스쳐 지나간다.', 10, S => clockIn(S, 17, 21)],
  sunset: ['living', '거실 창으로 붉은 노을빛이 길게 들어와 있다.', 12, S => !wet(S) && clockIn(S, 17, 19)], cat: ['living', '베란다 난간 쪽에 길고양이 한 마리가 잠깐 앉았다가 내려갔다.', 14, S => !wet(S)],
  mentor: ['entrance', '옛 스승님 댁에서 보낸 작은 상자가 문 앞에 놓여 있다. 과일과 반찬이 들어 있다.', 21, S => clockIn(S, 8, 21)],
};
export const TODO = ['water', 'blackout', 'sick-zen', 'sick-kai', 'lock', 'trouble', 'storm', 'mentor', 'say']; // 보는 사람이 버튼으로 일으킬 수 있는 일
const TROUBLE = /^(water|blackout|sick|dead|boiler|gas|wrong|whose)$/; // 생활이 틀어지는 일. 저절로는 나흘에 한 번을 넘지 않는다
// 집안일: 이름, 장소, 끝냈을 때 쓰는 문장
const CHORE = {
  dishes: ['설거지', 'kitchen', '설거지를 했다.'], trash: ['분리수거 내놓기', 'entrance', '분리수거를 내놓았다.'], laundry: ['빨래 돌리기', 'bath', '세탁기를 돌렸다.'],
  hang: ['빨래 널기', 'living', '빨래를 널었다.'], bills: ['공과금 정산', 'living', '공과금을 정산했다.'], microwave: ['고장 난 전자레인지 수리 접수', 'kitchen', '전자레인지 수리를 접수했다.'],
  battery: ['도어락 건전지 갈기', 'entrance', '도어락 건전지를 갈았다. 밖에서도 다시 열린다.'], boiler: ['보일러 수리 부르기', 'living', '보일러 수리를 불렀다.'],
  wrong: ['잘못 온 택배 302호에 갖다주기', 'entrance', '잘못 온 택배를 302호 문 앞에 갖다 두었다.'], whose: ['누구 것인지 모를 택배 확인하기', 'entrance', '이름이 번진 택배 상자를 살펴봤다.'],
  groceries: ['장보기', 'out', ''], package: ['택배 상자 뜯기', 'entrance', '택배 상자를 뜯었다.'],
};
// 모습이 안 보여도 집 안에 들리는 소리. 여기 없는 행동은 소리가 나지 않는다.
// 혼자 하는 소소한 일
const IDLE = { phone: ['폰을 본다', '폰을 봤다.'], music: ['이어폰을 끼고 음악을 듣는다', '이어폰을 끼고 음악을 들었다.'], stretch: ['스트레칭을 한다', '스트레칭을 했다.'], window: ['창밖을 본다', '창밖을 봤다.'], water: ['물 한 잔 마신다', '물을 한 잔 마셨다.'] };
const DRINK = /맥주|우유|주스/;
const SOUND = { go: '발소리가 났다.', dishes: '그릇 부딪는 소리가 났다.', laundry: '세탁기 돌리는 소리가 났다.', trash: '분리수거함 뒤적이는 소리가 났다.', eat: '냉장고 여닫는 소리가 났다.', leave: '냉장고 여닫는 소리가 났다.', tv: 'TV 리모컨 누르는 소리가 났다.', shower: '물소리가 났다.', lock: '문 잠그는 소리가 났다.', unlock: '문 여는 소리가 났다.', package: '상자 뜯는 소리가 났다.', out: '현관문 여닫는 소리가 났다.', groceries: '현관문 여닫는 소리가 났다.', commute: '현관문 여닫는 소리가 났다.' };
const open = r => ['living', 'kitchen', 'entrance'].includes(r); // 서로 트여 있는 곳
const eul = w => w + ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? '을' : '를');

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const other = id => (id === 'zen' ? 'kai' : 'zen');
export const d = t => new Date(t);
export const hour = S => d(S.t).getUTCHours();
export const slot = S => { const h = hour(S); return h < 5 ? 'night' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : h < 22 ? 'evening' : 'night'; };
export const hhmm = t => d(t).toISOString().slice(11, 16);
// 하루는 새벽 5시에 바뀐다. 밤에 이어지는 장면이 두 날로 쪼개지지 않게 하기 위해서다.
const dateOf = S => { const x = d(S.t - 5 * HOUR); return Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()); };
export const weekday = S => d(dateOf(S)).getUTCDay();
export const isWeekend = S => [0, 6].includes(weekday(S));

export class World {
  constructor(S, R = Math.random) {
    this.S = S; this.R = R; S.table ??= []; S.notices ??= []; S.goals ??= {}; S.traces ??= []; S.trip ??= null; S.ask ??= null; S.cut ??= {}; S.todo ??= []; // cut: 단수(water)와 정전(power)의 시작과 끝, todo: 보는 사람이 일으켜서 차례를 기다리는 일, dead: 도어락 방전, boiler: 보일러 고장, visit: 기사가 오기로 한 때, trip: 둘이 함께 나와 있는 곳, ask: 같이 가자고 나선 것, traces: 스스로 정한 행동이 방에 남긴 것(최근 다섯), table: 식탁에 나와 있는 음식, notices: 때가 지나면 사라지는 집 공지, goals: 각자 마음먹은 것
    for (const id of ['zen', 'kai']) if (Array.isArray(S.pastSeen[id])) S.pastSeen[id] = Object.fromEntries(S.pastSeen[id].map(i => [i, S.pastAt[id]])); // 예전 저장분은 번호만 적어 뒀다
  }
  static fresh(R = Math.random) {
    const t = Date.UTC(2026, 3, 6, 7, 30);
    const ag = id => ({
      loc: id, wake: t + (id === 'zen' ? 4 * MIN : 0), asleep: false, outings: [], out: null, memo: null, hint: null, past: null, washed: false, phoneAt: 0, heardN: 0,
      stats: Object.fromEntries(Object.entries(STAT).filter(([, s]) => s[0] === id).map(([k, s]) => [k, k === 'fear' ? 45 : k === 'fatigue' ? 50 : s[2]])),
      today: {}, tasks: [],
    });
    const S = {
      v: 1, day: 1, t, weather: '맑음', rooms: Object.fromEntries(Object.keys(ROOM).filter(r => r !== 'out').map(r => [r, { light: false, locked: false }])),
      ag: { zen: ag('zen'), kai: ag('kai') }, fridge: ['계란', '두부', '맥주', '우유', '김치'], tv: false, washer: null, chores: ['microwave'],
      streak: 0, door: null, env: {}, fired: [], armed: { 40: true, 70: true }, queue: [], pastAt: {}, pastSeen: { zen: {}, kai: {} }, log: [], mem: [], notes: { zen: [], kai: [] }, view: { zen: null, kai: null }, seq: 0, turns: 0,
    };
    const w = new World(S, R); w.plan(); return w;
  }
  int(a, b) { return a + Math.floor(this.R() * (b - a + 1)); }
  pick(a) { return a[Math.floor(this.R() * a.length)]; }
  min(a, b) { return this.int(a, b) * MIN; }

  // ── 스케줄러 ──
  /** 다음 행동 시점까지 시간을 흘리고 깨어날 사람을 돌려준다. 하루가 끝나면 null. */
  advance() {
    const S = this.S;
    for (;;) {
      const id = S.ag.zen.wake <= S.ag.kai.wake ? 'zen' : 'kai', me = S.ag[id];
      const [at, run, stop] = this.due();
      if (at <= me.wake) { S.t = at; run(); if (stop) return null; continue; }
      S.t = me.wake;
      if (me.asleep) { if (me.stir) return id; this.wakeUp(id); }
      if (id === 'kai') { this.fireSpike(); if (me.stats.fear > 80) this.recall('kai', 'feel'); }
      if (id === 'zen' && !me.out && !this.hears() && (me.stats.obsession >= 75 || me.stats.restraint <= 25) && this.R() < .05) this.recall('zen', 'feel');
      if (!this.runTodo()) this.rollEnv();
      return id;
    }
  }
  due() {
    const S = this.S, day0 = dateOf(S), list = [[day0 + DAY + 5 * HOUR, () => this.newDay(), true]];
    const bed = day0 + DAY + 4 * HOUR; if (bed > S.t) list.push([bed, () => this.bedtime()]);
    if (S.washer) list.push([S.washer, () => this.washerDone()]);
    if (S.trip?.home) list.push([S.trip.home, () => this.arrive()]);
    for (const [k, c] of Object.entries(S.cut)) list.push(c.on ? [c.until, () => this.cutOff(k)] : [c.from, () => this.cutOn(k)]);
    if (S.visit) list.push([S.visit.at, () => this.visited()]);
    for (const id of ['zen', 'kai']) if (S.ag[id].sick) list.push([S.ag[id].sick, () => { const a = S.ag[id]; a.sick = null; if (!a.out && !a.asleep) this.emit('sys', a.loc, 'env', `${NAME[id]}의 열이 내렸다.`, this.near(id)); }]);
    for (const id of ['zen', 'kai']) {
      const a = S.ag[id];
      if (a.out) list.push([a.out.back, () => this.comeHome(id)]);
      else if (a.outings.length) list.push([a.outings[0].leave, () => { const { seen, sound } = this.atDoor(id); this.leave(id, a.outings.shift()); this.emit(id, 'entrance', 'leave', a.out.work ? '회사로 나갔다.' : '밖으로 나갔다.', seen, { sound }); }]);
    }
    return list.reduce((m, x) => (x[0] < m[0] ? x : m));
  }
  newDay() {
    const S = this.S, talked = S.log.some(e => e.day === S.day && e.heard), drift = (k, gap, v) => (!SLOW.includes(k) ? (gap < 0 ? this.int(5, 10) : k === 'restraint' ? this.int(0, 3) : 5) : !talked ? Math.max(1, Math.round(Math.abs(gap) * .05)) : v < 15 || v > 85 ? this.int(1, 2) : 0); S.day++;
    S.weather = this.pick(['맑음', '맑음', '맑음', '맑음', '흐림', '흐림', '비']);
    for (const a of Object.values(S.ag)) { a.today = {}; a.memo = null; a.washed = false; }
    S.table = S.table.filter(x => S.t - x.t < 18 * HOUR); S.notices = S.notices.filter(x => x.until > S.t);
    // 자연 감쇠: 상태 스탯은 기준선 쪽으로 5~10(자제력은 자면서 차므로 위로는 0~3). 관계 스탯은 말을 섞지 않은 날에만 기준선과의 차이의 5%(최소 1), 끝에 붙어 있으면 매일 1~2
    for (const [k, [id, , base]] of Object.entries(STAT)) {
      const v = S.ag[id].stats[k], gap = (k === 'trust' ? this.trustBase() : base) - v;
      if (gap) this.adjust(k, Math.sign(gap) * Math.min(Math.abs(gap), drift(k, gap, v)));
    }
    this.plan();
  }
  plan() {
    const S = this.S, day0 = dateOf(S), wd = weekday(S), at = (h, m, s) => day0 + h * HOUR + m * MIN + this.int(0, s) * MIN;
    const trip = (id, leave, back, work) => { const [memo, fx] = this.pick((work ? WORK : LEISURE)[id]); return { leave, back, work, memo, fx }; };
    if (wd >= 1 && wd <= 5) {
      S.ag.kai.outings = [trip('kai', at(8, 30, 25), this.R() < .3 ? at(19, 30, 60) : at(21, 30, 40), true)];
      S.ag.zen.outings = [trip('zen', at(8, 30, 25), at(18, 30, 20), true)];
      for (const a of Object.values(S.ag)) a.phoneAt = at(12, 5, 60); // 점심시간에 한 번 휴대폰을 본다. 문자를 보낼지는 본인이 정한다
    } else for (const a of Object.values(S.ag)) a.outings = [];
    for (const a of Object.values(S.ag)) if (a.sick > a.outings[0]?.leave) a.outings = []; // 아프면 회사를 쉰다
    this.addChore('dishes');
    if (wd === 2 || wd === 5) this.addChore('trash');
    if (wd === 3 || wd === 6) this.addChore('laundry');
    if (wd === 1) {
      S.ag.kai.tasks = [{ title: '금요일 마감 보고서', left: 3 }];
      S.ag.zen.tasks = [{ title: '목요일 납품 음향 편집본', left: 2 }];
    }
  }
  choreNames() { return this.S.chores.map(c => CHORE[c][0]); }
  addChore(c) { if (!this.S.chores.includes(c)) this.S.chores.push(c); }
  dropChore(c) { const had = this.S.chores.includes(c); this.S.chores = this.S.chores.filter(x => x !== c); return had; }
  bedtime() { if (this.S.trip) this.arrive(); for (const id of ['zen', 'kai']) if (!this.S.ag[id].out && !this.S.ag[id].asleep) { this.fallAsleep(id); this.emit(id, this.S.ag[id].loc, 'sleep', '잠들었다.', this.awakeIn(this.S.ag[id].loc)); } }
  leave(id, out) {
    const S = this.S, a = S.ag[id]; this.passDoor(id); this.place(id, 'out'); a.asleep = false; a.stir = null; a.out = out;
    a.wake = out.work && a.phoneAt > S.t && a.phoneAt < out.back ? a.phoneAt : out.back;
    if (this.R() < .03) this.forget(id);
  }
  /** 큰일이 있은 직후 두 번은 짧은 간격으로 산다. 평소 혼자 있을 때는 30~60분씩 지난다. */
  stirUp(...ids) { for (const i of ids) this.S.ag[i].tense = 2; }
  /** 밖에 있던 사람이 문 앞에 왔다. 도어락이 꺼졌거나 카드키가 없으면 안에서 열어 줄 때까지 못 들어간다 */
  comeHome(id) {
    const S = this.S, a = S.ag[id], home = S.ag[other(id)].loc !== 'out'; if (a.door) return this.enter(id, `${S.dead ? '편의점에서 건전지를 사다 갈고' : '관리실에 부탁해 문을 열고'} 집에 들어왔다.`);
    if (S.ag[other(id)].door) return this.enter(id, S.dead ? `문 앞에서 기다리던 ${NAME[other(id)]}와 건전지를 사다 갈고 집에 들어왔다.` : undefined);
    if (home && !S.dead && this.R() < .015) S.dead = true; const why = S.dead ? '도어락 건전지가 다 돼서' : a.lost === '현관 카드키' ? '현관 카드키를 두고 나와서' : null; if (!why) return this.enter(id);
    a.door = why; a.out.back = S.t + this.min(60, 90); a.wake = S.t + 5e3; this.stirUp(id); this.emit(id, 'out', 'blocked', `현관 앞에 왔지만 ${why} 문을 열지 못했다.`, [id]);
  }
  /** 물건을 두고 나왔다는 걸 밖에서 알아차린다 */
  forget(id, what = wet(this.S) ? '우산' : this.pick(['지갑', '현관 카드키'])) {
    const S = this.S, a = S.ag[id]; a.lost = what; a.wake = Math.min(a.wake, S.t + this.min(5, 40));
    S.traces = [...S.traces, { n: S.seq + 1, room: 'entrance', text: `${NAME[id]}가 두고 나간 ${what}`, t: S.t, of: id }].slice(-5);
  }
  enter(id, text = '집에 들어왔다.') {
    const S = this.S, a = S.ag[id], o = a.out; if (/건전지/.test(text)) { S.dead = false; this.dropChore('battery'); } else if (S.dead) this.addChore('battery');
    a.door = a.lost = null; S.traces = S.traces.filter(x => x.of !== id); a.out = null; this.passDoor(id); a.memo = o.memo; a.memoAt = S.t; S.door = null;
    for (const [k, v] of Object.entries(o.fx)) this.adjust(k, v);
    if (o.shop) { this.stock(); text += ' 장바구니를 들고 있다.'; } else if (!o.work && this.R() < .08) { S.fridge.push('복숭아 주스'); text += ' 편의점에서 산 복숭아 주스를 들고 있다.'; }
    this.place(id, 'entrance'); const { seen, sound } = this.atDoor(id); this.emit(id, 'entrance', 'return', text, seen, { memo: o.memo, sound });
    const h = hour(S); if (h === 4) return this.fallAsleep(id);
    a.wake = S.t + this.int(30, 120) * 1e3;
    this.stirUp('zen', 'kai');
    const b = S.ag[other(id)]; if (!b.out && !b.asleep) b.wake = Math.min(b.wake, S.t + this.min(1, 5));
    if (b.door) this.enter(other(id)); // 문 앞에서 기다리던 사람도 같이 들어온다
  }
  stock() { this.dropChore('groceries'); for (const f of ['반찬', '계란', '우유', '맥주', this.R() < .12 ? this.pick(['복숭아', '복숭아 통조림', '복숭아 주스']) : '어묵']) if (!this.S.fridge.includes(f)) this.S.fridge.push(f); }
  /** 함께 나갔던 둘이 같이 집에 돌아온다 */
  arrive() {
    const S = this.S, { shop } = S.trip; S.trip = S.ask = S.door = null; this.passDoor('zen', 'kai'); if (shop) this.stock();
    for (const id of ['zen', 'kai']) { this.place(id, 'entrance'); S.ag[id].wake = S.t + this.int(30, 120) * 1e3; }
    this.emit('sys', 'entrance', 'return', `둘이 함께 집에 돌아왔다.${shop ? ' 장바구니를 들고 있다.' : ''}${S.dead ? ' 도어락 건전지가 다 돼 있어서 편의점에서 새로 사다 갈았다.' : ''}`, ['zen', 'kai']); S.dead = false; this.dropChore('battery');
    if (hour(S) === 4) for (const id of ['zen', 'kai']) this.fallAsleep(id);
  }
  /** 상대가 같이 가자고 나서서 기다리고 있는가. 30분이 지나거나 그 사람이 자거나 혼자 나가면 없던 일이 된다 */
  asked(id) { const q = this.S.ask, a = q && this.S.ag[q.by]; return q && q.by !== id && this.S.t - q.t < 30 * MIN && !a.asleep && !a.out ? q : null; }
  /** 현관으로 드나드는 것은 트여 있는 곳에 있는 사람에게만 보인다. 방에 있으면 문소리만 들린다 */
  atDoor(id) {
    const o = other(id), up = this.awakeHome().includes(o);
    return up && open(this.S.ag[o].loc) ? { seen: [id, o] } : { seen: [id], sound: up ? { by: [o], text: SOUND.out } : undefined };
  }
  /** 현관을 지나면 붙어 있는 공지를 본다 */
  passDoor(...ids) { for (const x of this.S.notices) if (!x.told) x.known = [...new Set([...x.known, ...ids])]; }
  washerDone() { this.S.washer = null; this.addChore('hang'); this.emit('sys', 'bath', 'env', '세탁이 끝났다는 알림음이 울렸다.', this.awakeHome()); }
  rollEnv() {
    const S = this.S; if (!this.awakeHome().length || this.R() > .045) return;
    const ready = Object.keys(ENV).filter(k => S.t - (S.env[k] ?? -1e15) > ENV[k][2] * DAY && (ENV[k][3]?.(S) ?? true) && !(TROUBLE.test(k) && S.t - (S.env.trouble ?? -1e15) < 4 * DAY));
    if (ready.length) this.envEvent(this.pick(ready));
  }
  /** 보는 사람이 일으킨 일을 하나 꺼내 일으킨다. 집에서 일어나는 일은 깨어 있는 사람이 있을 때까지 기다린다 */
  runTodo() {
    const S = this.S, i = S.todo.findIndex(x => /^(sick|lock)/.test(x.k) || this.awakeHome().length); if (i < 0) return false;
    const [{ k, text }] = S.todo.splice(i, 1), away = ['zen', 'kai'].filter(x => S.ag[x].out && !S.ag[x].door);
    S.env.trouble = S.t; if (k.startsWith('sick-')) { if (!S.ag[k.slice(5)].sick) this.sicken(k.slice(5)); }
    else if (k === 'lock') { if (away.length === 1) this.forget(away[0], '현관 카드키'); else if (!S.dead) { if (this.awakeHome().length) this.envEvent('dead'); else S.dead = true; } }
    else if (k === 'trouble') { const L = ['boiler', 'gas', 'wrong', 'whose'].filter(x => (x === 'boiler' ? !S.boiler && !S.visit : x === 'gas' ? !S.visit : !S.chores.includes(x))); if (L.length) this.envEvent(this.pick(L)); }
    else if (k === 'say') { this.emit('sys', [[/현관|문 ?앞/, 'entrance'], [/주방|부엌|냉장고|싱크대/, 'kitchen'], [/욕실|화장실/, 'bath']].find(([re]) => re.test(text))?.[1] ?? 'living', 'env', text, this.awakeHome()); this.rouse(); }
    else if (k === 'water') { S.cut.water = { from: S.t, until: S.t + 2 * HOUR }; this.cutOn('water'); }
    else this.envEvent({ storm: 'downpour', blackout: 'blackout', mentor: 'mentor' }[k]);
    return true;
  }
  /** 집에 깨어 있는 사람이 곧 반응할 수 있게 한다 */
  rouse() { for (const i of this.awakeHome()) this.S.ag[i].wake = Math.min(this.S.ag[i].wake, this.S.t + this.int(20, 120) * 1e3); }
  off(k) { return !!this.S.cut[k]?.on; }
  cutOn(k) {
    const S = this.S, power = k === 'power', busy = S.washer; S.cut[k].on = true; if (busy) { S.washer = null; this.addChore('laundry'); }
    if (power) { S.tv = false; for (const r of Object.values(S.rooms)) r.light = false; }
    this.emit('sys', 'living', 'env', (power ? ENV.blackout[1] : `물이 끊겼다. ${hhmm(S.cut[k].until)}까지 단수다.`) + (busy ? ' 돌던 세탁기도 멈췄다.' : ''), this.awakeHome()); this.rouse();
  }
  cutOff(k) {
    const S = this.S; delete S.cut[k]; if (k === 'power' && (hour(S) < 7 || hour(S) >= 17 || S.weather === '폭우')) for (const i of this.awakeHome()) S.rooms[S.ag[i].loc].light = true;
    this.emit('sys', 'living', 'env', k === 'power' ? '전기가 다시 들어왔다.' : '물이 다시 나온다.', this.awakeHome());
  }
  /** 감기 몸살. 하루쯤 간다. 밖에 있었으면 일찍 돌아오고, 그동안 회사는 쉰다 */
  sicken(id) {
    const S = this.S, a = S.ag[id]; a.sick = S.t + this.int(20, 30) * HOUR; this.adjust(id === 'kai' ? 'fatigue' : 'restraint', id === 'kai' ? 25 : -12);
    if (a.out) { Object.assign(a.out, { back: Math.min(a.out.back, S.t + this.min(40, 90)), memo: '몸이 안 좋아서 일찍 돌아왔다.', fx: {} }); a.wake = Math.min(a.wake, S.t + this.min(1, 5)); return; }
    if (a.sick > a.outings[0]?.leave) a.outings = []; if (!a.asleep) this.emit('sys', a.loc, 'env', `${NAME[id]}에게 열이 난다. 기침도 한다.`, this.near(id), this.awakeHome().length > this.near(id).length ? { sound: { by: [other(id)], text: '기침 소리가 났다.' } } : {}); this.rouse();
  }
  /** 그 사람과, 그 모습이 보이는 사람 */
  near(id) { const o = other(id), a = this.S.ag[id], b = this.S.ag[o]; return this.S.trip || this.awakeHome().includes(o) && (a.loc === b.loc || (open(a.loc) && open(b.loc))) ? [id, o] : [id]; }
  /** 약속한 때에 기사가 왔다. 집에 아무도 없으면 그냥 돌아간다 */
  visited() {
    const S = this.S, { what } = S.visit, fix = what === 'boiler', home = ['zen', 'kai'].some(i => S.ag[i].loc !== 'out'); S.visit = null;
    if (home) { if (fix) { S.boiler = false; this.dropChore('boiler'); } this.emit('sys', 'entrance', 'env', fix ? '보일러 수리 기사가 와서 고치고 갔다. 따뜻한 물이 다시 나온다.' : '가스 점검원이 와서 점검을 마치고 갔다.', this.awakeHome()); this.rouse(); return; }
    if (fix) this.addChore('boiler'); S.notices.push({ text: `${fix ? '보일러 수리 기사' : '가스 점검원'}가 왔다가 아무도 없어 돌아갔다${fix ? '. 다시 불러야 한다' : ''}`, until: S.t + 2 * DAY, known: [] });
  }
  /** 내일 둘이 집에서 마주칠 만한 때: 평일은 밤, 쉬는 날은 낮 */
  meet(wk, off) { const day = Math.floor(this.S.t / DAY) * DAY + DAY, w = d(day).getUTCDay(), h = w % 6 ? wk : off; return { at: day + h * HOUR, text: `${WD[w]}요일 ${h < 12 ? '오전' : h < 18 ? '오후' : h < 21 ? '저녁' : '밤'} ${h % 12 || 12}시` }; }
  book(what) { const { at, text } = this.meet(20, 14); this.S.visit = { at, what }; return text; }
  envEvent(k) {
    const S = this.S; S.env[k] = S.t; if (TROUBLE.test(k)) S.env.trouble = S.t; if (k === 'sick') return this.sicken(this.pick(['zen', 'kai']));
    if (k === 'blackout') { S.cut.power = { from: S.t, until: S.t + 2 * HOUR }; return this.cutOn('power'); }
    let when = '';
    if (k === 'rain') S.weather = '비';
    if (k === 'downpour') { S.weather = '폭우'; for (const id of ['zen', 'kai']) if (!S.ag[id].out) this.recall(id, 'night'); }
    if (k === 'bill') this.addChore('bills');
    if (k === 'package') this.addChore('package');
    if (k === 'mentor') for (const f of ['과일', '반찬']) if (!S.fridge.includes(f)) S.fridge.push(f);
    if (k === 'water') { const { at, text } = this.meet(22, 11); when = `${text}부터 두 시간`; S.cut.water = { from: at, until: at + 2 * HOUR }; S.notices.push({ text: `${when} 단수`, until: at + 2 * HOUR, known: this.awakeHome() }); }
    if (k === 'gas') { when = this.book('gas'); S.notices.push({ text: `${when}에 가스 안전 점검. 한 사람은 집에 있어야 한다`, until: S.visit.at + HOUR, known: this.awakeHome() }); }
    if (k === 'boiler') { S.boiler = true; this.addChore('boiler'); } if (k === 'wrong' || k === 'whose') this.addChore(k); if (k === 'dead') { S.dead = true; this.addChore('battery'); }
    this.emit('sys', ENV[k][0], 'env', ENV[k][1].replace('%', when), this.awakeHome()); if (!/^(rain|breeze|smell|sunset|cat|bill)$/.test(k)) this.rouse();
  }
  /** 전생 기억을 다음 속마음에 한 번 떠올리게 한다. 같은 사람에게는 3일에 한 번까지, 이미 떠오른 기억은 7일이 지난 뒤 낮은 확률로만 돌아온다. */
  recall(id, kind) {
    const S = this.S, seen = S.pastSeen[id]; if (S.t - (S.pastAt[id] ?? -1e15) <= 3 * DAY) return;
    const fresh = POOL[kind].filter(i => seen[i] === undefined), old = POOL[kind].filter(i => S.t - seen[i] >= 7 * DAY), i = fresh.length ? this.pick(fresh) : old.length && this.R() < .2 ? this.pick(old) : undefined;
    if (i === undefined) return; S.pastAt[id] = seen[i] = S.t; S.ag[id].past = PAST[id][i]; this.stirUp(id);
  }

  // ── 한 턴: 할 수 있는 일을 알려 주고, 고른 것을 물리적으로 확정한다 ──
  /** 서로의 말이 들리는가. 거실, 주방, 현관은 트여 있고, 문을 두드린 뒤에는 문 너머로도 들린다. */
  hears() {
    const { zen, kai } = this.S.ag, D = this.S.door;
    if (zen.asleep || kai.asleep || zen.out || kai.out) return false;
    return zen.loc === kai.loc || (open(zen.loc) && open(kai.loc)) || (!!D && D.zen === zen.loc && D.kai === kai.loc);
  }
  /** 지금 물리적으로 가능한 행동 [코드, 설명]. 무엇이 더 그럴듯한지는 적지 않는다. */
  options(id) {
    const S = this.S, a = S.ag[id], o = other(id), b = S.ag[o], h = hour(S), L = [];
    if (a.door) return [['ring', '초인종을 누른다. 문 너머로 할 말이 있으면 dialogue에 적는다'], ['text', '문자를 보낸다'], ['fix', S.dead ? '편의점에 가서 도어락 건전지를 사 온다' : '관리실에 가서 문을 열어 달라고 부탁한다'], ['quiet', '문 앞에서 그냥 기다린다']];
    if (a.out) return [['text', '문자를 보낸다'], ['quiet', '휴대폰을 그냥 넣는다']];
    const q = this.asked(id), mine = S.ask?.by === id && S.t - S.ask.t < 30 * MIN; // 상대가 청한 것, 내가 청해 둔 것
    if (S.trip) return [['say', '말한다'], ['quiet', '말하지 않고 그대로 있는다'], ['do', '여기서 할 일을 직접 정한다. 사거나 먹는 것도 여기에 적는다'], ['phone', IDLE.phone[0]],
      ...(q && !q.home ? [['join', `${NAME[o]}를 따라 함께 자리를 옮긴다 (갈 곳: ${q.where})`]] : []),
      ...(mine ? [] : [['move', '다른 곳으로 같이 가자고 나선다. 갈 곳은 do의 what에 적는다'], ['home', q?.home ? `가자는 ${NAME[o]}와 함께 바로 집으로 간다` : '이제 같이 집에 가자고 나선다']]), ['split', `${NAME[o]}를 두고 혼자 먼저 집으로 간다`]];
    const near = this.hears(), room = r => (r === id ? '내 방' : ROOM[r][0]), add = (c, t, r) => L.push([c, t + (r && r !== a.loc ? ` (${room(r)}에 가서)` : '')]);
    if (near) add('say', '말한다'); else if (b.asleep && b.loc === a.loc) add('say', `자고 있는 ${NAME[o]}에게 말한다`);
    add('quiet', near ? '말하지 않고 그대로 있는다' : '그대로 있는다');
    add('do', '여기 없는 행동을 직접 정한다');
    if (this.atGate(o)) add('open', `문 밖의 ${NAME[o]}에게 현관문을 열어 준다`, 'entrance');
    for (const c of S.chores) if (c !== 'groceries' && !(c === 'laundry' && (S.washer || this.off('power'))) && !(this.off('water') && /^(laundry|dishes)$/.test(c)) && !(c === 'boiler' && S.visit)) add(c, CHORE[c][0], CHORE[c][1]);
    for (const t of a.tasks) if (t.left) add('work', `${t.title} 하기`, id);
    for (const [c, [t]] of Object.entries(IDLE)) add(c, t, c === 'water' ? 'kitchen' : null);
    if (h < 1 || h >= 5) for (const f of new Set(S.fridge)) if (DRINK.test(f) || !this.full(id)) add('eat:' + f, `냉장고의 ${f} 먹기`.replace(/(맥주|우유|주스) 먹기/, '$1 마시기'), 'kitchen');
    for (const x of S.table) if ((h < 1 || h >= 5) && (DRINK.test(x.what) || !this.full(id)) && !L.some(l => l[0] === 'eat:식탁 ' + x.what)) add('eat:식탁 ' + x.what, `${this.handed(id, x) ? '건네받은' : '식탁에 놓인'} ${x.what} ${DRINK.test(x.what) ? '마시기' : '먹기'}`, this.handed(id, x) ? null : 'kitchen');
    if (a.loc === 'kitchen' && a.left !== S.day) for (const f of new Set(S.fridge)) add('leave:' + f, `식탁에 ${f} 하나 더 꺼내 두기`);
    if (near && [a.loc, b.loc].every(r => r === 'living' || r === 'kitchen')) for (const f of new Set(S.fridge)) add('offer:' + f, `${f} 하나 건네기`);
    if (near && a.loc === 'living' && b.loc === 'living') add('sit', '거실 소파에 말없이 같이 앉아 있기');
    for (const x of S.traces) if (x.room === a.loc) add('tidy:' + x.n, `남아 있는 것 치우기: ${x.text}`);
    if (!this.off('power')) add('tv', S.tv ? 'TV 끄기 (볼륨 조절 아님)' : 'TV 켜기', 'living');
    if (!a.washed && !this.off('water')) add('shower', S.boiler ? '찬물로 샤워 (따뜻한 물이 안 나온다)' : '샤워', 'bath');
    for (const r of Object.keys(ROOM)) if (r !== a.loc && r !== 'out') add('go:' + r, `${r === id ? '내 방으로' : ROOM[r][1]} 간다`);
    if (!S.rooms[id].locked) add('lock', '방문을 잠근다', id); else if (a.loc === id) add('unlock', '잠근 방문을 연다');
    if (!near && a.loc !== o) add('knock', `${NAME[o]} 방문을 두드린다`); // 안에 있는지는 두드려 봐야 안다
    if (!near) add('text', `${NAME[o]}에게 문자를 보낸다`);
    if (q) add('join', `${NAME[o]}를 따라 함께 나간다 (갈 곳: ${q.where})`);
    else if (near && !mine && h !== 3 && h !== 4 && this.canGoOut(id) && this.canGoOut(o)) add('together', `${NAME[o]}와 같이 나가려고 나선다. 갈 곳은 do의 what에 적는다. ${NAME[o]}가 따라나서야 함께 나간다`);
    if (this.canGoOut(id)) { if (S.fridge.length < 3) add('groceries', '혼자 장을 보러 나갔다 온다'); add('out', '장은 보지 않고 혼자 밖에 나갔다 온다'); }
    if (a.outings[0]?.leave - S.t <= HOUR) add('commute', '지금 출근한다');
    if (h >= 5 && h < 21 && this.canGoOut(id)) add('nap', a.loc === 'living' ? '소파에서 잠깐 눈을 붙인다' : '내 방에서 잠깐 눈을 붙인다', a.loc === 'living' ? null : id);
    if (h >= 21 || h < 5) { add('sleep', '내 방에서 잔다'); if (a.loc === 'living') add('sofa', '소파에서 잔다'); }
    return L;
  }
  /** 문 앞에서 못 들어오고 있다는 걸 안에 있는 사람이 아는가 */
  atGate(id) { const S = this.S; return !!S.ag[id].door && S.log.some(e => e.who === id && S.t - e.t < 90 * MIN && e.seen.includes(other(id)) && (e.act === 'ring' || (e.type === 'message' && e.line && e.gate))); }
  /** 방금 건네받아 손에 든 음식인가 */
  handed(id, x) { return x.to === id && this.S.t - x.t < 30 * MIN; }
  /** 음식을 먹고 네 시간은 배가 부르다. 마실 것은 셈하지 않는다. */
  full(id) { return this.S.log.some(e => e.who === id && e.act?.startsWith('eat:') && !DRINK.test(e.act) && this.S.t - e.t < 4 * HOUR); }
  /** 둘 다 집에 갇혀 서로 신경 쓰이는 때: 폭우, 정전 뒤 세 시간, 쉬는 날 오후 */
  cooped() { const S = this.S; return this.awakeHome().length === 2 && (S.weather === '폭우' || this.off('power') || (isWeekend(S) && clockIn(S, 13, 19))); }
  canGoOut(id) { const o = this.S.ag[id].outings[0]; return !(o && o.leave - this.S.t < 90 * MIN); }
  /** turn: { act, line, gesture, thought, tag, mood, minutes, remember }. minutes는 본인이 정한 '다음에 고개를 들 때까지'의 시간이다. */
  resolve(id, turn) {
    const S = this.S, me = S.ag[id], o = other(id), ot = S.ag[o], from = me.loc, before = this.hears(), drained = id === 'zen' && me.stats.restraint <= 25; S.turns++;
    if (me.stir) { // 자다가 곁의 소리나 손길에 깰지 말지 정했다
      const { n, wake } = me.stir, e = S.log.find(x => x.n === n); me.stir = null;
      if (turn.act !== 'wake') { me.wake = Math.max(wake, S.t + MIN); return; }
      e.seen = ['zen', 'kai']; this.wakeUp(id); me.wake = S.t + 5e3; if (e.type === 'knock') S.door = { zen: S.ag.zen.loc, kai: S.ag.kai.loc }; return;
    }
    let [act, arg] = turn.act.split(':'); const asked = this.asked(id); // 상대가 이미 청한 곳으로 나도 가자고 나서면 따라나선 것이다
    if (asked && ((act === 'home' && asked.home) || (act === 'move' && !asked.home && similar(asked.where, turn.free.what) >= .5))) act = 'join';
    const wait = (a, b) => clamp(Math.round(Number(turn.minutes) || 45), a, b) * MIN;
    const alone = () => { if (S.trip) return wait(10, 20); if (me.tense > 0) { me.tense--; return wait(10, 20); } return turn.act === 'shower' ? wait(15, 20) : this.cooped() ? wait(15, 30) : wait(30, 60); };
    const note = turn.remember && !/단수|고지서/.test(turn.remember) && this.dated(turn.remember); // 집 공지는 따로 챙긴다
    if (note) { S.notes[id] = [...S.notes[id].filter(x => similar(x.text, note) < .38), { t: S.t, day: S.day, text: note }].slice(-400); } // 적게 두면 사소한 메모 이틀치가 큰일을 밀어낸다
    if (act === 'text' || me.out) {
      const sent = act === 'text' && turn.line;
      if (me.door && !sent) { // 문 앞에서 초인종을 누르거나, 가서 해결하거나, 기다린다
        const up = ot.loc !== 'out' && !ot.asleep, ring = act === 'ring';
        const ev = this.record(id, turn, { type: ring ? (turn.line && ot.loc === 'out' ? 'mutter' : 'knock') : act === 'fix' ? 'move' : 'ignore', line: ring ? turn.line : null, text: ring ? '밖에서 초인종을 눌렀다.' : act === 'fix' ? (S.dead ? '건전지를 사러 편의점에 갔다.' : '관리실로 갔다.') : '문 앞에서 기다렸다.', seen: ring && up ? ['zen', 'kai'] : [id], act, heard: ring && up && !!turn.line });
        if (act === 'fix') { me.out.back = S.t + this.min(15, 30); me.wake = me.out.back; return; }
        if (ring && up) ot.wake = Math.min(ot.wake, S.t + this.int(15, 60) * 1e3); else if (ring && ot.asleep) { ot.stir = { n: ev.n, wake: ot.stir?.wake ?? ot.wake }; ot.wake = S.t + this.int(5, 20) * 1e3; }
        me.wake = Math.min(me.out.back, S.t + (ring ? this.min(2, 5) : this.min(8, 15))); return;
      }
      const msg = this.record(id, turn, { type: 'message', line: sent ? turn.line : null, text: sent ? null : me.out ? '휴대폰을 봤다가 넣었다.' : '문자를 쓰다 지웠다.', seen: sent ? ['zen', 'kai'] : [id], act }); if (sent && me.door) msg.gate = true;
      if (sent && !ot.asleep) ot.wake = Math.min(ot.wake, S.t + this.int(2, 12) * MIN);
      if (sent) this.spoken(turn.line, drained);
      me.wake = me.door ? Math.min(me.out.back, S.t + this.min(5, 12)) : me.out ? me.out.back : S.t + alone();
      return;
    }
    let text = null, type = act === 'say' ? 'speak' : 'interact', noticed = false, moved = false, pass = 0; // pass: 둘 다에게 그만큼 시간이 흐른다
    if (act === 'sleep' || act === 'sofa') { this.fallAsleep(id, act === 'sofa'); type = 'sleep'; text = act === 'sofa' ? '소파에서 잠들었다.' : `${me.loc === id ? '자기 방' : ROOM[me.loc][0]}에서 잠들었다.`; }
    else if (act === 'nap') { const sofa = me.loc === 'living'; this.fallAsleep(id, sofa); me.wake = S.t + wait(30, 90); if (me.sick) me.wake = S.t + this.min(60, 180); type = 'sleep'; text = `${sofa ? '소파' : '자기 방'}에서 잠깐 눈을 붙였다.`; }
    else if (act === 'out' || act === 'groceries') {
      const [memo, fx] = this.pick(LEISURE[id]); type = 'move'; noticed = !ot.out && !ot.asleep && open(ot.loc); text = act === 'groceries' ? '장을 보러 나갔다.' : '밖으로 나갔다.';
      this.leave(id, { leave: S.t, back: S.t + wait(10, 180), work: false, shop: act === 'groceries', memo, fx });
    } else if (act === 'commute') {
      type = 'leave'; noticed = !ot.out && !ot.asleep && open(ot.loc); text = '회사로 나갔다.'; this.leave(id, me.outings.shift());
    } else if (act === 'together' || act === 'move' || act === 'home') { // 상대가 따라나서야 실제로 간다
      const where = act === 'home' ? '집' : turn.free.what.replace(/[.\s]*$/, '').slice(0, 40); S.ask = { by: id, where, home: act === 'home', t: S.t }; noticed = true;
      if (act === 'together') { type = 'move'; moved = me.loc !== 'entrance'; if (moved) this.place(id, 'entrance'); text = `현관에서 같이 나갈 채비를 하고 기다린다. 갈 곳: ${where}.`; } else text = act === 'home' ? '이제 집에 가자고 나섰다.' : `다른 곳으로 가자고 나섰다. 갈 곳: ${where}.`;
    } else if (act === 'join') {
      const { where, home } = asked; S.ask = S.door = null; type = 'move'; pass = this.min(15, 25); noticed = true;
      if (home) { S.trip.home = S.t + pass; text = `${NAME[o]}와 함께 집으로 향했다.`; }
      else {
        text = S.trip ? `${NAME[o]}와 함께 자리를 옮겼다. 가는 곳: ${where}.` : `${NAME[o]}와 함께 집을 나섰다. 가는 곳: ${where}.`; if (!S.trip) { this.passDoor('zen', 'kai'); this.place(id, 'out'); this.place(o, 'out'); }
        S.trip = { where, shop: S.trip?.shop || /마트|시장|슈퍼/.test(where) };
      }
    } else if (act === 'split') {
      S.trip = S.ask = null; type = 'move'; noticed = true; text = `${NAME[o]}를 두고 혼자 집으로 향했다.`; const alone = back => ({ leave: S.t, back, work: false, memo: null, fx: {} });
      me.out = alone(S.t + this.min(15, 25)); ot.out = alone(S.t + this.min(40, 120)); me.wake = me.out.back; ot.wake = ot.out.back;
    } else if (act === 'knock') {
      moved = me.loc !== 'living'; if (moved) this.place(id, 'living');
      type = 'knock'; noticed = !ot.asleep && !ot.out && ot.loc === o; text = `${moved ? '거실로 나가 ' : ''}${ROOM[o][0]} 문을 두드렸다.`;
      if (noticed) S.door = { zen: S.ag.zen.loc, kai: S.ag.kai.loc }; else text += ' 대답이 없다.';
    } else if (act !== 'say' && act !== 'quiet') {
      const goal = act === 'go' ? arg : CHORE[act]?.[1] ?? { work: id, lock: id, eat: arg?.startsWith('식탁 ') && S.table.some(x => '식탁 ' + x.what === arg && this.handed(id, x)) ? me.loc : 'kitchen', water: 'kitchen', tv: 'living', shower: 'bath', open: 'entrance' }[act] ?? me.loc, r = S.rooms[goal], own = goal === id;
      if (goal !== me.loc && r.locked) { type = 'blocked'; text = `${ROOM[goal][0]} 문이 안에서 잠겨 있어 들어가지 못했다.`; noticed = this.awakeIn(goal).length > 0; }
      else if (goal !== me.loc && goal === 'bath' && ot.loc === 'bath') { type = 'blocked'; text = '욕실을 쓰는 중이라 들어가지 못했다.'; noticed = true; }
      else {
        const done = this.perform(id, act, arg, turn.free);
        if (goal !== me.loc) { this.place(id, goal); moved = true; if (act === 'go') type = 'move'; const to = own ? '자기 방으로' : ROOM[goal][1]; text = done ? `${to} 가서 ${done}` : `${to} 갔다.`; } else text = done;
        if (act === 'open') noticed = true; if (act === 'lock' || act === 'shower') r.locked = true; if (act === 'unlock') r.locked = false;
      }
    }
    // 말은 나가기 전이나 들어선 뒤에 들리면 상대에게 닿는다. 아무도 못 들으면 혼잣말이다
    const near = this.hears(), heard = !!turn.line && (before || near || (/^(knock|open)$/.test(act) && noticed));
    if (turn.line && !heard && type !== 'blocked') type = type === 'interact' ? 'mutter' : type;
    if (act === 'say' && !turn.line) type = 'ignore'; if (act === 'quiet' && !turn.line) type = 'ignore';
    if (type === 'ignore' && !turn.gesture) text = before ? '아무 말도 하지 않았다.' : null;
    const sees = !ot.asleep && !ot.out && (before || near || ot.loc === from || ot.loc === me.loc);
    const ev = this.record(id, turn, { type, line: turn.line ?? null, text, seen: heard || noticed || sees ? ['zen', 'kai'] : [id], act: act === 'join' ? act : turn.act, heard });
    if (heard) this.spoken(turn.line, drained);
    if (act === 'open') { this.enter(o); me.wake = S.t + this.int(60, 180) * 1e3; return; }
    // 자는 사람에게 닿을 만한 말, 동작, 노크였으면 깰지 말지 그 사람에게 묻는다
    const beside = [from, me.loc].includes(ot.loc);
    if (ot.asleep && !me.asleep && ((beside && (turn.line || turn.gesture)) || (turn.line && open(ot.loc) && open(me.loc)) || (act === 'knock' && ot.loc === o) || (type === 'blocked' && arg === ot.loc))) { ot.stir = { n: ev.n, wake: ot.stir?.wake ?? ot.wake }; ot.wake = S.t + this.int(5, 20) * 1e3; }
    if ((moved && act !== 'knock') || me.out || me.asleep) S.door = null;
    if (act === 'lock' || type === 'blocked' || (before && !this.hears() && (heard || S.log.some(e => e.heard && S.t - e.t < 10 * MIN)))) this.stirUp('zen', 'kai'); // 문이 잠겼거나, 말이 오가다 갈라섰다
    // 다음에 누가 언제 깨어나는가
    const soon = (a, b) => { ot.wake = Math.min(ot.wake, S.t + this.int(a, b) * 1e3); };
    if (heard || (act === 'knock' && noticed) || (type === 'blocked' && noticed)) soon(15, 60);
    else if (near && moved && !before) soon(20, 60);
    else if (before && !near && !ot.asleep) soon(60, 240);
    if (me.out || me.asleep) { S.streak = 0; return; }
    if (S.trip && act === 'do') pass = 5 * MIN; // 밖에서는 먹고 걷는 동안 시간이 흐른다
    if (pass) { S.streak = 0; ot.wake = S.t + pass; me.wake = ot.wake + 60e3; return; }
    if (heard && near) { S.streak = 0; me.wake = Math.max(ot.wake + 60e3, S.t + 90e3); return; } // 대답할 틈을 주고, 조용하면 다시 본인 차례
    if (act === 'knock' && noticed) { me.wake = S.t + this.int(60, 150) * 1e3; return; }
    const sit = act === 'sit' && !turn.line; // 말없이 같이 앉아 있는 것도 입을 다문 것이다. 둘 다 그러면 한동안 그대로 앉아 있는다
    if (near && (type === 'ignore' || sit)) {
      if (++S.streak < 2) { soon(15, 60); me.wake = S.t + Math.max(2, Math.min(10, wait(2, 10) / MIN)) * MIN; return; }
      S.streak = 0; S.door = null; me.wake = S.t + (sit ? wait(40, 60) : alone()); if (sit) ot.wake = Math.max(ot.wake, S.t + this.min(40, 60)); return; // 둘 다 입을 다물었으면 각자 시간으로 돌아간다
    }
    S.streak = 0; me.wake = S.t + (near && turn.line ? wait(2, 40) : alone());
  }
  /** 말이 상대에게 닿은 뒤: 단수 얘기를 했으면 둘 다 알게 되고, 참을성이 바닥난 채 쏟아냈으면 조금 추슬러진다. 짧은 대꾸는 쏟아낸 것으로 치지 않는다 */
  spoken(line, drained) {
    if (/단수|보일러|수리|기사|점검/.test(line)) for (const x of this.S.notices) x.known = ['zen', 'kai'];
    if (drained && line.length >= 15) this.S.ag.zen.stats.restraint = this.int(45, 55);
  }
  /** 적어 둘 때의 오늘, 내일을 요일로 바꾼다. 하루를 돌아보며 적은 글은 이미 다음 날로 넘어간 뒤라 from이 -1이다 */
  dated(text, from = 0) {
    const day = n => WD[(weekday(this.S) + n + from + 14) % 7] + '요일';
    for (const [w, n] of [['내일모레', 2], ['오늘', 0], ['내일', 1], ['모레', 2], ['어제', -1]]) text = text.replace(new RegExp(`${w}\\s*([월화수목금토일]요일)`, 'g'), '$1').replace(new RegExp(`${w}(?!따라|날)`, 'g'), day(n));
    return text;
  }
  /** 물건의 상태를 바꾸고 결과 문장을 돌려준다 */
  perform(id, act, arg, free) {
    const S = this.S, me = S.ag[id];
    if (act === 'laundry') S.washer = S.t + 45 * MIN; if (act === 'battery') S.dead = false; if (act === 'open') return '현관문을 열어 주었다.';
    if (act === 'boiler') { this.dropChore(act); const text = this.book('boiler'); S.notices.push({ text: `${text}에 보일러 수리 기사가 온다. 누군가 집에 있어야 한다`, until: S.visit.at + HOUR, known: [id], told: true }); return `보일러 수리를 불렀다. ${text}에 오기로 했다.`; }
    if (CHORE[act]) { this.dropChore(act); return CHORE[act][2]; }
    if (act === 'work') { const t = me.tasks.find(x => x.left); t.left--; return `${eul(t.title)} ${t.left ? '조금 더 했다.' : '끝냈다.'}`; }
    const takeOut = f => { S.fridge.splice(S.fridge.indexOf(f), 1); if (S.fridge.length <= 2) this.addChore('groceries'); };
    if (act === 'eat') {
      const set = arg.startsWith('식탁 '), what = set ? arg.slice(3) : arg, i = S.table.findIndex(x => x.what === what), hand = set && this.handed(id, S.table[i]); if (set) S.table.splice(i, 1); else takeOut(what); if (what.startsWith('복숭아')) this.recall(id, 'peach');
      return `${hand ? '건네받은' : set ? '식탁에 놓여 있던' : '냉장고에서'} ${eul(what)} ${set ? '' : '꺼내 '}${DRINK.test(what) ? '마셨다' : '먹었다'}.`;
    }
    if (act === 'leave' || act === 'offer') {
      takeOut(arg); S.table.push({ what: arg, t: S.t, to: act === 'offer' ? other(id) : undefined }); if (act === 'leave') me.left = S.day;
      return act === 'offer' ? `${arg} 하나를 건넸다.` : `식탁에 ${arg} 하나를 꺼내 두었다.`;
    }
    if (act === 'do') { // 본인이 직접 정한 행동. 눈에 보이게 남는 것이 있으면 그 방에 온 사람이 본다
      if (me.loc === 'out') free.leaves = null; // 밖에 남긴 것은 집에 남지 않는다
      if (free.leaves && !S.traces.some(x => x.room === me.loc && x.text === free.leaves)) S.traces = [...S.traces, { n: S.seq + 1, room: me.loc, text: free.leaves, t: S.t }].slice(-5);
      return free.what.replace(/[.\s]*$/, '.') + (free.leaves ? ` 남은 것: ${free.leaves}.` : '');
    }
    if (act === 'tidy') { const x = S.traces.find(x => x.n === +arg); S.traces = S.traces.filter(y => y !== x); return `남아 있던 것을 치웠다: ${x.text}.`; }
    if (act === 'sit') return '거실 소파에 같이 앉아 있었다.';
    if (IDLE[act]) return IDLE[act][1];
    if (act === 'tv') { S.tv = !S.tv; return `TV를 ${S.tv ? '켰다' : '껐다'}.`; }
    if (act === 'lock') return '방문을 잠갔다.'; if (act === 'unlock') return '방문을 열어 두었다.';
    if (act === 'shower') { me.washed = true; return `문을 잠그고 ${S.boiler ? '찬물로 ' : ''}샤워를 했다.`; }
    return '';
  }
  wakeUp(id) {
    const S = this.S, me = S.ag[id]; me.asleep = false;
    if (id === 'kai') this.adjust('fatigue', -Math.min(Math.round((S.t - me.sleptAt) / HOUR * 4), Math.max(0, me.stats.fatigue - STAT.fatigue[2]))); // 잔 만큼, 기준선까지 피로가 풀린다
    else this.adjust('restraint', Math.min(Math.round((S.t - me.sleptAt) / HOUR), Math.max(0, STAT.restraint[2] - me.stats.restraint))); // 한 시간에 1씩, 평소 상태까지만 찬다. 이보다 빠르면 참을성이 바닥날 일이 없어진다
    this.emit(id, me.loc, 'wake', '잠에서 깼다.', this.awakeIn(me.loc));
    if (id === 'kai' && me.stats.fear > 60 && this.R() < .15) this.recall('kai', S.pastSeen.kai[1] === undefined ? 'night' : 'feel');
  }
  fallAsleep(id, sofa) {
    const S = this.S, a = S.ag[id];
    if (!sofa && a.loc !== id) this.place(id, S.rooms[id].locked ? 'living' : id);
    a.asleep = true; a.sleptAt = S.t; S.door = null; if (!this.awakeHome().length) S.tv = false;
    if (!this.awakeIn(a.loc).length) S.rooms[a.loc].light = false;
    const morning = dateOf(S) + DAY, wk = [0, 6].includes(d(morning).getUTCDay());
    a.wake = Math.max(S.t + 90 * MIN, morning + (wk ? (id === 'kai' ? 8 * HOUR + this.min(0, 60) : 10 * HOUR + this.min(0, 60)) : 7.5 * HOUR + this.min(0, 15)));
  }
  /** 위치를 바꾸는 유일한 함수. 방을 나서면 안에서 건 잠금이 풀리고, 빈 방은 불이 꺼진다. */
  place(id, to) {
    const S = this.S, a = S.ag[id], old = S.rooms[a.loc], from = a.loc; a.loc = to;
    if (old) { if (S.ag[other(id)].loc !== from) { old.locked = false; old.light = false; } }
    if (to !== 'out' && !this.off('power')) { const h = hour(S); if (h < 7 || h >= 17 || S.weather === '폭우') S.rooms[to].light = true; }
  }

  // ── 스탯과 심리 트리거 ──
  adjust(k, v) { const s = this.S.ag[STAT[k][0]].stats, b = s[k]; s[k] = clamp(b + v, 0, 100); return s[k] - b; }
  /** 본인이 적어 낸 변화를 한 번의 폭, 하루 상한, 끝의 저항에 맞춰 반영하고 실제로 바뀐 것만 돌려준다 */
  shift(id, want, keys) {
    const a = this.S.ag[id], done = {};
    for (const k of keys) {
      const [own, , , turn, cap] = STAT[k]; if (own !== id) continue;
      const w = resist(a.stats[k], clamp(Math.round(Number(want?.[k]) || 0), -turn, turn)), used = a.today[k] ?? 0;
      const v = this.adjust(k, clamp(used + w, k === 'fear' ? -12 : -cap, cap) - used); // 경계심은 하루에 12까지만 풀린다
      a.today[k] = used + v; if (v) done[k] = v;
    }
    return done;
  }
  /** 순간마다 바뀌는 것. 경계심은 상대와 무슨 일이 있은 직후의 한 번만 바뀐다. */
  mood(id, want) { return this.shift(id, want, ['fatigue', 'restraint', ...(this.touched(id) ? ['fear'] : [])]); }
  /** 하루를 돌아보며 바뀌는 것 */
  settle(id, want) { const done = this.shift(id, want, SLOW); if (id === 'kai') this.checkTrust(); return done; }
  /** 내가 마지막으로 판단한 뒤에 상대가 한 일을 직접 보거나 들었는가. 20분이 지났으면 문자만 친다. */
  touched(id) {
    const L = this.S.log, mine = L.findLast(e => e.who === id && e.thought)?.n ?? 0;
    return L.some(e => e.n > mine && e.who === other(id) && e.seen.includes(id) && (e.type === 'message' ? !!e.line : this.S.t - e.t <= 20 * MIN));
  }
  /** 마음 열림이 40, 70을 한 번 넘고 나면 돌아가는 자리도 올라간다. 한 번 가까워진 사이는 처음으로 돌아가지 않는다. */
  trustBase() { const { armed } = this.S; return !armed[70] ? 55 : !armed[40] ? 32 : STAT.trust[2]; }
  checkTrust() {
    const S = this.S;
    for (const th of [40, 70]) if (S.armed[th] && S.ag.kai.stats.trust >= th) { S.armed[th] = false; S.queue.push(th); }
    this.fireSpike();
  }
  /** trust가 임계치보다 10 아래로 내려가면 그 임계치는 다시 발동할 수 있다. */
  cooldown() { const last = this.S.fired.at(-1); return last ? Math.max(0, last.t + 72 * HOUR - this.S.t) : 0; }
  fireSpike() {
    const S = this.S; if (!S.queue.length || this.cooldown()) return;
    S.fired.push({ th: S.queue.shift(), t: S.t }); S.fired = S.fired.slice(-20);
    this.adjust('fear', Math.max(this.int(15, 18), 55 - S.ag.kai.stats.fear)); this.stirUp('kai'); S.ag.kai.hint = SPIKE_HINT; S.ag.kai.hintNew = true;
  }
  /** 젠이츠만 듣는 흐릿한 단서. 수치와 속마음은 넘기지 않는다. */
  hearing(always) {
    const S = this.S, k = S.ag.kai, z = S.ag.zen;
    if (!always && (k.out || k.asleep || z.out)) return null;
    const next = { living: ['kitchen', 'zen', 'kai', 'entrance', 'bath'], kai: ['zen', 'living'], zen: ['kai', 'living'], kitchen: ['living', 'entrance'], entrance: ['kitchen', 'living'], bath: ['living', 'zen'] };
    if (!always && k.loc !== z.loc && !next[z.loc].includes(k.loc)) return null;
    const { fear, fatigue, trust } = k.stats, last = S.fired.at(-1);
    const kind = fear >= 65 || (last && S.t - last.t < 2 * HOUR) ? 'tense' : fatigue >= 75 ? 'tired' : trust >= 45 && fear < 50 ? 'soft' : null;
    return kind && [kind, HEAR[kind][z.heardN % HEAR[kind].length]];
  }

  /** 같은 단서는 하루에 한 번만 새로 들린다. */
  hint() { const z = this.S.ag.zen, h = this.hearing(); return h && !(z.heard === h[0] && this.S.t - z.heardAt < 20 * HOUR) ? h[1] : null; }

  // ── 기록 ──
  awakeHome() { return ['zen', 'kai'].filter(i => this.S.ag[i].loc !== 'out' && !this.S.ag[i].asleep); }
  awakeIn(r) { return this.awakeHome().filter(i => this.S.ag[i].loc === r); }
  record(id, e, x) {
    const me = this.S.ag[id];
    let hint = me.hintNew ? me.hint : null; // 화면에는 처음 한 번만 적는다
    if (id === 'zen') { hint = this.hint(); if (hint) { me.heard = this.hearing()[0]; me.heardAt = this.S.t; me.heardN++; } }
    const noise = SOUND[x.act?.split(':')[0]], ears = noise && x.type !== 'blocked' ? this.awakeHome().filter(i => !x.seen.includes(i)) : [];
    const ev = this.emit(id, me.loc, x.type, x.text, x.seen, {
      sound: ears.length ? { by: ears, text: noise } : undefined,
      line: x.line, gesture: e?.gesture || null, thought: e?.thought || null, act: x.act, minutes: e?.minutes || undefined,
      delta: this.mood(id, e?.mood), heard: x.heard, past: me.past || undefined, hint: hint || undefined,
    });
    me.past = null; 
    if (id === 'kai' && me.hint) { if (ev.hint) me.hintNew = false; if (this.S.t - this.S.fired.at(-1).t >= 2 * HOUR && this.hears()) me.hint = null; } // 두 시간은 가고, 그 뒤 젠이츠와 마주할 때까지 남는다
    return ev;
  }
  /** seen: 이 일을 실제로 보거나 들은 사람. 상대의 프롬프트에는 여기 포함된 일만 들어간다. */
  emit(who, loc, type, text, seen, more = {}) {
    const S = this.S, ev = { n: ++S.seq, day: S.day, t: S.t, who, loc, type, text, seen, ...more };
    S.log.push(ev); if (S.log.length > 600) S.log.splice(0, S.log.length - 600);
    this.onEvent?.(ev); return ev;
  }
}

/** 하루의 객관적 사실을 코드로 정리한다. viewer를 주면 그 사람이 직접 보고 들은 일만 쓴다. */
// 집안일은 못 봤어도 집에 있으면 알게 되므로 모두 적는다
export function facts(S, day, viewer) {
  const L = S.log.filter(e => e.day === day && (!viewer || e.seen.includes(viewer))), out = [], said = L.filter(e => e.heard).length, texts = L.filter(e => e.type === 'message' && e.line).length;
  for (const id of ['zen', 'kai']) { const c = [...new Set(S.log.filter(e => e.day === day && e.who === id && CHORE[e.act] && e.type !== 'blocked').map(e => CHORE[e.act][0]))]; if (c.length) out.push(`${NAME[id]}가 한 집안일: ${c.join(', ')}.`); }
  out.push(said ? `둘이 주고받은 말은 ${said}마디.` : '둘이 나눈 말은 없었다.'); if (texts) out.push(`문자 ${texts}통.`);
  for (const id of ['zen', 'kai']) { const b = S.log.findLast(e => e.day === day && e.who === id && e.type === 'return' && (!viewer || e.seen.includes(viewer) || e.sound?.by.includes(viewer))); if (b) out.push(`${NAME[id]}는 ${hhmm(b.t)}에 들어왔다.`); }
  const went = L.filter(e => e.act !== 'say' && /가는 곳: /.test(e.text ?? '')).map(e => e.text.split('가는 곳: ')[1].replace(/\.$/, '')); if (went.length) out.push(`둘이 함께 나가서 간 곳: ${[...new Set(went)].join(', ')}.`);
  for (const x of [...new Set(L.filter(e => /^(leave|offer|sit|do|tidy|split|eat:식탁)/.test(e.act) && e.type !== 'blocked').map(e => `${NAME[e.who]}: ${e.text}`))].slice(-12)) out.push(x);
  const shut = L.find(e => e.type === 'blocked' && /잠겨/.test(e.text)); if (shut) out.push(`${NAME[shut.who]}가 잠긴 문 앞에서 돌아섰다.`);
  for (const e of L.filter(e => e.type === 'env').slice(0, 3)) out.push(e.text);
  return out;
}
