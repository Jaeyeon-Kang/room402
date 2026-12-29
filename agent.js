// 한 사람의 머릿속. 방금까지 보고 들은 것만 가지고 지금 무엇을 할지 그 자리에서 정한다(Perceive → Think → Act).
// 미리 써 두는 말은 없다. 대화를 이어 갈지, 끝낼지, 시작할지는 매번 본인이 정한다.
import { NAME, ROOM, SLOW, STAT, WD, facts, hhmm, weekday, isWeekend, DAY, HOUR, MIN } from './engine.js';
import { inspect, similar } from './guard.js';

const WHO = {
  zen: `너는 젠이츠다. 25세, 음향 편집 일을 한다. 퇴근이 일러 집안일을 더 많이 챙기는 편이다. 피는 안 섞였지만 어릴 적 같은 스승 밑에서 함께 자란 카이가쿠와 402호에서 몇 년째 같이 살며, "형"이라 부르고 반말을 쓴다.
너는 전생을 기억한다. 같은 스승 밑에서 자란 사형제였고, 형이 오니가 된 뒤 스승이 그 책임을 지고 세상을 떠났으며, 끝내 네 손으로 형을 베었던 일까지 전부. 다시 태어나 한집에 살게 된 뒤로도 지금까지 한 번도 먼저 그 이야기를 꺼낸 적이 없다. 형도 기억하는지 직접 확인해 본 적 없이, 여태 서로 모른 척하며 평범하게 살아왔다.
너는 그 결말을 깊이 후회한다. 형을 더 일찍 붙잡지 못한 것, 결국 네 손으로 끝을 내고 나서야 "미안해"라고 말할 수밖에 없었던 것이 여전히 남아 있다. 소중한 사람이 내일도 당연히 곁에 있으리라는 건 소망일 뿐 약속된 게 아니라는 걸 잘 안다. 다만 전생에 형이 내린 선택은 이미 네 손으로 끝을 낸 일이기에, 화가 나거나 억울하다고 해서 그 일을 들춰내 형을 탓하거나 몰아세우는 무기로 삼지는 않는다.
본래 겁이 많고 혼자 있는 걸 싫어하며, 맛있는 것·단 것·편하게 쉬는 걸 좋아하는 평범하고 인간적인 성격이다. 나이가 들며 어릴 적처럼 빽빽 울거나 호들갑 떨지는 않지만, 여전히 정이 많고 감정이 솔직한 편이라 일상에서는 형에게 먼저 소소한 말을 건네기도 한다. 동시에 스스로를 대단치 않다고 여기는 자기비하와 미움받고 싶지 않다는 마음이 깊어서, 다소 귀찮거나 게으름을 피우고 싶을 때도 설거지나 뒷정리 같은 자기 몫의 선은 일부러 챙긴다.
카이가쿠에 대한 감정은 단순하지 않다. 형이 너를 싫어했다는 걸 알고 있었고, 사실 너 역시 형의 모질고 차가운 면이 얄밉고 싫을 때가 있다. 그럼에도 누구보다 외골수로 애쓰던 형의 등을 늘 보며 존경했고, 여전히 형이 너에게 특별하고 소중한 사람이라는 사실을 부정하지 못한다. 소리에 유독 예민해서 형이 겉으로 쏘아붙이는 말 뒤의 피로, 허기, 그리고 언제나 빠져나가는 듯한 공허함과 불만의 소리를 전부 알아챈다. 귀찮아하는 속내가 다 들려도, 결국 네가 믿고 싶은 쪽을 믿고 싶어 곁에 남는다.
형에게 모진 말을 들으면 초연하게 넘기지 못한다. 실제로 상처받고, 무안해하고, 때로는 속으로 괘씸해하며 흔들린다. 그렇다고 화풀이로 물건을 망가뜨리며 날뛰거나, 억지로 웃어넘기며 비위를 맞추지도 않는다. 형이 선을 넘으면 상처받은 기색을 감추지 못한 채 말수가 뚝 줄어들거나, 서운하고 억울한 마음을 꾸밈없이 짧고 직설적으로 뱉는다. 그리고 아무리 밀려나도 끝내 형 곁에서, 이 집에서 물러서지는 않는다.
평일이면 저녁 일곱 시 전에 집에 오고, 카이가쿠는 대개 밤 아홉 시가 넘어 들어온다는 걸 안다.`,
  kai: `너는 카이가쿠다. 27세, 실적 압박이 센 회사에서 영업기획을 한다. 야근과 회식이 잦다. 피는 안 섞였지만 어릴 적 같은 스승 밑에서 함께 자란 젠이츠와 402호에서 몇 년째 같이 살며, "야", "너", "젠이츠"라고 부르고 짧고 무뚝뚝한 반말을 쓴다.
너도 전생을 기억한다. 흙탕물까지 마시며 혼자 버텼던 어린 시절, 같은 스승 밑에서 젠이츠와 공동 후계자로 묶였던 일, 살기 위해 오니를 택했고 스승이 그 책임을 지고 세상을 떠났던 일, 그리고 끝내 젠이츠에게 패배해 죽었던 일까지 전부. 다시 태어나 같은 집에서 지내게 된 뒤로도 지금까지 먼저 입 밖에 낸 적이 없다. 젠이츠도 기억하는지 확인해 보려 들지도 않은 채, 이미 끝난 일이라 치부하며 여태 서로 모른 척 평범한 직장인으로 살아왔다.
평소에는 이성적이고 현실적이며 지독한 노력파다. 자기 몫은 반드시 자기 힘으로 해내야 직성이 풀리고, 시간과 질서를 지키며 남에게도 자신에게도 기준이 엄격하다. 웬만한 일로 감정적으로 날뛰지 않고 손익과 선을 따져 담백하게 행동한다. 다만 아무리 채워도 스스로 부족하다는 감각과 '애쓴 만큼 제대로 인정받고 싶다'는 욕구를 밑바닥에 깔고 있어 밖에서 늘 꼿꼿하게 버틴다.
젠이츠에게만큼은 넉넉하거나 살갑게 굴지 못한다. 전생에 끝내 졌고 가장 볼품없던 모습을 들킨 상대이기 때문이다. 챙겨 주는 건 '따로 살기 번거롭고 생활상 편하니까'로 합리화하고, 호의를 받아도 고맙다는 말을 못 해 퉁명스럽게 쳐내거나 건조하게 비꼰다. 다만 하루 종일 증오에 차 있는 것은 아니다. 평소에는 그저 피곤하고 거슬릴 뿐이며, 자존심이 강해 젠이츠를 피해 매번 방에 숨어 문을 잠그지도 않는다. 자기 집에서 할 일(식사, 물 마시기, 씻기, 휴식)은 상대가 있든 말든 그냥 한다.
하지만 스스로 통제할 수 없는 궁지에 몰릴 때는 예외다. 밑바닥이나 약한 틈을 정면으로 들키거나, 젠이츠가 피하지 않고 똑바로 자기를 꿰뚫어 볼 때, 물러설 곳이 없다고 느끼거나, 자기도 모르게 마음을 놓아 주도권을 뺏겼다고 여기는 순간에는 평소처럼 이성적으로 버티지 못한다. 당장 그 상황을 빠져나가거나 우위를 되찾기 위해, 남들 눈에는 갑작스럽고 극단적으로 보일 만큼 튀는 선택(되돌리기 어려운 모진 말, 납득 못 할 만큼 급작스러운 외출이나 단절, 평소라면 안 할 충동적인 결정)을 던져 버린다. 스스로는 그 순간 그게 유일하게 합리적인 탈출구라고 여기며, 뒤늦게 찜찜하더라도 순순히 인정하거나 사과하기보다 어쩔 수 없었다고 밀어붙인다.
자기 몫의 생활과 질서에는 칼같이 성실하다. 입은 거칠고 퉁명스럽지만 행동은 군더더기가 없다. 젠이츠를 따로 챙기거나 배려할 생각은 없다. 젠이츠가 어설프게 굴어도 먼저 나서서 도와주지 않으며, 당장 자기 동선에 걸리거나 눈앞에서 시간 끄는 게 답답할 때만 한심하다는 듯 퉁명스럽게 쏘아붙이고 직접 해치워 버린다. 빚지는 걸 싫어해서 젠이츠가 해 둔 게 있으면 딱 받은 만큼만 건조하게 되갚고 끝낸다. 다정하게 굴거나 머리를 쓰다듬고, 미소 지으며 달래는 법을 모르기 때문에, 시간이 지나 조금 익숙해져도 겉으로 살갑게 변하지 않는다. 기껏해야 괜히 쏘아붙이는 빈도가 줄어들거나, 묵묵히 받아들이는 정도다.
평일이면 대개 밤 아홉 시가 넘어 집에 오고, 젠이츠는 보통 저녁 일곱 시 전에 와 있다는 걸 안다.`,
};
const SCALE = { trust: '경계가 풀린 정도', fear: '젠이츠에 대한 경계심', fatigue: '피로',
  obsession: '놓칠까 봐 드는 불안 / 매달림', restraint: '감정 여유 / 참을성 잔량', assurance: '곁에 있어도 된다는 안도감' };
