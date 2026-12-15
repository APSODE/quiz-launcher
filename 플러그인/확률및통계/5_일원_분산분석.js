// 5_일원_분산분석.js — quiz_launcher 플러그인: 일원분류 분산분석(one-way ANOVA) 연습 — 자료 → 분산분석표, 분산분석표 빈칸 채우기
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 숫자를 바꿔 문제를 무작위로 만들고, 정답은 아래 계산 함수가 구한다. 최상위 이름은 모두 av / AV 접두어.
//
// 강의 기준 (확통 10장 10.2절 일원분류 분산분석, 과제_계산기풀이.md 10-7 · 10-9, 계산기_준비_리스트.md STEP 6)
//   K개 처리집단, i번째 집단 관측값 nᵢ개, 전체 N개. Tᵢ = i번째 집단의 합, CM = (ΣΣx)² / N
//   총제곱합      SST  = ΣΣx² − CM                (강의 표기 TSS)   자유도 N − 1
//   처리제곱합    SSTr = Σ Tᵢ²/nᵢ − CM            (강의 표기 SST)   자유도 K − 1
//   오차제곱합    SSE  = SST − SSTr = ΣΣ(x − X̄ᵢ)²                    자유도 N − K
//   MSTr = SSTr/(K − 1), MSE = SSE/(N − K), F = MSTr/MSE ~ F(K − 1, N − K) → F > F_α(K − 1, N − K)이면 H₀: μ₁ = … = μ_K 기각
//   이 연습은 처리 · 총 제곱합을 SSTr · SST로 쓴다(문제 화면에 강의 표기를 같이 보여 준다).
//   슬라이드 정정: 예10-2의 SSE는 1,909.2 − 712.6 = 1,196.6이 맞다(슬라이드 "1,996.6"은 오타, MSE 63.0 · F 3.77은 1,196.6으로 계산한 값).
//   유의수준은 0.10 · 0.05 · 0.01만. F 표는 scipy stats.f.isf 소수 둘째 자리(분자 자유도 1~10 · 12 · 15 · 20 · 24 · 30, 분모 1~30 · 40 · 60 · 120).
//   채점: 숫자 칸은 절대오차 0.01 이내면 맞음(자유도 · 처리 수는 정수), 결론은 고르기.
//         F가 임계값에 너무 가까워(|차이| < max(0.05, 임계값의 2%)) 반올림에 따라 결론이 바뀔 수 있는 문제는 만들지 않는다(avSafe).
//   숫자 만들기: 중간값(CM · Tᵢ²/nᵢ · 제곱합 · 평균제곱)을 소수 셋째 · 넷째 자리로 반올림해 풀고 답을 둘째 자리로 반올림해도
//         정답과 0.0095 안에 들어오는 문제만 낸다 (avStable) — 반올림 때문에 맞게 푼 답이 틀림이 되지 않게.
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수 — tools/stats-test-calc.js 가 vm 에서 불러 독립 구현과 비교한다)
//   (아래 계산 함수의 마지막 인자 d 는 중간값 반올림 자릿수 — 없으면 반올림 안 함)
//   avCalc(groups)                    groups = [[x…], …] → { k, N, ni, tot, means, cm, sumsq, sst, sstr, sse, df1, df2, dft, mstr, mse, f }
//   avTable({ k, N, sstr, sse })      제곱합에서 표 전체 → { df1, df2, dft, sst, mstr, mse, f }
//   avCrit(alpha, d1, d2)             F 표 값 (없으면 null)
//   avDecide(f, c) · avSafe(f, c)     판정 · 결론이 반올림에 흔들리지 않나
//   avSolve(given)                    빈칸 채우기: 주어진 칸 { df1?, df2?, dft?, sstr?, sse?, sst?, mstr?, mse?, f?, k?, n? }에서 나머지를 차례로 구함
//   avStable(S)                       중간값을 소수 셋째 · 넷째 자리로 반올림해도 모든 칸이 맞음인가
//   avOk(v, exact, kind)              입력 채점 (kind = 'num' | 'int' | 'sel')
// ════════════════════════════════════════════════════════
const AV_MODES = [['raw', '자료 → 분산분석표'], ['fill', '분산분석표 빈칸 채우기'], ['mix', '섞어서']];
const AV_ALPHAS = [0.10, 0.05, 0.01];
const AV_F1 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 24, 30];   // 분자 자유도 (표의 열)
const AV_F2 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 40, 60, 120];   // 분모 자유도 (표의 행)
const AV_F = {   // 오른쪽 넓이 α(0.10 · 0.05 · 0.01) → 분모 자유도(행) → 분자 자유도 열(AV_F1 순서) · scipy stats.f.isf 소수 둘째 자리
  '0.1': {
    1: [39.86, 49.5, 53.59, 55.83, 57.24, 58.2, 58.91, 59.44, 59.86, 60.19, 60.71, 61.22, 61.74, 62, 62.26],
    2: [8.53, 9, 9.16, 9.24, 9.29, 9.33, 9.35, 9.37, 9.38, 9.39, 9.41, 9.42, 9.44, 9.45, 9.46],
    3: [5.54, 5.46, 5.39, 5.34, 5.31, 5.28, 5.27, 5.25, 5.24, 5.23, 5.22, 5.2, 5.18, 5.18, 5.17],
    4: [4.54, 4.32, 4.19, 4.11, 4.05, 4.01, 3.98, 3.95, 3.94, 3.92, 3.9, 3.87, 3.84, 3.83, 3.82],
    5: [4.06, 3.78, 3.62, 3.52, 3.45, 3.4, 3.37, 3.34, 3.32, 3.3, 3.27, 3.24, 3.21, 3.19, 3.17],
    6: [3.78, 3.46, 3.29, 3.18, 3.11, 3.05, 3.01, 2.98, 2.96, 2.94, 2.9, 2.87, 2.84, 2.82, 2.8],
    7: [3.59, 3.26, 3.07, 2.96, 2.88, 2.83, 2.78, 2.75, 2.72, 2.7, 2.67, 2.63, 2.59, 2.58, 2.56],
    8: [3.46, 3.11, 2.92, 2.81, 2.73, 2.67, 2.62, 2.59, 2.56, 2.54, 2.5, 2.46, 2.42, 2.4, 2.38],
    9: [3.36, 3.01, 2.81, 2.69, 2.61, 2.55, 2.51, 2.47, 2.44, 2.42, 2.38, 2.34, 2.3, 2.28, 2.25],
    10: [3.29, 2.92, 2.73, 2.61, 2.52, 2.46, 2.41, 2.38, 2.35, 2.32, 2.28, 2.24, 2.2, 2.18, 2.16],
    11: [3.23, 2.86, 2.66, 2.54, 2.45, 2.39, 2.34, 2.3, 2.27, 2.25, 2.21, 2.17, 2.12, 2.1, 2.08],
    12: [3.18, 2.81, 2.61, 2.48, 2.39, 2.33, 2.28, 2.24, 2.21, 2.19, 2.15, 2.1, 2.06, 2.04, 2.01],
    13: [3.14, 2.76, 2.56, 2.43, 2.35, 2.28, 2.23, 2.2, 2.16, 2.14, 2.1, 2.05, 2.01, 1.98, 1.96],
    14: [3.1, 2.73, 2.52, 2.39, 2.31, 2.24, 2.19, 2.15, 2.12, 2.1, 2.05, 2.01, 1.96, 1.94, 1.91],
    15: [3.07, 2.7, 2.49, 2.36, 2.27, 2.21, 2.16, 2.12, 2.09, 2.06, 2.02, 1.97, 1.92, 1.9, 1.87],
    16: [3.05, 2.67, 2.46, 2.33, 2.24, 2.18, 2.13, 2.09, 2.06, 2.03, 1.99, 1.94, 1.89, 1.87, 1.84],
    17: [3.03, 2.64, 2.44, 2.31, 2.22, 2.15, 2.1, 2.06, 2.03, 2, 1.96, 1.91, 1.86, 1.84, 1.81],
    18: [3.01, 2.62, 2.42, 2.29, 2.2, 2.13, 2.08, 2.04, 2, 1.98, 1.93, 1.89, 1.84, 1.81, 1.78],
    19: [2.99, 2.61, 2.4, 2.27, 2.18, 2.11, 2.06, 2.02, 1.98, 1.96, 1.91, 1.86, 1.81, 1.79, 1.76],
    20: [2.97, 2.59, 2.38, 2.25, 2.16, 2.09, 2.04, 2, 1.96, 1.94, 1.89, 1.84, 1.79, 1.77, 1.74],
    21: [2.96, 2.57, 2.36, 2.23, 2.14, 2.08, 2.02, 1.98, 1.95, 1.92, 1.87, 1.83, 1.78, 1.75, 1.72],
    22: [2.95, 2.56, 2.35, 2.22, 2.13, 2.06, 2.01, 1.97, 1.93, 1.9, 1.86, 1.81, 1.76, 1.73, 1.7],
    23: [2.94, 2.55, 2.34, 2.21, 2.11, 2.05, 1.99, 1.95, 1.92, 1.89, 1.84, 1.8, 1.74, 1.72, 1.69],
    24: [2.93, 2.54, 2.33, 2.19, 2.1, 2.04, 1.98, 1.94, 1.91, 1.88, 1.83, 1.78, 1.73, 1.7, 1.67],
    25: [2.92, 2.53, 2.32, 2.18, 2.09, 2.02, 1.97, 1.93, 1.89, 1.87, 1.82, 1.77, 1.72, 1.69, 1.66],
    26: [2.91, 2.52, 2.31, 2.17, 2.08, 2.01, 1.96, 1.92, 1.88, 1.86, 1.81, 1.76, 1.71, 1.68, 1.65],
    27: [2.9, 2.51, 2.3, 2.17, 2.07, 2, 1.95, 1.91, 1.87, 1.85, 1.8, 1.75, 1.7, 1.67, 1.64],
    28: [2.89, 2.5, 2.29, 2.16, 2.06, 2, 1.94, 1.9, 1.87, 1.84, 1.79, 1.74, 1.69, 1.66, 1.63],
    29: [2.89, 2.5, 2.28, 2.15, 2.06, 1.99, 1.93, 1.89, 1.86, 1.83, 1.78, 1.73, 1.68, 1.65, 1.62],
    30: [2.88, 2.49, 2.28, 2.14, 2.05, 1.98, 1.93, 1.88, 1.85, 1.82, 1.77, 1.72, 1.67, 1.64, 1.61],
    40: [2.84, 2.44, 2.23, 2.09, 2, 1.93, 1.87, 1.83, 1.79, 1.76, 1.71, 1.66, 1.61, 1.57, 1.54],
    60: [2.79, 2.39, 2.18, 2.04, 1.95, 1.87, 1.82, 1.77, 1.74, 1.71, 1.66, 1.6, 1.54, 1.51, 1.48],
    120: [2.75, 2.35, 2.13, 1.99, 1.9, 1.82, 1.77, 1.72, 1.68, 1.65, 1.6, 1.55, 1.48, 1.45, 1.41],
  },
  '0.05': {
    1: [161.45, 199.5, 215.71, 224.58, 230.16, 233.99, 236.77, 238.88, 240.54, 241.88, 243.91, 245.95, 248.01, 249.05, 250.1],
    2: [18.51, 19, 19.16, 19.25, 19.3, 19.33, 19.35, 19.37, 19.38, 19.4, 19.41, 19.43, 19.45, 19.45, 19.46],
    3: [10.13, 9.55, 9.28, 9.12, 9.01, 8.94, 8.89, 8.85, 8.81, 8.79, 8.74, 8.7, 8.66, 8.64, 8.62],
    4: [7.71, 6.94, 6.59, 6.39, 6.26, 6.16, 6.09, 6.04, 6, 5.96, 5.91, 5.86, 5.8, 5.77, 5.75],
    5: [6.61, 5.79, 5.41, 5.19, 5.05, 4.95, 4.88, 4.82, 4.77, 4.74, 4.68, 4.62, 4.56, 4.53, 4.5],
    6: [5.99, 5.14, 4.76, 4.53, 4.39, 4.28, 4.21, 4.15, 4.1, 4.06, 4, 3.94, 3.87, 3.84, 3.81],
    7: [5.59, 4.74, 4.35, 4.12, 3.97, 3.87, 3.79, 3.73, 3.68, 3.64, 3.57, 3.51, 3.44, 3.41, 3.38],
    8: [5.32, 4.46, 4.07, 3.84, 3.69, 3.58, 3.5, 3.44, 3.39, 3.35, 3.28, 3.22, 3.15, 3.12, 3.08],
    9: [5.12, 4.26, 3.86, 3.63, 3.48, 3.37, 3.29, 3.23, 3.18, 3.14, 3.07, 3.01, 2.94, 2.9, 2.86],
    10: [4.96, 4.1, 3.71, 3.48, 3.33, 3.22, 3.14, 3.07, 3.02, 2.98, 2.91, 2.85, 2.77, 2.74, 2.7],
    11: [4.84, 3.98, 3.59, 3.36, 3.2, 3.09, 3.01, 2.95, 2.9, 2.85, 2.79, 2.72, 2.65, 2.61, 2.57],
    12: [4.75, 3.89, 3.49, 3.26, 3.11, 3, 2.91, 2.85, 2.8, 2.75, 2.69, 2.62, 2.54, 2.51, 2.47],
    13: [4.67, 3.81, 3.41, 3.18, 3.03, 2.92, 2.83, 2.77, 2.71, 2.67, 2.6, 2.53, 2.46, 2.42, 2.38],
    14: [4.6, 3.74, 3.34, 3.11, 2.96, 2.85, 2.76, 2.7, 2.65, 2.6, 2.53, 2.46, 2.39, 2.35, 2.31],
    15: [4.54, 3.68, 3.29, 3.06, 2.9, 2.79, 2.71, 2.64, 2.59, 2.54, 2.48, 2.4, 2.33, 2.29, 2.25],
    16: [4.49, 3.63, 3.24, 3.01, 2.85, 2.74, 2.66, 2.59, 2.54, 2.49, 2.42, 2.35, 2.28, 2.24, 2.19],
    17: [4.45, 3.59, 3.2, 2.96, 2.81, 2.7, 2.61, 2.55, 2.49, 2.45, 2.38, 2.31, 2.23, 2.19, 2.15],
    18: [4.41, 3.55, 3.16, 2.93, 2.77, 2.66, 2.58, 2.51, 2.46, 2.41, 2.34, 2.27, 2.19, 2.15, 2.11],
    19: [4.38, 3.52, 3.13, 2.9, 2.74, 2.63, 2.54, 2.48, 2.42, 2.38, 2.31, 2.23, 2.16, 2.11, 2.07],
    20: [4.35, 3.49, 3.1, 2.87, 2.71, 2.6, 2.51, 2.45, 2.39, 2.35, 2.28, 2.2, 2.12, 2.08, 2.04],
    21: [4.32, 3.47, 3.07, 2.84, 2.68, 2.57, 2.49, 2.42, 2.37, 2.32, 2.25, 2.18, 2.1, 2.05, 2.01],
    22: [4.3, 3.44, 3.05, 2.82, 2.66, 2.55, 2.46, 2.4, 2.34, 2.3, 2.23, 2.15, 2.07, 2.03, 1.98],
    23: [4.28, 3.42, 3.03, 2.8, 2.64, 2.53, 2.44, 2.37, 2.32, 2.27, 2.2, 2.13, 2.05, 2.01, 1.96],
    24: [4.26, 3.4, 3.01, 2.78, 2.62, 2.51, 2.42, 2.36, 2.3, 2.25, 2.18, 2.11, 2.03, 1.98, 1.94],
    25: [4.24, 3.39, 2.99, 2.76, 2.6, 2.49, 2.4, 2.34, 2.28, 2.24, 2.16, 2.09, 2.01, 1.96, 1.92],
    26: [4.23, 3.37, 2.98, 2.74, 2.59, 2.47, 2.39, 2.32, 2.27, 2.22, 2.15, 2.07, 1.99, 1.95, 1.9],
    27: [4.21, 3.35, 2.96, 2.73, 2.57, 2.46, 2.37, 2.31, 2.25, 2.2, 2.13, 2.06, 1.97, 1.93, 1.88],
    28: [4.2, 3.34, 2.95, 2.71, 2.56, 2.45, 2.36, 2.29, 2.24, 2.19, 2.12, 2.04, 1.96, 1.91, 1.87],
    29: [4.18, 3.33, 2.93, 2.7, 2.55, 2.43, 2.35, 2.28, 2.22, 2.18, 2.1, 2.03, 1.94, 1.9, 1.85],
    30: [4.17, 3.32, 2.92, 2.69, 2.53, 2.42, 2.33, 2.27, 2.21, 2.16, 2.09, 2.01, 1.93, 1.89, 1.84],
    40: [4.08, 3.23, 2.84, 2.61, 2.45, 2.34, 2.25, 2.18, 2.12, 2.08, 2, 1.92, 1.84, 1.79, 1.74],
    60: [4, 3.15, 2.76, 2.53, 2.37, 2.25, 2.17, 2.1, 2.04, 1.99, 1.92, 1.84, 1.75, 1.7, 1.65],
    120: [3.92, 3.07, 2.68, 2.45, 2.29, 2.18, 2.09, 2.02, 1.96, 1.91, 1.83, 1.75, 1.66, 1.61, 1.55],
  },
  '0.01': {
    1: [4052.18, 4999.5, 5403.35, 5624.58, 5763.65, 5858.99, 5928.36, 5981.07, 6022.47, 6055.85, 6106.32, 6157.28, 6208.73, 6234.63, 6260.65],
    2: [98.5, 99, 99.17, 99.25, 99.3, 99.33, 99.36, 99.37, 99.39, 99.4, 99.42, 99.43, 99.45, 99.46, 99.47],
    3: [34.12, 30.82, 29.46, 28.71, 28.24, 27.91, 27.67, 27.49, 27.35, 27.23, 27.05, 26.87, 26.69, 26.6, 26.5],
    4: [21.2, 18, 16.69, 15.98, 15.52, 15.21, 14.98, 14.8, 14.66, 14.55, 14.37, 14.2, 14.02, 13.93, 13.84],
    5: [16.26, 13.27, 12.06, 11.39, 10.97, 10.67, 10.46, 10.29, 10.16, 10.05, 9.89, 9.72, 9.55, 9.47, 9.38],
    6: [13.75, 10.92, 9.78, 9.15, 8.75, 8.47, 8.26, 8.1, 7.98, 7.87, 7.72, 7.56, 7.4, 7.31, 7.23],
    7: [12.25, 9.55, 8.45, 7.85, 7.46, 7.19, 6.99, 6.84, 6.72, 6.62, 6.47, 6.31, 6.16, 6.07, 5.99],
    8: [11.26, 8.65, 7.59, 7.01, 6.63, 6.37, 6.18, 6.03, 5.91, 5.81, 5.67, 5.52, 5.36, 5.28, 5.2],
    9: [10.56, 8.02, 6.99, 6.42, 6.06, 5.8, 5.61, 5.47, 5.35, 5.26, 5.11, 4.96, 4.81, 4.73, 4.65],
    10: [10.04, 7.56, 6.55, 5.99, 5.64, 5.39, 5.2, 5.06, 4.94, 4.85, 4.71, 4.56, 4.41, 4.33, 4.25],
    11: [9.65, 7.21, 6.22, 5.67, 5.32, 5.07, 4.89, 4.74, 4.63, 4.54, 4.4, 4.25, 4.1, 4.02, 3.94],
    12: [9.33, 6.93, 5.95, 5.41, 5.06, 4.82, 4.64, 4.5, 4.39, 4.3, 4.16, 4.01, 3.86, 3.78, 3.7],
    13: [9.07, 6.7, 5.74, 5.21, 4.86, 4.62, 4.44, 4.3, 4.19, 4.1, 3.96, 3.82, 3.66, 3.59, 3.51],
    14: [8.86, 6.51, 5.56, 5.04, 4.69, 4.46, 4.28, 4.14, 4.03, 3.94, 3.8, 3.66, 3.51, 3.43, 3.35],
    15: [8.68, 6.36, 5.42, 4.89, 4.56, 4.32, 4.14, 4, 3.89, 3.8, 3.67, 3.52, 3.37, 3.29, 3.21],
    16: [8.53, 6.23, 5.29, 4.77, 4.44, 4.2, 4.03, 3.89, 3.78, 3.69, 3.55, 3.41, 3.26, 3.18, 3.1],
    17: [8.4, 6.11, 5.18, 4.67, 4.34, 4.1, 3.93, 3.79, 3.68, 3.59, 3.46, 3.31, 3.16, 3.08, 3],
    18: [8.29, 6.01, 5.09, 4.58, 4.25, 4.01, 3.84, 3.71, 3.6, 3.51, 3.37, 3.23, 3.08, 3, 2.92],
    19: [8.18, 5.93, 5.01, 4.5, 4.17, 3.94, 3.77, 3.63, 3.52, 3.43, 3.3, 3.15, 3, 2.92, 2.84],
    20: [8.1, 5.85, 4.94, 4.43, 4.1, 3.87, 3.7, 3.56, 3.46, 3.37, 3.23, 3.09, 2.94, 2.86, 2.78],
    21: [8.02, 5.78, 4.87, 4.37, 4.04, 3.81, 3.64, 3.51, 3.4, 3.31, 3.17, 3.03, 2.88, 2.8, 2.72],
    22: [7.95, 5.72, 4.82, 4.31, 3.99, 3.76, 3.59, 3.45, 3.35, 3.26, 3.12, 2.98, 2.83, 2.75, 2.67],
    23: [7.88, 5.66, 4.76, 4.26, 3.94, 3.71, 3.54, 3.41, 3.3, 3.21, 3.07, 2.93, 2.78, 2.7, 2.62],
    24: [7.82, 5.61, 4.72, 4.22, 3.9, 3.67, 3.5, 3.36, 3.26, 3.17, 3.03, 2.89, 2.74, 2.66, 2.58],
    25: [7.77, 5.57, 4.68, 4.18, 3.85, 3.63, 3.46, 3.32, 3.22, 3.13, 2.99, 2.85, 2.7, 2.62, 2.54],
    26: [7.72, 5.53, 4.64, 4.14, 3.82, 3.59, 3.42, 3.29, 3.18, 3.09, 2.96, 2.81, 2.66, 2.58, 2.5],
    27: [7.68, 5.49, 4.6, 4.11, 3.78, 3.56, 3.39, 3.26, 3.15, 3.06, 2.93, 2.78, 2.63, 2.55, 2.47],
    28: [7.64, 5.45, 4.57, 4.07, 3.75, 3.53, 3.36, 3.23, 3.12, 3.03, 2.9, 2.75, 2.6, 2.52, 2.44],
    29: [7.6, 5.42, 4.54, 4.04, 3.73, 3.5, 3.33, 3.2, 3.09, 3, 2.87, 2.73, 2.57, 2.49, 2.41],
    30: [7.56, 5.39, 4.51, 4.02, 3.7, 3.47, 3.3, 3.17, 3.07, 2.98, 2.84, 2.7, 2.55, 2.47, 2.39],
    40: [7.31, 5.18, 4.31, 3.83, 3.51, 3.29, 3.12, 2.99, 2.89, 2.8, 2.66, 2.52, 2.37, 2.29, 2.2],
    60: [7.08, 4.98, 4.13, 3.65, 3.34, 3.12, 2.95, 2.82, 2.72, 2.63, 2.5, 2.35, 2.2, 2.12, 2.03],
    120: [6.85, 4.79, 3.95, 3.48, 3.17, 2.96, 2.79, 2.66, 2.56, 2.47, 2.34, 2.19, 2.03, 1.95, 1.86],
  },
};

