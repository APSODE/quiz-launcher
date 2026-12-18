// 컴퓨터네트워크 연습 도구 상자 — 비트 보기 · 마스크 표의 계산 (2026-12-18, 시안 cn-practice-tools B안)
// 주소는 0 ~ 2^32-1 정수. 화면 코드와 섞지 않는다(apps/web/src/components/cn-tools/ 가 쓴다).
// 근거: 강의 추가3 IP 주소 p.13~16(클래스 · 호스트 수 2^h − 2), p.26~32(서브넷 마스크).

/** /n → 마스크 정수 */
export const ipMask = (n: number): number => (n <= 0 ? 0 : (0xFFFFFFFF << (32 - n)) >>> 0);
/** 정수 → 점 표기 */
export const ipStr = (x: number): string => [x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255].join('.');
/** 점 표기 → 정수 (옥텟 4개, 각 0~255 아니면 null) */
export function ipParse(s: unknown): number | null {
  const m = String(s ?? '').trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return null;
  const o = m.slice(1).map(Number);
  if (o.some((v) => v > 255)) return null;
  return ((o[0] * 256 + o[1]) * 256 + o[2]) * 256 + o[3];
}
/** 마스크 정수 → 프리픽스 길이. 1이 앞에서부터 연속이 아니면 null */
export function ipMaskToPrefix(m: number): number | null {
  const inv = (~m) >>> 0;
  if (((inv + 1) & inv) !== 0) return null;
  return 32 - Math.round(Math.log2(inv + 1));
}
/** 주소 수 2^(32−n) */
export const ipSize = (n: number): number => 2 ** (32 - n);
/** 호스트 수 2^(32−n) − 2 (/31 · /32 는 0) */
export const ipHosts = (n: number): number => (n >= 31 ? 0 : ipSize(n) - 2);
/** 블록 크기: 프리픽스가 끝나는 옥텟(마지막으로 바뀌는 옥텟)에서 256 − 마스크 값. octet 은 1~4 */
export function ipBlock(n: number): { size: number; octet: number } {
  const o = Math.max(0, Math.ceil(n / 8) - 1);
  const mo = (ipMask(n) >>> (24 - o * 8)) & 255;
  return { size: 256 - mo, octet: o + 1 };
}
/** 호스트 h대를 담는 가장 작은 서브넷(가장 긴 프리픽스). 없으면 null */
export function ipNeedPrefix(h: number, lo = 8, hi = 30): number | null {
  for (let n = hi; n >= lo; n--) if (ipHosts(n) >= h) return n;
  return null;
}

/** 숫자: 10진 · 0x · 0b (밑줄 · 쉼표 · 띄어쓰기 허용, 0 ~ 2^32−1) */
export function ipParseNum(s: unknown): { val: number; base: 2 | 10 | 16 } | null {
  const t = String(s ?? '').replace(/[\s_,]/g, '').toLowerCase();
  let m: RegExpMatchArray | null, val: number, base: 2 | 10 | 16;
  if ((m = t.match(/^0x([0-9a-f]+)$/))) { val = parseInt(m[1], 16); base = 16; }
  else if ((m = t.match(/^0b([01]+)$/))) { val = parseInt(m[1], 2); base = 2; }
  else if (/^\d+$/.test(t)) { val = Number(t); base = 10; }
  else return null;
  if (!Number.isSafeInteger(val) || val > 0xFFFFFFFF) return null;
  return { val, base };
}

export type BitsInput =
  | { empty: true }
  | { err: string }
  | { kind: 'ip'; ip: number; n: number | null }
  | { kind: 'num'; val: number; base: 2 | 10 | 16 };