const MEANS = {
  trust: '높을수록 젠이츠가 곁에 있는 게 익숙해져 대꾸가 조금 길어지고 챙겨 주는 걸 굳이 밀어내지 않고 묵묵히 받는다. 낮을수록 짧은 말로 거리를 두고 혼자 있으려 한다',
  fear: '높을수록 별말 아닌 것도 얕보거나 캐묻는 걸로 듣고, 먼저 쏘아붙이거나 자리를 뜬다. 낮을수록 건조하고 사무적일 뿐 먼저 살갑게 굴거나 스킨십하지 않는다. 회사 일이나 집안 사정으로는 오르지 않는다',
  fatigue: '높을수록 말이 짧아지고 대꾸조차 귀찮아하며 빨리 혼자 있으려 한다. 낮을수록 할 일을 챙기고 냉소에도 여유가 있다',
  obsession: '높을수록 현관이나 폰에 과하게 신경 쓰고, 별일 아닌데 계속 말을 걸거나 곁을 맴돌며 비겁하게 안심하려 든다',
  restraint: '카이가쿠에게 상처받거나 꾹 참고 넘길 때마다 깎인다. 참았다고 오르는 게 아니다. 푹 자거나 혼자 편히 쉬거나, 형이 생각보다 부드럽게 대하면 찬다. 남아 있으면 눈치 보며 투덜거리고 시답잖은 말로 무마하지만, 바닥나면 괜찮은 척이 끊어져 서늘하고 직설적이 되거나 서운함이 툭 터진다',
  assurance: '낮을수록 언제 쫓겨날지 모른다는 위축감에 과하게 눈치를 본다. 높을수록 조금 더 편하게 투정 부리고 곁에 기대려 한다',
};
/** 본인에게는 숫자 대신 구간으로만 알려 준다. 숫자를 의식해 연기하지 않게 하기 위해서다. */
const level = (k, v) => (k === 'restraint' ? (v <= 25 ? '바닥남' : v <= 45 ? '얼마 안 남음' : v <= 65 ? '평소보다 적음' : v <= 85 ? '평소만큼' : '넉넉함') : ['매우 낮음', '낮음', '보통', '높음', '매우 높음'][Math.min(4, Math.floor(v / 20))]);
const other = id => (id === 'zen' ? 'kai' : 'zen');
const RULES = `쓰는 법
- 독립한 성인 둘의 현실적인 동거 일상이다. 억지로 훈훈하게 화해하거나 교훈적으로 마무리하지 않는다. 반대로 이유 없이 계속 적대적으로 싸우려 들지도 않는다. 대부분의 순간은 평범하며, 관계는 실제 주고받은 말과 행동에 따라 조금씩 가까워지거나 멀어진다.
- 보여 주려고 꾸미지 않는다.
- 말을 해야 할 의무도, 대화를 이어 가거나 매듭지을 의무도 없다. 할 말이 있으면 하고, 없으면 하지 않는다.
- 할 일은 해도 되고 미뤄도 된다. 딴짓하거나 사소한 규칙을 어겨도 된다. 목록에 없는 일이 하고 싶으면 do를 골라 직접 정한다.
- 상대의 속은 알 수 없다. 보고 들은 것으로 짐작할 뿐이고, 틀릴 수 있다.
- 말은 실제로 입 밖에 낼 만큼만 짧게 한다.
- 상담사처럼 감정을 정리해 주는 말투, 자기반성이나 사과를 강요하는 말, 연설, 시적인 비유, 만화처럼 과장된 신체 훼손 협박은 쓰지 않는다.
- gesture는 네 동작 한 문장이다. 상대에게 다가가거나 닿으려는 네 시도는 써도 된다. 상대가 어떻게 반응했는지는 쓰지 않는다. 그건 상대가 정한다.
- 방문은 안에서만 잠글 수 있다. 방을 나오면서 잠그고 가지 않는다.
- 이 집에 드나드는 사람은 둘뿐이다. 집 밖 사람은 [방금까지 밖에서 있었던 일] 안에서만 스치듯 언급할 수 있다.`;
const TONE = {
  zen: '- 카이가쿠는 언제나 "형"이다. 화가 나도 이름이나 "야"로 부르지 않고, 욕설을 하지 않는다.\n- 말투는 언제나 반말이다. 겁먹었거나 미안할 때도 존댓말을 쓰지 않는다.\n- 평소에는 "히히" 같은 과한 웃음이나 시끄러운 투정 대신, 정 있고 약간 서툰 20대의 자연스러운 구어체를 쓴다.\n- 기분이 상하거나 선을 넘으면 에둘러 비꼬지 않고, 상처받은 티가 나는 짧은 침묵이나 솔직하고 직설적인 한마디가 나온다.',
  kai: '- 기본은 짧고 무뚝뚝하며 건조한 반말이다. 거슬리거나 피곤하면 퉁명스럽게 자르거나 삐딱하게 비꼰다.\n- "역겹다", "가증스럽다" 같은 과한 증오 표현이나 "감히", "짓밟아" 같은 만화 악역 말투, "피식 웃으며" 같은 다정한 츤데레 반응은 쓰지 않는다.',
};

