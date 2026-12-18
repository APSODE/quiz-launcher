import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { askMdHasMath, askMdPlain, parseAskMd, parseInline, type MdBlock, type MdInline } from '../src/askmd.ts';

const DIR = join(import.meta.dirname, 'fixtures/ask-answers');
const answer = (name: string) => readFileSync(join(DIR, name + '.md'), 'utf8').replace(/\[끝\]/g, '').trim();
const kinds = (bs: MdBlock[]) => bs.map((b) => b.t);
const txt = (c: MdInline[]): string => c.map((x) => x.t === 'text' ? x.v : x.t === 'code' ? '`' + x.v + '`' : x.t === 'math' ? x.src : x.t === 'b' ? '<b>' + txt(x.c) + '</b>' : '\n').join('');

describe('AI 답 마크다운 (줄 안)', () => {
  it('굵게: 조사가 바로 붙어도, 코드 · 수식을 감싸도', () => {
    expect(txt(parseInline('**두 번째 0 참조(7번째 단계)**를 폴트로'))).toBe('<b>두 번째 0 참조(7번째 단계)</b>를 폴트로');
    expect(txt(parseInline('**`a + 2`의 주소**가 됩니다'))).toBe('<b>`a + 2`의 주소</b>가 됩니다');
    expect(txt(parseInline('**검정통계량 $T$의 분모**에'))).toBe('<b>검정통계량 $T$의 분모</b>에');
  });
  it('짝 없는 ** · 곱셈 * 는 글자 그대로, 기울임은 없다', () => {
    expect(parseInline('a ** b 와 **c')).toEqual([{ t: 'text', v: 'a ** b 와 **c' }]);
    expect(parseInline('2 * 3 * 4 = 24, *기울임*')).toEqual([{ t: 'text', v: '2 * 3 * 4 = 24, *기울임*' }]);
  });
  it('물결표는 취소선이 아니다', () => {
    expect(parseInline('2~4ms에 P2, 4~6ms에 P3')).toEqual([{ t: 'text', v: '2~4ms에 P2, 4~6ms에 P3' }]);
    expect(parseInline('~~지움~~')).toEqual([{ t: 'text', v: '~~지움~~' }]);
  });
  it('수식: $…$ 와 $$…$$', () => {
    expect(parseInline('값은 $2 \\times 4 = 8$바이트')).toEqual([{ t: 'text', v: '값은 ' }, { t: 'math', v: '2 \\times 4 = 8', src: '$2 \\times 4 = 8$', display: false }, { t: 'text', v: '바이트' }]);
    expect(parseInline('식 $$\\frac{1}{2}$$ 이므로')[1]).toEqual({ t: 'math', v: '\\frac{1}{2}', src: '$$\\frac{1}{2}$$', display: true });
  });
  it('짝 없는 $ · 돈 표시는 수식이 아니다', () => {
    const plain = (s: string) => expect(parseInline(s)).toEqual([{ t: 'text', v: s }]);
    plain('가격은 $5이고 할인하면 $3 싸요');
    plain('$5와 $10을 더하면');
    plain('US$5 짜리');
    plain('끝에 $ 하나만');
    plain('$ x $');                  // 안쪽 앞뒤가 공백
    expect(parseInline('\\$5 와 \\$6$')).toEqual([{ t: 'text', v: '$5 와 $6$' }]);
  });
  it('코드 안의 $ · ** 는 그대로', () => {
    expect(parseInline('`echo $HOME` 과 `a**b`')).toEqual([{ t: 'code', v: 'echo $HOME' }, { t: 'text', v: ' 과 ' }, { t: 'code', v: 'a**b' }]);
  });
  it('HTML 은 글자 그대로', () => {
    expect(parseInline('<b>x</b> <img src=x onerror=alert(1)>')).toEqual([{ t: 'text', v: '<b>x</b> <img src=x onerror=alert(1)>' }]);
  });
});