function avCrit(a, d1, d2) { const row = AV_F[String(a)] && AV_F[String(a)][d2], i = AV_F1.indexOf(d1); return row && i >= 0 ? row[i] : null; }
function avDecide(f, c) { return f > c ? 'reject' : 'accept'; }
function avSafe(f, c) { return Math.abs(f - c) >= Math.max(0.05, 0.02 * c); }
function avRd(x, d) { return d == null ? x : avR(x, d); }
function avCalc(groups, d) {
  const k = groups.length, ni = groups.map(g => g.length), N = ni.reduce((a, b) => a + b, 0);
  const tot = groups.map(g => g.reduce((a, b) => a + b, 0)), all = tot.reduce((a, b) => a + b, 0);
  const sumsq = groups.reduce((a, g) => a + g.reduce((b, x) => b + x * x, 0), 0), cm = avRd(all * all / N, d);
  const sst = sumsq - cm, sstr = tot.reduce((a, t, i) => a + avRd(t * t / ni[i], d), 0) - cm, sse = sst - sstr;
  return Object.assign({ k, N, ni, tot, means: tot.map((t, i) => t / ni[i]), all, cm, sumsq }, avTable({ k, N, sstr, sse }, d));
}
function avTable(p, d) {
  const df1 = p.k - 1, df2 = p.N - p.k, mstr = avRd(p.sstr / df1, d), mse = avRd(p.sse / df2, d);
  return { df1, df2, dft: p.N - 1, sstr: p.sstr, sse: p.sse, sst: p.sstr + p.sse, mstr, mse, f: mstr / mse };
}
// 빈칸 채우기: 아는 칸에서 모르는 칸을 관계식으로 계속 채운다 (채우지 못하면 그 칸은 undefined)
function avSolve(g, d) {
  const v = Object.assign({}, g), has = k => v[k] != null && isFinite(v[k]);
  for (let round = 0; round < 10; round++) {
    if (!has('df1') && has('k')) v.df1 = v.k - 1;
    if (!has('k') && has('df1')) v.k = v.df1 + 1;
    if (!has('dft') && has('k') && has('n')) v.dft = v.k * v.n - 1;
    if (!has('df1') && has('dft') && has('df2')) v.df1 = v.dft - v.df2;
    if (!has('df2') && has('dft') && has('df1')) v.df2 = v.dft - v.df1;
    if (!has('dft') && has('df1') && has('df2')) v.dft = v.df1 + v.df2;
    if (!has('sstr') && has('mstr') && has('df1')) v.sstr = avRd(v.mstr * v.df1, d);
    if (!has('sse') && has('mse') && has('df2')) v.sse = avRd(v.mse * v.df2, d);
    if (!has('mstr') && has('sstr') && has('df1')) v.mstr = avRd(v.sstr / v.df1, d);
    if (!has('mse') && has('sse') && has('df2')) v.mse = avRd(v.sse / v.df2, d);
    if (!has('sse') && has('sst') && has('sstr')) v.sse = avRd(v.sst - v.sstr, d);
    if (!has('sstr') && has('sst') && has('sse')) v.sstr = avRd(v.sst - v.sse, d);
    if (!has('sst') && has('sstr') && has('sse')) v.sst = avRd(v.sstr + v.sse, d);
    if (!has('f') && has('mstr') && has('mse')) v.f = v.mstr / v.mse;
    if (!has('mse') && has('mstr') && has('f')) v.mse = avRd(v.mstr / v.f, d);
    if (!has('mstr') && has('mse') && has('f')) v.mstr = avRd(v.mse * v.f, d);
  }
  return v;
}
function avNum(v) {
  const s = String(v == null ? '' : v).replace(/\s/g, '').replace(/[−–]/g, '-').replace(/,/g, '');
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? +s : null;
}
function avOk(v, exact, kind) {
  if (kind === 'sel') return v === exact;
  const x = avNum(v);
  if (x === null) return false;
  if (kind === 'int') return x === exact;
  return Math.abs(x - exact) <= 0.01 + 1e-9;
}

