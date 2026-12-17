// 운영체제 연습 계산기: 단위 · 거듭제곱 · 곱셈 생략 · 덜 끝난 식
import { describe, expect, it } from 'vitest';
import { calcEval, calcFmt } from '../src/calc.ts';

describe('연습 계산기 calcEval', () => {
  it.each([
    ['64MB ÷ 4KB', 16384],
    ['64MB/4KB', 16384],
    ['2^10 KB', 1048576],
    ['2^3^2', 512],
    ['-2^2', -4],
    ['2(3+4)', 14],
    ['90% × 120 + 10% × 340', 142],
    ['(9 + 4 + 8 ÷ 125) × 4', 52.256],
    ['8/125', 0.064],
    ['60000 ÷ 7500', 8],
    ['log2(4096)', 12],
    ['√(16) + 1', 5],
    ['2log2(8)', 6],
    ['1,024 × 2', 2048],
    ['1 − 0.25', 0.75],
    ['4GB ÷ 4KB', 1048576],
    ['.5 × 4', 2],
  ])('%s = %d', (src, want) => { expect(calcEval(src)).toBeCloseTo(want, 9); });

  it.each(['', '3 +', '(1 + 2', '2^', 'log2 4', '5 ÷', '1 + + ', '2 ) 3', '1/0', 'abc'])('덜 끝났거나 이상한 식은 오류: "%s"', (src) => {
    expect(() => calcEval(src)).toThrow();
  });

  it('결과 표시: 소수 여섯째 자리 · 천 단위 쉼표', () => {
    expect(calcFmt(16384)).toBe('16,384');
    expect(calcFmt(0.064)).toBe('0.064');
    expect(calcFmt(1 / 3)).toBe('0.333333');
    expect(calcFmt(52.256)).toBe('52.256');
    expect(calcFmt(-0)).toBe('0');
  });
});
