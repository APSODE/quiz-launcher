// 8_RAID.js — quiz_launcher 플러그인: RAID 계산 연습 (용량 · 저장 효율 · 고장 허용 · 읽기/쓰기 속도, 최소 디스크 수, 레벨 고르기, 배치 그림)
// 실행기가 일반 <script>로 실행한다. 실행기 공통 함수(escHtml, prRand, registerPractice 등)를 전역으로 쓴다.
// 문항 데이터 없이 문제를 무작위로 만든다. 최상위 이름은 모두 rd / RD 접두어.
// 규칙은 강의 12장(RAID) 슬라이드 기준이다. N = 디스크 수, S = 디스크 하나 용량, G = 그룹 수(50 · 60).
//   레벨     최소 디스크   사용 가능 용량        고장 허용        읽기 / 쓰기 (디스크 1개의 몇 배)
//   RAID 0   2            N × S                0               N / N
//   RAID 1   2            S                    N − 1           N / 1 (쓰기는 이득 없음)
//   RAID 2   3            (1 − log₂(N+1)/N) × N × S  1          강의 표 "Depends" → 속도 문제는 내지 않는다
//   RAID 3   3            (N − 1) × S          1               N − 1 / N − 1 (단, 패리티 계산으로 저하)
//   RAID 4   3            (N − 1) × S          1               N − 1 / N − 1
//   RAID 5   3            (N − 1) × S          1               N − 1 / N − 1
//   RAID 6   4            (N − 2) × S          2               N − 2 / N − 2
//   RAID 10  4 (짝수)      (N / 2) × S          최소 1           N / N/2
//   RAID 01  4 (짝수)      (N / 2) × S          최소 1           N / N/2
//   RAID 50  6 (그룹당 3)  (N − G) × S          최소 1           N − G / 1 (쓰기는 이득 없음)
//   RAID 60  8 (그룹당 4)  (N − 2G) × S         최소 2           N − 2G / 1
//   저장(용량) 효율 = 사용 가능 용량 ÷ (N × S). 고장 허용은 "어떤 디스크가 고장 나도 보장되는 수"(강의의 '최소 k개').
//
// 강의 값이 일반 교과서 · 위키백과와 다르거나 애매해서 정한 기준:
//   - RAID 5 · 6 읽기: 위키백과 표는 n 이지만 강의 슬라이드(p.17)에서 교수님이 n → n−1, n → n−2 로 고쳐 적었다. 강의를 따른다.
//   - RAID 5 · 6 쓰기: 위키백과는 "single sector 1/4 · 1/6, full stripe n−1 · n−2". 강의 본문(p.14 · p.16)은 "속도 3배 (N−1)",
//     "2배 (N−2) 단, 패리티 계산으로 저하" 하나뿐이라 쓰기도 N−1 · N−2 로 본다. RAID 3 · 4 도 같다(p.11 · p.12, 표 n−1).
//   - RAID 1 고장 허용은 강의대로 N − 1 (4개 → 3개). 용량은 디스크 수와 관계없이 S (p.29 "디스크 6개 중 5개를 복제").
//   - RAID 2: 강의 표(p.17)의 효율 1 − (1/n)·log₂(n+1) 을 쓴다. n + 1 이 2의 거듭제곱일 때만(3 · 7 · 15 …) 디스크 수가 정수로
//     맞아서 그때만 허용한다. 무작위 문제는 강의 그림(p.10)대로 7개(데이터 4 + ECC 3)만 낸다. 고장 허용은 강의 "1개 에러 복구 가능".
//     본문의 "M+1개 데이터 디스크 + M개 패리티 디스크"는 7개(M=3)에서만 표 공식과 맞는다.
//   - RAID 01: 강의(p.19)는 구성 그림과 최소 4개만 주고 수치는 RAID 10 슬라이드(p.20)에만 있다. 같은 미러링 · 스트라이핑 조합이므로
//     용량 · 속도 · 고장 허용(최소 1개)을 RAID 10 과 같게 본다. 미러는 2벌(디스크를 반씩 나눔).
//   - RAID 50 · 60 읽기: 슬라이드(p.22 · p.23)에 "읽기 4배 (N)"이라고 적혀 있지만 디스크는 6개 · 8개라 괄호와 숫자가 맞지 않는다.
//     숫자(4배)를 따라 데이터 디스크 수 N − G, N − 2G 로 본다(해설에 함께 적는다). 쓰기는 강의대로 1배(No gain).
//   - RAID 10 · 01 · 50 · 60 의 고장 허용은 강의 표기 '최소 k개'를 정답으로 한다. 해설에는 고장 위치가 좋을 때 버틸 수 있는 최대 수
//     (10 · 01: N/2, 50: G, 60: 2G)를 참고로만 적는다(채점하지 않음).
//   - 용량 단위는 TB(설정으로 GB 섞기). 1TB = 1000GB(디스크 표기 단위)로 계산한다.
//
// ════════════════════════════════════════════════════════
//  계산 (순수 함수 — tools/os-raid-calc.js 가 vm 에서 불러 참조 구현과 비교한다)
//   RD_LEVELS                 레벨 목록 [{ id, name, min, unit, desc }] (id = '0' '1' '2' '3' '4' '5' '6' '10' '01' '50' '60')
//   rdCheck(level, n, g)      구성 오류 문자열(정상이면 ''). 최소 디스크 수 · 짝수 · 그룹 나눔 · RAID 2 디스크 수
//   rdCalc(level, n, s, g)    s = 디스크 하나 용량(GB 정수) → { ok, err, data(데이터 디스크 수, RAID 2 는 4 처럼 정수), cap(GB), effNum, effDen(약분한 분수),
//                               effPct(소수 둘째 자리 반올림), tol, tolMax, read, write(RAID 2 는 null), f: { cap, eff, tol, read, write } 공식 문자열 }
//   rdLayout(level, n, g, rows) 배치 그림 → { groups: [{ name, from, to }], rows: [[{ t: 'A1', k: 'd'|'p'|'m' }...]] } (k: 데이터 · 패리티 · 복제본)
//   rdMinDisks(level, need, s, g) 사용 가능 용량 ≥ need(GB) 인 가장 작은 유효 디스크 수(g 는 그룹 수 고정, 불가능하면 null)
//   rdPickLevels(n, s, need, tol, cands) 조건(용량 ≥ need, 보장 고장 허용 ≥ tol)을 만족하는 레벨 id 배열 (50 · 60 은 그룹 2개)
//   rdParseSize(v, unit) / rdParsePct(v) / rdParseInt(v)   입력 해석 (실패 = null). 크기는 GB, 단위 없으면 unit('TB'|'GB')
//   rdFmtSize(gb)             '6TB' · '1.5TB' · '500GB'
//   RD_EXAMPLES               강의 예제 (정답은 슬라이드와 같아야 한다)
// ════════════════════════════════════════════════════════
const RD_LEVELS = [
  { id: '0', name: 'RAID 0', min: 2, unit: '블록 스트라이핑', desc: '스트라이핑(Striping). 데이터를 나눠 여러 디스크에 동시에 저장합니다. 중복이 없어 디스크 하나만 고장 나도 데이터를 잃습니다.' },
  { id: '1', name: 'RAID 1', min: 2, unit: '미러링', desc: '미러링(Mirroring). 같은 데이터를 모든 디스크에 복제합니다. 읽기는 N배, 쓰기는 이득이 없습니다.' },
  { id: '2', name: 'RAID 2', min: 3, unit: '비트 스트라이핑', desc: '비트 단위 스트라이핑 + 해밍 코드(ECC). 1개 에러 복구 가능. 계산 시간이 많이 들어 현재는 쓰지 않습니다.' },
  { id: '3', name: 'RAID 3', min: 3, unit: '바이트 스트라이핑', desc: '바이트 단위 스트라이핑 + 패리티 디스크 1개(전용). 바이트 단위로 작게 처리하는 비효율 때문에 현재는 쓰지 않습니다.' },
  { id: '4', name: 'RAID 4', min: 3, unit: '블록 스트라이핑', desc: '블록 단위 스트라이핑 + 패리티 디스크 1개(전용). 패리티 디스크에 쓰기가 몰리는 비효율 때문에 현재는 쓰지 않습니다.' },
  { id: '5', name: 'RAID 5', min: 3, unit: '블록 스트라이핑', desc: '블록 단위 스트라이핑 + 패리티(분산). 패리티를 모든 디스크에 돌아가며 저장합니다. 1개 에러 복구 가능.' },
  { id: '6', name: 'RAID 6', min: 4, unit: '블록 스트라이핑', desc: '블록 단위 스트라이핑 + 이중 패리티(분산). 2개 에러 복구 가능.' },
  { id: '10', name: 'RAID 10 (1+0)', min: 4, unit: '중첩', desc: '중첩 RAID. 2개씩 미러링(RAID 1)한 묶음들을 다시 스트라이핑(RAID 0)합니다.' },
  { id: '01', name: 'RAID 01 (0+1)', min: 4, unit: '중첩', desc: '중첩 RAID. 스트라이핑(RAID 0) 묶음 2벌을 미러링(RAID 1)합니다.' },
  { id: '50', name: 'RAID 50 (5+0)', min: 6, unit: '중첩', desc: '중첩 RAID. RAID 5 그룹들을 스트라이핑(RAID 0)합니다. 그룹마다 3개 이상.' },
  { id: '60', name: 'RAID 60 (6+0)', min: 8, unit: '중첩', desc: '중첩 RAID. RAID 6 그룹들을 스트라이핑(RAID 0)합니다. 그룹마다 4개 이상.' },
];
const RD_EXAMPLES = [
  // 슬라이드 조건) 1TB 디스크 N개 — cap 은 TB, tol 은 강의 표기 그대로
  { page: 'p.7', level: '0', n: 4, s: 1000, cap: 4, read: 4, write: 4, tol: 0 },
  { page: 'p.9', level: '1', n: 4, s: 1000, cap: 1, read: 4, write: 1, tol: 3 },
  { page: 'p.11', level: '3', n: 4, s: 1000, cap: 3, read: 3, write: 3, tol: 1 },
  { page: 'p.12', level: '4', n: 4, s: 1000, cap: 3, read: 3, write: 3, tol: 1 },
  { page: 'p.14', level: '5', n: 4, s: 1000, cap: 3, read: 3, write: 3, tol: 1 },
  { page: 'p.16', level: '6', n: 4, s: 1000, cap: 2, read: 2, write: 2, tol: 2 },
  { page: 'p.20', level: '10', n: 4, s: 1000, cap: 2, read: 4, write: 2, tol: 1 },
  { page: 'p.22', level: '50', n: 6, g: 2, s: 1000, cap: 4, read: 4, write: 1, tol: 1 },
  { page: 'p.23', level: '60', n: 8, g: 2, s: 1000, cap: 4, read: 4, write: 1, tol: 2 },
  { page: 'p.10 · p.17', level: '2', n: 7, s: 1000, cap: 4, read: null, write: null, tol: 1 },
  // p.29 용량 계산 예제 (S = 1TB, N = 6)
  { page: 'p.29', level: '0', n: 6, s: 1000, cap: 6 },
  { page: 'p.29', level: '1', n: 6, s: 1000, cap: 1 },
  { page: 'p.29', level: '5', n: 6, s: 1000, cap: 5 },
  { page: 'p.29', level: '6', n: 6, s: 1000, cap: 4 },
  { page: 'p.29', level: '10', n: 6, s: 1000, cap: 3 },
];

