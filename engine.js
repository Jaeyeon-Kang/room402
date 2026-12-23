// 402호 GM. 순수 코드로 시간, 공간, 스탯을 확정한다. AI 호출은 없다.
export const MIN = 60e3, HOUR = 60 * MIN, DAY = 24 * HOUR;
export const NAME = { zen: '젠이츠', kai: '카이가쿠', sys: '시스템' };
export const ROOM = {
  living: ['거실', '거실로'], kitchen: ['주방', '주방으로'], zen: ['젠이츠 방', '젠이츠 방으로'],
  kai: ['카이가쿠 방', '카이가쿠 방으로'], bath: ['욕실', '욕실로'], entrance: ['현관', '현관으로'], out: ['집 밖', '밖으로'],
};
export const WD = '일월화수목금토';
const PRIVATE = ['zen', 'kai', 'bath'];
// [주인, 이름, 초기값이자 기준선, 턴당 제한, 하루 상한]
export const STAT = {
  trust: ['kai', '마음 열림', 20, 3, 8], fear: ['kai', '경계심', 40, 8, 25], fatigue: ['kai', '피로', 30, 8, 25],
  obsession: ['zen', '집착', 35, 3, 8], restraint: ['zen', '자제력', 75, 8, 25], assurance: ['zen', '안도', 25, 3, 8],
};
const SLOW = ['trust', 'obsession', 'assurance'];
export const SPIKE_HINT = '이유 모를 불안감: 얘한테 안심하면 안 된다, 약점 잡혔다';

const WORK = {
  kai: [['회의에서 후배 기획안이 채택됐다.', { fatigue: 28, fear: 5 }], ['보고서 수치를 세 번 고쳤다. 야근했다.', { fatigue: 30 }],
    ['거래처 접대 술자리. 약간 취했다.', { fatigue: 22, fear: -5 }], ['팀장이 실적표를 보고 아무 말도 하지 않았다.', { fatigue: 20, fear: 12 }],
    ['퇴근하고 헬스장에서 한 시간 뛰었다.', { fatigue: 12 }], ['동기들과 맥주 한 잔 했다. 나쁘지 않았다.', { fatigue: 5, fear: -5 }]],
  zen: [['편집본이 한 번에 통과됐다.', { restraint: 10 }], ['별일 없는 하루였다. 정시에 나왔다.', { restraint: 5 }],
    ['퇴근길 전철이 밀려 내내 서서 왔다.', { restraint: -5 }], ['수정 요청이 네 번 들어왔다.', { restraint: -10 }],
    ['퇴근 전에 회사에서 술을 한 잔 얻어 마셨다.', { restraint: -15 }]],
};
const LEISURE = {
  kai: [['강변을 한 바퀴 뛰었다.', { fatigue: -8 }], ['편의점까지 걸어갔다 왔다.', { fatigue: -3 }], ['비탈길에서 발목을 살짝 접질렸다.', { fatigue: 8 }]],
  zen: [['상점가에서 반찬거리를 싸게 샀다.', { restraint: 5 }], ['이어폰을 꽂고 한 정거장 걸었다.', { restraint: 5 }], ['계산 줄이 길어서 한참 서 있었다.', { restraint: -5 }]],
};
// 전생 기억. 평소에는 어디에도 노출하지 않고 트리거가 있을 때만 꺼낸다.
export const PAST = {
  zen: ['복숭아나무가 늘어선 산. 등을 돌리고 먼저 내려가던 사람을 끝까지 부르지 못했다.', '끝없이 겹쳐진 방들 사이로 떨어지던 밤. 번개 같은 것이 번쩍였고, 마주 선 얼굴이 형이었다.'],
  kai: ['복숭아를 바닥에 던졌던 기억. 노인의 목소리와, 자꾸 따라오던 발소리.', '끝없이 떨어지는 꿈. 마지막에 본 것은 저를 내려다보던 노란 머리였다.'],
};
export const ENV = {
  downpour: ['living', '폭우가 쏟아진다. 가까운 곳에서 천둥이 친다.', 8], rain: ['living', '비가 내리기 시작했다.', 1],
  package: ['entrance', '문 앞에 택배 상자가 놓여 있다.', 5], bill: ['entrance', '우편함에 가스요금 고지서가 들어 있다.', 14],
  water: ['entrance', '단수 공지가 붙어 있다. 내일 오전 10시부터 두 시간.', 14], blackout: ['living', '순간 정전으로 조명과 가전이 꺼졌다. 전기는 곧 돌아왔다.', 14],
};
// 집안일: 이름, 장소, 끝냈을 때 쓰는 문장
const CHORE = {
  dishes: ['설거지', 'kitchen', '설거지를 했다.'], trash: ['분리수거 내놓기', 'entrance', '분리수거를 내놓았다.'], laundry: ['빨래 돌리기', 'bath', '세탁기를 돌렸다.'],
  hang: ['빨래 널기', 'living', '빨래를 널었다.'], bills: ['공과금 정산', 'living', '공과금을 정산했다.'], microwave: ['고장 난 전자레인지 수리 접수', 'kitchen', '전자레인지 수리를 접수했다.'],
  groceries: ['장보기', 'out', ''], package: ['택배 상자 뜯기', 'entrance', '택배 상자를 뜯었다.'],
};
const eul = w => w + ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? '을' : '를');
export const choreName = c => CHORE[c][0];
// 에이전트가 고를 수 있는 행동: 이름, 장소('own'은 자기 방, 'other'는 상대 방)
export const ACT = {
  ...Object.fromEntries(Object.entries(CHORE).map(([k, v]) => [k, v])),
  work: ['개인 과제', 'own'], eat: ['냉장고에서 꺼내 먹기', 'kitchen'], tv: ['거실에서 TV', 'living'], sofa: ['소파에서 쉬기', 'living'],
  rest: ['자기 방에서 쉬기', 'own'], lock: ['자기 방에 들어가 문 잠그기', 'own'], shower: ['샤워', 'bath'], knock: ['상대 방문 두드리기', null],
  visit: ['상대 방에 들어가기', 'other'], walk: ['잠깐 외출', 'out'], sleep: ['잠자기', null],
};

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

