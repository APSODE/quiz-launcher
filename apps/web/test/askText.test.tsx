// AI 답 전용 글(AskText) 그리기: 실제 답 8개(2026-12-18 시안, fam2) + 옛 줄글 답 · 짝 없는 $ · 물결표 · 깨진 표 · HTML · 통계 기호
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToString } from 'preact-render-to-string';
import { AskText } from '../src/components/AskText.tsx';
import { katexLoaded, loadKatex } from '../src/lib/math.ts';

const DIR = join(import.meta.dirname, '../../../packages/core/test/fixtures/ask-answers');
const FILES = readdirSync(DIR).filter((f) => f.endsWith('.md')).sort();
/** 서버 cleanAnswer 를 거친 모양(끝 표시 뺌) */
const answer = (f: string) => readFileSync(join(DIR, f), 'utf8').replace(/\[끝\]/g, '').replace(/\n{3,}/g, '\n\n').trim();
const html = (text: string | null | undefined) => renderToString(<AskText text={text} />);
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

describe('AskText — KaTeX 를 불러오기 전', () => {
  it('KaTeX 는 처음에 없다(수식이 있을 때만 불러온다)', () => expect(katexLoaded()).toBeNull());
  it('빈 답은 아무것도 그리지 않는다', () => { expect(html('')).toBe(''); expect(html(null)).toBe(''); });

  it('01 RR: 소제목 · 번호 목록 · 옆으로 미는 표 · 수식 원문', () => {
    const h = html(answer('01-os-rr.md'));
    expect(h).toContain('<h3>순서대로 풀이</h3>');
    expect(count(h, /<li>/g)).toBe(5);
    expect(h).toContain('<div class="tbl"><table>');
    expect(count(h, /<th /g) + count(h, /<th>/g)).toBe(6);
    expect(count(h, /<tr>/g)).toBe(6);
    expect(h).toContain('<strong>0~2ms</strong>');
    expect(h).toContain('2~4ms에 P2가 실행되고');        // 물결표가 취소선이 되지 않는다
    expect(h).not.toMatch(/<(del|s)>/);
    expect(h).toContain('<div class="rawmath blk">$$\\frac{36}{5} = 7.2\\text{ msec}$$</div>');
    expect(h).not.toContain('**');
  });

  it('옛 줄글 답은 문단과 줄바꿈만', () => {
    const h = html('고르신 답은 순서를 바꿔 본 것이에요.\n먼저 입력을 읽어요.\n\n그래서 `set -x` 가 맞아요.');
    expect(h).toBe('<div class="ask-md"><p>고르신 답은 순서를 바꿔 본 것이에요.<br/>먼저 입력을 읽어요.</p><p>그래서 <code class="ic">set -x</code> 가 맞아요.</p></div>');
  });

  it('짝 없는 $ · 돈 표시는 글자 그대로', () => {
    const h = html('가격은 $5이고 할인하면 $3 싸요. 셸에서는 `$HOME` 을 써요.');
    expect(h).not.toContain('rawmath'); expect(h).not.toContain('katex');
    expect(h).toContain('가격은 $5이고 할인하면 $3 싸요.');
  });

  it('깨진 표는 글로(표를 만들지 않는다)', () => {
    const h = html('| 순서 | 참조 |\n| 1 | 7 |\n| 2 | 0 |');
    expect(h).not.toContain('<table'); expect(h).toContain('| 순서 | 참조 |<br/>| 1 | 7 |');
  });

  it('HTML 은 글자로', () => {
    const h = html('<img src=x onerror=alert(1)> **<b>굵게</b>**');
    expect(h).not.toContain('<img'); expect(h).not.toContain('<b>');
    expect(h).toContain('&lt;img src=x onerror=alert(1)>'); expect(h).toContain('<strong>&lt;b>굵게&lt;/b></strong>');
  });

  it('통계 기호: 글에서는 SymText, 수식 안에서는 건드리지 않는다', () => {
    const h = html('표본평균 X̄ 와 $\\bar{X} + X̄$');
    expect(count(h, /sym-mark/g)).toBe(1);
    expect(h).toContain('<span class="rawmath">$\\bar{X} + X̄$</span>');
  });

  it('그림(mermaid) 블록은 코드 상자로 남는다', () => {
    const h = html(answer('08-cn-handshake-own.md'));
    expect(h).toContain('<pre class="code" data-lang="mermaid"><code>sequenceDiagram');
    expect(h).toContain('<strong>5801</strong>');
  });
});

describe('AskText — KaTeX 를 불러온 뒤', () => {
  it('불러오기', async () => { expect(await loadKatex()).not.toBeNull(); expect(katexLoaded()).not.toBeNull(); });

  it('실제 답 8개: 남은 서식 기호 없이, 수식은 KaTeX 로', () => {
    expect(FILES).toHaveLength(8);
    for (const f of FILES) {
      const src = answer(f), h = html(src);
      expect(h, f).toMatch(/^<div class="ask-md">/);
      expect(h, f).not.toContain('**');
      expect(h, f).not.toContain('rawmath');
      expect(h, f).not.toMatch(/<(del|s|script|img)[ >]/);
      expect(h, f).not.toContain('katex-error');
      const hasMath = /\$/.test(src.replace(/`[^`\n]*`/g, ''));
      expect(h.includes('class="katex"'), f).toBe(hasMath);
    }
  });

  it('04 확통: 목록 항목 안에 수식 블록, 번호 1~3', () => {
    const h = html(answer('04-stats-pooled.md'));
    expect(count(h, /<ol>/g)).toBe(1); expect(count(h, /<li>/g)).toBe(3);
    expect(count(h, /class="mathblock"/g)).toBe(2);
    expect(h).toContain('class="katex-display"');
  });

  it('trust: false — \\href · \\url 은 링크가 되지 않는다, 틀린 식은 그 식만 원문', () => {
    const h = html('링크 $\\href{javascript:alert(1)}{x}$ 와 $\\url{https://a.b}$ 그리고 틀린 식 $\\frac{1$ 이에요.');
    expect(h).not.toMatch(/<a[ >]/); expect(h).not.toMatch(/href=/);
    expect(h).toContain('이에요.');
  });

  it('수식 안 통계 기호도 SymText 로 감싸지 않는다', () => {
    const h = html('$\\bar{X} = 3$, $X̄$');
    expect(h).not.toContain('sym-mark');
  });
});