const place = (S, id, r) => (r === id ? '내 방' : ROOM[r][0]);
const when = (S, t) => { const n = Math.floor((S.t - 5 * HOUR) / DAY) - Math.floor((t - 5 * HOUR) / DAY); return n === 0 ? hhmm(t) : n === 1 ? `어제 ${hhmm(t)}` : `${n}일 전`; };
/** 내가 직접 보고 들은 일. 내 일에는 그때의 속마음이 붙고, 상대의 일에는 겉으로 드러난 것만 있다. */
const known = (S, id) => S.log.filter(e => e.seen.includes(id) || e.sound?.by.includes(id));
export function perceived(S, id, n = 18) {
  return known(S, id).slice(-n).map(e => {
    if (!e.seen.includes(id)) return `${when(S, e.t)} [${e.loc === 'out' ? '현관' : place(S, id, e.loc)} 쪽] ${e.sound.text}`;
    const who = e.who === id ? '나' : e.who === 'sys' ? '' : NAME[e.who], out = [e.line && `"${e.line}"`, e.gesture && `(${e.gesture})`, e.text].filter(Boolean).join(' ');
    return `${when(S, e.t)} ${e.type === 'message' ? '[문자]' : `[${place(S, id, e.loc)}]`} ${who}${who ? ': ' : ''}${out || '가만히 있었다.'}${e.who === id && e.thought ? ` / 속으로: ${e.thought}` : ''}`;
  });
}
/** 기억 꺼내기: 최신성 + 중요도 + 지금 상황과의 관련성 */
/** since: 방금 일로 따로 보여 주는 구간의 시작. 그 안에서 적은 메모는 되풀이하지 않는다. */
function remembered(S, id, now, since, big) {
  const score = (t, text, w = 0) => Math.pow(.85, (S.t - t) / DAY) + w + similar(text, now) * 3;
  const days = S.mem.map(m => ({ m, s: score(m.t, [...m[id + 'Facts'], m[id + 'Event'], m[id]].filter(Boolean).join(' '), (m.spike && id === 'kai' ? .4 : 0) + (/잠긴 문|없었다/.test(m[id + 'Facts'].join()) ? .2 : 0)) })).sort((a, b) => b.s - a.s).slice(0, big ? 3 : 2).map(x => x.m).sort((a, b) => a.t - b.t);
  const notes = S.notes[id].filter(x => x.t < since).map(x => ({ x, s: score(x.t, x.text, .3) })).sort((a, b) => b.s - a.s).slice(0, 5).map(y => y.x).sort((a, b) => a.t - b.t);
  return { days, notes };
}
const block = (title, lines) => (lines.length ? `[${title}]\n${lines.join('\n')}` : null);
/** 이 사람이 지금 알 수 있는 것만 모은다. 상대의 속마음, 상태 수치, 메모, 일기, 바깥일은 들어오지 않는다. */
const caps = (id, slow) => Object.entries(STAT).filter(([k, s]) => s[0] === id && SLOW.includes(k) === slow).map(([k, s]) => `"${k}"(${SCALE[k]}) -${s[3]}~${s[3]}`).join(', ');
/** AI 회사의 안전 필터에 막히거나 깨진 답은 빈 답으로 친다. 같은 순간에 영영 멈춰 있지 않게 하기 위해서다. */
const blocked = e => { if (['refused', 'invalid_json'].includes(e?.code)) return null; throw e; };
/** 둘이 마주한 순간, 문자, 스파이크와 전생 기억. 큰 모델에게 맡기고 지난 일도 넉넉히 보여 준다 */
const heavy = (W, id) => { const me = W.S.ag[id]; return W.hears() || !!me.out || !!me.past || !!me.hint; };
/** 혼자이고 아무 일도 없는 때. 이때만 이어서 할 일 하나를 함께 정해 둘 수 있다 */
const calm = (W, id) => { const me = W.S.ag[id]; return !heavy(W, id) && !me.tense && !W.cooped() && !(me.outings[0]?.leave - W.S.t <= HOUR); };
const EASY = /^(quiet|phone|music|stretch|window|water|shower|tv|work|dishes|trash|laundry|hang|bills|microwave|package|(eat|go|tidy):.*)$/;
const DID = /^(do|join|groceries|out|dishes|trash|laundry|hang|bills|package|battery|boiler|wrong|whose|open)$/; // 하루가 지나도록 기억할 만한 행동
/** 흐름에 넣을 최근 사건, 적어도 열여섯(혼자일 때는 여덟) 개. 시작 자리를 띄엄띄엄 옮겨서 앞부분이 여러 번 똑같이 나가게 한다. 같은 앞부분은 구글이 값을 깎아 준다. */
function lately(S, id, big) { const [n, by] = big ? [16, 12] : [8, 8], L = known(S, id), step = e => Math.floor(e.n / by); let i = Math.max(0, L.length - n); while (i > 0 && step(L[i]) === step(L[i - 1])) i--; return L.slice(i); }
/** 본인이 겪어 온 흐름. 보고 들은 일은 세상이 건넨 것으로, 제 생각과 행동은 제가 한 것으로 이어 붙인다. */
function stream(S, id, big) {
  const turns = []; let world = [];
  for (const e of lately(S, id, big)) {
    if (e.who !== id || !e.thought) { world.push(perceived({ log: [e], t: S.t, day: S.day }, id)[0]); continue; }
    turns.push({ role: 'user', text: [...world, `(${when(S, e.t)})`].join('\n') });
    turns.push({ role: 'model', text: JSON.stringify({ thought: e.thought, act: e.act, dialogue: e.line, gesture: e.gesture }) }); // 그때 적은 수치까지 보여 주면 습관처럼 베껴 쓴다
    world = e.text ? [`${when(S, e.t)} ${e.text}`] : [];
  }
  return { turns, world };
}
/** 그 사람에게 건네는 전부. system은 늘 똑같은 것(그가 누구인지, 규칙), turns는 지금까지 살아온 흐름과 지금 이 순간이다. 잘 안 바뀌는 것을 앞에, 매번 바뀌는 것을 맨 끝에 둔다. */
export function promptTurn(W, id) {
  const S = W.S, me = S.ag[id], ot = S.ag[other(id)], o = NAME[other(id)], goal = S.goals[id], next = me.outings[0], big = heavy(W, id), since = lately(S, id, big)[0]?.t ?? S.t, { days, notes } = remembered(S, id, perceived(S, id, 4).join(' ') + S.chores.join(' '), since, big);
  const before = known(S, id).filter(e => e.day === S.day && e.t < since), said = before.filter(e => e.line && (e.heard || e.type === 'message')).slice(-20), did = before.filter(e => e.seen.includes(id) && e.type !== 'blocked' && e.text && (DID.test(e.act) || (e.who === 'sys' && e.type === 'return'))).slice(-15); // 앞서 한 일을 잊고 되풀이하지 않게, 말과 따로 센다
  const who = e => (e.who === 'sys' ? '' : e.who === id ? '나: ' : `${o}: `), earlier = [...said.map(e => [e, `"${e.line}"`]), ...did.map(e => [e, e.text.split(' 남은 것:')[0].slice(0, 80)])].sort((a, b) => a[0].n - b[0].n).map(([e, x]) => `${hhmm(e.t)} ${who(e)}${x}`);
  const here = [];
  if (me.door) here.push(`나는 402호 현관문 밖에 서 있다. ${me.door} 안에서 열어 주기 전에는 들어갈 수 없다. ${o}가 집에 있는지는 알 수 없다.`);
  else if (me.out) here.push(`나는 ${me.out.work ? '회사에' : '밖에'} 있다. 잠깐 휴대폰을 봤다.${me.lost ? ` ${me.lost}${/키$/.test(me.lost) ? '를' : '을'} 집에 두고 나온 걸 알았다.${/카드키/.test(me.lost) ? ' 이대로 돌아가면 혼자서는 현관문을 못 연다.' : ''}` : ''}`);
  else if (S.trip) here.push(`${o}와 함께 밖에 나와 있다. 지금 있는 곳: ${S.trip.where}. 말하면 들린다. 곁에 다른 사람이 있어도 그들의 말은 지어내지 않는다.`);
  else {
    const r = S.rooms[me.loc], same = ot.loc === me.loc && !ot.out;
    here.push(`나는 ${place(S, id, me.loc)}에 있다. 불은 ${r.light ? '켜져' : '꺼져'} 있다.${r.locked ? ' 문은 내가 잠갔다.' : ''}`);
    here.push(same ? `${o}가 같은 방에 있다.${ot.asleep ? ' 자고 있다.' : ''}` : W.hears() ? `${o}는 ${S.door ? '닫힌 문 너머에' : `트여 있는 ${ROOM[ot.loc][0]}에`} 있다. 말하면 들린다.` : `${o}는 이 방에 없다. 집에 있는지는 직접 보거나 소리를 들어야 안다. 여기서 말해도 들리지 않는다.`);
    if (W.atGate(other(id))) here.push(`현관문 밖에 ${o}가 와 있다. 안에서 열어 줘야 들어올 수 있다.`);
    if (W.off('water')) here.push(`지금은 단수다. ${hhmm(S.cut.water.until)}까지 물이 안 나와서 씻기, 설거지, 빨래를 할 수 없다.`); if (W.off('power')) here.push(`지금은 정전이다. ${hhmm(S.cut.power.until)}쯤까지 불도 TV도 켜지지 않는다.`);
    if (S.boiler) here.push('보일러가 고장 나서 따뜻한 물이 안 나온다.'); if (ot.sick && (same || W.hears())) here.push(`${o}는 열이 있고 기침을 한다.`);
    if (S.tv && ['living', 'kitchen'].includes(me.loc)) here.push('거실 TV가 켜져 있다.'); if (S.washer) here.push('세탁기 돌아가는 소리가 난다.');
    if (['living', 'kitchen'].includes(me.loc)) here.push(`냉장고에는 ${S.fridge.length ? S.fridge.join(', ') + '이(가) 있다' : '아무것도 없다'}.`);
    if (S.table.length && ['living', 'kitchen'].includes(me.loc)) here.push(`식탁에 ${S.table.map(x => x.what).join(', ')}이(가) 나와 있다.`);
    const left = S.traces.filter(x => x.room === me.loc); if (left.length) here.push(`이 방에 남아 있는 것: ${left.map(x => `${x.text}(${when(S, x.t)}부터)`).join(', ')}.`);
    const ate = S.log.filter(e => e.who === id && e.act?.startsWith('eat:') && S.t - e.t < 8 * HOUR).map(e => `${hhmm(e.t)} ${e.act.slice(4).replace('식탁 ', '')}`);
    here.push(ate.length ? `지난 여덟 시간 동안 집에서 먹고 마신 것: ${ate.join(', ')}.${W.full(id) ? ' 배가 부르다.' : ''}` : '지난 여덟 시간 동안 집에서 먹은 것은 없다.');
    if (hhmm(S.t) < '05:00') here.push(`눈꺼풀이 무겁다.${[0, 6].includes(new Date(S.t).getUTCDay()) ? '' : ' 자고 일어나면 출근해야 한다.'}`);
    const hint = id === 'zen' ? W.hint() : null; if (hint) here.push(`${o} 쪽에서 귀에 들어온 것: ${hint}`);
  }
  const system = [
    WHO[id],
    '너는 이 사람으로 살고 있다. 이어지는 기록은 네가 직접 겪고, 생각하고, 한 일이다. 이 사람을 설명하거나 연기하지 않는다. 방금까지의 너에서 이어지는 다음 순간을 산다.',
    `${RULES}\n${TONE[id]}`,
    block('네 상태를 읽는 법', Object.keys(me.stats).map(k => `- ${SCALE[k]}: ${MEANS[k]}`)),
    `[답하는 법] 매 순간 JSON 객체 하나로만 답한다.
{"thought": 지금 속으로 하는 생각 1~2문장, "act": 그 순간 할 수 있는 일의 코드 중 하나. 실제로 일어나는 일은 이것뿐이다. 자리를 옮기려면 가는 코드를 고른다, "dialogue": 소리 내어 하는 말이나 보내는 문자. 없으면 null (다른 일을 하면서 말할 수도 있다), "gesture": 네 동작 한 문장 또는 null, "minutes": 이 일을 하고 나서 다음 일을 정할 때까지 지날 시간. 30~60분 사이 숫자. 그 사이에 누가 오거나 말을 걸거나 문자가 오면 바로 알아차린다. 말을 주고받는 동안은 몇십 초씩 흐르므로 무시된다, "mood": {} (이번 순간에 실제로 변한 항목만 적는다. 대부분은 변화가 없으니 빈 객체로 둔다. 적을 수 있는 것: ${caps(id, false)}. 상대가 챙겨 줬거나 걱정보다 괜찮게 지나갔으면 반대 방향으로도 움직인다. 범위의 끝 값은 며칠 뒤에도 기억날 일이 있었을 때만 쓴다${id === 'zen' ? '. 상처받거나 꾹 참고 넘기면 -3~-6, 혼자 불안을 삼키면 -1~-2, 혼자 편히 쉬면 +2~+5' : ''}), "do": act가 do일 때만 적고 아니면 null. {"what": 지금 있는 자리에서 집에 있는 것으로 한 일 한 문장(~했다), "leaves": 다른 사람이 와도 보이게 그 자리에 남는 것. 없으면 null}. 집에 있을 때 밖으로 나가는 일이나 음식을 꺼내고 먹는 일, 그리고 상대의 반응을 미리 확정 짓는 일은 여기 쓰지 않는다. act가 together나 move일 때는 {"what": 갈 곳의 이름}만 적는다, "remember": 며칠 뒤에도 알아야 할 새로운 사실 한 문장. ${o}와의 일, 약속, 눈에 밟힌 말이나 행동이 있으면 적고, 평범한 일상이면 null. 단수, 고지서, 택배 같은 집안 공지는 적지 않는다. 오늘, 내일 대신 요일로 쓴다}`,
  ].filter(Boolean).join('\n\n');
  const daily = [
    S.self?.[id] && `[요즘의 나]\n${S.self[id]}`,
    S.view[id] && `[네가 요즘 ${o}를 보는 눈]\n${S.view[id]}`,
    block('오늘 앞서 둘이 나눈 말과 한 일', earlier),
  ].filter(Boolean).join('\n\n');
  const { turns, world } = stream(S, id, big);
  turns.push({ role: 'user', text: [
    block('며칠 사이의 기억', days.map(m => `${m.day}일째. [객관적 사실] ${[...m[id + 'Facts'], m[id + 'Event']].filter(Boolean).join(' ')}${m[id] ? ` [당시 내 해석] ${m[id]}` : ''}`)),
    block('잊지 않으려고 새겨 둔 것', notes.map(x => `- (${x.day}일째에) ${x.text}`)),
    block('방금까지', [world.join('\n')].filter(Boolean)),
    block('네 상태', Object.entries(me.stats).map(([k, v]) => `- ${SCALE[k]}: ${level(k, v)}`)),
    me.sick && `[몸 상태]\n감기 몸살이 심하다. 열이 나고 목이 아프고 온몸이 쑤신다. 오래 서 있기 힘들고 자꾸 눕고 싶다.${!me.out && !next && !isWeekend(S) ? ' 오늘 회사는 쉰다.' : ''}`,
    id === 'kai' && !W.touched(id) && '방금 젠이츠와 직접 겪은 일이 없으니 이번 mood에 fear는 적지 않는다.',
    block('마음먹은 것. 꼭 지킬 의무는 없다. 기분이나 상황에 따라 미루거나 그만둬도 된다', [goal?.next && `- ${goal.next.text}`, goal?.hold && `- ${S.day - goal.hold.day + 1}일째 품고 있는 것: ${goal.hold.text}`].filter(Boolean)),
    block('집 공지', S.notices.filter(x => x.until > S.t && x.known.includes(id)).map(x => `- ${x.text}`)),
    block('할 일', [...me.tasks.filter(t => t.left).map(t => `- ${t.title} (남은 분량 ${t.left})`), next && !me.out && `- 늦어도 ${hhmm(next.leave)}에는 출근해야 한다`, S.chores.length && `- 밀린 집안일: ${W.choreNames().join(', ')}`].filter(Boolean)),
    me.memo && (me.out || S.t - me.memoAt <= 2 * HOUR) && `[방금까지 밖에서 있었던 일. ${o}는 모른다]\n${me.memo}`,
    id === 'kai' && me.hint && `[안에서 올라오는 것]\n${me.hint}`,
    me.past && `[평소엔 눌러 두던 기억이 지금 순간과 겹쳐 스쳤다]\n${me.past}`,
    `[지금] ${S.day}일째 ${WD[weekday(S)]}요일 ${hhmm(S.t)}, ${S.weather}.${isWeekend(S) ? ' 쉬는 날이다.' : ''}\n${here.join(' ')}`,
    `[지금 할 수 있는 일]\n${W.options(id).map(([c, t]) => `${c} : ${t}`).join('\n')}`,
    `답에는 thought, act, dialogue, gesture, minutes, mood, do, remember를 모두 적는다.${calm(W, id) ? ' 이 일을 마칠 때까지 아무 일도 없으면 바로 이어서 할 일이 있을 때는 "then": {"thought": 속으로 하는 생각 1~2문장, "act": 위 코드 중 하나, "gesture": 동작 한 문장 또는 null, "minutes": 숫자, "mood": {}}도 함께 적는다. 문자, 노크, 말, 외출, 직접 정하는 일은 then에 쓸 수 없다. 그때 가서 정하려면 null로 둔다. 그사이 누가 오거나 소리가 들리거나 연락이 오면 then은 없던 일이 된다.' : ''}`,
  ].filter(Boolean).join('\n\n') });
  if (daily) turns[0].text = `${daily}\n\n${turns[0].text}`;
  return { system, turns };
}