function rdLevel(id) { return RD_LEVELS.find(l => l.id === String(id)) || null; }
function rdGcd(a, b) { return b ? rdGcd(b, a % b) : a; }
function rdIsPow2(x) { return x > 0 && (x & (x - 1)) === 0; }
function rdCheck(level, n, g) {
  const L = rdLevel(level);
  if (!L) return `모르는 레벨: ${level}`;
  if (!Number.isInteger(n) || n < L.min) return `${L.name}은(는) 디스크가 최소 ${L.min}개 필요합니다.`;
  if (L.id === '2' && !rdIsPow2(n + 1)) return 'RAID 2는 디스크 수 + 1 이 2의 거듭제곱일 때(3 · 7 · 15개 …)만 강의 표 공식으로 정수 개가 됩니다.';
  if ((L.id === '10' || L.id === '01') && n % 2) return `${L.name}은(는) 디스크 수가 짝수여야 합니다(2개씩 미러링).`;
  if (L.id === '50' || L.id === '60') {
    const per = L.id === '50' ? 3 : 4;
    if (!Number.isInteger(g) || g < 2) return `${L.name}은(는) 그룹이 2개 이상이어야 합니다.`;
    if (n % g) return `디스크 ${n}개를 그룹 ${g}개로 똑같이 나눌 수 없습니다.`;
    if (n / g < per) return `${L.name}은(는) 그룹마다 디스크가 ${per}개 이상 필요합니다(${L.id === '50' ? 'RAID 5' : 'RAID 6'} 최소).`;
  }
  return '';
}
function rdCalc(level, n, s, g) {
  const err = rdCheck(level, n, g);
  if (err) return { ok: false, err };
  const id = String(level);
  let data, tol, tolMax, read, write, f;
  if (id === '0') { data = n; tol = 0; tolMax = 0; read = n; write = n; f = { cap: 'N × S', read: 'N', write: 'N', tol: '0 (중복 없음)' }; }
  else if (id === '1') { data = 1; tol = n - 1; tolMax = n - 1; read = n; write = 1; f = { cap: 'S', read: 'N', write: '1 (이득 없음)', tol: 'N − 1' }; }
  else if (id === '2') { data = n - Math.round(Math.log2(n + 1)); tol = 1; tolMax = 1; read = null; write = null; f = { cap: '(1 − log₂(N+1)/N) × N × S = (N − log₂(N+1)) × S', read: 'Depends(강의 표)', write: 'Depends(강의 표)', tol: '1 (해밍 코드, 1개 에러 복구)' }; }
  else if (id === '3' || id === '4' || id === '5') { data = n - 1; tol = 1; tolMax = 1; read = n - 1; write = n - 1; f = { cap: '(N − 1) × S', read: 'N − 1', write: 'N − 1 (단, 패리티 계산으로 저하)', tol: '1 (패리티 1개)' }; }
  else if (id === '6') { data = n - 2; tol = 2; tolMax = 2; read = n - 2; write = n - 2; f = { cap: '(N − 2) × S', read: 'N − 2', write: 'N − 2 (단, 패리티 계산으로 저하)', tol: '2 (이중 패리티)' }; }
  else if (id === '10' || id === '01') { data = n / 2; tol = 1; tolMax = n / 2; read = n; write = n / 2; f = { cap: '(N / 2) × S', read: 'N', write: 'N / 2', tol: '최소 1' }; }
  else if (id === '50') { data = n - g; tol = 1; tolMax = g; read = n - g; write = 1; f = { cap: '(N − G) × S', read: 'N − G (슬라이드 숫자 기준)', write: '1 (No gain)', tol: '최소 1' }; }
  else { data = n - 2 * g; tol = 2; tolMax = 2 * g; read = n - 2 * g; write = 1; f = { cap: '(N − 2G) × S', read: 'N − 2G (슬라이드 숫자 기준)', write: '1 (No gain)', tol: '최소 2' }; }
  const d = rdGcd(data, n);
  f.eff = id === '2' ? '1 − log₂(N+1)/N' : id === '1' ? '1 / N' : id === '0' ? '1 (= N / N)' : f.cap.replace(' × S', '') + ' / N';
  return { ok: true, err: '', level: id, n, s, g: g || null, data, cap: data * s, effNum: data / d, effDen: n / d,
    effPct: Math.round(data / n * 10000) / 100, tol, tolMax, read, write, f };
}

