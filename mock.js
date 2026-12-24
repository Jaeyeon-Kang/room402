// 시험용 가짜 AI. LLM_PROVIDER=mock으로 돌리면 진짜 한도를 쓰지 않고 구조만 확인할 수 있다.
//   LLM_PROVIDER=mock LLM_API_KEY=x LIVE_DIR=/tmp/try node live/run.mjs
export const models = async () => ['mock-big', 'mock-lite'];
export const light = m => m === 'mock-lite';
const pick = a => a[Math.floor(Math.random() * a.length)];
export async function ask({ list }, prompt, { onLog } = {}) {
  const last = prompt.turns ? prompt.turns.at(-1).text : prompt; onLog?.({ t: Date.now(), model: list[0], ms: 0, ok: 1 });
  if (last.includes('"diary"')) return { self: '(시험)', event: null, diary: '(시험)', view: '(시험)', change: {} };
  const act = pick([...last.split('[지금 할 수 있는 일]').at(-1).matchAll(/^(\S+) : /gm)].map(m => m[1])), line = ['say', 'text'].includes(act) || Math.random() < .1;
  return { thought: `(시험) ${Math.random()}`, act, dialogue: line ? `(시험) ${Math.random()}` : null, gesture: null, minutes: 45, mood: {}, do: { what: `(시험) ${Math.random()} 했다`, leaves: Math.random() < .5 ? `(시험) ${Math.random()}` : null }, remember: null };
}