describe('AI 답 마크다운 (블록)', () => {
  it('옛 줄글 답: 문단과 줄바꿈만', () => {
    const bs = parseAskMd('첫 문장이에요.\n둘째 줄이에요.\n\n새 문단이에요.');
    expect(kinds(bs)).toEqual(['p', 'p']);
    expect((bs[0] as { c: MdInline[] }).c).toEqual([{ t: 'text', v: '첫 문장이에요.' }, { t: 'br' }, { t: 'text', v: '둘째 줄이에요.' }]);
  });
  it('소제목 · 번호 목록(번호 유지) · 글머리', () => {
    const bs = parseAskMd('### 풀이\n1. 하나\n2. 둘\n\n중간 글\n\n3. 셋\n- 가\n- 나');
    expect(kinds(bs)).toEqual(['h', 'ol', 'p', 'ol', 'ul']);
    expect(bs[1]).toMatchObject({ start: 1, items: [[{ t: 'p' }], [{ t: 'p' }]] });
    expect(bs[3]).toMatchObject({ start: 3 });
  });
  it('목록 항목 안의 수식 블록 · 이어지는 줄은 같은 항목', () => {
    const bs = parseAskMd('1. **합동분산**: 계산합니다.\n$$S_p^2 = 1$$\n반올림하면 35.82입니다.\n2. 다음');
    expect(kinds(bs)).toEqual(['ol']);
    const ol = bs[0] as Extract<MdBlock, { t: 'ol' }>;
    expect(ol.items).toHaveLength(2);
    expect(kinds(ol.items[0])).toEqual(['p', 'math', 'p']);
  });
  it('표: 정렬 · 칸 수 맞추기 · 칸 안의 코드 | 와 수식 |T|', () => {
    const bs = parseAskMd('| a | b | c |\n| :--- | :---: | ---: |\n| 1 | `x|y` | $|T|$ |\n| 2 |');
    expect(kinds(bs)).toEqual(['table']);
    const t = bs[0] as Extract<MdBlock, { t: 'table' }>;
    expect(t.align).toEqual(['left', 'center', 'right']);
    expect(t.rows[0][1]).toEqual([{ t: 'code', v: 'x|y' }]);
    expect(t.rows[0][2]).toEqual([{ t: 'math', v: '|T|', src: '$|T|$', display: false }]);
    expect(t.rows[1]).toEqual([[{ t: 'text', v: '2' }], [], []]);
  });
  it('깨진 표(나눔 줄 없음 · 칸 수 다름)는 글로', () => {
    expect(kinds(parseAskMd('| a | b |\n| 1 | 2 |'))).toEqual(['p']);
    expect(kinds(parseAskMd('| a | b |\n| --- |\n| 1 | 2 |'))).toEqual(['p']);
  });
  it('코드 블록: 줄 가운데서 열어도, 닫지 않으면 글자로', () => {
    const bs = parseAskMd('쉬워요. ```bash\nset -x\n```\n끝');
    expect(bs).toEqual([{ t: 'p', c: [{ t: 'text', v: '쉬워요.' }] }, { t: 'code', lang: 'bash', v: 'set -x' }, { t: 'p', c: [{ t: 'text', v: '끝' }] }]);
    expect(kinds(parseAskMd('```cpp\nint a;'))).toEqual(['p']);
    expect(parseAskMd('```mermaid\ngraph TD\n```')).toEqual([{ t: 'code', lang: 'mermaid', v: 'graph TD' }]);
  });
  it('닫히지 않은 $$ 는 글자로', () => {
    expect(kinds(parseAskMd('$$\\frac{1}{2}\n\n다음'))).toEqual(['p', 'p']);
  });
});

describe('실제 답 8개 (fam2, 2026-12-18 시안)', () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)).sort();
  it('8개 모두 있다', () => expect(files).toHaveLength(8));
  it('01 RR: 소제목 · 번호 목록 5개 · 6열 5행 표 · 수식', () => {
    const bs = parseAskMd(answer('01-os-rr'));
    expect(kinds(bs)).toEqual(['p', 'h', 'ol', 'table', 'p', 'math']);
    expect((bs[2] as { items: unknown[] }).items).toHaveLength(5);
    const t = bs[3] as Extract<MdBlock, { t: 'table' }>;
    expect(t.head).toHaveLength(6); expect(t.rows).toHaveLength(5);
    expect(JSON.stringify(bs)).not.toContain('~~');
    expect(JSON.stringify(bs[2])).toContain('2~4ms');
    expect(askMdHasMath(bs)).toBe(true);
  });
  it('04 확통: 항목 안 수식 블록, 번호 1~3 한 목록', () => {
    const bs = parseAskMd(answer('04-stats-pooled'));
    expect(kinds(bs)).toEqual(['p', 'h', 'ol']);
    const ol = bs[2] as Extract<MdBlock, { t: 'ol' }>;
    expect(ol.items.map(kinds)).toEqual([['p', 'math', 'p'], ['p', 'math'], ['p']]);
  });
  it('07 LRU 표 10행, 06 개념은 수식 없음, 08 그림 블록은 코드 상자로', () => {
    const t = parseAskMd(answer('07-practice-lru')).find((b) => b.t === 'table') as Extract<MdBlock, { t: 'table' }>;
    expect(t.rows).toHaveLength(10);
    expect(askMdHasMath(parseAskMd(answer('06-cpp-concept')))).toBe(false);
    expect(parseAskMd(answer('08-cn-handshake-own')).find((b) => b.t === 'code')).toMatchObject({ lang: 'mermaid' });
  });
  it('모든 답: 남은 ** · $ 없이 풀린다', () => {
    for (const f of files) {
      const plain = askMdPlain(parseAskMd(answer(f)), { code: false });
      expect(plain, f).not.toContain('**');
      expect(plain, f).not.toContain('$');
      expect(plain, f).not.toMatch(/^#/m);
    }
  });
});