/** 비트 보기 입력 한 줄: 'IP' · 'IP/26' · 'IP 255.255.255.192' · 'IP/255.255.0.0' · 숫자(200 · 0xC8 · 0b1100) */
export function ipParseBits(s: unknown): BitsInput {
  const t = String(s ?? '').trim();
  if (!t) return { empty: true };
  const m = t.match(/^(\d{1,3}(?:\.\d{1,3}){3})\s*(?:(?:\/|\s+|,\s*)(.+))?$/);
  if (m) {
    const ip = ipParse(m[1]);
    if (ip == null) return { err: '각 옥텟은 0~255 사이여야 합니다.' };
    if (m[2] == null) return { kind: 'ip', ip, n: null };
    const r = m[2].trim().replace(/^\//, '');
    if (/^\d{1,2}$/.test(r)) {
      const n = +r;
      if (n > 32) return { err: '프리픽스는 /0 ~ /32 입니다.' };
      return { kind: 'ip', ip, n };
    }
    const mk = ipParse(r);
    if (mk == null) return { err: "뒤쪽은 '/26' 이나 '255.255.255.192' 처럼 써 주세요." };
    const n = ipMaskToPrefix(mk);
    if (n == null) return { err: '마스크는 1이 앞에서부터 이어져야 합니다(예: 255.255.255.192).' };
    return { kind: 'ip', ip, n };
  }
  if (/^\d+(\.\d+)+$/.test(t)) return { err: 'IP 주소는 점으로 나눈 숫자 4개입니다(예: 192.168.10.77).' };
  const nm = ipParseNum(t);
  if (nm) return { kind: 'num', val: nm.val, base: nm.base };
  return { err: 'IP(192.168.10.77/26) 또는 숫자(200 · 0xC8 · 0b11001000)를 넣어 주세요.' };
}

/** AND 연습의 마스크 줄: '/26' · '26' · '255.255.255.192' → 프리픽스 | null */
export function ipParseMaskLine(s: unknown): number | null {
  const t = String(s ?? '').replace(/\s+/g, '');
  const m = t.match(/^\/?(\d{1,2})$/);
  if (m) return +m[1] <= 32 ? +m[1] : null;
  const ip = ipParse(t);
  return ip == null ? null : ipMaskToPrefix(ip);
}

export const ipFmtNum = (v: number, base: number): string => (base === 16 ? '0x' + v.toString(16).toUpperCase() : base === 2 ? '0b' + v.toString(2) : String(v));
/** 2진 문자열 width 자리, 4자리마다 띄어쓰기 */
export const ipBin4 = (v: number, width: number): string => v.toString(2).padStart(width, '0').replace(/(.{4})(?=.)/g, '$1 ');
/** 값을 담는 데 필요한 바이트 수(최소 1) */
export const ipBytesFor = (v: number): number => Math.max(1, Math.ceil((v === 0 ? 1 : Math.floor(Math.log2(v)) + 1) / 8));

/** 풀이 확인(설정을 켰을 때만 화면에 접어서 보임): 네트워크 · 브로드캐스트 · 첫/마지막 호스트 · 호스트 수 */
export function ipSubnetInfo(ip: number, n: number): { net: number; bc: number; first: number | null; last: number | null; hosts: number } {
  const net = (ip & ipMask(n)) >>> 0, bc = (net + ipSize(n) - 1) >>> 0;
  return { net, bc, first: n >= 31 ? null : net + 1, last: n >= 31 ? null : bc - 1, hosts: ipHosts(n) };
}

export type MaskQuery =
  | { empty: true }
  | { err: string }
  | { n: number; why: 'prefix' | 'cidr' | 'mask' }
  | { hosts: number; n: number | null };

/** 마스크 표 찾기 칸: '/26' · 마스크 · 'IP/n' 은 그 줄, 숫자만(호스트 수)이면 호스트 N대 이상 되는 가장 작은 서브넷 */
export function ipMaskQuery(s: unknown): MaskQuery {
  const t = String(s ?? '').trim().replace(/\s+/g, ' ');
  if (!t) return { empty: true };
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^\/(\d{1,2})$/))) return +m[1] <= 32 ? { n: +m[1], why: 'prefix' } : { err: '프리픽스는 /0 ~ /32 입니다.' };
  if ((m = t.match(/^(\d{1,3}(?:\.\d{1,3}){3})\s*[/ ]\s*\/?(\d{1,2})$/))) {
    if (ipParse(m[1]) == null) return { err: '각 옥텟은 0~255 입니다.' };
    return +m[2] <= 32 ? { n: +m[2], why: 'cidr' } : { err: '프리픽스는 /0 ~ /32 입니다.' };
  }
  if ((m = t.match(/^(\d{1,3}(?:\.\d{1,3}){3})(?:\s*[/ ]\s*(\d{1,3}(?:\.\d{1,3}){3}))?$/))) {
    const a = ipParse(m[1]), b = m[2] ? ipParse(m[2]) : null;
    if (a == null || (m[2] && b == null)) return { err: '각 옥텟은 0~255 입니다.' };
    const k = ipMaskToPrefix(b != null ? b : a);
    if (k == null) return { err: m[2] ? '뒤쪽 마스크는 1이 앞에서부터 이어져야 합니다.' : "마스크(1이 앞에서부터 이어짐)가 아닙니다. IP 라면 '/26' 을 붙여 주세요." };
    return { n: k, why: 'mask' };
  }
  const d = t.replace(/[,\s]/g, '').replace(/(개|대)$/, '');
  if (/^\d+$/.test(d)) { const h = Number(d); return { hosts: h, n: h > 0 ? ipNeedPrefix(h) : null }; }
  return { err: "'/26' · '255.255.255.192' · 호스트 수(예: 62) 중 하나를 넣어 주세요." };
}
