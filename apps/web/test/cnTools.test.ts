// 컴네 연습 도구 상자 데이터 · 찾기 (시안 cn-practice-tools-2026-12-18 과 같은 수인지)
import { describe, expect, it } from 'vitest';
import { CN_NUM_SECTIONS, CN_TERMS, FORMULA_CARDS, FORMULA_SRC, FORMULA_TOPICS, SCRATCH_ORDER, SCRATCH_TPLS } from '../src/lib/cnToolsData.ts';
import { cnLookupSearch } from '../src/components/cn-tools/LookupPanel.tsx';
import { cnTopicOf } from '../src/components/cn-tools/api.ts';

describe('컴네 도구 상자 데이터', () => {
  it('공식 카드 9주제 44장, 출처 · 주제가 모두 있음, 제목 겹침 없음', () => {
    expect(FORMULA_TOPICS.length).toBe(9);
    expect(FORMULA_CARDS.length).toBe(44);
    const topics = new Set(FORMULA_TOPICS.map((t) => t[0]));
    FORMULA_CARDS.forEach((c) => { expect(topics.has(c.t)).toBe(true); expect(FORMULA_SRC[c.src[0]]).toBeTruthy(); });
    expect(new Set(FORMULA_CARDS.map((c) => c.h)).size).toBe(FORMULA_CARDS.length);
  });
  it('RTT 카드: α .125 · β .25 · 4.74 버림 주의 그대로', () => {
    const all = FORMULA_CARDS.filter((c) => c.t === 'rtt').map((c) => c.f.join(' ') + (c.warn ?? '')).join(' ');
    expect(all).toContain('α = 0.125');
    expect(all).toContain('β = 0.25');
    expect(all).toContain('4.745 → 4.74');
  });
  it('용어 213개 · 번호 표 46줄', () => {
    expect(CN_TERMS.length).toBe(213);
    expect(CN_NUM_SECTIONS.reduce((a, s) => a + s.rows.length, 0)).toBe(46);
  });
  it('연습장 틀 9개', () => { expect(SCRATCH_ORDER.length).toBe(9); expect(SCRATCH_ORDER.every((id) => SCRATCH_TPLS[id].cols.length > 0)).toBe(true); });
});

describe('용어 찾기 · 주제', () => {
  it('이름이 똑같은 용어가 먼저', () => { expect(cnLookupSearch('mtu')[0].n[0]).toMatch(/MTU/); });
  it('빈 검색은 빈 결과', () => { expect(cnLookupSearch('  ')).toEqual([]); });
  it('연습 메뉴 id → 주제', () => {
    expect(cnTopicOf('subnet')).toBe('subnet');
    expect(cnTopicOf('routing')).toBe('routing');
    expect(cnTopicOf('rttcwnd')).toBe('rtt');
    expect(cnTopicOf('frag')).toBe('frag');
    expect(cnTopicOf('arp')).toBe('arp');
    expect(cnTopicOf('encoding')).toBe('encoding');
    expect(cnTopicOf('nat')).toBe('nat');
    expect(cnTopicOf('csma')).toBe('csma');
    expect(cnTopicOf('crc')).toBe('crc');
    expect(cnTopicOf('gbnsr')).toBe('other');
  });
});
