// 출력 가드레일: AI의 답을 세계에 반영하기 전에 로컬에서 검사한다. 걸리면 이유를 알려 주고 본인에게 다시 정하게 한다.
// 되풀이되는 상투구만 막는다. 욕설이나 거친 말은 막지 않고, 남발할 때만 되돌린다.
const BAN = [
  /심장.*소리/, /숨소리/, /맥박/, /체온(?!계)/, /온기/, /바들바들/, /눈알/, /피\s*맛/, /손모가지/, /더러운\s*입/, /물어뜯/, /오만방자/, /사사키/,
  // 신체나 위협과 바로 붙을 때만 막는다. "귀찮으니까 봉투는 찢어서 버려", "컵라면에 끓는 물 부어 놨어"는 통과한다.
  /끓는\s*물.{0,6}(끼얹|처붓|뒤집어)/, /(얼굴|머리|몸|손|너|네|형)(에|한테|에게).{0,8}끓는\s*물/,
  /(눈|눈깔|이빨|손톱|발톱|혀|머리채|머리카락)(을|를|도)?\s*(다|확|죄다)?\s*뽑아/,
  /(^|[\s"'])(입술|입|귀|귀짝|목|살|주둥이|혀)(을|를|도)?\s*(확|다|좍|쫙)?\s*찢/,
];
const CURSE = [/역겹|역겨/, /건방/, /대가리/, /[시씨]발|씨바/, /지랄/, /병신/, /새끼/, /미친/, /꺼져/, /닥쳐/];
// 상대의 반응은 상대가 정한다. 상대가 주어일 때만 막고, "형의 얼굴을 보고 멈칫했다"나 "형이 다가오자 멈칫한다" 같은 자기 동작은 통과한다.
const PUPPET = /(형|카이가쿠|젠이츠|상대)(?:(?:이|가|은|는)|의\s*\S{1,4}(?:이|가|은|는))\s(?:(?!내가|나는|나도|내\s|[자니며면]\s|고\s|서\s)[^.]){0,16}(움찔|멈칫|흠칫|얼어붙|떨린|떨리|당황|밀려나|끌려오|울음)/;
export const banned = s => BAN.some(p => p.test(s));
const grams = s => { const t = s.replace(/[\s.,?!~…]/g, ''); return new Set(Array.from({ length: Math.max(0, t.length - 1) }, (_, i) => t.slice(i, i + 2))); };
export function similar(a, b) { const x = grams(a), y = grams(b); if (!x.size || !y.size) return 0; let n = 0; for (const g of x) if (y.has(g)) n++; return n / (x.size + y.size - n); }
const text = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
/** 통과하면 { turn }, 걸리면 { why }. 무엇을 하기로 했는지는 바꾸지 않는다. 15자 이하의 짧은 말은 반복 검사를 하지 않는다. */
const HARSH = {
  zen: [/카이가쿠|^야[\s,.!?]/, '너는 그를 이름이나 "야"로 부르지 않는다. 언제나 "형"이다', /[시씨]발|씨바|지랄|뒈|좆|병신|새끼|썩어문드러/, '너는 화가 나도 욕설을 하지 않는다. 서툰 투정이나 말끝을 흐리는 말로 한다',
    /(?:(?<![필중])요|죠|[습입합됩갑옵줍]니다)(?=\s*(?:[.,?!~…]|$))/, '너는 형에게 언제나 반말을 쓴다. 존댓말을 반말로 바꾼다'],
  kai: [/감히|짓밟/, '만화 악역 같은 말투다. 건조하게 한다', /미친년|썅년|저년|년아/, '상대는 남자다. 그 욕은 맞지 않는다'],
};
export function inspect(raw, { id, codes, mine = [], past = '' }) {
  if (!raw || typeof raw !== 'object') return { why: 'JSON 객체가 아니다' };
  const t = {
    act: text(raw.act, 30), line: text(raw.dialogue, 300), gesture: text(raw.gesture, 120)?.replace(/^\((.*)\)$/, '$1') || null, thought: text(raw.thought, 300), remember: text(raw.remember, 160),
    minutes: Number(raw.minutes), mood: raw.mood && typeof raw.mood === 'object' ? raw.mood : {},
  };
  if (!codes.includes(t.act)) return { why: `act "${t.act}"는 지금 할 수 있는 일의 코드가 아니다` };
  if (!t.thought) return { why: 'thought가 비어 있다' };
  if (['say', 'text'].includes(t.act) && !t.line) return { why: '말하거나 문자를 보내려면 dialogue가 있어야 한다. 말하지 않으려면 quiet를 고른다' };
  const bad = ['line', 'gesture', 'thought', 'remember'].find(k => t[k] && banned(t[k])); if (bad) return { why: '상투적인 신체 묘사나 과장된 위협이 들어 있다. 다르게 쓴다' };
  if (t.line && /\*[^*]+\*|\([^)]*\)|（[^）]*）/.test(t.line)) return { why: 'dialogue에 괄호나 별표 지문이 들어 있다. 동작은 gesture에 쓴다' };
  if (t.gesture && PUPPET.test(t.gesture)) return { why: 'gesture에 상대의 반응을 썼다. 네가 하려는 동작까지만 쓴다' };
  if (t.line && t.line.length > 15 && mine.slice(-3).some(p => similar(p, t.line) >= .7)) return { why: '방금 한 말을 거의 그대로 되풀이했다' };
  if (t.line && CURSE.some(w => w.test(t.line) && mine.filter(p => w.test(p)).length >= 2)) return { why: '요즘 같은 욕을 너무 자주 썼다. 다른 말로 한다' };
  if (t.line) for (let i = 0; i < HARSH[id]?.length; i += 2) if (HARSH[id][i].test(t.line)) return { why: HARSH[id][i + 1] };
  if (past.length > 15 && similar(past, t.thought) >= .7) return { why: 'thought가 바로 전 생각과 거의 같다. 그 뒤로 시간이 흘렀다. 지금 떠오르는 생각을 쓴다' };
  return { turn: t };
}