// 배치 그림: 강의 슬라이드 그림과 같은 모양(A · B · C … = 스트라이프, pt = 패리티)
function rdLayout(level, n, g, rows) {
  const id = String(level), R = rows || 4, out = [], L = i => String.fromCharCode(65 + i);
  let groups = [];
  const raid5Row = (k, r, letter, start) => {   // 그룹 k개 디스크, r 번째 줄: 패리티는 마지막 디스크에서 한 칸씩 왼쪽으로
    const p = ((k - 1 - r) % k + k) % k, row = [];
    let x = start;
    for (let j = 0; j < k; j++) row.push(j === p ? { t: letter + 'pt', k: 'p' } : { t: letter + (x++), k: 'd' });
    return row;
  };
  const raid6Row = (k, r, letter, start) => {   // 이중 패리티: (k−2−r) 칸과 그 오른쪽 칸(끝이면 처음으로)
    const p = ((k - 2 - r) % k + k) % k, q = (p + 1) % k, row = [];
    let x = start;
    for (let j = 0; j < k; j++) row.push(j === p || j === q ? { t: letter + 'pt', k: 'p' } : { t: letter + (x++), k: 'd' });
    return row;
  };
  for (let r = 0; r < R; r++) {
    let row = [];
    if (id === '0') { for (let j = 0; j < n; j++) row.push({ t: 'A' + (r * n + j + 1), k: 'd' }); }
    else if (id === '1') { for (let j = 0; j < n; j++) row.push({ t: 'A' + (r + 1), k: j ? 'm' : 'd' }); }
    else if (id === '2') {
      const m = Math.round(Math.log2(n + 1)), dd = n - m;
      for (let j = 0; j < dd; j++) row.push({ t: L(r) + (j + 1), k: 'd' });
      for (let j = 0; j < m; j++) row.push({ t: L(r) + 'pt' + (j + 1), k: 'p' });
      groups = [{ name: '데이터 (bit)', from: 0, to: dd - 1 }, { name: 'ECC (해밍 코드)', from: dd, to: n - 1 }];
    } else if (id === '3') {
      const a = r * (n - 1) + 1;
      for (let j = 0; j < n - 1; j++) row.push({ t: 'A' + (a + j), k: 'd' });
      row.push({ t: `Apt(${a}-${a + n - 2})`, k: 'p' });
    } else if (id === '4') {
      for (let j = 0; j < n - 1; j++) row.push({ t: L(r) + (j + 1), k: 'd' });
      row.push({ t: L(r) + 'pt', k: 'p' });
    } else if (id === '5') row = raid5Row(n, r, L(r), 1);
    else if (id === '6') row = raid6Row(n, r, L(r), 1);
    else if (id === '10') {
      const h = n / 2;
      for (let j = 0; j < h; j++) { const t = 'A' + (r * h + j + 1); row.push({ t, k: 'd' }, { t, k: 'm' }); }
      groups = [...Array(h)].map((_, j) => ({ name: 'RAID 1', from: 2 * j, to: 2 * j + 1 }));
    } else if (id === '01') {
      const h = n / 2;
      for (let c = 0; c < 2; c++) for (let j = 0; j < h; j++) row.push({ t: 'A' + (r * h + j + 1), k: c ? 'm' : 'd' });
      groups = [{ name: 'RAID 0', from: 0, to: h - 1 }, { name: 'RAID 0', from: h, to: n - 1 }];
    } else if (id === '50' || id === '60') {
      const k = n / g, dk = id === '50' ? k - 1 : k - 2;
      for (let c = 0; c < g; c++) row = row.concat((id === '50' ? raid5Row : raid6Row)(k, r, L(r), c * dk + 1));
      groups = [...Array(g)].map((_, c) => ({ name: id === '50' ? 'RAID 5' : 'RAID 6', from: c * k, to: c * k + k - 1 }));
    }
    out.push(row);
  }
  return { groups, rows: out };
}

