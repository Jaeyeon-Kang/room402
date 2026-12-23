// 한 사람의 머릿속. 방금까지 보고 들은 것만 가지고 지금 무엇을 할지 그 자리에서 정한다(Perceive → Think → Act).
// 미리 써 두는 말은 없다. 대화를 이어 갈지, 끝낼지, 시작할지는 매번 본인이 정한다.
import { NAME, ROOM, STAT, WD, facts, hhmm, weekday, isWeekend, DAY, HOUR } from './engine.js';
import { inspect, similar } from './guard.js';

const WHO = {
  zen: `너는 젠이츠다. 25세, 음향 편집 일을 한다. 퇴근이 일러 집안일을 더 많이 하는 편이다. 카이가쿠와 402호에서 같이 산다. 형제처럼 자란 사이라 "형"이라 부르고 반말을 쓴다.
겉으로는 잔정이 많고 무던하다. 스스로 평범하다고 생각한다. 속으로는 카이가쿠가 또 혼자 엇나가거나 사라질까 봐 신경을 쓰고, 그걸 책임감이라고 여긴다.
평일이면 저녁 일곱 시 전에 집에 온다. 카이가쿠는 대개 밤 아홉 시가 넘어야 들어온다는 걸 안다.
자제력이 낮아지면 투덜거리는 투가 사라지고 낮고 건조하게 말한다. 소리에 예민하다.`,
  kai: `너는 카이가쿠다. 27세, 실적 압박이 센 회사에서 영업기획을 한다. 야근과 회식이 잦다. 젠이츠와 402호에서 같이 산다. 젠이츠를 "야", "너", "젠이츠"라고 부르고 짧고 건조한 반말을 쓴다.
자존심이 세고 방어적이다. 밖에서 버티느라 집에 오면 지쳐 있다. 젠이츠가 챙겨 주는 것을 생활의 편의쯤으로 여기려 하지만 내치지는 못한다.
평일이면 대개 밤 아홉 시가 넘어 집에 온다. 젠이츠는 보통 저녁 일곱 시 전에 와 있다는 걸 안다.
불편하면 냉소하거나, 화제를 돌리거나, 귀찮은 척하거나, 입을 다물거나, 방으로 들어간다.`,
};
const SCALE = { trust: '젠이츠에 대한 경계가 풀린 정도', fear: '방어심', fatigue: '피로', obsession: '형에게 신경이 쏠린 정도', restraint: '자제력', assurance: '안도감' };
const other = id => (id === 'zen' ? 'kai' : 'zen');
const RULES = `쓰는 법
- 지금 이 순간의 너로서 정한다. 보여 주려고 꾸미지 않는다. 대부분의 순간은 평범하다.
- 말을 해야 할 의무도, 대화를 이어 가거나 매듭지을 의무도 없다. 할 말이 있으면 하고, 없으면 하지 않는다. 할 일이 있으면 그걸 한다.
- 상대의 속은 알 수 없다. 보고 들은 것으로 짐작할 뿐이고, 틀릴 수 있다.
- 말은 실제로 입 밖에 낼 만큼만 짧게 한다. 연설, 고백체, 상담하듯 정리하는 말, 시적인 비유, 욕설과 협박은 쓰지 않는다. 심장, 숨, 맥박, 체온은 묘사하지 않는다.
- gesture는 네 동작 한 문장이다. 상대의 몸이나 반응은 쓰지 않는다. 이 집에는 둘뿐이고 다른 사람은 나오지 않는다.`;