// ── 숫자 표기 ──
function avR(x, d) { const k = Math.pow(10, d); return (x < 0 ? -1 : 1) * Math.round(Math.abs(x) * k + 1e-5) / k; }   // 손으로 하듯 반올림 (음수도 크기 기준, 꼭 절반이면 올림)
function avFmt(x, d) { const v = avR(x, d == null ? 4 : d); return (v < 0 ? '−' : '') + String(Math.abs(v)); }
function avA(a) { return a === 0.1 ? '0.10' : String(a); }
function avPick(a) { return a[prRand(0, a.length - 1)]; }
function avU(a, b) { return a + Math.random() * (b - a); }
function avGauss() { let u = 0; while (u === 0) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); }

// ── 문제 상황 ──
const AV_CTX = [
  { what: '교육방법에 따른 시험 성적', factor: '교육방법', unit: '점', base: [65, 80], sd: [4, 10], dec: 0, names: k => Array.from({ length: k }, (_, i) => `방법 ${i + 1}`) },
  { what: '사료에 따른 돼지 무게', factor: '사료', unit: 'kg', base: [25, 35], sd: [1, 3], dec: 1, names: k => 'ABCDE'.slice(0, k).split('').map(c => `사료 ${c}`) },
  { what: '비료에 따른 수확량', factor: '비료', unit: 'kg', base: [40, 60], sd: [2, 6], dec: 0, names: k => 'ABCDE'.slice(0, k).split('').map(c => `비료 ${c}`) },
  { what: '치료제에 따른 회복 기간', factor: '치료제', unit: '일', base: [10, 20], sd: [1, 3], dec: 0, names: k => 'ABCDE'.slice(0, k).split('').map(c => `치료제 ${c}`) },
  { what: '공정에 따른 부품 강도', factor: '공정', unit: 'MPa', base: [8, 15], sd: [0.4, 1.2], dec: 1, names: k => Array.from({ length: k }, (_, i) => `공정 ${i + 1}`) },
];
// 빈칸 채우기 유형: 주어지는 칸 (나머지는 빈칸)
const AV_PATTERNS = [
  { id: 'A', give: ['df1', 'dft', 'sstr', 'sst'], ask: ['k'] },         // 과제 10-7
  { id: 'B', give: ['df1', 'df2', 'mstr', 'mse'], ask: [] },
  { id: 'C', give: ['df1', 'dft', 'sstr', 'f'], ask: [] },
  { id: 'D', give: ['df2', 'dft', 'sse', 'mstr'], ask: ['k'] },
  { id: 'E', give: ['sstr', 'sst'], text: ['k', 'n'], ask: [] },        // 처리 수 · 처리당 관측값 수를 글로 줌
];
const AV_EX = {
  raw: [
    { name: '예10-2', factor: '교육방법', unit: '점', what: '교육방법에 따른 학기말 시험성적', names: ['방법 1', '방법 2', '방법 3', '방법 4'],
      groups: [[65, 87, 73, 79, 81, 69], [75, 69, 83, 81, 72, 79, 90], [59, 78, 67, 62, 83, 76], [94, 89, 80, 88]], alpha: 0.05,
      note: '슬라이드의 "SSE = 1,909.2 − 712.6 = 1,996.6"은 오타입니다. 1,196.6이 맞고, 슬라이드의 MSE 63.0 · F 3.77도 1,196.6으로 계산한 값입니다.' },
    { name: '과제 10-9', factor: '사료', unit: 'kg', what: '사료에 따른 새끼돼지 100일 뒤 무게', names: ['사료 A', '사료 B', '사료 C'],
      groups: [[30.1, 31.6, 25.4, 33.3, 29.0, 30.9, 28.5, 29.3, 31.2, 32.7], [34.5, 30.3, 31.7, 29.0, 30.5, 32.6, 33.1, 31.9, 23.2, 26.7], [28.3, 27.1, 28.3, 30.2, 31.5, 29.4, 30.4, 24.6, 32.3, 28.7]], alpha: 0.05 },
  ],
  fill: [
    { name: '과제 10-7', pattern: 'A', k: 5, N: 35, sstr: 24.7, sse: 37.7, alpha: 0.05 },
  ],
};