function rdMinDisks(level, need, s, g) {
  for (let n = 2; n <= 64; n++) {
    const c = rdCalc(level, n, s, g);
    if (c.ok && c.cap >= need) return n;
  }
  return null;
}
const RD_PICK_CANDS = ['0', '1', '5', '6', '10', '50', '60'];
function rdPickLevels(n, s, need, tol, cands) {
  return (cands || RD_PICK_CANDS).filter(id => {
    const c = rdCalc(id, n, s, id === '50' || id === '60' ? 2 : undefined);
    return c.ok && c.cap >= need && c.tol >= tol;
  });
}

// ── 입력 해석 ──
function rdParseSize(v, unit) {
  const m = String(v == null ? '' : v).replace(/[\s,]/g, '').match(/^(\d+(?:\.\d+)?)(tb|t|테라|테라바이트|gb|g|기가|기가바이트)?$/i);
  if (!m) return null;
  const u = (m[2] || unit || 'TB').toLowerCase();
  return Math.round(+m[1] * (/^(t|테)/.test(u) ? 1000 : 1) * 1000) / 1000;
}
function rdParsePct(v) {
  const s = String(v == null ? '' : v).replace(/\s/g, '');
  let m = s.match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
  if (m) return +m[2] ? +m[1] / +m[2] * 100 : null;
  m = s.match(/^(\d+(?:\.\d+)?)(%|퍼센트)?$/);
  if (!m) return null;
  if (!m[2] && /\./.test(m[1]) && +m[1] <= 1) return +m[1] * 100;   // 0.75 처럼 비율로 쓴 경우
  return +m[1];
}
function rdParseInt(v) {
  const m = String(v == null ? '' : v).replace(/\s/g, '').match(/^(\d+)(배|개|x|×)?$/i);
  return m ? +m[1] : null;
}
function rdFmtSize(gb) {
  if (gb >= 1000) { const t = Math.round(gb / 1000 * 1000) / 1000; return `${t}TB`; }
  return `${Math.round(gb * 1000) / 1000}GB`;
}
function rdPctOk(v, exact) {
  const p = rdParsePct(v);
  if (p == null) return false;
  if (Math.abs(p - exact) <= 0.1 + 1e-9) return true;
  // 정수로 쓴 경우 반올림 · 버림 모두 인정 (예: 33.33% → 33)
  return Number.isInteger(p) && !Number.isInteger(Math.round(exact * 1e6) / 1e6) && (p === Math.round(exact) || p === Math.floor(exact));
}

// ════════════════════════════════════════════════════════
//  문제 만들기
// ════════════════════════════════════════════════════════
const RD_MODES = [['calc', '용량 · 효율 · 고장 허용 · 속도'], ['min', '최소 디스크 수'], ['pick', '조건에 맞는 레벨'], ['layout', '배치 그림 → 레벨']];
const RD_TB = [1, 2, 3, 4, 6, 8, 10, 12, 16, 20];
const RD_GB = [250, 500, 750];
function rdPick(a) { return a[prRand(0, a.length - 1)]; }
function rdRandLevel(sel) {
  if (sel && sel !== 'any') return sel;
  // 강의 용량 계산 슬라이드(0 · 1 · 5 · 6 · 10 · 50 · 60)를 자주, 3 · 4 · 01 · 2 는 가끔
  return rdPick(['0', '0', '1', '1', '5', '5', '5', '6', '6', '10', '10', '50', '60', '3', '4', '01', '2']);
}
function rdRandDisk() {
  if (RD.opt.gb && Math.random() < 0.4) return rdPick(RD_GB);
  return rdPick(RD_TB) * 1000;
}
function rdRandConf(level) {
  const id = String(level);
  if (id === '2') return { n: 7 };
  if (id === '0') return { n: prRand(2, 8) };
  if (id === '1') return { n: prRand(2, 6) };
  if (id === '6') return { n: prRand(4, 10) };
  if (id === '10' || id === '01') return { n: 2 * prRand(2, 6) };
  if (id === '50') { const g = Math.random() < 0.75 ? 2 : 3; return { n: g * prRand(3, g === 2 ? 6 : 4), g }; }
  if (id === '60') { const g = Math.random() < 0.8 ? 2 : 3; return { n: g * prRand(4, g === 2 ? 6 : 5), g }; }
  return { n: prRand(3, 10) };
}
function rdBlank() { return { vals: {}, marks: null, revealed: false, picks: [], graded: false }; }

function rdMakeCalc(ex) {
  let level, n, g, s, name = '';
  if (ex) {
    const pool = RD_EXAMPLES.filter(e => e.read !== undefined && (RD.opt.level === 'any' || e.level === RD.opt.level));
    const e = pool.length ? rdPick(pool) : rdPick(RD_EXAMPLES.filter(x => x.read !== undefined));
    ({ level, n, g, s } = e); name = `강의 예제 ${e.page}`;
  } else {
    level = rdRandLevel(RD.opt.level); ({ n, g } = rdRandConf(level)); s = rdRandDisk();
  }
  return Object.assign({ mode: 'calc', level, n, g, s, name, run: rdCalc(level, n, s, g) }, rdBlank());
}
const RD_MIN_LEVELS = ['0', '3', '4', '5', '5', '6', '6', '10', '10', '01', '50', '60'];
function rdMakeMin(ex) {
  if (ex) {
    // p.29 표를 거꾸로: 1TB 디스크로 RAID 5 사용 가능 용량 5TB 이상 → 6개
    const level = rdPick(['5', '6', '10', '0']), need = { 5: 5000, 6: 4000, 10: 3000, 0: 6000 }[level];
    const n = rdMinDisks(level, need, 1000);
    return Object.assign({ mode: 'min', level, s: 1000, need, n, g: null, name: '강의 예제 p.29 거꾸로', run: rdCalc(level, n, 1000) }, rdBlank());
  }
  for (;;) {
    const level = RD.opt.level !== 'any' && RD.opt.level !== '1' && RD.opt.level !== '2' ? RD.opt.level : rdPick(RD_MIN_LEVELS);
    const g = level === '50' || level === '60' ? 2 : undefined, s = rdRandDisk();
    const { n } = level === '50' || level === '60' ? { n: 2 * prRand(level === '50' ? 3 : 4, 7) } : rdRandConf(level);
    const c = rdCalc(level, n, s, g);
    if (!c.ok) continue;
    // n 바로 아래 유효한 구성의 용량보다 크고 n 의 용량 이하인 "깔끔한" 필요 용량을 고른다
    let lo = 0;
    for (let m = n - 1; m >= 2; m--) { const p = rdCalc(level, m, s, g); if (p.ok) { lo = p.cap; break; } }
    const step = s >= 1000 ? 1000 : 250, opts = [];
    for (let v = Math.floor(lo / step) * step + step; v <= c.cap; v += step) if (v > lo) opts.push(v);
    if (!opts.length) continue;
    const need = rdPick(opts);
    if (rdMinDisks(level, need, s, g) !== n) continue;
    return Object.assign({ mode: 'min', level, s, need, n, g: g || null, name: '', run: c }, rdBlank());
  }
}
function rdMakePick(ex) {
  if (ex) {
    // p.29: 1TB × 6, 용량 4TB 이상 + 고장 2개 이상 보장 → RAID 6
    return Object.assign({ mode: 'pick', n: 6, s: 1000, need: 4000, tol: 2, name: '강의 예제 p.29 응용', ans: rdPickLevels(6, 1000, 4000, 2) }, rdBlank());
  }
  for (;;) {
    const n = prRand(4, 12), s = rdRandDisk(), cands = RD_PICK_CANDS.filter(id => rdCalc(id, n, s, id === '50' || id === '60' ? 2 : undefined).ok);
    const caps = cands.map(id => rdCalc(id, n, s, id === '50' || id === '60' ? 2 : undefined).cap);
    const need = rdPick(caps.filter(c => c < n * s && c > s).concat([s * 2])), tol = rdPick([0, 1, 1, 2, 2]);
    const ans = rdPickLevels(n, s, need, tol);
    if (ans.length >= 1 && ans.length < cands.length - 1) return Object.assign({ mode: 'pick', n, s, need, tol, name: '', ans, cands }, rdBlank());
  }
}
// 배치 그림 문제의 헷갈리는 짝 (보기 만들 때 먼저 넣는다)
const RD_CONFUSE = { 0: ['1', '5', '10'], 1: ['10', '01', '0'], 2: ['3', '4', '6'], 3: ['4', '5', '2'], 4: ['3', '5', '6'], 5: ['4', '6', '50'],
  6: ['5', '60', '4'], 10: ['01', '1', '0'], '01': ['10', '1', '0'], 50: ['5', '60', '10'], 60: ['6', '50', '5'] };
