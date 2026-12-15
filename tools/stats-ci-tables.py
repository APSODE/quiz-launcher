#!/usr/bin/env python3
# 확률및통계 구간추정 플러그인(1_모평균_구간추정.js · 2_비율_분산_구간추정.js)에 내장한 분포표 값을 scipy 로 검산한다.
#  - Z: 강의 7장 p.38 값(1.645 · 1.96 · 2.57) — 정확값과 0.006 이내인지만 본다(2.57 은 강의 값, 정확값 2.5758)
#  - t: 자유도 1~30, 신뢰수준 90 · 95 · 99% → t_{0.05} · t_{0.025} · t_{0.005}, 소수 셋째 자리 반올림과 같은지
#  - χ²: 자유도 1~30, 오른쪽 넓이 0.995 · 0.975 · 0.95 · 0.05 · 0.025 · 0.005, 유효숫자 6자리(교재 표 형식)와 같은지
#
#  검산     python3 tools/stats-ci-tables.py            (scipy 필요: pip install scipy, 없으면 도커 python 이미지에서)
#  표 출력  python3 tools/stats-ci-tables.py --emit     플러그인에 붙여 넣을 JS 표를 출력
import json, os, re, sys
from scipy import stats

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P1 = os.path.join(ROOT, '플러그인', '확률및통계', '1_모평균_구간추정.js')
P2 = os.path.join(ROOT, '플러그인', '확률및통계', '2_비율_분산_구간추정.js')
LEVELS = {'90': 0.10, '95': 0.05, '99': 0.01}
CHI_AREAS = ['0.995', '0.975', '0.95', '0.05', '0.025', '0.005']
DF_MAX = 30


def sig6(x):
    return float('%.6g' % x)


def t_table():
    return {lv: [None] + [round(float(stats.t.isf(a / 2, df)), 3) for df in range(1, DF_MAX + 1)] for lv, a in LEVELS.items()}


def chi_table():
    return {ar: [None] + [sig6(float(stats.chi2.isf(float(ar), df))) for df in range(1, DF_MAX + 1)] for ar in CHI_AREAS}


def grab(src, name):
    m = re.search(r'const ' + name + r' = (\{.*?\});', src, re.S)
    if not m:
        raise SystemExit(f'표 {name} 를 찾지 못했습니다')
    return json.loads(m.group(1))


def main():
    if '--emit' in sys.argv:
        print('const XX_T = ' + json.dumps(t_table(), separators=(',', ':')) + ';')
        print('const XX_CHI = ' + json.dumps(chi_table(), separators=(',', ':')) + ';')
        return 0
    fails, n = [], 0
    for path, pre in ((P1, 'SM'), (P2, 'SP')):
        src = open(path, encoding='utf-8').read()
        z = grab(src, pre + '_Z')
        for lv, a in LEVELS.items():
            n += 1
            ex = float(stats.norm.isf(a / 2))
            if abs(z[lv] - ex) > 0.006:
                fails.append(f'{pre}_Z {lv}%: {z[lv]} (정확값 {ex:.4f})')
        if pre == 'SM':
            tt, want = grab(src, 'SM_T'), t_table()
            for lv in LEVELS:
                for df in range(1, DF_MAX + 1):
                    n += 1
                    if tt[lv][df] != want[lv][df]:
                        fails.append(f'SM_T {lv}% df={df}: {tt[lv][df]} (scipy {want[lv][df]})')
        if pre == 'SP':
            ct, want = grab(src, 'SP_CHI'), chi_table()
            for ar in CHI_AREAS:
                for df in range(1, DF_MAX + 1):
                    n += 1
                    if ct[ar][df] != want[ar][df]:
                        fails.append(f'SP_CHI {ar} df={df}: {ct[ar][df]} (scipy {want[ar][df]})')
    # 강의 · 과제에 인쇄된 값과도 맞는지 (교재 표 형식 확인)
    printed = [('chi', '0.975', 9, 2.70039), ('chi', '0.025', 9, 19.0228), ('chi', '0.025', 15, 27.4884), ('chi', '0.975', 15, 6.26214),
               ('chi', '0.05', 12, 21.0261), ('chi', '0.95', 12, 5.22603), ('chi', '0.05', 5, 11.0705), ('chi', '0.995', 5, 0.411742),
               ('t', '95', 15, 2.131), ('t', '90', 9, 1.833), ('t', '95', 9, 2.262), ('t', '90', 5, 2.015)]
    ct, tt = chi_table(), t_table()
    for kind, key, df, v in printed:
        n += 1
        got = (ct if kind == 'chi' else tt)[key][df]
        if got != v:
            fails.append(f'인쇄된 값 {kind} {key} df={df}: 표 {got} · 인쇄 {v}')
    if fails:
        print(f'❌ 분포표 검산 실패 ({len(fails)}건)')
        for f in fails[:40]:
            print('  - ' + f)
        return 1
    print(f'✅ 분포표 검산 통과 — {n}개 값 (scipy {__import__("scipy").__version__})')
    return 0


if __name__ == '__main__':
    sys.exit(main())