// ── 문제 만들기 ──
function avF(key, label, exact, kind, opts) {
  const shown = kind === 'sel' ? (opts.find(o => o[0] === exact) || [, ''])[1] : kind === 'int' ? String(exact) : avFmt(exact);
  return [key, label, shown, kind || 'num', exact, opts || null];
}
const AV_DEC_OPTS = [['reject', 'H₀ 기각'], ['accept', 'H₀ 채택']];
const AV_LABEL = { k: '처리 수 K', df1: '처리 자유도', df2: '오차 자유도', dft: '전체 자유도', sstr: '처리제곱합 SSTr', sse: '오차제곱합 SSE', sst: '총제곱합 SST', mstr: '처리 평균제곱 MSTr', mse: '오차 평균제곱 MSE', f: 'F' };
const AV_INT = { k: 1, df1: 1, df2: 1, dft: 1, n: 1 };
function avMake(ex) {
  let mode = AV.opt.mode;
  if (mode === 'mix') mode = avPick(['raw', 'fill']);
  let S = null;
  if (ex) {
    const list = AV_EX[mode], i = AV.exIdx[mode] = ((AV.exIdx[mode] == null ? -1 : AV.exIdx[mode]) + 1) % list.length;
    S = avBuild(mode, list[i]);
  } else {
    for (let tries = 0; tries < 400 && !S; tries++) S = avBuild(mode, null);
    if (!S) S = avBuild(mode, AV_EX[mode][0]);
  }
  S.vals = {}; S.marks = null; S.revealed = false;
  return S;
}
function avBuild(mode, ex) {
  const S = { mode, name: ex ? ex.name : '', note: ex && ex.note || '' };
  S.alpha = ex ? ex.alpha : avPick(AV_ALPHAS);
  if (mode === 'raw') { if (!avBuildRaw(S, ex)) return null; }
  else if (!avBuildFill(S, ex)) return null;
  S.crit = avCrit(S.alpha, S.t.df1, S.t.df2);
  if (S.crit == null) return null;
  S.dec = avDecide(S.t.f, S.crit);
  if (!ex && !avSafe(S.t.f, S.crit)) return null;
  S.fields = avFields(S);
  if (!ex && !avStable(S)) return null;
  return S;
}
function avStable(S) {
  const F = S.fields.filter(f => f[3] === 'num' && f[0] !== 'crit');
  return [3, 4].every(d => {
    const a = S.mode === 'raw' ? avCalc(S.groups, d) : avSolve(S.given, d);
    return F.every(([k, , , , exact]) => Math.abs(avR(a[k], 2) - exact) <= 0.0095);
  });
}
function avBuildRaw(S, ex) {
  if (ex) {
    S.ctx = { what: ex.what, factor: ex.factor, unit: ex.unit }; S.names = ex.names.slice(); S.groups = ex.groups.map(g => g.slice());
  } else {
    const c = avPick(AV_CTX), k = avPick([3, 3, 4, 4, 5]), base = avU(c.base[0], c.base[1]), sd = avU(c.sd[0], c.sd[1]);
    S.ctx = { what: c.what, factor: c.factor, unit: c.unit }; S.names = c.names(k);
    const eff = avU(0, 1.6) * sd;   // 처리 효과의 크기 (0이면 차이 없음)
    S.groups = [];
    for (let i = 0; i < k; i++) {
      const n = prRand(3, k >= 5 ? 5 : 7), mu = base + eff * avGauss(), g = [];
      for (let j = 0; j < n; j++) g.push(avR(mu + sd * avGauss(), c.dec));
      S.groups.push(g);
    }
    if (S.groups.reduce((a, g) => a + g.length, 0) > 30) return false;
  }
  S.c = avCalc(S.groups); S.t = S.c;
  return S.c.sse > 1e-9;
}
function avBuildFill(S, ex) {
  let pat, k, N, sstr, sse;
  if (ex) { pat = AV_PATTERNS.find(p => p.id === ex.pattern); k = ex.k; N = ex.N; sstr = ex.sstr; sse = ex.sse; }
  else {
    pat = avPick(AV_PATTERNS);
    k = prRand(3, 6);
    if (pat.id === 'E') { const n = prRand(3, 10); N = k * n; }
    else N = k + avPick([8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 24, 25, 27, 28, 30, 40, 60]);
    if (avCrit(0.05, k - 1, N - k) == null) return false;
    const df1 = k - 1, df2 = N - k;
    if (pat.id === 'B' || pat.id === 'D') {   // 평균제곱이 주어지는 유형: MS를 깔끔한 수로 정하고 SS = MS × 자유도
      const mse = avR(avU(1, 60), 2), f = Math.exp(avU(-0.5, 2.2)), mstr = avR(mse * f, 2);
      sstr = avR(mstr * df1, 6); sse = avR(mse * df2, 6);
      S.given = pat.id === 'B' ? { df1, df2, mstr, mse } : { df2, dft: N - 1, sse: avR(sse, 2), mstr };
      if (pat.id === 'D') sse = S.given.sse;
    } else {
      const mse = avU(1, 60), f = Math.exp(avU(-0.5, 2.2));
      sse = avR(mse * df2, 1); sstr = avR(mse * f * df1, 1);
      if (!(sse > 0 && sstr > 0)) return false;
    }
  }
  const full = avTable({ k, N, sstr, sse });
  const all = Object.assign({ k, n: N / k }, full);
  if (!S.given) {
    S.given = {};
    pat.give.forEach(key => { S.given[key] = all[key]; });
    if (pat.id === 'C') S.given.f = avR(full.f, 3);   // F는 소수 셋째 자리로 반올림해서 준다 → 아래 값은 준 F로 계산
    (pat.text || []).forEach(key => { S.given[key] = all[key]; });
  }
  S.pattern = pat.id;
  S.solved = avSolve(S.given);
  S.t = { df1: S.solved.df1, df2: S.solved.df2, f: S.solved.f };
  S.need = ['df1', 'df2', 'dft', 'sstr', 'sse', 'sst', 'mstr', 'mse', 'f'].filter(key => S.given[key] == null);
  S.ask = (pat.ask || []).filter(key => S.given[key] == null);
  if (S.need.concat(S.ask).some(key => S.solved[key] == null || !isFinite(S.solved[key]))) return false;
  if (S.solved.sse <= 0 || S.solved.sstr <= 0 || S.solved.mse <= 0) return false;
  return true;
}
function avFields(S) {
  const F = [];
  if (S.mode === 'raw') {
    const t = S.t;
    F.push(avF('sstr', AV_LABEL.sstr, t.sstr), avF('sse', AV_LABEL.sse, t.sse), avF('sst', AV_LABEL.sst, t.sst));
    F.push(avF('df1', AV_LABEL.df1, t.df1, 'int'), avF('df2', AV_LABEL.df2, t.df2, 'int'), avF('dft', AV_LABEL.dft, t.dft, 'int'));
    F.push(avF('mstr', AV_LABEL.mstr, t.mstr), avF('mse', AV_LABEL.mse, t.mse), avF('f', AV_LABEL.f, t.f));
  } else {
    S.ask.forEach(key => F.push(avF(key, AV_LABEL[key], S.solved[key], 'int')));
    S.need.forEach(key => F.push(avF(key, AV_LABEL[key], S.solved[key], AV_INT[key] ? 'int' : 'num')));
  }
  F.push(avF('crit', `임계값 F (표)`, S.crit));
  F.push(avF('dec', '결론', S.dec, 'sel', AV_DEC_OPTS));
  return F;
}