function rdMakeLayout(ex) {
  const level = ex ? rdPick(['0', '1', '2', '3', '4', '5', '6', '10', '01', '50', '60']) : rdRandLevel(RD.opt.level);
  const conf = ex ? { 0: { n: 4 }, 1: { n: 4 }, 2: { n: 7 }, 3: { n: 4 }, 4: { n: 4 }, 5: { n: 4 }, 6: { n: 5 }, 10: { n: 4 }, '01': { n: 4 }, 50: { n: 6, g: 2 }, 60: { n: 8, g: 2 } }[level]
    : (level === '50' ? { n: 6, g: 2 } : level === '60' ? { n: 8, g: 2 } : level === '1' ? { n: prRand(2, 4) } : level === '0' ? { n: prRand(3, 5) }
      : level === '10' || level === '01' ? { n: rdPick([4, 4, 6]) } : level === '6' ? { n: prRand(4, 6) } : level === '2' ? { n: 7 } : { n: prRand(3, 5) });
  const opts = [level].concat(RD_CONFUSE[level].slice(0, 3)).sort(() => Math.random() - 0.5);
  return Object.assign({ mode: 'layout', level, n: conf.n, g: conf.g, s: 1000, name: ex ? '강의 그림' : '', lay: rdLayout(level, conf.n, conf.g, level === '1' || level === '3' ? 3 : 4),
    opts, ansIdx: opts.indexOf(level), run: rdCalc(level, conf.n, 1000, conf.g) }, rdBlank());
}
function rdMake(ex) {
  const m = RD.opt.mode;
  return m === 'min' ? rdMakeMin(ex) : m === 'pick' ? rdMakePick(ex) : m === 'layout' ? rdMakeLayout(ex) : rdMakeCalc(ex);
}

// ════════════════════════════════════════════════════════
//  화면
// ════════════════════════════════════════════════════════
let RD = null;
const RD_CSS = `
  .rd-given { font-size: 16px; line-height: 1.8; margin: 0 0 12px; }
  .rd-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .rd-rule { font-size: 13px; color: #475569; background: #f8fafc; border-left: 3px solid #6366f1; padding: 6px 10px; margin: 0 0 12px; border-radius: 4px; }
  .rd-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; }
  .rd-grid .pr-num { width: 100%; text-align: left; }
  .rd-lay td { min-width: 52px; }
  .rd-lay td.rd-p { background: #fef3c7; color: #92400e; font-weight: 700; }
  .rd-lay td.rd-m { background: #e0e7ff; color: #3730a3; }
  .rd-lay th.rd-grp { color: #6366f1; border-bottom: 2px solid #c7d2fe; }
  .rd-lay td.rd-gap, .rd-lay th.rd-gap { border-left: 2px solid #cbd5e1; }
  .rd-legend span { display: inline-block; padding: 0 6px; border-radius: 4px; margin-right: 8px; font-size: 12px; }
  .rd-calc { line-height: 1.9; }
  .rd-ok { color: #15803d; font-weight: 700; } .rd-ng { color: #b91c1c; }
  @media (prefers-color-scheme: dark) {
    .rd-rule { background: #1e293b; color: #cbd5e1; }
    .rd-lay td.rd-p { background: #78350f; color: #fde68a; } .rd-lay td.rd-m { background: #312e81; color: #c7d2fe; }
  }
`;
function rdLoadOpt() {
  const d = { mode: 'calc', level: 'any', gb: false };
  try { return Object.assign(d, JSON.parse(localStorage.getItem('rdOpt') || '{}')); } catch (e) { return d; }
}
function rdSaveOpt() { try { localStorage.setItem('rdOpt', JSON.stringify(RD.opt)); } catch (e) { /* 무시 */ } }
function rdMount(root) {
  RD = { opt: rdLoadOpt(), st: null };
  root.innerHTML = `<style>${RD_CSS}</style>
    <div class="pr-card">
      <h3 class="pr-h">⚙️ 설정</h3>
      <div class="pr-seg" id="rd-modes"></div>
      <div class="pr-row" style="margin:12px 0 0;align-items:center;gap:14px;flex-wrap:wrap">
        <label class="pr-f">레벨 <select id="rd-level" onchange="rdSetOpt('level', this.value)">
          <option value="any">무작위</option>${RD_LEVELS.map(l => `<option value="${l.id}">${l.name}</option>`).join('')}</select></label>
        <label class="pr-chk"><input type="checkbox" id="rd-gb" onchange="rdSetOpt('gb', this.checked)"> GB 단위 디스크 섞기</label>
      </div>
      <div class="pr-sub" style="margin-top:8px">강의 12장 기준: N = 디스크 수, S = 디스크 하나 용량, G = 그룹 수. 용량은 <b>6TB</b> · <b>1500GB</b> 처럼 쓰고(단위를 빼면 문제의 디스크 단위),
        효율은 <b>75</b> · <b>75%</b> · <b>3/4</b> 모두 됩니다. 속도는 디스크 1개의 몇 배인지 숫자로 씁니다. 입력칸에서 Enter = 채점.</div>
    </div>
    <div id="rd-main"></div>`;
  document.getElementById('rd-level').value = RD.opt.level;
  document.getElementById('rd-gb').checked = !!RD.opt.gb;
  rdDrawModes();
  rdNext();
}
function rdDrawModes() {
  document.getElementById('rd-modes').innerHTML = RD_MODES.map(([id, nm]) =>
    `<button class="${RD.opt.mode === id ? 'active' : ''}" onclick="rdSetMode('${id}')">${nm}</button>`).join('');
}
function rdSetMode(m) { RD.opt.mode = m; rdSaveOpt(); rdDrawModes(); rdNext(); }
function rdSetOpt(k, v) { RD.opt[k] = v; rdSaveOpt(); rdNext(); }
function rdMain() { return document.getElementById('rd-main'); }
function rdNext() { RD.st = rdMake(false); rdRender(); }
function rdExample() { RD.st = rdMake(true); rdRender(); }

