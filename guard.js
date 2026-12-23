// 출력 가드레일: AI가 쓴 문장을 화면에 올리기 전에 로컬에서 거른다.
const BAN = [
  /심장.*소리/, /숨소리/, /맥박/, /역겹/, /물어뜯/, /피\s*맛/, /더러운\s*입/, /손모가지/, /온기/, /바들바들/, /눈알/, /대가리/, /건방진/, /오만방자/, /꼴려/, /사사키/,
  // 신체나 위협과 바로 붙을 때만 막는다. "귀찮으니까 봉투는 찢어서 버려", "컵라면에 끓는 물 부어 놨어"는 통과한다.
  /끓는\s*물.{0,6}(끼얹|처붓|뒤집어)/, /(얼굴|머리|몸|손|너|네|형)(에|한테|에게).{0,8}끓는\s*물/,
  /(눈|눈깔|이빨|손톱|발톱|혀|머리채|머리카락)(을|를|도)?\s*(다|확|죄다)?\s*뽑아/,
  /(^|[\s"'])(입술|입|귀|귀짝|목|살|주둥이|혀)(을|를|도)?\s*(확|다|좍|쫙)?\s*찢/,
];
const PUPPET = /(형|카이가쿠|젠이츠|너|상대)(의|를|을|가|이)?\s*[^.]{0,14}(붙잡|끌어당|끌어안|껴안|밀쳐|잡아당|쓰다듬|움찔하|떨린다|울음을)/;
export const banned = s => BAN.some(p => p.test(s));
const grams = s => { const t = s.replace(/[\s.,?!~…]/g, ''); return new Set(Array.from({ length: Math.max(0, t.length - 1) }, (_, i) => t.slice(i, i + 2))); };
export function similar(a, b) { const x = grams(a), y = grams(b); if (!x.size || !y.size) return 0; let n = 0; for (const g of x) if (y.has(g)) n++; return n / (x.size + y.size - n); }
const text = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
/** 통과하면 정리된 항목, 걸리면 null. 대사가 짧으면(15자 이하) 반복 검사는 하지 않는다. */
export function clean(raw, past = []) {
  if (!raw || typeof raw !== 'object') return null;
  const e = { do: ['speak', 'ignore', 'leave'].includes(raw.do) ? raw.do : 'speak', act: text(raw.act, 20), when: text(raw.when, 12), line: text(raw.line, 160), thought: text(raw.thought, 200), gesture: text(raw.gesture, 80), tag: text(raw.tag, 12), mood: raw.mood && typeof raw.mood === 'object' ? raw.mood : {}, ai: true };
  const all = [e.line, e.thought, e.gesture, e.tag].filter(Boolean);
  if (all.some(banned) || !e.thought) return null;
  if (e.line && /\*[^*]+\*|\([^)]*\)|（[^）]*）/.test(e.line)) return null;
  if (e.gesture && PUPPET.test(e.gesture)) return null;
  if (e.line && e.line.length > 15 && past.some(p => similar(p, e.line) >= .7)) return null;
  if (e.do === 'ignore') e.line = null;
  return e;
}
export const silence = { do: 'ignore', line: null, thought: null, gesture: null, tag: null, mood: {} };
