// 운영체제 연습 메뉴 계산기의 식 계산 (2026-12-17, 시안 A)
// 쓸 수 있는 것: + − × ÷ ( ), ^ (거듭제곱, 오른쪽부터: 2^3^2 = 512), log2( ), √( ), % (÷100),
// KB · MB · GB (1024 기준, KiB · K 도 같음), 곱셈 기호 생략 2(3+4), 쉼표(천 단위). -2^2 = -4.
// 식이 덜 끝났거나 이상하면 예외를 던진다.

const UNIT: Record<string, number> = { '⒦': 1024, '⒨': 1048576, '⒢': 1073741824 };

export function calcEval(src: string): number {
  const s = String(src).replace(/,/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/√/g, 'sqrt')
    .replace(/KiB|KB|K/g, '⒦').replace(/MiB|MB|M/g, '⒨').replace(/GiB|GB|G/g, '⒢');
  let i = 0;
  const bad = (): never => { throw new Error('식을 끝까지 써 주세요'); };
  const peek = () => s[i];
  const eat = (c: string) => { if (s[i] === c) { i++; return true; } return false; };
  const num = () => { const m = s.slice(i).match(/^(\d+(\.\d*)?|\.\d+)/); if (!m) bad(); i += m![0].length; return parseFloat(m![0]); };
  function atom(): number {
    if (eat('(')) { const v = expr(); if (!eat(')')) bad(); return v; }
    if (eat('-')) return -factor();
    if (eat('+')) return factor();
    for (const [n, f] of [['log2', Math.log2], ['sqrt', Math.sqrt]] as const) {
      if (s.startsWith(n, i)) { i += n.length; if (!eat('(')) bad(); const v = expr(); if (!eat(')')) bad(); return f(v); }
    }
    return num();
  }
  function expo(): number { const v = atom(); return eat('^') ? Math.pow(v, expo()) : v; }
  function factor(): number {
    let v = expo();
    for (;;) {
      const u = UNIT[peek() ?? ''];
      if (peek() === '%') { i++; v /= 100; } else if (u) { i++; v *= u; } else return v;
    }
  }
  function term(): number {
    let v = factor();
    for (;;) {
      if (eat('*')) v *= factor(); else if (eat('/')) v /= factor();
      else if (/[\d(.]/.test(peek() ?? '') || s.startsWith('log2', i) || s.startsWith('sqrt', i)) v *= factor();   // 곱셈 기호 생략
      else return v;
    }
  }
  function expr(): number { let v = term(); for (;;) { if (eat('+')) v += term(); else if (eat('-')) v -= term(); else return v; } }
  if (!s) bad();
  const v = expr();
  if (i < s.length || !Number.isFinite(v)) bad();
  return v;
}

/** 보여 줄 결과: 소수 여섯째 자리까지, 1만 이상은 천 단위 쉼표 */
export function calcFmt(v: number): string {
  const r = Math.round(v * 1e6) / 1e6 || 0;
  return Math.abs(r) >= 1e4 ? r.toLocaleString('en-US', { maximumFractionDigits: 6 }) : String(r);
}