function rdUnit(S) { return S.s >= 1000 ? 'TB' : 'GB'; }
function rdFields(S) {
  const R = S.run, u = rdUnit(S);
  if (S.mode === 'calc') {
    const F = [
      ['cap', '사용 가능 용량', rdFmtSize(R.cap), v => { const x = rdParseSize(v, u); return x != null && Math.abs(x - R.cap) < 1e-6; }],
      ['eff', '저장(용량) 효율 (%)', `${R.effPct}%`, v => rdPctOk(v, R.data / R.n * 100)],
      ['tol', `고장 허용 디스크 수${R.tolMax !== R.tol ? ' (보장되는 최소)' : ''}`, `${R.tol}개`, v => rdParseInt(v) === R.tol],
    ];
    if (R.read != null) F.push(['read', '읽기 속도 (몇 배)', `${R.read}배`, v => rdParseInt(v) === R.read], ['write', '쓰기 속도 (몇 배)', `${R.write}배`, v => rdParseInt(v) === R.write]);
    return F;
  }
  if (S.mode === 'min') return [
    ['n', '필요한 최소 디스크 수', `${S.n}개`, v => rdParseInt(v) === S.n],
    ['cap', '그때 사용 가능 용량', rdFmtSize(R.cap), v => { const x = rdParseSize(v, u); return x != null && Math.abs(x - R.cap) < 1e-6; }],
  ];
  return [];
}
function rdInput(key) {
  const S = RD.st, mk = S.marks && key in S.marks ? (S.marks[key] ? ' ok' : ' ng') : '';
  return `<input class="pr-num rd-mono${mk}" value="${escHtml(S.vals[key] == null ? '' : S.vals[key])}" spellcheck="false" autocomplete="off"
    oninput="RD.st.vals['${key}'] = this.value" onkeydown="rdKey(event)">`;
}
function rdKey(e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); rdGrade(); } }
function rdGrade() {
  const S = RD.st;
  if (S.mode === 'pick' || S.mode === 'layout') { S.graded = true; rdRender(); return; }
  S.marks = {}; rdFields(S).forEach(([k, , , c]) => { S.marks[k] = !!c(S.vals[k]); }); rdRender();
}
function rdReveal() {
  const S = RD.st;
  if (S.mode === 'pick') { S.picks = S.ans.slice(); S.graded = true; S.revealed = true; rdRender(); return; }
  if (S.mode === 'layout') { S.picks = [S.ansIdx]; S.graded = true; S.revealed = true; rdRender(); return; }
  S.revealed = true; S.marks = null; rdFields(S).forEach(([k, , a]) => { S.vals[k] = String(a); }); rdRender();
}
function rdToggle(id) {
  const S = RD.st;
  if (S.graded) return;
  S.picks = S.picks.includes(id) ? S.picks.filter(x => x !== id) : S.picks.concat([id]);
  rdRender();
}
function rdChoose(i) { const S = RD.st; if (S.graded) return; S.picks = [i]; S.graded = true; rdRender(); }

