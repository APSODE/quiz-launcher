// 컴퓨터네트워크 연습 도구 상자 — 계산기의 식 계산 (2026-12-18, 시안 cn-practice-tools B안)
// 운영체제 계산기(calc.ts)와 규칙이 다르다: 단위 k · M · G 는 1000배(대역폭 bps), Ki · Mi · Gi 는 1024배, % 는 나머지(mod).
// 쓸 수 있는 것: + − × ÷ ( ), ^ (거듭제곱, 오른쪽부터: 2^3^2 = 512), mod 또는 % (나머지, × ÷ 와 같은 순위),
//   log2( ), floor( ) = 버림( ), ceil( ) = 올림( ), √( ) = sqrt( ),
//   단위 k · K · M · G = 10^3 · 10^3 · 10^6 · 10^9, Ki · Mi · Gi = 1024 · 1024^2 · 1024^3. 단위 뒤 bps · B 는 무시(100Mbps, 64KiB).
//   16진수 0xFF, 2진수 0b1100, 곱셈 기호 생략 2(3+4), 쉼표(천 단위). -2^2 = -4.
// 식이 덜 끝났거나 이상하면(0으로 나누기 · 0으로 나머지 포함) 예외를 던진다.

const UNIT2: Record<string, number> = { Ki: 1024, Mi: 1048576, Gi: 1073741824 };
const UNIT1: Record<string, number> = { k: 1e3, K: 1e3, M: 1e6, G: 1e9 };
const FN: [string, (x: number) => number][] = [['log2', Math.log2], ['floor', Math.floor], ['ceil', Math.ceil], ['sqrt', Math.sqrt]];

export function cnCalcEval(src: string): number {
  const s = String(src).replace(/,/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/\s+/g, '')
    .replace(/√/g, 'sqrt').replace(/버림/g, 'floor').replace(/올림/g, 'ceil');
  let i = 0;
  const bad = (): never => { throw new Error('식을 끝까지 써 주세요'); };
  const eat = (c: string) => { if (s.startsWith(c, i)) { i += c.length; return true; } return false; };
  function num(): number {
    const rest = s.slice(i);
    let m: RegExpExecArray | null;
    if ((m = /^0[xX]([0-9a-fA-F]+)/.exec(rest))) { i += m[0].length; return parseInt(m[1], 16); }
    if ((m = /^0[bB]([01]+)/.exec(rest))) { i += m[0].length; return parseInt(m[1], 2); }
    if ((m = /^(\d+(\.\d*)?|\.\d+)/.exec(rest))) { i += m[0].length; return parseFloat(m[0]); }
    return bad();
  }
  function atom(): number {
    if (eat('(')) { const v = expr(); if (!eat(')')) bad(); return v; }
    if (eat('-')) return -factor();
    if (eat('+')) return factor();
    for (const [n, f] of FN) {
      if (s.startsWith(n, i)) { i += n.length; if (!eat('(')) bad(); const a = expr(); if (!eat(')')) bad(); return f(a); }
    }
    return num();
  }
  function expo(): number { const v = atom(); return eat('^') ? Math.pow(v, expo()) : v; }
  function factor(): number {
    let v = expo();
    for (;;) {
      const two = s.substr(i, 2), one = s[i] ?? '';
      if (UNIT2[two]) { i += 2; v *= UNIT2[two]; }
      else if (UNIT1[one]) { i += 1; v *= UNIT1[one]; }
      else return v;
      if (!eat('bps')) eat('B');   // 100Mbps · 64KiB 처럼 단위 뒤 글자는 읽고 넘어감(값은 그대로)
    }
  }
  const startsAtom = () => /[\d(.]/.test(s[i] ?? '') || FN.some(([n]) => s.startsWith(n, i));
  function term(): number {
    let v = factor();
    for (;;) {
      if (eat('*')) v *= factor();
      else if (eat('/')) { const d = factor(); if (d === 0) bad(); v /= d; }
      else if (eat('mod') || eat('%')) { const m = factor(); if (m === 0) bad(); v = v - m * Math.floor(v / m); }
      else if (startsAtom()) v *= factor();   // 곱셈 기호 생략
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
export function cnCalcFmt(v: number): string {
  const r = Math.round(v * 1e6) / 1e6 || 0;
  return Math.abs(r) >= 1e4 ? r.toLocaleString('en-US', { maximumFractionDigits: 6 }) : String(r);
}

/** 0 이상 정수면 2진(4자리씩, 32비트까지) · 16진 문자열, 아니면 null */
export function cnCalcBases(v: number): { bin: string | null; hex: string } | null {
  if (!Number.isInteger(v) || v < 0 || v > Number.MAX_SAFE_INTEGER) return null;
  let b = v.toString(2);
  b = b.padStart(Math.ceil(b.length / 4) * 4, '0').replace(/(\d{4})(?=\d)/g, '$1 ');
  return { bin: v < 2 ** 32 ? b : null, hex: '0x' + v.toString(16).toUpperCase() };
}
