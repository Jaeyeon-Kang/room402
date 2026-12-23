// 출력 가드레일: AI의 답을 세계에 반영하기 전에 로컬에서 검사한다. 걸리면 이유를 알려 주고 본인에게 다시 정하게 한다.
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
/** 통과하면 { turn }, 걸리면 { why }. 무엇을 하기로 했는지는 바꾸지 않는다. 15자 이하의 짧은 말은 반복 검사를 하지 않는다. */
export function inspect(raw, codes, mine = [], last = '') {
  if (!raw || typeof raw !== 'object') return { why: 'JSON 객체가 아니다' };
  const t = {
    act: text(raw.act, 30), line: text(raw.dialogue, 300), gesture: text(raw.gesture, 120)?.replace(/^\((.*)\)$/, '$1') || null, thought: text(raw.thought, 300), tag: text(raw.tag, 12), remember: text(raw.remember, 160),
    minutes: Number(raw.minutes), mood: raw.mood && typeof raw.mood === 'object' ? raw.mood : {},
  };
  if (!codes.includes(t.act)) return { why: `act "${t.act}"는 지금 할 수 있는 일의 코드가 아니다` };
  if (!t.thought) return { why: 'thought가 비어 있다' };
  if (['say', 'text'].includes(t.act) && !t.line) return { why: '말하거나 문자를 보내려면 dialogue가 있어야 한다. 말하지 않으려면 quiet를 고른다' };
  const bad = ['line', 'gesture', 'thought', 'remember'].find(k => t[k] && banned(t[k])); if (bad) return { why: '과장된 신체 묘사나 위협 표현이 들어 있다. 건조하게 쓴다' };
  if (t.line && /\*[^*]+\*|\([^)]*\)|（[^）]*）/.test(t.line)) return { why: 'dialogue에 괄호나 별표 지문이 들어 있다. 동작은 gesture에 쓴다' };
  if (t.gesture && PUPPET.test(t.gesture)) return { why: 'gesture에 상대의 몸이나 반응을 썼다. 자기 동작만 쓴다' };
  if (t.line && t.line.length > 15 && mine.some(p => similar(p, t.line) >= .7)) return { why: '방금 한 말을 거의 그대로 되풀이했다' };
  if (last && similar(last, t.thought) >= .6) return { why: `thought가 바로 전 생각("${last}")과 거의 같다. 그 뒤로 시간이 흘렀다. 지금 떠오르는 생각을 쓴다` };
  return { turn: t };
}