// 배치 그림 표
function rdLayHtml(lay, n) {
  const gap = new Set(lay.groups.map(gr => gr.from).filter(x => x > 0));
  const cls = j => (gap.has(j) ? ' rd-gap' : '');
  let h = '<div class="pr-tablewrap"><table class="pr-table rd-lay">';
  if (lay.groups.length) h += '<tr>' + lay.groups.map(gr => `<th class="rd-grp${cls(gr.from)}" colspan="${gr.to - gr.from + 1}">${escHtml(gr.name)}</th>`).join('') + '</tr>';
  h += lay.rows.map(row => '<tr>' + row.map((c, j) => `<td class="${c.k === 'p' ? 'rd-p' : c.k === 'm' ? 'rd-m' : ''}${cls(j)}">${escHtml(c.t)}</td>`).join('') + '</tr>').join('');
  h += '<tr>' + [...Array(n)].map((_, j) => `<th class="${cls(j).trim()}">Disk${j + 1}</th>`).join('') + '</tr></table></div>';
  return h;
}
function rdLegend() {
  return '<div class="rd-legend pr-sub"><span style="background:#fef3c7;color:#92400e">pt = 패리티(ECC)</span><span style="background:#e0e7ff;color:#3730a3">복제본(미러)</span>A · B · C … = 스트라이프, 숫자 = 데이터 순서</div>';
}
function rdConf(level, n, g) { return `${rdLevel(level).name} · 디스크 ${n}개${g ? ` (그룹 ${g}개, 그룹당 ${n / g}개)` : ''}`; }
function rdNum(x) { return Math.round(x * 1000) / 1000; }
function rdCalcExplain(R, noLayout) {
  const L = rdLevel(R.level), S = rdFmtSize(R.s), N = R.n, G = R.g;
  const sub = f => f.replace(/N/g, N).replace(/G/g, G).replace(/S/g, S);
  const capLine = R.level === '2'
    ? `(N − log₂(N+1)) × S = (${N} − log₂${N + 1}) × ${S} = ${R.data} × ${S} = <b>${rdFmtSize(R.cap)}</b>`
    : R.level === '1' ? `S = <b>${rdFmtSize(R.cap)}</b> (디스크 ${N}개 중 ${N - 1}개는 복제본)`
      : `${R.f.cap} = ${sub(R.f.cap)} = <b>${rdFmtSize(R.cap)}</b>`;
  const frac = R.effDen === 1 ? `${R.effNum}` : `${R.effNum}/${R.effDen}`;
  let h = `<div class="rd-calc rd-mono">
    용량 = ${capLine}<br>
    효율 = 사용 가능 용량 ÷ (N × S) = ${rdFmtSize(R.cap)} ÷ ${rdFmtSize(R.s * N)} = ${R.data}/${N}${frac !== `${R.data}/${N}` ? ` = ${frac}` : ''} = <b>${R.effPct}%</b><br>
    고장 허용 = ${R.f.tol}${R.level === '1' ? ` = ${N} − 1` : ''} = <b>${R.tol}개</b><br>`;
  if (R.read != null) h += `읽기 = ${R.f.read}${/N|G/.test(R.f.read) && R.f.read.split(' (')[0] !== String(R.read) ? ` = ${sub(R.f.read.split(' (')[0])}` : ''} = <b>${R.read}배</b> ·
    쓰기 = ${R.f.write}${/N/.test(R.f.write.split(' (')[0]) ? ` = ${sub(R.f.write.split(' (')[0])}` : ''} = <b>${R.write}배</b>`;
  else h += '읽기 · 쓰기 = 강의 표에서 "Depends" (문제로 내지 않음)';
  h += '</div>';
  const notes = [];
  const where = { 10: '서로 다른 미러 쌍에 하나씩 흩어지면', '01': '한쪽 RAID 0 묶음에만 몰리면', 50: '그룹마다 하나씩 흩어지면', 60: '그룹마다 둘씩 흩어지면' }[R.level];
  if (R.tolMax !== R.tol) notes.push(`강의 표기는 '최소 ${R.tol}개'입니다. 고장 난 디스크가 ${where} 최대 ${R.tolMax}개까지 버틸 수 있지만(참고, 채점 안 함), 어떤 위치가 고장 나도 보장되는 수는 ${R.tol}개입니다.`);
  if (R.level === '50' || R.level === '60') notes.push(`슬라이드에는 "읽기 4배 (N)"으로 적혀 있지만 예제 디스크가 ${R.level === '50' ? 6 : 8}개라 숫자 4배 = 데이터 디스크 수(${R.level === '50' ? 'N − G' : 'N − 2G'})를 기준으로 했습니다.`);
  if (['3', '4', '5', '6'].includes(R.level)) notes.push('강의: 속도는 데이터 디스크 수만큼 빨라지지만 "단, 패리티 계산으로 저하"됩니다.');
  if (R.level === '5' || R.level === '6') notes.push(`강의 표(p.17)는 위키백과의 읽기 n 을 ${R.level === '5' ? 'n − 1' : 'n − 2'} 로 고쳐 적었습니다.`);
  if (R.level === '2') notes.push('RAID 2 는 데이터 디스크 + 해밍 코드(ECC) 디스크. 강의 그림은 7개 = 데이터 4 + ECC 3 입니다.');
  return `<div><b>${escHtml(L.name)}</b> — ${escHtml(L.desc)} (최소 ${L.min}개)</div>${h}${notes.map(t => `<div class="pr-sub">· ${escHtml(t)}</div>`).join('')}
    ${noLayout ? '' : rdLayHtml(rdLayout(R.level, N, G, R.level === '1' || R.level === '3' ? 3 : 4), N) + rdLegend()}`;
}
function rdPickTable(S) {
  const cands = S.cands || RD_PICK_CANDS.filter(id => rdCalc(id, S.n, S.s, id === '50' || id === '60' ? 2 : undefined).ok);
  return `<div class="pr-tablewrap"><table class="pr-table"><tr><th>레벨</th><th>용량 공식</th><th>사용 가능 용량</th><th>고장 허용(보장)</th><th>판정</th></tr>
    ${cands.map(id => {
      const c = rdCalc(id, S.n, S.s, id === '50' || id === '60' ? 2 : undefined), okC = c.cap >= S.need, okT = c.tol >= S.tol;
      return `<tr><td class="pname">${rdLevel(id).name}${c.g ? ' G=2' : ''}</td><td>${escHtml(c.f.cap)}</td><td class="${okC ? '' : 'rd-ng'}">${rdFmtSize(c.cap)}</td>
        <td class="${okT ? '' : 'rd-ng'}">${c.tol}개</td><td class="${okC && okT ? 'rd-ok' : 'rd-ng'}">${okC && okT ? '⭕' : '❌'}</td></tr>`;
    }).join('')}</table></div>`;
}
function rdPickCands(S) { return S.cands || RD_PICK_CANDS.filter(id => rdCalc(id, S.n, S.s, id === '50' || id === '60' ? 2 : undefined).ok); }
function rdRender() {
  const S = RD.st;
  let head, given, rule, body = '', summary = '', exp = '', done;
  if (S.mode === 'calc' || S.mode === 'min') {
    const F = rdFields(S);
    done = S.marks || S.revealed;
    if (S.mode === 'calc') {
      head = `💾 ${rdLevel(S.level).name}`;
      given = `<b>${rdLevel(S.level).name}</b> · 디스크 <b>${S.n}개</b>${S.g ? ` (RAID ${S.level === '50' ? 5 : 6} 그룹 <b>${S.g}개</b>)` : ''} · 디스크 하나 용량 <b>${rdFmtSize(S.s)}</b>`;
      rule = S.run.read != null ? '사용 가능 용량 · 저장 효율(사용 가능 ÷ 전체) · 보장되는 고장 허용 디스크 수 · 읽기와 쓰기 속도(디스크 1개 대비 몇 배)를 구하세요.'
        : '사용 가능 용량 · 저장 효율(사용 가능 ÷ 전체) · 고장 허용 디스크 수를 구하세요. RAID 2 속도는 강의 표에서 "Depends"라 묻지 않습니다.';
      exp = rdCalcExplain(S.run);
    } else {
      head = '🧮 최소 디스크 수';
      given = `<b>${rdLevel(S.level).name}</b>${S.g ? ` (RAID ${S.level === '50' ? 5 : 6} 그룹 <b>2개</b>, 그룹 크기는 같게)` : ''}로 사용 가능 용량을 <b>${rdFmtSize(S.need)} 이상</b> 만들려고 합니다. 디스크 하나 용량은 <b>${rdFmtSize(S.s)}</b>입니다.`;
      rule = `최소 디스크 수 조건(${rdLevel(S.level).name}: ${rdLevel(S.level).min}개 이상${S.level === '10' || S.level === '01' ? ', 짝수' : ''}${S.g ? ', 그룹마다 같은 수' : ''})도 지켜야 합니다.`;
      const R = S.run, prev = [];
      for (let m = rdLevel(S.level).min; m <= S.n; m++) { const c = rdCalc(S.level, m, S.s, S.g || undefined); if (c.ok) prev.push(`N=${m} → ${rdFmtSize(c.cap)}${c.cap >= S.need ? ' ⭕' : ''}`); }
      exp = `<div class="rd-calc rd-mono">용량 = ${R.f.cap} ≥ ${rdFmtSize(S.need)}<br>${prev.join(' · ')}<br>→ 최소 <b>${S.n}개</b>, 사용 가능 용량 <b>${rdFmtSize(R.cap)}</b></div>
        ${rdLayHtml(rdLayout(S.level, S.n, S.g || undefined, 3), S.n)}${rdLegend()}`;
    }
    body = `<div class="rd-grid">${F.map(([k, l]) => `<label class="pr-f">${l}${rdInput(k)}</label>`).join('')}</div>`;
    if (S.marks) {
      const ok = F.filter(f => S.marks[f[0]]).length;
      summary = `<div class="pr-result ${ok === F.length ? 'good' : 'bad'}"><b>${ok === F.length ? '🎉 모두 정답입니다!' : '채점 결과'}</b> ${ok} / ${F.length} 정답${ok === F.length ? '' : ` · 정답: ${F.filter(f => !S.marks[f[0]]).map(f => `${f[1]} ${f[2]}`).join(', ')}`}</div>`;
    }
  } else if (S.mode === 'pick') {
    const cands = rdPickCands(S);
    done = S.graded;
    head = '🔍 조건에 맞는 레벨';
    given = `디스크 <b>${S.n}개</b>, 디스크 하나 용량 <b>${rdFmtSize(S.s)}</b>로 사용 가능 용량 <b>${rdFmtSize(S.need)} 이상</b>${S.tol ? `, 어떤 디스크가 고장 나도 <b>${S.tol}개까지</b> 버티는` : ''} 구성을 만들 수 있는 레벨을 <b>모두</b> 고르세요.`;
    rule = '50 · 60 은 그룹 2개로 봅니다. 고장 허용은 강의 표기의 "최소(보장)" 값으로 판단합니다. 보기 번호 키로 고를 수 있습니다.';
    body = `<div class="wq-choices">${cands.map((id, i) => {
      const sel = S.picks.includes(id), right = S.ans.includes(id);
      return `<button class="wq-choice${sel ? ' sel' : ''}${S.graded ? (right ? ' ok' : sel ? ' ng' : '') : ''}" ${S.graded ? 'disabled' : ''} onclick="rdToggle('${id}')"><pre>${i + 1}. ${sel ? '☑' : '☐'} ${rdLevel(id).name}</pre></button>`;
    }).join('')}</div>`;
    if (S.graded) {
      const ok = S.picks.length === S.ans.length && S.ans.every(x => S.picks.includes(x));
      summary = S.revealed ? '' : `<div class="pr-result ${ok ? 'good' : 'bad'}"><b>${ok ? '🎉 정답입니다!' : '오답입니다'}</b> 정답: ${S.ans.length ? S.ans.map(id => rdLevel(id).name).join(', ') : '없음'}</div>`;
      exp = rdPickTable(S);
    }
  } else {
    done = S.graded;
    head = '🧩 배치 그림 → 레벨';
    given = `디스크 ${S.n}개에 데이터가 아래처럼 저장되어 있습니다. 어떤 RAID 레벨일까요?`;
    rule = '강의 슬라이드 그림과 같은 표기입니다(pt = 패리티). 보기 번호 키로 고를 수 있습니다.';
    const bare = { groups: [], rows: S.lay.rows.map(r => r.map(c => ({ t: c.t, k: 'd' }))) };
    body = `${rdLayHtml(S.graded ? S.lay : bare, S.n)}<div class="wq-choices" style="margin-top:10px">${S.opts.map((id, i) =>
      `<button class="wq-choice${S.picks[0] === i ? ' sel' : ''}${S.graded ? (i === S.ansIdx ? ' ok' : S.picks[0] === i ? ' ng' : '') : ''}" ${S.graded ? 'disabled' : ''} onclick="rdChoose(${i})"><pre>${i + 1}. ${rdLevel(id).name}</pre></button>`).join('')}</div>`;
    if (S.graded) {
      const ok = S.picks[0] === S.ansIdx, L = rdLevel(S.level);
      summary = S.revealed ? '' : `<div class="pr-result ${ok ? 'good' : 'bad'}"><b>${ok ? '🎉 정답입니다!' : '오답입니다'}</b> 정답: ${L.name}</div>`;
      exp = `${rdCalcExplain(S.run, true)}${rdLegend()}`;
    }
  }
  rdMain().innerHTML = `<div class="pr-card">
    <h3 class="pr-h">${head}${S.name ? ` — ${escHtml(S.name)}` : ''}</h3>
    <div class="rd-given">${given}</div>
    <div class="rd-rule">${escHtml(rule)}</div>
    ${body}
    ${summary}
    ${done ? `<div class="pr-answer"><b>풀이</b>${exp}</div>` : ''}
    <div class="pr-actions">
      ${S.mode === 'layout' ? '' : '<button class="pr-btn indigo" onclick="rdGrade()">✅ 채점하기</button>'}
      <button class="pr-btn ghost" onclick="rdReveal()">👀 정답 보기</button>
      <button class="pr-btn" onclick="rdNext()">다음 문제 →</button>
      <button class="pr-btn ghost" onclick="rdExample()">📄 강의 예제</button></div></div>`;
}

