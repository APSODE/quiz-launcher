// 컴네 연습 계산기(cncalc.ts): 시안 panels/dev-calc.html 자동 검사 46개를 그대로 옮김
import { describe, expect, it } from 'vitest';
import { cnCalcBases, cnCalcEval, cnCalcFmt } from '../src/cncalc.ts';

const OK: [string, number][] = [
  ['10^8/100M', 1], ['10^8÷10M', 10], ['10^8 ÷ 100Mbps', 1], ['10^8/1G', 0.1],
  ['1480/8', 185], ['1500-20', 1480], ['2^(32-26) - 2', 62], ['2^(32-26)-2', 62],
  ['0xFF', 255], ['0b1100', 12], ['0x0A + 0b11', 13], ['255 - 0b11000000', 63],
  ['17 mod 5', 2], ['17 % 5', 2], ['77 mod 64', 13], ['-7 mod 4', 1],
  ['1Ki', 1024], ['64Ki', 65536], ['1Mi', 1048576], ['64KiB', 65536], ['1k', 1000], ['1K', 1000], ['1G', 1e9], ['1.5M', 1500000],
  ['8000/1M', 0.008], ['1,500 × 8', 12000], ['2^3^2', 512], ['-2^2', -4], ['2(3+4)', 14],
  ['log2(256)', 8], ['log2(64)', 6], ['버림(3980/1480)', 2], ['올림(3980/1480)', 3], ['floor(7.9)', 7], ['ceil(7.1)', 8],
  ['(4000-20)/1480', 2.689189], ['2^32', 4294967296],
];
const BAD = ['(1+2', '1 +', '', '0x', '12abc', '5 mod 0', '1/0', 'log2'];

describe('컴네 계산기 cnCalcEval', () => {
  it.each(OK)('%s = %d', (src, want) => {
    const got = cnCalcEval(src);
    expect(Math.abs(got - want)).toBeLessThan(1e-6 * Math.max(1, Math.abs(want)));
  });
  it.each(BAD)('덜 끝났거나 이상한 식은 오류: "%s"', (src) => { expect(() => cnCalcEval(src)).toThrow(); });
  it('정수 결과의 2진 · 16진: 255', () => { expect(cnCalcBases(255)).toEqual({ bin: '1111 1111', hex: '0xFF' }); });
});

describe('컴네 계산기 보조', () => {
  it('2진은 32비트까지, 음수 · 소수는 null', () => {
    expect(cnCalcBases(2 ** 32)?.bin).toBeNull();
    expect(cnCalcBases(2 ** 32)?.hex).toBe('0x100000000');
    expect(cnCalcBases(-1)).toBeNull();
    expect(cnCalcBases(1.5)).toBeNull();
  });
  it('결과 표시: 소수 여섯째 자리 · 천 단위 쉼표', () => {
    expect(cnCalcFmt(12000)).toBe('12,000');
    expect(cnCalcFmt(2.689189189)).toBe('2.689189');
    expect(cnCalcFmt(-0)).toBe('0');
  });
});