export class Engine {
  constructor(S, R = Math.random) { this.S = S; this.R = R; }
  static fresh(R = Math.random) {
    const t = Date.UTC(2026, 3, 6, 7, 30);
    const ag = id => ({
      loc: id, wake: t + (id === 'zen' ? 4 * MIN : 0), asleep: false, outings: [], out: null, memo: null, hint: null, past: null, washed: false, ate: 0,
      stats: Object.fromEntries(Object.entries(STAT).filter(([, s]) => s[0] === id).map(([k, s]) => [k, k === 'fear' ? 45 : k === 'fatigue' ? 50 : s[2]])),
      today: {}, tasks: [],
    });
    const S = {
      v: 1, day: 1, t, weather: '맑음', rooms: Object.fromEntries(Object.keys(ROOM).filter(r => r !== 'out').map(r => [r, { light: false, locked: false }])),
      ag: { zen: ag('zen'), kai: ag('kai') }, fridge: ['계란', '두부', '맥주', '우유', '김치'], tv: false, washer: null, chores: ['microwave'],
      streak: 0, talk: null, mail: null, phone: null, env: {}, fired: [], armed: { 40: true, 70: true }, queue: [], pastAt: {}, log: [], mem: [], seq: 0, turns: 0,
    };
    const E = new Engine(S, R); E.plan(); return E;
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
      if (me.asleep) {
        me.asleep = false;
        this.emit(id, me.loc, 'wake', '잠에서 깼다.', this.awakeIn(me.loc));
        if (id === 'kai' && me.stats.fear > 60 && this.R() < .15) this.recall('kai');
      }
      if (id === 'kai') { this.fireSpike(); if (me.stats.fear > 80) this.recall('kai'); }
      this.rollEnv();
      return id;
    }
  }
  due() {
    const S = this.S, day0 = dateOf(S), list = [[day0 + DAY + 5 * HOUR, () => this.newDay(), true]];
    const bed = day0 + DAY + 2 * HOUR; if (bed > S.t) list.push([bed, () => this.bedtime()]);
    if (S.washer) list.push([S.washer, () => this.washerDone()]);
    for (const id of ['zen', 'kai']) {
      const a = S.ag[id];
      if (a.out) list.push([a.out.back, () => this.comeHome(id)]);
      else if (a.outings.length) list.push([a.outings[0].leave, () => { const seen = this.awakeHome(); this.leave(id, a.outings.shift()); this.emit(id, 'entrance', 'leave', a.out.work ? '회사로 나갔다.' : '밖으로 나갔다.', seen); }]);
    }
    return list.reduce((m, x) => (x[0] < m[0] ? x : m));
  }
  newDay() {
    const S = this.S; S.day++;
    S.weather = this.pick(['맑음', '맑음', '맑음', '맑음', '흐림', '흐림', '비']);
    for (const a of Object.values(S.ag)) { a.today = {}; a.memo = null; a.washed = false; }
    // 자연 감쇠: 상태 스탯은 기준선 쪽으로 5~10, 관계 스탯은 기준선과의 차이의 10%(최소 1)
    for (const [k, [id, , base]] of Object.entries(STAT)) {
      const gap = base - S.ag[id].stats[k];
      if (gap) this.adjust(k, Math.sign(gap) * Math.min(Math.abs(gap), SLOW.includes(k) ? Math.max(1, Math.round(Math.abs(gap) * .1)) : gap > 0 ? 5 : this.int(5, 10)));
    }
    this.rearm(); this.plan();
  }
  plan() {
    const S = this.S, day0 = dateOf(S), wd = weekday(S), at = (h, m, s) => day0 + h * HOUR + m * MIN + this.int(0, s) * MIN;
    const trip = (id, leave, back, work) => { const [memo, fx] = this.pick((work ? WORK : LEISURE)[id]); return { leave, back, work, memo, fx }; };
    S.phone = null;
    if (wd >= 1 && wd <= 5) {
      S.ag.kai.outings = [trip('kai', at(8, 30, 25), at(21, 30, 40), true)];
      S.ag.zen.outings = [trip('zen', at(8, 30, 25), at(18, 30, 20), true)];
      if (this.R() < .45) S.phone = { id: this.pick(['zen', 'zen', 'kai']), at: at(11, 0, 300) };
    } else {
      S.ag.kai.outings = this.R() < .7 ? [trip('kai', at(9, 30, 30), at(10, 30, 30), false)] : [];
      S.ag.zen.outings = this.R() < .6 ? [trip('zen', at(13, 30, 60), at(16, 0, 90), false)] : [];
    }
    this.addChore('dishes');
    if (wd === 2 || wd === 5) this.addChore('trash');
    if (wd === 3 || wd === 6) this.addChore('laundry');
    if (wd === 1) {
      S.ag.kai.tasks = [{ title: '금요일 마감 보고서', left: 3 }];
      S.ag.zen.tasks = [{ title: '목요일 납품 음향 편집본', left: 2 }];
    }
  }
  addChore(c) { if (!this.S.chores.includes(c)) this.S.chores.push(c); }
  dropChore(c) { const had = this.S.chores.includes(c); this.S.chores = this.S.chores.filter(x => x !== c); return had; }
  bedtime() { for (const id of ['zen', 'kai']) if (!this.S.ag[id].out && !this.S.ag[id].asleep) { this.fallAsleep(id); this.emit(id, this.S.ag[id].loc, 'sleep', '잠들었다.', this.awakeIn(this.S.ag[id].loc)); } }
  leave(id, out) {
    const S = this.S, a = S.ag[id]; this.place(id, 'out'); a.asleep = false; a.out = out;
    if (S.talk) S.talk = null;
    a.wake = S.phone?.id === id && S.phone.at > S.t && S.phone.at < out.back ? S.phone.at : out.back;
  }
  comeHome(id) {
    const S = this.S, a = S.ag[id], o = a.out; a.out = null; a.memo = o.memo;
    for (const [k, v] of Object.entries(o.fx)) this.adjust(k, v);
    let text = '집에 들어왔다.';
    if (!o.work && this.dropChore('groceries')) {
      const extra = this.R() < .3 ? '복숭아' : '어묵'; S.fridge.push('반찬', '계란', '우유', '맥주', extra); text += ' 장바구니를 들고 있다.';
    }
    this.place(id, 'entrance'); this.emit(id, 'entrance', 'return', text, this.awakeHome(), { memo: o.memo });
    const h = hour(S); if (h >= 2 && h < 5) return this.fallAsleep(id);
    a.wake = S.t + this.int(30, 120) * 1e3;
    const b = S.ag[other(id)]; if (!b.out && !b.asleep) b.wake = Math.min(b.wake, S.t + this.min(1, 5));
  }
  washerDone() { this.S.washer = null; this.addChore('hang'); this.emit('sys', 'bath', 'env', '세탁이 끝났다는 알림음이 울렸다.', this.awakeHome()); }
  rollEnv() {
    const S = this.S; if (!this.awakeHome().length || this.R() > .045) return;
    const ready = Object.keys(ENV).filter(k => S.t - (S.env[k] ?? -1e15) > ENV[k][2] * DAY && !(k === 'rain' && /비|폭우/.test(S.weather)));
    if (ready.length) this.envEvent(this.pick(ready));
  }
  envEvent(k) {
    const S = this.S; S.env[k] = S.t;
    if (k === 'washer') return S.washer && this.washerDone();
    if (k === 'rain') S.weather = '비';
    if (k === 'downpour') { S.weather = '폭우'; for (const id of ['zen', 'kai']) if (!S.ag[id].out) this.recall(id); }
    if (k === 'bill') this.addChore('bills');
    if (k === 'package') this.addChore('package');
    if (k === 'blackout') { S.tv = false; S.washer = null; for (const r of Object.values(S.rooms)) r.light = false; }
    this.emit('sys', ENV[k][0], 'env', ENV[k][1], this.awakeHome());
  }
  /** 전생 기억을 다음 속마음에 한 번 떠올리게 한다. 같은 사람에게는 3일에 한 번까지. */
  recall(id) { const S = this.S; if (S.t - (S.pastAt[id] ?? -1e15) > 3 * DAY) { S.pastAt[id] = S.t; S.ag[id].past = this.pick(PAST[id]); } }

  // ── 한 턴 ──
  /** 다음 한 사람의 턴을 진행한다. 하루가 끝났으면 false. */
  async tick(mind) {
    const S = this.S, id = this.advance();
    if (!id) return false;
    S.turns++;
    const me = S.ag[id], ot = S.ag[other(id)];
    if (me.out) { await this.phoneTurn(id, mind); return true; }
    const near = this.together();
    if (S.talk && !near && !S.talk.door) S.talk = null;
    if (S.talk && S.talk.next === id) {
      const { by, i, beat, door, mute } = S.talk, e = await mind.beat(S, by, i, mute ? 'c0' : beat);
      const mutes = !e || e.do === 'ignore' || !e.line;
      if (beat === 'b') S.talk = { by, i, beat: 'c', next: by, door, mute: mutes }; else S.talk = null;
      this.speakTurn(id, e, beat === 'c');
      return true;
    }
    if (S.mail?.to === id) { const { by, i } = S.mail; S.mail = null; const e = await mind.mail(S, by, i, 'b'); this.mailTurn(id, e, null); return true; }
    S.talk = null;
    if (near && this.R() < (PRIVATE.includes(me.loc) ? .95 : .6)) {
      const i = await mind.open(S, id);
      if (i != null) {
        const e = await mind.beat(S, id, i, 'a');
        S.talk = { by: id, i, beat: 'b', next: other(id) };
        this.speakTurn(id, e, false); return true;
      }
    }
    const e = await mind.solo(S, id, this.options(id));
    if (e.act === 'knock' && !ot.asleep && !ot.out && ot.loc === other(id) && me.loc !== ot.loc) {
      const i = await mind.door(S, id);
      if (i != null) {
        S.talk = { by: id, i, beat: 'b', next: other(id), door: true };
        const a = await mind.beat(S, id, i, 'a');
        this.record(id, a, { type: 'knock', line: a?.line ?? null, text: `${ROOM[other(id)][0]} 문을 두드렸다.`, seen: ['zen', 'kai'] });
        this.afterFace(id, false, false); return true;
      }
    }
    this.actTurn(id, e, near);
    return true;
  }
  async phoneTurn(id, mind) {
    const S = this.S, me = S.ag[id];
    if (S.mail?.to === id) { const { by, i } = S.mail; S.mail = null; this.mailTurn(id, await mind.mail(S, by, i, 'b'), null); }
    else { S.phone = null; const i = await mind.openMail(S, id); if (i != null) this.mailTurn(id, await mind.mail(S, id, i, 'a'), i); }
    me.wake = me.out.back;
  }
  mailTurn(id, e, i) {
    const S = this.S, ot = S.ag[other(id)];
    this.record(id, e, { type: 'message', line: e?.line ?? null, text: e?.line ? null : '메시지를 읽고 답하지 않았다.', seen: e?.line ? ['zen', 'kai'] : [id] });
    if (!S.ag[id].out) S.ag[id].wake = S.t + this.min(15, 60);
    if (i != null && e?.line && !ot.asleep) { S.mail = { by: id, i, to: other(id) }; ot.wake = Math.min(ot.wake, S.t + this.min(3, 15)); }
  }
  /** 대면 대화의 한 마디. do: speak | ignore | leave */
  speakTurn(id, e, last) {
    const S = this.S, me = S.ag[id], ot = S.ag[other(id)], act = e?.do ?? 'ignore', seen = ['zen', 'kai'];
    if (act === 'leave' && !S.talk?.door) {
      const from = me.loc, to = from === id ? 'living' : id; S.talk = null;
      const ok = !S.rooms[to].locked; if (ok) this.place(id, to);
      this.record(id, e, { type: 'move', line: e.line ?? null, text: ok ? `${ROOM[to][1]} 가 버렸다.` : '고개를 돌렸다.', seen });
      me.wake = S.t + this.min(15, 60); ot.wake = Math.min(ot.wake, S.t + this.min(1, 6)); S.streak = 0; return;
    }
    const silent = act !== 'speak' || !e.line;
    this.record(id, e, { type: silent ? 'ignore' : 'speak', line: silent ? null : e.line, text: silent ? '대답하지 않았다.' : null, seen });
    this.afterFace(id, silent, last);
  }
  afterFace(id, silent, last) {
    const S = this.S, me = S.ag[id], ot = S.ag[other(id)];
    if (!silent) {
      S.streak = 0;
      ot.wake = S.t + (last ? this.min(2, 8) : this.int(10, 30) * 1e3); me.wake = ot.wake + (last ? this.min(2, 10) : 60e3);
      return;
    }
    if (++S.streak < 2) { ot.wake = S.t + this.int(30, 90) * 1e3; me.wake = ot.wake + 60e3; return; }
    const jump = this.int(15, 45); S.streak = 0; S.talk = null;
    ot.wake = S.t + jump * MIN; me.wake = ot.wake + this.min(1, 5);
    this.emit('sys', me.loc, 'jump', `대화가 끊겼다. ${jump}분이 지난다.`, []);
  }
  /** 지금 물리적으로 가능한 행동 목록 */
  options(id) {
    const S = this.S, a = S.ag[id], b = S.ag[other(id)], h = hour(S), out = [];
    for (const c of S.chores) if (c !== 'groceries' ? !(c === 'laundry' && S.washer) : this.canGoOut(id)) out.push(c);
    if (a.tasks.some(t => t.left)) out.push('work');
    if (S.fridge.length && S.t - a.ate > 4 * HOUR) out.push('eat');
    out.push('tv', 'sofa', 'rest');
    if (!S.rooms[id].locked) out.push('lock');
    if (!a.washed && (h < 9 || h >= 18)) out.push('shower');
    if (!b.out && b.loc === other(id) && a.loc !== other(id)) out.push('knock', 'visit');
    if (this.canGoOut(id)) out.push('walk');
    if (h >= 23 || h < 5) out.push('sleep');
    return out;
  }
  canGoOut(id) { const h = hour(this.S), o = this.S.ag[id].outings[0]; return h >= 10 && h < 22 && !(o && o.leave - this.S.t < 2 * HOUR); }
  actTurn(id, e, near) {
    const S = this.S, me = S.ag[id], ot = S.ag[other(id)], from = me.loc, opts = this.options(id);
    const act = opts.includes(e.act) ? e.act : 'rest', where = ACT[act][1];
    const goal = where === 'own' ? id : where === 'other' ? other(id) : where;
    let text = '', noticed = false, type = 'interact', ok = true;
    if (act === 'sleep') { this.fallAsleep(id); type = 'sleep'; text = `${ROOM[me.loc][0]}에서 잠들었다.`; }
    else if (goal === 'out') {
      const [memo, fx] = this.pick(LEISURE[id]); type = 'move'; noticed = this.awakeHome().length > 1;
      text = act === 'groceries' ? '장을 보러 나갔다.' : '잠깐 밖으로 나갔다.';
      this.leave(id, { leave: S.t, back: S.t + this.min(30, 80), work: false, memo, fx });
    } else if (act === 'knock') {
      noticed = !ot.asleep; type = 'knock'; text = `${ROOM[other(id)][0]} 문을 두드렸다.${noticed ? '' : ' 대답이 없다.'}`;
      if (noticed) ot.wake = Math.min(ot.wake, S.t + this.int(10, 30) * 1e3);
    } else {
      if (goal !== me.loc) {
        const r = S.rooms[goal], there = this.awakeIn(goal);
        if (r.locked) { ok = false; text = `${ROOM[goal][0]} 문이 잠겨 있어 들어가지 못했다.`; }
        else if (goal === 'bath' && (ot.loc === 'bath')) { ok = false; text = '욕실을 쓰는 중이라 들어가지 못했다.'; }
        if (ok) { this.place(id, goal); type = 'move'; text = `${goal === id ? '자기 방으로' : ROOM[goal][1]} ${act === 'visit' ? '들어갔다.' : '가서 '}`; }
        else { noticed = there.length > 0; type = 'blocked'; }
      }
      if (ok) text += this.perform(id, act);
    }
    const seen = [id]; const o = other(id);
    if (noticed || (!ot.asleep && !ot.out && (ot.loc === from || ot.loc === me.loc))) seen.push(o);
    this.record(id, e, { type, line: null, text: text.trim() || null, seen, act });
    if (me.asleep || me.out) return;
    if (!this.together()) { S.streak = 0; me.wake = S.t + this.min(15, 60); return; }
    if (me.loc !== from) { S.streak = 0; ot.wake = Math.min(ot.wake, S.t + this.int(20, 90) * 1e3); me.wake = S.t + this.min(2, 5); }
    else if (near && act === 'sofa') this.afterFace(id, true, true);
    else me.wake = S.t + this.min(5, 15);
  }
  perform(id, act) {
    const S = this.S, me = S.ag[id];
    if (act === 'laundry') S.washer = S.t + 45 * MIN;
    if (CHORE[act]) { this.dropChore(act); return CHORE[act][2]; }
    if (act === 'work') { const t = me.tasks.find(x => x.left); t.left--; return `${eul(t.title)} ${t.left ? '조금 더 했다.' : '끝냈다.'}`; }
    if (act === 'eat') {
      me.ate = S.t;
      const food = S.fridge.filter(f => hour(S) >= 17 || hour(S) < 4 || f !== '맥주');
      if (!food.length) return '냉장고를 열었다가 그냥 닫았다.';
      const item = this.pick(food); S.fridge.splice(S.fridge.indexOf(item), 1);
      if (S.fridge.length <= 2) this.addChore('groceries');
      if (item === '복숭아') this.recall(id);
      return `냉장고에서 ${eul(item)} 꺼내 ${['맥주', '우유'].includes(item) ? '마셨다' : '먹었다'}.`;
    }
    if (act === 'tv') { S.tv = !S.tv; return `TV를 ${S.tv ? '켰다' : '껐다'}.`; }
    if (act === 'lock') { S.rooms[id].locked = true; return '방문을 잠갔다.'; }
    if (act === 'shower') { me.washed = true; S.rooms.bath.locked = true; return '문을 잠그고 샤워를 했다.'; }
    if (act === 'sofa') return '소파에 앉았다.';
    if (act === 'rest') return '쉬었다.';
    return '';
  }
  fallAsleep(id) {
    const S = this.S, a = S.ag[id];
    if (a.loc !== id && !(a.loc === 'living' && this.R() < .25)) this.place(id, S.rooms[id].locked ? 'living' : id);
    a.asleep = true; if (S.talk) S.talk = null;
    if (!this.awakeHome().length) S.tv = false;
    if (!this.awakeIn(a.loc).length) S.rooms[a.loc].light = false;
    const morning = dateOf(S) + DAY, wk = [0, 6].includes(d(morning).getUTCDay());
    a.wake = morning + (wk ? (id === 'kai' ? 8 * HOUR + this.min(0, 60) : 10 * HOUR + this.min(0, 60)) : 7.5 * HOUR + this.min(0, 15));
  }
  /** 위치를 바꾸는 유일한 함수. 방을 나서면 안에서 건 잠금이 풀리고, 빈 방은 불이 꺼진다. */
  place(id, to) {
    const S = this.S, a = S.ag[id], old = S.rooms[a.loc], from = a.loc; a.loc = to;
    if (old) { if (PRIVATE.includes(from)) old.locked = false; if (S.ag[other(id)].loc !== from) old.light = false; }
    if (to !== 'out') { const h = hour(S); if (h < 7 || h >= 17 || S.weather === '폭우') S.rooms[to].light = true; }
  }

  // ── 스탯과 심리 트리거 ──
  adjust(k, v) { const s = this.S.ag[STAT[k][0]].stats, b = s[k]; s[k] = clamp(b + v, 0, 100); return s[k] - b; }
  mood(id, want = {}) {
    const a = this.S.ag[id], done = {};
    for (const [k, [own, , , turn, cap]] of Object.entries(STAT)) {
      if (own !== id) continue;
      const w = clamp(Math.round(Number(want[k]) || 0), -turn, turn), used = a.today[k] ?? 0;
      const v = this.adjust(k, clamp(used + w, -cap, cap) - used);
      a.today[k] = used + v; if (v) done[k] = v;
    }
    if (id === 'kai') this.checkTrust();
    return done;
  }
  checkTrust() {
    const S = this.S;
    for (const th of [40, 70]) if (S.armed[th] && S.ag.kai.stats.trust >= th) { S.armed[th] = false; S.queue.push(th); }
    this.rearm(); this.fireSpike();
  }
  /** trust가 임계치보다 10 아래로 내려가면 그 임계치는 다시 발동할 수 있다. */
  rearm() { const S = this.S; for (const th of [40, 70]) if (S.ag.kai.stats.trust <= th - 10) S.armed[th] = true; }
  cooldown() { const last = this.S.fired.at(-1); return last ? Math.max(0, last.t + 72 * HOUR - this.S.t) : 0; }
  fireSpike() {
    const S = this.S; if (!S.queue.length || this.cooldown()) return;
    S.fired.push({ th: S.queue.shift(), t: S.t }); S.fired = S.fired.slice(-20);
    this.adjust('fear', 25); S.ag.kai.hint = SPIKE_HINT;
  }
  /** 젠이츠만 듣는 흐릿한 단서. 수치와 속마음은 넘기지 않는다. */
  hearing(always) {
    const S = this.S, k = S.ag.kai, z = S.ag.zen;
    if (!always && (k.out || k.asleep || z.out)) return null;
    const next = { living: ['kitchen', 'zen', 'kai', 'entrance', 'bath'], kai: ['zen', 'living'], zen: ['kai', 'living'], kitchen: ['living', 'entrance'], entrance: ['kitchen', 'living'], bath: ['living', 'zen'] };
    if (!always && k.loc !== z.loc && !next[z.loc].includes(k.loc)) return null;
    const { fear, fatigue, trust } = k.stats, last = S.fired.at(-1);
    if (fear >= 65 || (last && S.t - last.t < 2 * HOUR)) return '대답이 평소보다 2초쯤 늦고 목소리가 조금 낮다.';
    if (fatigue >= 75) return '발걸음과 문 닫는 소리가 평소보다 무겁다.';
    if (trust >= 45 && fear < 50) return '말끝의 날이 평소보다 조금 덜 서 있다.';
    return null;
  }

  // ── 기록 ──
  together() { const { zen, kai } = this.S.ag; return zen.loc === kai.loc && zen.loc !== 'out' && !zen.asleep && !kai.asleep; }
  awakeHome() { return ['zen', 'kai'].filter(i => !this.S.ag[i].out && !this.S.ag[i].asleep); }
  awakeIn(r) { return this.awakeHome().filter(i => this.S.ag[i].loc === r); }
  record(id, e, x) {
    const me = this.S.ag[id];
    let hint = me.hint;
    if (id === 'zen') { hint = this.hearing(); if (hint && me.heard === hint && this.S.t - me.heardAt < 3 * HOUR) hint = null; else if (hint) { me.heard = hint; me.heardAt = this.S.t; } }
    const ev = this.emit(id, me.loc, x.type, x.text, x.seen, {
      line: x.line, gesture: e?.gesture || null, thought: e?.thought || null, tag: e?.tag || null, ai: !!e?.ai || undefined, act: x.act,
      delta: this.mood(id, e?.mood), past: me.past || undefined, hint: hint || undefined,
    });
    me.past = null; if (id === 'kai' && ev.hint) me.hint = null;
    return ev;
  }
  /** seen: 이 일을 실제로 보거나 들은 사람. 상대의 프롬프트에는 여기 포함된 일만 들어간다. */
  emit(who, loc, type, text, seen, more = {}) {
    const S = this.S, ev = { n: ++S.seq, day: S.day, t: S.t, who, loc, type, text, seen, ...more };
    S.log.push(ev); if (S.log.length > 200) S.log.splice(0, S.log.length - 200);
    this.onEvent?.(ev); return ev;
  }
}