registerPractice({
  id: 'raid', subject: '운영체제', exams: ['기말고사'], icon: '💾', title: 'RAID 계산 연습',
  desc: 'RAID 0 · 1 · 2 · 3 · 4 · 5 · 6 · 10 · 01 · 50 · 60의 사용 가능 용량, 저장 효율, 고장 허용 디스크 수, 읽기 · 쓰기 속도 배수를 무작위 문제로 풀고, 최소 디스크 수 · 조건에 맞는 레벨 고르기 · 배치 그림 보고 레벨 맞히기까지 연습하세요 (강의 12장 기준)',
  mount: rdMount,
  onKey(act, e) {
    if (!RD || !RD.st || act[0] !== 'c') return;
    const S = RD.st, i = +act.slice(1) - 1;
    if (S.mode === 'layout' && i < S.opts.length) { e.preventDefault(); rdChoose(i); }
    else if (S.mode === 'pick') { const c = rdPickCands(S); if (i < c.length) { e.preventDefault(); rdToggle(c[i]); } }
  },
  onEnter(e) {
    if (!RD || !RD.st) return;
    const S = RD.st;
    if (S.marks || S.revealed || S.graded) { e.preventDefault(); rdNext(); }
    else if (S.mode === 'pick' && S.picks.length) { e.preventDefault(); rdGrade(); }
  },
});