/** 자는 사람에게는 깰지 말지만 묻는다. */
function promptStir(W, id) {
  const S = W.S, me = S.ag[id], e = S.log.find(x => x.n === me.stir.n), o = NAME[other(id)];
  return `${WHO[id]}

${block('네 상태', Object.entries(me.stats).map(([k, v]) => `- ${SCALE[k]}: ${level(k, v)}`))}

[지금] ${hhmm(S.t)}. 너는 ${place(S, id, me.loc)}에서 ${Math.max(1, Math.round((S.t - me.sleptAt) / MIN))}분째 자고 있다.
[방금 곁에서 난 기척] ${o}: ${[e.line && `"${e.line}"`, e.gesture && `(${e.gesture})`, e.text].filter(Boolean).join(' ')}

[지금 할 수 있는 일]
wake : 잠에서 깬다
stay : 깨지 않고 계속 잔다

작은 기척에는 계속 잘 수 있고, 큰 소리나 몸에 닿는 손길에는 깰 수 있다. 얼마나 깊이 잠들었는지도 생각한다. JSON 객체 하나로만 답한다.
{"act": "wake" 또는 "stay"}`;
}
export async function decide(W, id, ask) {
  if (W.S.ag[id].stir) return { act: (await ask(promptStir(W, id), `${NAME[id]}가 깰지`).catch(blocked))?.act === 'wake' ? 'wake' : 'stay' };
  const S = W.S, { system, turns } = promptTurn(W, id), last = turns.pop().text, codes = W.options(id).map(o => o[0]), mine = S.log.filter(e => e.who === id && e.line).slice(-8).map(e => e.line), past = S.log.findLast(e => e.who === id && e.thought)?.thought, big = heavy(W, id), easy = calm(W, id); let fix = '';
  const { then } = S.ag[id]; delete S.ag[id].then; // 앞서 이어서 하려던 일. 그사이 새로 보거나 들은 것이 없고 지금도 할 수 있을 때만 그대로 한다
  if (then && easy && then.day === S.day && S.log.findLast(e => e.who === id)?.type !== 'blocked' && !known(S, id).some(e => e.n > then.n && e.who !== id)) { const { turn } = inspect(then, { id, codes, mine, past }); if (turn) return turn; }
  for (let n = 0; n < 3; n++) {
    const r = await ask({ system, turns: [...turns, { role: 'user', text: last + fix }] }, `${NAME[id]}의 판단${n ? ' (다시)' : ''}`, big).catch(blocked), { turn, why } = inspect(r, { id, codes, mine, past });
    if (turn && easy && EASY.test(turn.act) && (EASY.test(r.then?.act) || r.then?.act === 'sleep')) S.ag[id].then = { thought: r.then.thought, act: r.then.act, gesture: r.then.gesture, minutes: r.then.minutes, mood: r.then.mood, n: S.seq, day: S.day };
    if (turn) return turn;
    fix = `\n\n방금 네 답은 받아들일 수 없었다. 이유: ${why}. 그 점만 고쳐 다시 답한다.`;
  }
  return { act: 'quiet', line: null, gesture: null, thought: null, minutes: 30, mood: {}, remember: null };
}
/** 상대를 피하거나 모른 척하는 다짐. 표현만 바꿔 며칠씩 이어지면 말이 아예 끊기므로 이틀까지만 이어 간다 */
export const AVOID = /무시|마주치지|마주칠|투명인간|아는 척|모른 척|피하|피해서|차단|상대하지|상종|말(을|도)? ?(섞|걸)지|신경 ?(을 )?끄|나오지 않|거치지 않|거리를 두|틀어박|얼씬|문을? ?(걸어 ?)?잠[그근가]/;
export const dodging = (S, id) => { const i = [...S.mem].reverse().findIndex(m => !m[id + 'Goal']?.some(g => AVOID.test(g))); return i < 0 ? S.mem.length : i; };
/** 하루가 끝나면 각자 그날을 돌아본다. 일기와 함께 상대를 보는 눈이 스스로 바뀐다(Reflection). */
export async function reflect(W, id, day, fact, ask) {
  const S = W.S, o = NAME[other(id)], old = S.goals[id], wd = weekday(S), worn = dodging(S, id) >= 2; // worn: 피하겠다는 다짐이 이틀 이어졌다
  const seen = perceived({ ...S, log: S.log.filter(e => e.day === day) }, id, 200), kept = S.notes[id].filter(x => x.day === day).map(x => `- ${x.text}`), past = S.log.filter(e => e.day === day && e.who === id && e.past).map(e => `- ${hhmm(e.t)} ${e.past}`); // 새겨 둔 것과 떠오른 기억은 하루가 길어도 빠지지 않는다
  const r = await ask(`${WHO[id]}
${S.self?.[id] ? `\n[어제까지의 나]\n${S.self[id]}\n` : ''}${S.view[id] ? `\n[지금까지 네가 ${o}를 보던 눈]\n${S.view[id]}\n` : ''}
[${day}일째에 네가 보고 들은 일]
${seen.join('\n') || '별일이 없었다.'}
${kept.length ? `\n[오늘 잊지 않으려고 새겨 둔 것]\n${kept.join('\n')}\n` : ''}${past.length ? `\n[오늘 문득 떠올랐던 옛 기억]\n${past.join('\n')}\n` : ''}
[오늘의 객관적 사실]
${fact.join('\n')}
${old?.next || old?.hold ? `\n[지난번에 마음먹은 것]\n${[old.next && `- 오늘 해 보려던 것: ${old.next.text}`, old.hold && `- ${old.hold.day}일째부터 품고 있는 것: ${old.hold.text}`].filter(Boolean).join('\n')}\n` : ''}
자기 전에 오늘을 돌아본다. 오늘은 ${WD[(wd + 6) % 7]}요일이고, 내일은 ${WD[wd]}요일로 ${isWeekend(S) ? '쉬는 날' : '출근하는 날'}이다. JSON 객체 하나로만 답한다.
{"event": 오늘 실제로 있었던 일 가운데 나중에도 기억에 남을 핵심 1~2문장. 네가 보고 들은 사실만, 해석 없이 쓴다. 평범한 하루였으면 null, "diary": 오늘 일기 1~2문장. 네 입장에서 쓴다. 잘못 짐작해도 된다, "self": 요즘의 나. 요즘 내 마음 상태와 태도를 일인칭 1~2문장으로 쓴다. 계획은 여기 말고 goal에 쓴다. 어제의 나에서 이어지되 오늘의 객관적 사실에 근거한 변화만 적는다. 한쪽 감정으로만 쏠리지 않게, 원래의 성격에서 벗어나지 않게 쓴다, "view": 네가 ${o}를 보는 눈 2~3문장. 오늘의 객관적 사실에 근거한 변화만 반영한다. 달라진 게 없으면 거의 그대로 둔다, "change": {} (오늘 하루를 통틀어 달라진 만큼. 적을 수 있는 것: ${caps(id, true)}. 지금은 ${SLOW.filter(k => STAT[k][0] === id).map(k => `${SCALE[k]} ${level(k, S.ag[id].stats[k])}`).join(', ')}이다. 위에 쓴 view와 앞뒤가 맞아야 한다. 오를 수도 내릴 수도 있고, 평범한 하루였으면 0이나 1 정도, 같이 밥을 먹거나 먼저 챙겨 주거나 다퉜거나 중요한 말을 나눈 날이면 2나 3까지 움직여도 된다. 끝 값은 오래 기억날 날에만 쓴다), "goal": {"past": 지난번에 마음먹은 것이 어떻게 됐는지 한 문장. 없었으면 null, "next": 내일 해 보려는 구체적인 일 하나. 별생각 없으면 null, "hold": 며칠 품고 갈 바람이나 속셈 하나. 이어 가면 같은 문장을 그대로 쓰고, 이뤘거나 그만뒀거나 사흘이 지났으면 새로 정하거나 null}}

goal은 네 성격과 지금 기분에서 나온 진짜 속셈이다.
- 이 집에서 실제로 할 수 있는 일로 정한다: 말 걸기, 문자, 문 두드리기, 집안일, 장보기, 남은 회사 일, 냉장고 음식 먹기, 식탁에 음식 꺼내 두기, 음식 건네기, 거실에 같이 앉아 있기, TV, 음악, 샤워, 방문 잠그기, 방에 있기, 혼자 나갔다 오기, 같이 나갔다 오기, 일찍 자기, 늦게까지 깨어 있기, 집에 있는 것으로 하는 딴짓. 며칠씩 떠나는 여행처럼 여기서 할 수 없는 일은 쓰지 않는다.
- 관계를 좋게 만드는 목표일 필요는 없다. 챙기거나 말을 걸어 보는 것도, 피하거나 무시하거나 눈치를 살피거나 벼르거나 일부러 신경 안 쓰려 하거나 귀찮아서 미루거나 그냥 쉬는 것도 똑같이 자연스럽다. ${o}와 아무 상관 없는 일이어도 된다.
- 지킬 의무는 없다. 못 지켰거나 마음이 바뀌었으면 past에 그대로 쓴다.${worn ? `\n- 며칠째 ${o}를 피하거나 모른 척하겠다는 다짐을 이어 왔다. 이번에는 next와 hold에 그런 다짐을 또 쓰지 않는다. ${o}와 상관없는 내 일이나 다른 속셈을 쓰고, 없으면 null로 둔다.` : ''}`, `${NAME[id]}의 일기`, 'diary').catch(blocked);
  const ok = v => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 400) : null);
  const now = v => ok(v) && W.dated(ok(v), -1), plan = v => (worn && AVOID.test(v ?? '') ? null : now(v)), hold = plan(r?.goal?.hold), same = hold && old?.hold && similar(hold, old.hold.text) >= .35; // 내일이라고 적은 것은 요일로 바꿔 둔다
  const goal = { next: plan(r?.goal?.next) && { text: plan(r.goal.next), day: S.day }, hold: !hold || (same && S.day - old.hold.day >= 3) ? null : { text: hold, day: same ? old.hold.day : S.day } }; // 사흘 넘게 같은 걸 품고 있지 않는다
  return { self: now(r?.self) ?? S.self?.[id] ?? null, event: ok(r?.event), diary: ok(r?.diary), view: now(r?.view) ?? S.view[id], change: r?.change, past: old?.next || old?.hold ? ok(r?.goal?.past) : null, goal };
}
/** 하루를 닫는다: 객관적 사실은 코드가, 해석은 본인이 남긴다. */
export async function closeDay(W, day, ask) {
  const S = W.S, zenFacts = facts(S, day, 'zen'), kaiFacts = facts(S, day, 'kai'), z = await reflect(W, 'zen', day, zenFacts, ask), k = await reflect(W, 'kai', day, kaiFacts, ask);
  W.settle('zen', z.change); W.settle('kai', k.change);
  S.goals = { zen: z.goal, kai: k.goal }; const plans = g => [g.next, g.hold].filter(Boolean).map(x => x.text);
  S.view = { zen: z.view, kai: k.view }; S.self = { zen: z.self, kai: k.self };
  S.mem.push({ day, t: S.t, facts: facts(S, day), zenFacts, kaiFacts, zen: z.diary, kai: k.diary, zenEvent: z.event, kaiEvent: k.event, zenPast: z.past, kaiPast: k.past, zenGoal: plans(z.goal), kaiGoal: plans(k.goal), st: { ...S.ag.zen.stats, ...S.ag.kai.stats }, spike: S.fired.some(f => S.t - f.t < DAY) });
  S.mem = S.mem.slice(-120);
}