/** 상대에게 넘길 수 있는 공개 부분만 남긴다. 속마음, 태그, 스탯, 단서는 여기서 떨어져 나간다. */
export const publicView = ({ t, who, loc, line, gesture, text }) => ({ t, who, loc, line, gesture, text });
export const visibleTo = (S, id, n = 14) => S.log.filter(e => e.seen.includes(id)).slice(-n).map(publicView);
/** 하루의 객관적 사실을 코드로 정리한다. viewer를 주면 그 사람이 직접 보고 들은 일만 쓴다. */
export function facts(S, day, viewer) {
  const L = S.log.filter(e => e.day === day && (!viewer || e.seen.includes(viewer))), out = [], talks = L.filter(e => e.type === 'speak').length;
  const done = id => L.filter(e => e.who === id && CHORE[e.act] && e.type !== 'blocked').map(e => CHORE[e.act][0]);
  for (const id of ['zen', 'kai']) { const c = [...new Set(done(id))]; if (c.length) out.push(`${NAME[id]}가 한 집안일: ${c.join(', ')}.`); }
  out.push(talks ? `얼굴을 보고 주고받은 말은 ${talks}마디.` : '얼굴을 보고 나눈 말은 없었다.');
  const shut = L.filter(e => e.type === 'blocked' && /잠겨/.test(e.text)); if (shut.length) out.push(`${NAME[shut[0].who]}가 잠긴 문 앞에서 돌아섰다.`);
  for (const e of L.filter(e => e.type === 'env').slice(0, 2)) out.push(e.text);
  return out;
}
