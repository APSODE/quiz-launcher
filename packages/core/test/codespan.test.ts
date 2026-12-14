import { describe, expect, it } from 'vitest';
import { hasStrayBacktick, splitInlineCode } from '../src/codespan.ts';

describe('splitInlineCode (마크다운 코드 표기)', () => {
  it('백틱 하나', () => {
    expect(splitInlineCode('명령 `ls -l` 실행')).toEqual([{ text: '명령 ' }, { code: 'ls -l' }, { text: ' 실행' }]);
  });
  it('백틱 2개로 감싼 코드 안의 백틱 (신고된 expr 문항)', () => {
    expect(splitInlineCode('`` result=`expr 4 * 2` ``는 `expr`의 곱셈'))
      .toEqual([{ code: 'result=`expr 4 * 2`' }, { text: '는 ' }, { code: 'expr' }, { text: '의 곱셈' }]);
  });
  it('짝 없는 백틱은 글자 그대로', () => {
    expect(splitInlineCode('a ` b')).toEqual([{ text: 'a ` b' }]);
    expect(splitInlineCode('``a`')).toEqual([{ text: '``a`' }]);
  });
  it('줄을 넘지 않는다', () => {
    expect(splitInlineCode('`a\nb`')).toEqual([{ text: '`a\nb`' }]);
  });
  it('짝 없는 백틱 검사 (코드 블록 안은 보지 않음)', () => {
    expect(hasStrayBacktick('`` a`b `` 와 `c`')).toBe(false);
    expect(hasStrayBacktick('`a`b`')).toBe(true);
    expect(hasStrayBacktick('```sh\necho `date`\n```')).toBe(false);
    expect(hasStrayBacktick('`a` ``` b')).toBe(true);
  });
});