const place = (S, id, r) => (r === id ? '내 방' : ROOM[r][0]);
const when = (S, t) => { const n = Math.floor((S.t - 5 * HOUR) / DAY) - Math.floor((t - 5 * HOUR) / DAY); return n === 0 ? hhmm(t) : n === 1 ? `어제 ${hhmm(t)}` : `${n}일 전`; };
/** 내가 직접 보고 들은 일. 내 일에는 그때의 속마음이 붙고, 상대의 일에는 겉으로 드러난 것만 있다. */
export function perceived(S, id, n = 18) {
  return S.log.filter(e => e.seen.includes(id) || e.sound?.by.includes(id)).slice(-n).map(e => {
    if (!e.seen.includes(id)) return `${when(S, e.t)} [${place(S, id, e.loc)} 쪽] ${e.sound.text}`;
    const who = e.who === id ? '나' : e.who === 'sys' ? '' : NAME[e.who], out = [e.line && `"${e.line}"`, e.gesture && `(${e.gesture})`, e.text].filter(Boolean).join(' ');
    return `${when(S, e.t)} ${e.type === 'message' ? '[문자]' : `[${place(S, id, e.loc)}]`} ${who}${who ? ': ' : ''}${out || '가만히 있었다.'}${e.who === id && e.thought ? ` / 속으로: ${e.thought}` : ''}`;
  });
}
/** 기억 꺼내기: 최신성 + 중요도 + 지금 상황과의 관련성 */
function remembered(S, id, now) {
  const score = (t, text, w = 0) => Math.pow(.85, (S.t - t) / DAY) + w + similar(text, now) * 3;
  const days = S.mem.map(m => ({ m, s: score(m.t, m[id + 'Facts'].join(' '), (m.spike && id === 'kai' ? .4 : 0) + (/잠긴 문|없었다/.test(m[id + 'Facts'].join()) ? .2 : 0)) })).sort((a, b) => b.s - a.s).slice(0, 3).map(x => x.m).sort((a, b) => a.t - b.t);
  const notes = S.notes[id].map(x => ({ x, s: score(x.t, x.text, .3) })).sort((a, b) => b.s - a.s).slice(0, 5).map(y => y.x).sort((a, b) => a.t - b.t);
  return { days, notes };
}
const block = (title, lines) => (lines.length ? `[${title}]\n${lines.join('\n')}` : null);
/** 이 사람이 지금 알 수 있는 것만 모은다. 상대의 속마음, 상태 수치, 메모, 일기, 바깥일은 들어오지 않는다. */
export function perceive(W, id) {
  const S = W.S, me = S.ag[id], ot = S.ag[other(id)], o = NAME[other(id)], next = me.outings[0], seen = perceived(S, id), { days, notes } = remembered(S, id, seen.slice(-4).join(' ') + S.chores.join(' '));
  const here = [];
  if (me.out) here.push(`나는 ${me.out.work ? '회사에' : '밖에'} 있다. 잠깐 휴대폰을 봤다.`);
  else {
    const r = S.rooms[me.loc], same = ot.loc === me.loc && !ot.out;
    here.push(`나는 ${place(S, id, me.loc)}에 있다. 불은 ${r.light ? '켜져' : '꺼져'} 있다.${r.locked ? ' 문은 내가 잠갔다.' : ''}`);
    here.push(same ? `${o}가 같은 방에 있다.${ot.asleep ? ' 자고 있다.' : ''}` : W.hears() ? `${o}는 ${S.door ? '닫힌 문 너머에' : `트여 있는 ${ROOM[ot.loc][0]}에`} 있다. 말하면 들린다.` : `${o}는 이 방에 없다. 여기서 말해도 들리지 않는다.`);
    if (S.tv && ['living', 'kitchen'].includes(me.loc)) here.push('거실 TV가 켜져 있다.'); if (S.washer) here.push('세탁기 돌아가는 소리가 난다.');
    if (['living', 'kitchen'].includes(me.loc)) here.push(`냉장고에는 ${S.fridge.length ? S.fridge.join(', ') + '이(가) 있다' : '아무것도 없다'}.`);
    const hint = id === 'zen' ? W.hint() : null; if (hint) here.push(`귀에 들어온 것: ${o}의 ${hint}`);
  }
  return [
    WHO[id],
    S.view[id] && `[네가 요즘 ${o}를 보는 눈]\n${S.view[id]}`,
    block('며칠 사이의 기억', days.map(m => `${m.day}일째. [객관적 사실] ${m[id + 'Facts'].join(' ')}${m[id] ? ` [당시 내 해석] ${m[id]}` : ''}`)),
    block('잊지 않으려고 새겨 둔 것', notes.map(x => `- (${x.day}일째에) ${x.text}`)),
    `[네 상태, 0~100] ${Object.entries(me.stats).map(([k, v]) => `${SCALE[k]} ${v}`).join(', ')}`,
    block('할 일', [...me.tasks.filter(t => t.left).map(t => `- ${t.title} (남은 분량 ${t.left})`), next && !me.out && `- 늦어도 ${hhmm(next.leave)}에는 출근해야 한다`, S.chores.length && `- 밀린 집안일: ${W.choreNames().join(', ')}`].filter(Boolean)),
    me.memo && `[오늘 밖에서 있었던 일. ${o}는 모른다]\n${me.memo}`,
    id === 'kai' && me.hint && `[안에서 올라오는 것]\n${me.hint}`,
    me.past && `[불쑥 떠오른 장면. 어디서 본 건지 모른다]\n${me.past}`,
    block('조금 전까지 네가 보고 들은 일', seen),
    `[지금] ${S.day}일째 ${WD[weekday(S)]}요일 ${hhmm(S.t)}, ${S.weather}.${isWeekend(S) ? ' 쉬는 날이다.' : ''}\n${here.join(' ')}`,
  ].filter(Boolean).join('\n\n');
}
const caps = id => Object.entries(STAT).filter(([, s]) => s[0] === id).map(([k, s]) => `"${k}": -${s[3]}~${s[3]}`).join(', ');
export function promptTurn(W, id) {
  const opts = W.options(id);
  return `${perceive(W, id)}

[지금 할 수 있는 일]
${opts.map(([c, t]) => `${c} : ${t}`).join('\n')}

${RULES}

이 순간 너는 무엇을 하는가? JSON 객체 하나로만 답한다.
{"thought": 지금 속으로 하는 생각 1~2문장, "act": 위 코드 중 하나. 실제로 일어나는 일은 이것뿐이다. 자리를 옮기려면 가는 코드를 고른다, "dialogue": 소리 내어 하는 말이나 보내는 문자. 없으면 null (다른 일을 하면서 말할 수도 있다), "gesture": 네 동작 한 문장 또는 null, "minutes": 이 일을 하고 나서 다음 일을 정할 때까지 지날 시간. 5~60분 사이 숫자. 그 사이에 누가 오거나 말을 걸거나 문자가 오면 바로 알아차린다, "mood": {${caps(id)}} (이번 순간에 달라진 만큼. 대개 0), "tag": 감정 한두 단어, "remember": 며칠 뒤에도 알아야 할 새로운 사실 한 문장. 오늘, 내일 대신 요일로 쓴다. 거의 항상 null}`;
}
/** 한 순간의 결정. 답이 규칙에 걸리면 이유를 알려 주고 최대 2번 다시 묻는다. 그래도 안 되면 아무것도 하지 않은 것으로 친다. */
export async function decide(W, id, ask) {
  const S = W.S, base = promptTurn(W, id), codes = W.options(id).map(o => o[0]), mine = S.log.filter(e => e.who === id && e.line).slice(-3).map(e => e.line), last = S.log.findLast(e => e.who === id && e.thought)?.thought; let fix = '';
  for (let n = 0; n < 3; n++) {
    const { turn, why } = inspect(await ask(base + fix, `${NAME[id]}의 판단${n ? ' (다시)' : ''}`), codes, mine, n ? '' : last); // 되풀이한 생각은 한 번만 다시 묻는다
    if (turn) return turn;
    fix = `\n\n방금 네 답은 받아들일 수 없었다. 이유: ${why}. 그 점만 고쳐 다시 답한다.`;
  }
  return { act: 'quiet', line: null, gesture: null, thought: null, tag: null, minutes: 30, mood: {}, remember: null };
}
/** 하루가 끝나면 각자 그날을 돌아본다. 일기와 함께 상대를 보는 눈이 스스로 바뀐다(Reflection). */
export async function reflect(W, id, day, ask) {
  const S = W.S, o = NAME[other(id)];
  const seen = perceived({ ...S, log: S.log.filter(e => e.day === day) }, id, 60);
  const r = await ask(`${WHO[id]}
${S.view[id] ? `\n[지금까지 네가 ${o}를 보던 눈]\n${S.view[id]}\n` : ''}
[${day}일째에 네가 보고 들은 일]
${seen.join('\n') || '별일이 없었다.'}

자기 전에 오늘을 돌아본다. JSON 객체 하나로만 답한다.
{"diary": 오늘 일기 1~2문장. 네 입장에서 쓴다. 잘못 짐작해도 된다, "view": 네가 ${o}를 보는 눈 2~3문장. 오늘 일로 달라진 게 없으면 거의 그대로 둔다}`, `${NAME[id]}의 일기`);
  const ok = v => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 400) : null);
  return { diary: ok(r?.diary), view: ok(r?.view) ?? S.view[id] };
}
/** 하루를 닫는다: 객관적 사실은 코드가, 해석은 본인이 남긴다. */
export async function closeDay(W, day, ask) {
  const S = W.S, z = await reflect(W, 'zen', day, ask), k = await reflect(W, 'kai', day, ask);
  S.view = { zen: z.view, kai: k.view };
  S.mem.push({ day, t: S.t, facts: facts(S, day), zenFacts: facts(S, day, 'zen'), kaiFacts: facts(S, day, 'kai'), zen: z.diary, kai: k.diary, spike: S.fired.some(f => S.t - f.t < DAY) });
  S.mem = S.mem.slice(-120);
}
