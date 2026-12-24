// 출력 가드레일: 엔진이 깨지지 않게 최소한의 형식·반복·호칭만 검사한다.
export const banned = () => false;

const grams = s => {
  const t = s.replace(/[\s.,?!~…]/g, '');
  return new Set(Array.from({ length: Math.max(0, t.length - 1) }, (_, i) => t.slice(i, i + 2)));
};
export function similar(a, b) {
  const x = grams(a), y = grams(b);
  if (!x.size || !y.size) return 0;
  let n = 0;
  for (const g of x) if (y.has(g)) n++;
  return n / (x.size + y.size - n);
}

const text = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

// 젠이츠 호칭·반말 최소 유지 (이것도 답답하면 이 객체 통째로 비워도 됨)
const ZEN_VOICE = [
  [/카이가쿠|^야[\s,.!?]/, '너는 그를 이름이나 "야"로 부르지 않는다. 언제나 "형"이다'],
  [/(?:(?<![필중완음재동])요|죠|[습입합됩갑옵줍]니다)(?=\s*(?:[.,?!~…]|$))/, '너는 형에게 언제나 반말을 쓴다. 존댓말을 반말로 바꾼다'],
];

// 상대의 반응을 내 동작 칸에 미리 확정 짓는 것(갓모딩)만 방지
const PUPPET = /(형|카이가쿠|젠이츠|상대)(?:(?:이|가|은|는)|의\s*\S{1,4}(?:이|가|은|는))\s(?:(?!내가|나는|나도|내\s|[자니며면]\s|고\s|서\s)[^.]){0,16}(움찔|멈칫|흠칫|얼어붙|떨린|떨리|당황|밀려나|끌려오|울음)/;

export function inspect(raw, { id, codes, mine = [], past = '' }) {
  if (!raw || typeof raw !== 'object') return { why: 'JSON 객체가 아니다' };

  const t = {
    act: text(raw.act, 30),
    line: text(raw.dialogue, 300),
    gesture: text(raw.gesture, 120)?.replace(/^\((.*)\)$/, '$1') || null,
    thought: text(raw.thought, 300),
    remember: text(raw.remember, 160),
    minutes: Number(raw.minutes),
    mood: raw.mood && typeof raw.mood === 'object' ? raw.mood : {},
  };

  // 1. 엔진 무결성 (이거 없으면 코드가 꼬임)
  if (!codes.includes(t.act)) return { why: `act "${t.act}"는 지금 할 수 있는 일의 코드가 아니다` };
  if (!t.thought) return { why: 'thought가 비어 있다' };
  if (['say', 'text'].includes(t.act) && !t.line) return { why: '말하거나 문자를 보내려면 dialogue가 있어야 한다. 말하지 않으려면 quiet를 고른다' };
  if (['do', 'together', 'move'].includes(t.act)) {
    const f = typeof raw.do === 'string' ? { what: raw.do } : raw.do ?? {};
    t.free = { what: text(f.what, 100), leaves: text(f.leaves, 60)?.replace(/[.\s]*$/, '') || null };
    if (!t.free.what) return { why: `${t.act}를 골랐으면 do의 what에 ${t.act === 'do' ? '무엇을 했는지' : '갈 곳을'} 써야 한다` };
  }

  // 2. 형식·갓모딩
  if (t.line && /\*[^*]+\*|\([^)]*\)|（[^）]*）/.test(t.line)) return { why: 'dialogue에 괄호나 별표 지문이 들어 있다. 동작은 gesture에 쓴다' };
  if (t.gesture && PUPPET.test(t.gesture)) return { why: 'gesture에 상대의 반응을 썼다. 네가 하려는 동작까지만 쓴다' };

  // 3. 무한 반복 방지
  if (t.line && t.line.length > 15 && mine.slice(-3).some(p => similar(p, t.line) >= .7)) return { why: '방금 한 말을 거의 그대로 되풀이했다' };
  if (past.length > 15 && similar(past, t.thought) >= .7) return { why: 'thought가 바로 전 생각과 거의 같다. 지금 떠오르는 생각을 쓴다' };

  // 4. 젠이츠 호칭/반말
  if (id === 'zen' && t.line) {
    for (const [re, why] of ZEN_VOICE) if (re.test(t.line)) return { why };
  }

  return { turn: t };
}
