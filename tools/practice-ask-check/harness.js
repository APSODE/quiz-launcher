// 연습 화면 글 모으기 검사: 플러그인 하나를 띄워 모드(탭)마다 채점 전 → 채점 → 다음 문제 순서로 화면 글을 모은다.
// run.py 가 headless 브라우저(--dump-dom)로 열고 #out 의 JSON 을 읽는다.
(async () => {
  const P = new URLSearchParams(location.search).get('p');
  const out = { plugin: P, modules: [], errors: [] };
  window.addEventListener('error', (e) => out.errors.push(String(e.message)));
  // 확인 창(confirm)이 뜨면 헤드리스 브라우저가 멈춘다: 모두 '예'
  window.confirm = () => true; window.alert = () => {}; window.prompt = () => null;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // ── runtime.ts 와 같은 전역 ──
  const MODS = [];
  let pdata = [];
  try { pdata = await (await fetch('/__pdata.json')).json(); } catch (e) { out.errors.push('pdata ' + e); }
  const cache = {};
  const ev = (rec) => cache[rec.filename] || (cache[rec.filename] = (() => { try { return Function(rec.code + '\n;return { ITEMS: typeof ITEMS === "undefined" ? [] : ITEMS, CATS: typeof CATS === "undefined" ? [] : CATS };')(); } catch (e) { return { ITEMS: [], CATS: [] }; } })());
  const files = (id) => pdata.filter((p) => p.practice === id);
  Object.assign(window, {
    registerPractice: (m) => MODS.push(m),
    escHtml: (s) => s == null ? '' : String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    prRand: (a, b) => Math.floor(Math.random() * (b - a + 1)) + a,
    prInt: (id) => { const el = document.getElementById(id); const v = el ? el.value.trim() : ''; return /^-?\d+$/.test(v) ? parseInt(v, 10) : null; },
    prNum: (id) => { const el = document.getElementById(id); const v = el ? el.value.trim() : ''; return v === '' || isNaN(Number(v)) ? null : Number(v); },
    prMark: (id, ok) => { const el = document.getElementById(id); if (el) { el.classList.remove('ok', 'ng'); el.classList.add(ok ? 'ok' : 'ng'); } },
    prClearMarks: (r) => r.querySelectorAll('.ok,.ng').forEach((e) => e.classList.remove('ok', 'ng')),
    prVec: (v) => '(' + v.join(', ') + ')', prFact: (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; },
    SCHED_COLORS: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'],
    practiceItems: (id) => files(id).flatMap((p) => ev(p).ITEMS),
    practiceCats: (id, items) => { const c = []; files(id).forEach((p) => ev(p).CATS.forEach((x) => { if (x && !c.some((y) => y.id === x.id)) c.push(x); })); (items || []).forEach((it) => { if (it && it.cat != null && !c.some((x) => x.id === it.cat)) c.push({ id: it.cat, name: String(it.cat) }); }); return c; },
    practiceEmpty: () => '<div class="pr-card">문항 데이터가 없습니다</div>',
    currentPractice: null, currentSubject: null,
  });
  // 앞 번호 플러그인의 전역을 쓰는 플러그인이 있어(실행기는 모두 이름순으로 실행) 같은 폴더의 앞 파일을 먼저 실행한다
  const load = (src) => new Promise((res) => { const s = document.createElement('script'); s.src = '/' + src; s.onload = res; s.onerror = () => { out.errors.push('load ' + src); res(); }; document.head.appendChild(s); });
  const deps = JSON.parse(new URLSearchParams(location.search).get('deps') || '[]');
  for (const d of deps) await load(d);
  MODS.length = 0;
  await load(P);
  const root = document.getElementById('root');
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const btns = () => [...root.querySelectorAll('button')].filter(vis).filter((b) => !b.disabled);
  const find = (re) => btns().find((b) => re.test(b.textContent.trim().replace(/^[^\p{L}\p{N}]+/u, '')));
  const snap = (label) => { const s = PC.collectPractice(root); return { label, graded: s.graded, len: s.text.length, text: s.text, sig: s.sig }; };
  async function attempt() {
    // 빈 입력 칸에 값 넣기 · 선택 칸 고르기 · 보기 하나 고르기
    for (const i of root.querySelectorAll('input:not([type]), input[type=text], input[type=number], textarea')) {
      if (!vis(i) || i.value || i.readOnly || i.classList.contains('xterm-helper-textarea')) continue;
      i.value = '1'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true }));
    }
    for (const s of root.querySelectorAll('select')) { if (vis(s) && s.options.length > 1 && !s.value) { s.selectedIndex = 1; s.dispatchEvent(new Event('change', { bubbles: true })); } }
    const choice = [...root.querySelectorAll('.wq-choices button, [class*="opts"] button, [class*="choices"] button, .bi-list button, .bi-opt')].filter((b) => !b.closest('.pr-seg')).filter(vis).filter((b) => !b.disabled)[0];
    if (choice) { choice.click(); await wait(400); }
    const g = find(/^(채점|확인|제출|정답 확인)/) || find(/^(정답 보기|풀이 보기|정답 ·|포기)/);
    if (g) { g.click(); await wait(600); }
    // 보기를 누르면 바로 채점되는 메뉴
    return g ? g.textContent.trim() : choice ? '보기 고름: ' + choice.textContent.trim().slice(0, 20) : null;
  }
  for (const m of MODS) {
    const mo = { id: m.id, title: m.title, tabs: [] };
    out.modules.push(mo);
    try {
      window.currentPractice = m; window.currentSubject = m.subject;
      root.innerHTML = ''; m.mount(root); await wait(800);
      const seg = root.querySelector('.pr-seg');
      const tabs = seg ? [...seg.querySelectorAll('button')].map((b) => b.textContent.trim()) : [''];
      // 다른 줄에 있는 '문제 풀기' 같은 모드 버튼도 한 번씩
      for (const b of root.querySelectorAll('.pr-seg button')) { const x = b.textContent.trim(); if (/문제 풀기|연습/.test(x) && !tabs.includes(x)) tabs.push(x); }
      for (const tab of tabs.slice(0, 10)) {
        const t = { tab };
        mo.tabs.push(t);
        try {
          if (tab) { const b = [...root.querySelectorAll('.pr-seg button')].find((x) => x.textContent.trim() === tab); b && b.click(); await wait(500); }
          t.before = snap('before');
          t.buttons = btns().map((b) => b.textContent.trim().slice(0, 30));
          t.gradeBtn = await attempt();
          t.after = snap('after');
          const n = find(/^(다음 문제|다음 →|새 문제|다른 문제|건너뛰기|새 시험지)/);
          t.nextBtn = n ? n.textContent.trim() : null;
          t.sameAfter = PC.sameProblem(t.before.sig, t.after.sig);
          if (n) { n.click(); await wait(600); t.next = snap('next'); t.sameNext = PC.sameProblem(t.after.sig, t.next.sig); }
        } catch (e) { t.error = String(e && e.stack || e); }
      }
    } catch (e) { mo.error = String(e && e.stack || e); }
  }
  document.getElementById('out').textContent = JSON.stringify(out);
  document.title = 'DONE';
})();