// ── 화면 ──
let AV = null;
const AV_CSS = `
  .av-given { font-size: 15px; line-height: 1.85; }
  .av-given b { font-family: var(--mono); font-weight: 600; }
  .av-data { overflow-x: auto; margin: 6px 0; }
  .av-data table, .av-anova { border-collapse: collapse; font-family: var(--mono); font-size: 13px; }
  .av-data th, .av-data td, .av-anova th, .av-anova td { padding: 4px 10px; border-bottom: 1px solid var(--line2); text-align: center; white-space: nowrap; }
  .av-data th, .av-anova th { color: var(--sub); font-weight: 600; font-size: 12px; }
  .av-anova td.blank { color: var(--sub); }
  .av-tbox { background: var(--bg); border-radius: 12px; padding: 8px 12px; margin-top: 10px; overflow-x: auto; }
  .av-tbox .cap { font-size: 12px; color: var(--sub); margin-bottom: 2px; }
  .av-tbox table { border-collapse: collapse; font-family: var(--mono); font-size: 12.5px; }
  .av-tbox th, .av-tbox td { padding: 3px 8px; text-align: center; white-space: nowrap; }
  .av-tbox th { color: var(--sub); font-weight: 600; }
  .av-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 14px 18px; margin-top: 12px; }
  .av-grid .pr-num { width: 100%; text-align: left; font-family: var(--mono); }
  .av-grid select.pr-num { font-family: inherit; }
  .av-steps { font-family: var(--mono); font-size: 13px; line-height: 1.9; }
  .av-calc { background: var(--card); border-radius: 10px; padding: 8px 12px; margin: 6px 0 0; font-family: var(--mono); font-size: 12.5px; line-height: 1.7; white-space: pre-wrap; overflow-x: auto; }
  .av-note { margin-top: 8px; font-size: 12.5px; color: var(--sub); }
  .av-tip { font-size: 12px; color: var(--sub); line-height: 1.7; margin-top: 6px; }
  .av-h4 { font-weight: 700; margin: 10px 0 2px; font-size: 13px; }
`;
function avLoadOpt() {
  const d = { mode: 'raw' };
  try { const o = Object.assign(d, JSON.parse(localStorage.getItem('avOpt') || '{}')); if (!AV_MODES.some(m => m[0] === o.mode)) o.mode = 'raw'; return o; } catch (e) { return d; }
}
function avSaveOpt() { try { localStorage.setItem('avOpt', JSON.stringify(AV.opt)); } catch (e) { /* 무시 */ } }
function avMount(root) {
  AV = { opt: avLoadOpt(), st: null, exIdx: {} };
  root.innerHTML = `<style>${AV_CSS}</style>
    <div class="pr-card">
      <div class="pr-seg" id="av-modes"></div>
      <div class="pr-sub" style="margin-top:8px">숫자 칸은 소수 둘째 자리까지 맞으면 정답(절대오차 0.01), 자유도는 정수. 계산기 값을 반올림하지 말고 그대로 이어서 쓰세요(적는다면 소수 넷째 자리까지). 이 연습의 <b>SSTr</b> = 강의의 처리제곱합 SST, <b>SST</b> = 강의의 총제곱합 TSS입니다. 입력칸에서 Enter = 채점, 채점 뒤 Enter = 다음 문제.</div>
    </div>
    <div id="av-main"></div>`;
  avDrawModes();
  avNext();
}
function avDrawModes() {
  document.getElementById('av-modes').innerHTML = AV_MODES.map(([id, nm]) =>
    `<button class="${AV.opt.mode === id ? 'active' : ''}" onclick="avSetMode('${id}')">${nm}</button>`).join('');
}
function avSetMode(m) { AV.opt.mode = m; avSaveOpt(); avDrawModes(); avNext(); }
function avNext() { AV.st = avMake(false); avRender(); }
function avExample() { AV.st = avMake(true); avRender(); }
function avKeyDown(e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (AV.st.marks || AV.st.revealed) avNext(); else avCheck(); } }
function avCheck() { const S = AV.st; S.marks = {}; S.fields.forEach(([k, , , kind, exact]) => { S.marks[k] = avOk(S.vals[k], exact, kind); }); avRender(); }
function avReveal() { const S = AV.st; S.revealed = true; S.marks = null; S.fields.forEach(([k, , shown, kind, exact]) => { S.vals[k] = kind === 'sel' ? exact : shown; }); avRender(); }

