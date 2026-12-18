// 화면 검사용: 실제 PracticeAsk · 계산기 컴포넌트를 플러그인 하나와 함께 띄우고, 서버(/api)는 흉내 낸다.
import { render } from 'preact';
import { PracticeAsk } from '../../../apps/web/src/components/PracticeAsk.tsx';
import { CalcFab, CalcWindow } from '../../../apps/web/src/components/PracticeCalc.tsx';
import { CnToolbox, CnToolsFab } from '../../../apps/web/src/components/cn-tools/Toolbox.tsx';
import { cnTopicOf } from '../../../apps/web/src/components/cn-tools/api.ts';
import { toasts } from '../../../apps/web/src/state.ts';

const q = new URLSearchParams(location.search), subject = q.get('subject') || '운영체제';
const sent: unknown[] = [];
(window as any).__sent = sent;
let n = 0;
const json = (x: unknown) => new Response(JSON.stringify(x), { status: 200, headers: { 'Content-Type': 'application/json' } });
const realFetch = window.fetch.bind(window);
window.fetch = (async (u: RequestInfo, init?: RequestInit) => {
  const url = String(u);
  if (url.startsWith('/api/ask/status')) return json({ state: 'on', available: true, until: null, canOwn: true });
  if (url.startsWith('/api/ask/practice')) {
    const b = JSON.parse(String(init?.body)); sent.push(b);
    return json({ id: ++n, itemId: 'practice:x', kind: b.kind, question: b.kind, status: 'pending', answer: null, error: null, ahead: 0, waiting: false, createdAt: Date.now(), reported: false });
  }
  if (url.startsWith('/api/ask/jobs/')) {
    return json({ id: +url.split('/').pop()!, itemId: 'practice:x', kind: 'p_wrong', question: '왜 틀렸어?', status: 'done', answer: '연속 섹터 칸에 회전 지연 자리에 1회전 시간을 넣으신 것 같아요. 평균 회전 지연은 반 바퀴라서 절반으로 계산해요.', error: null, ahead: 0, waiting: false, createdAt: Date.now(), reported: false });
  }
  return realFetch(u, init);
}) as typeof fetch;

const mod = (window as any).__mods[0];
document.getElementById('t')!.textContent = mod.title;
const root = { current: document.getElementById('root') };
(window as any).currentPractice = mod;
mod.mount(root.current);
// 실제 Practice.tsx 처럼 Enter · 단축키(O/X · 숫자)를 플러그인에 넘긴다 (lib/keys.ts 의 기본 키)
const ACT: Record<string, string> = { KeyO: 'o', ArrowLeft: 'o', KeyX: 'x', ArrowRight: 'x', Digit1: 'c1', Digit2: 'c2', Digit3: 'c3', Digit4: 'c4' };
if (mod.onEnter || mod.onKey) document.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement).tagName;
  if (e.key === 'Enter') { if (mod.onEnter && !e.defaultPrevented && !e.isComposing && !['INPUT', 'TEXTAREA', 'BUTTON', 'SELECT', 'A'].includes(tag)) mod.onEnter(e); return; }
  if (e.defaultPrevented || e.repeat || e.isComposing || e.ctrlKey || e.altKey || e.metaKey || ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
  const act = ACT[e.code]; if (act && mod.onKey) mod.onKey(act, e);
});
const os = subject === '운영체제', cn = subject === '컴퓨터네트워크';
function App() {
  return <>
    {os && <CalcWindow root={root} />}
    {cn && <CnToolbox root={root} topic={cnTopicOf(mod.id)} />}
    <PracticeAsk root={root} meta={{ practice: mod.id, subject, title: mod.title }} fabTop={os ? <CalcFab /> : cn ? <CnToolsFab /> : null} />
    <div class="toasts">{toasts.value.map((t) => <div key={t.id} class={'toast ' + t.tone}>{t.text}</div>)}</div>
  </>;
}
render(<App />, document.getElementById('app')!);