// ── 문제 글 ──
// 분산분석표: vals[칸] 이 있으면 숫자, 없으면 빈칸(?)
function avAnova(get) {
  const cell = k => { const v = get(k); return v == null ? '<td class="blank">?</td>' : `<td>${typeof v === 'string' ? v : avFmt(v)}</td>`; };
  return `<div class="av-data"><table class="av-anova"><tr><th>변인</th><th>자유도</th><th>제곱합 SS</th><th>평균제곱 MS</th><th>F</th></tr>
    <tr><th>처리</th>${cell('df1')}${cell('sstr')}${cell('mstr')}${cell('f')}</tr>
    <tr><th>오차</th>${cell('df2')}${cell('sse')}${cell('mse')}<td></td></tr>
    <tr><th>전체</th>${cell('dft')}${cell('sst')}<td></td><td></td></tr></table></div>`;
}
function avGiven(S) {
  let h = '';
  if (S.mode === 'raw') {
    const c = S.ctx, maxN = Math.max.apply(null, S.groups.map(g => g.length));
    h += `<div>${escHtml(c.what)}${c.unit ? ' (단위 ' + escHtml(c.unit) + ')' : ''}. ${S.groups.length}개 처리집단에 실험단위를 랜덤하게 배정한 완전확률화 계획이다.</div>`;
    h += `<div class="av-data"><table><tr><th>${escHtml(c.factor)}</th>${S.names.map(n => `<th>${escHtml(n)}</th>`).join('')}</tr>`;
    for (let j = 0; j < maxN; j++) h += `<tr><th></th>${S.groups.map(g => `<td>${g[j] == null ? '' : avFmt(g[j], 6)}</td>`).join('')}</tr>`;
    h += `</table></div><div>처리 평균이 모두 같은지(H₀: μ₁ = … = μ<sub>${S.groups.length}</sub>) 분산분석표를 만들어 유의수준 α = <b>${S.alpha.toFixed(2)}</b>${S.alpha === 0.1 ? '으로' : '로'} 검정하라.</div>`;
  } else {
    const g = S.given;
    h += `<div>완전확률화 계획법(일원분류)의 분산분석표 일부이다.${g.k != null && g.n != null ? ` 처리는 <b>${g.k}</b>개이고 처리마다 관측값이 <b>${g.n}</b>개씩이다.` : ''}</div>`;
    h += avAnova(k => g[k]);
    h += `<div>표의 빈칸을 채우고, 처리 평균이 모두 같은지 유의수준 α = <b>${S.alpha.toFixed(2)}</b>${S.alpha === 0.1 ? '으로' : '로'} 검정하라.${S.pattern === 'C' ? ' (F는 소수 셋째 자리로 반올림한 값이다 — 이 값을 그대로 써서 계산)' : ''}</div>`;
  }
  return `<div class="av-given">${h}</div>${avTableBox(S)}`;
}
function avTableBox(S) {
  const d1 = S.t.df1, d2 = S.t.df2, cols = [d1 - 1, d1, d1 + 1].filter(x => AV_F1.includes(x));
  const i2 = AV_F2.indexOf(d2), rows = [AV_F2[i2 - 1], d2, AV_F2[i2 + 1]].filter(x => x != null);
  return `<div class="av-tbox"><div class="cap">F 분포표 (F<sub>α</sub>(분자 자유도, 분모 자유도): 오른쪽 넓이가 α인 값) — 유의수준 ${avA(S.alpha)}</div>
    <table><tr><th>분모 \\ 분자</th>${cols.map(c => `<th>${c}</th>`).join('')}</tr>${rows.map(r => `<tr><th>${r}</th>${cols.map(c => `<td>${avCrit(S.alpha, c, r)}</td>`).join('')}</tr>`).join('')}</table></div>`;
}

// ── 풀이 · 계산기 입력 ──
const AV_TIP = `<div class="av-tip">→ A 는 결과가 보일 때 SHIFT RCL (−) 로 A에 저장(B = SHIFT RCL °'", M = SHIFT RCL M+), 식 안의 ALPHA A 는 ALPHA (−).
    [n] [x̄] [sx] 는 STAT 모드(MODE 3 1)에서 SHIFT 1 → Var (σx 가 아니라 <b>sx</b>). M+ 는 나온 값을 M에 더한다. F 분포는 계산기에 없으니 표 값으로 판정한다.</div>`;
function avExplain(S) {
  const L = [], C = [], F = avFmt;
  if (S.mode === 'raw') {
    const c = S.c, k = c.k;
    L.push(`가설: H₀: μ₁ = … = μ<sub>${k}</sub> vs H₁: 적어도 하나는 다르다`);
    L.push(`집단별 n · 합 · 평균: ${S.names.map((n, i) => `${escHtml(n)} ${c.ni[i]}개 · ${F(c.tot[i])} · ${F(c.means[i])}`).join(' / ')}`);
    L.push(`N = ${c.N}, CM = (ΣΣx)² ÷ N = ${F(c.all)}² ÷ ${c.N} = ${F(c.cm)}`);
    L.push(`SST = ΣΣx² − CM = ${F(c.sumsq)} − ${F(c.cm)} = <b>${F(c.sst)}</b>`);
    L.push(`SSTr = Σ Tᵢ²/nᵢ − CM = ${c.tot.map((t, i) => `${F(t)}²/${c.ni[i]}`).join(' + ')} − ${F(c.cm)} = <b>${F(c.sstr)}</b>`);
    L.push(`SSE = SST − SSTr = ${F(c.sst)} − ${F(c.sstr)} = <b>${F(c.sse)}</b>`);
    L.push(`자유도: 처리 K − 1 = <b>${c.df1}</b>, 오차 N − K = <b>${c.df2}</b>, 전체 N − 1 = <b>${c.dft}</b>`);
    L.push(`MSTr = ${F(c.sstr)} ÷ ${c.df1} = <b>${F(c.mstr)}</b>, MSE = ${F(c.sse)} ÷ ${c.df2} = <b>${F(c.mse)}</b>, F = MSTr ÷ MSE = <b>${F(c.f)}</b>`);
    C.push('① 0 = 다음 SHIFT RCL M+                    (M 비우기)');
    C.push(`② MODE 3 1 → ${c.N}개 전부 입력 → AC`, `   [n] =                                 → ${c.N} 확인`, `   ([n] − 1) × [sx]² =                   → A     [SST = ${F(c.sst, 6)}]`);
    S.groups.forEach((g, i) => {
      const ss = g.reduce((a, x) => a + (x - c.means[i]) * (x - c.means[i]), 0);
      C.push(i === 0 ? `③ SHIFT 1 → Data → SHIFT 1 → Edit → Del-A → ${S.names[i]} ${g.length}개 → AC`
        : `   Del-A → ${S.names[i]} ${g.length}개 → AC → ▲로 같은 식 불러와`);
      C.push(`   ([n] − 1) × [sx]² =  M+                       [${F(ss, 6)}]   x̄ = ${F(c.means[i], 6)}`);
    });
    C.push(`   ALPHA M =                                [SSE = ${F(c.sse, 6)}]`, `④ ALPHA A − ALPHA M =                    → B     [SSTr = ${F(c.sstr, 6)}]`,
      `⑤ ALPHA B ÷ ${c.df1} =                          [MSTr = ${F(c.mstr, 6)}]`, `   ALPHA M ÷ ${c.df2} =                         [MSE = ${F(c.mse, 6)}]`,
      `   (ALPHA B ÷ ${c.df1}) ÷ (ALPHA M ÷ ${c.df2}) =           [F = ${F(c.f)}]`);
  } else {
    const g = S.given, v = S.solved, has = k => g[k] != null;
    L.push('가설: H₀: 처리 평균이 모두 같다 vs H₁: 적어도 하나는 다르다');
    const steps = [], seen = new Set(Object.keys(g));
    const add = (key, txt, calc) => { if (!seen.has(key)) { seen.add(key); steps.push(txt); if (calc) C.push(calc); } };
    // 주어진 칸의 종류에 맞춰 구하는 순서를 적는다 (avSolve 와 같은 관계식)
    for (let round = 0; round < 6; round++) {
      if (seen.has('k') && seen.has('n')) add('dft', `전체 자유도 = K × n − 1 = ${v.k} × ${v.n} − 1 = <b>${v.dft}</b>`);
      if (seen.has('k')) add('df1', `처리 자유도 = K − 1 = <b>${v.df1}</b>`);
      if (seen.has('dft') && seen.has('df1')) add('df2', `오차 자유도 = 전체 − 처리 = ${v.dft} − ${v.df1} = <b>${v.df2}</b>`);
      if (seen.has('dft') && seen.has('df2')) add('df1', `처리 자유도 = 전체 − 오차 = ${v.dft} − ${v.df2} = <b>${v.df1}</b>`);
      if (seen.has('df1') && seen.has('df2')) add('dft', `전체 자유도 = ${v.df1} + ${v.df2} = <b>${v.dft}</b>`);
      if (seen.has('df1') && (S.ask.includes('k'))) add('k', `처리 수 K = 처리 자유도 + 1 = <b>${v.k}</b>`);
      if (seen.has('mstr') && seen.has('df1')) add('sstr', `SSTr = MSTr × 처리 자유도 = ${F(v.mstr)} × ${v.df1} = <b>${F(v.sstr)}</b>`, `${F(v.mstr, 6)} × ${v.df1} =          [SSTr = ${F(v.sstr, 6)}]`);
      if (seen.has('mse') && seen.has('df2')) add('sse', `SSE = MSE × 오차 자유도 = ${F(v.mse)} × ${v.df2} = <b>${F(v.sse)}</b>`, `${F(v.mse, 6)} × ${v.df2} =          [SSE = ${F(v.sse, 6)}]`);
      if (seen.has('sst') && seen.has('sstr')) add('sse', `SSE = SST − SSTr = ${F(v.sst)} − ${F(v.sstr)} = <b>${F(v.sse)}</b>`, `${F(v.sst, 6)} − ${F(v.sstr, 6)} =        → B     [SSE = ${F(v.sse, 6)}]`);
      if (seen.has('sstr') && seen.has('df1')) add('mstr', `MSTr = SSTr ÷ 처리 자유도 = ${F(v.sstr)} ÷ ${v.df1} = <b>${F(v.mstr)}</b>`, `${F(v.sstr, 6)} ÷ ${v.df1} =          [MSTr = ${F(v.mstr, 6)}]`);
      if (seen.has('sse') && seen.has('df2')) add('mse', `MSE = SSE ÷ 오차 자유도 = ${F(v.sse)} ÷ ${v.df2} = <b>${F(v.mse)}</b>`, `${has('sse') ? F(v.sse, 6) : 'ALPHA B'} ÷ ${v.df2} =        → M     [MSE = ${F(v.mse, 6)}]`);
      if (seen.has('sstr') && seen.has('sse')) add('sst', `SST = SSTr + SSE = ${F(v.sstr)} + ${F(v.sse)} = <b>${F(v.sst)}</b>`, `${F(v.sstr, 6)} + ${F(v.sse, 6)} =        [SST = ${F(v.sst, 6)}]`);
      if (seen.has('mstr') && seen.has('f')) add('mse', `MSE = MSTr ÷ F = ${F(v.mstr)} ÷ ${F(v.f)} = <b>${F(v.mse)}</b>`, `${F(v.mstr, 6)} ÷ ${F(v.f, 6)} =        → M     [MSE = ${F(v.mse, 6)}]`);
      if (seen.has('mse') && seen.has('df2')) add('sse', `SSE = MSE × 오차 자유도 = ${F(v.mse)} × ${v.df2} = <b>${F(v.sse)}</b>`, `ALPHA M × ${v.df2} =          [SSE = ${F(v.sse, 6)}]`);
      if (seen.has('mstr') && seen.has('mse')) add('f', `F = MSTr ÷ MSE = ${F(v.mstr)} ÷ ${F(v.mse)} = <b>${F(v.f)}</b>`, `${F(v.mstr, 6)} ÷ ${has('mse') ? F(v.mse, 6) : 'ALPHA M'} =        [F = ${F(v.f)}]`);
    }
    steps.forEach(x => L.push(x));
  }
  const t = S.t, inside = S.dec === 'reject';
  L.push(`표에서 찾을 값: F<sub>${avA(S.alpha)}</sub>(${t.df1}, ${t.df2}) = ${S.crit}`);
  L.push(`판정: F = ${F(t.f)} ${inside ? '>' : '≤'} ${S.crit} → <b>H₀ ${inside ? '기각' : '채택'}</b> — 처리 평균이 모두 같다고 ${inside ? '볼 수 없다' : '할 수 있다(다르다고 할 수 없다)'}`);
  const tbl = S.mode === 'raw' ? avAnova(k => S.t[k]) : avAnova(k => S.solved[k]);
  return `<div class="av-steps">${L.map((x, i) => `(${i + 1}) ${avLt(x)}`).join('<br>')}</div>
    <div class="av-h4">분산분석표</div>${tbl}
    ${C.length ? `<div class="av-h4">계산기 입력 (fx-570ES PLUS${S.mode === 'raw' ? ', STAT 모드' : ''})</div><div class="av-calc">${C.join('\n').replace(/ {4,}/g, '   ')}</div>${AV_TIP}` : ''}
    ${S.note ? `<div class="av-note">※ ${escHtml(S.note)}</div>` : ''}`;
}
function avLt(s) { return s.replace(/ < /g, ' &lt; ').replace(/ > /g, ' &gt; '); }   // 글 속 부등호 (태그와 헷갈리지 않게)
function avRender() {
  const S = AV.st, F = S.fields, done = S.marks || S.revealed, title = AV_MODES.find(m => m[0] === S.mode)[1];
  let summary = '';
  if (S.marks) {
    const ok = F.filter(f => S.marks[f[0]]).length;
    summary = `<div class="pr-result ${ok === F.length ? 'good' : 'bad'}"><b>${ok === F.length ? '모두 정답입니다!' : '채점 결과'}</b> ${ok} / ${F.length} 정답</div>`;
  }
  const inp = ([k, l, , kind, , opts]) => {
    const mk = S.marks && k in S.marks ? (S.marks[k] ? ' ok' : ' ng') : '';
    const v = S.vals[k] == null ? '' : S.vals[k];
    if (kind === 'sel') return `<label class="pr-f">${escHtml(l)}<select class="pr-num${mk}" onchange="AV.st.vals['${k}'] = this.value" onkeydown="avKeyDown(event)">
      <option value="">고르세요</option>${opts.map(([ov, ol]) => `<option value="${ov}" ${v === ov ? 'selected' : ''}>${escHtml(ol)}</option>`).join('')}</select></label>`;
    return `<label class="pr-f">${escHtml(l)}<input class="pr-num${mk}" value="${escHtml(v)}" spellcheck="false" autocomplete="off" inputmode="decimal"
      oninput="AV.st.vals['${k}'] = this.value" onkeydown="avKeyDown(event)"></label>`;
  };
  document.getElementById('av-main').innerHTML = `<div class="pr-card">
    <h3 class="pr-h">📊 ${title}${S.name ? ` — ${escHtml(S.name)}` : ''}</h3>
    ${avGiven(S)}
    <div class="av-grid">${F.map(inp).join('')}</div>
    ${summary}
    <div class="pr-actions">
      <button class="pr-btn" onclick="avCheck()">채점하기</button>
      <button class="pr-btn ghost" onclick="avReveal()">정답 보기</button>
      <button class="pr-btn" onclick="avNext()">다음 문제 →</button>
      <button class="pr-btn ghost" onclick="avExample()">강의 · 과제 예제</button></div>
    ${done ? `<div class="pr-answer"><b>풀이</b>${avExplain(S)}</div>` : ''}</div>`;
}

registerPractice({
  id: 'anova1', subject: '확률및통계', exams: ['기말고사'], icon: '📊', title: '일원 분산분석 연습',
  desc: '자료 표에서 SSTr · SSE · SST · 자유도 · MS · F를 구해 분산분석표를 만들고 F 검정으로 결론을 내리거나, 일부만 주어진 분산분석표의 빈칸을 채우세요 — 숫자를 바꿔 끝없이, 칸별 채점, 풀이와 계산기 입력 순서 (강의 10장 10.2절)',
  mount: avMount,
  onEnter(e) { if (AV && AV.st && (AV.st.marks || AV.st.revealed)) { e.preventDefault(); avNext(); } },
});
