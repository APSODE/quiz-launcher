// 컴네 비트 보기 · 마스크 표 계산(ipbits.ts): 시안 dev-bits.html 26개 · dev-masks.html 26개 자동 검사를 그대로 옮김
import { describe, expect, it } from 'vitest';
import {
  ipBin4, ipBlock, ipBytesFor, ipHosts, ipMask, ipMaskQuery, ipMaskToPrefix, ipNeedPrefix, ipParse, ipParseBits, ipParseMaskLine, ipSize, ipStr, ipSubnetInfo,
} from '../src/ipbits.ts';

const pick = <T,>(x: unknown, k: string) => (x as Record<string, T>)[k];

describe('비트 보기 (dev-bits 26개)', () => {
  const T: [string, unknown, unknown][] = [
    ['parseIp 192.168.10.77', ipParse('192.168.10.77'), 3232238157],
    ['parseIp 256 거부', ipParse('192.168.1.256'), null],
    ['parseIp 3칸 거부', ipParse('10.0.1'), null],
    ['str 왕복', ipStr(ipParse('172.16.254.1')!), '172.16.254.1'],
    ['mask /26', ipStr(ipMask(26)), '255.255.255.192'],
    ['mask /0', ipMask(0), 0],
    ['mask /32', ipStr(ipMask(32)), '255.255.255.255'],
    ['maskToPrefix 255.255.240.0', ipMaskToPrefix(ipParse('255.255.240.0')!), 20],
    ['maskToPrefix 연속 아님', ipMaskToPrefix(ipParse('255.0.255.0')!), null],
    ['hosts /24', ipHosts(24), 254],
    ['hosts /30', ipHosts(30), 2],
    ['hosts /31', ipHosts(31), 0],
    ['parse IP/n', ipParseBits('192.168.10.77/26'), { kind: 'ip', ip: 3232238157, n: 26 }],
    ['parse IP 마스크', pick(ipParseBits('192.168.10.77 255.255.255.192'), 'n'), 26],
    ['parse IP/마스크', pick(ipParseBits('10.1.2.3/255.255.0.0'), 'n'), 16],
    ['parse 0xC8', ipParseBits('0xC8'), { kind: 'num', val: 200, base: 16 }],
    ['parse 0b1100', ipParseBits('0b1100'), { kind: 'num', val: 12, base: 2 }],
    ['parse 10진', pick(ipParseBits('4,294,967,295'), 'val'), 4294967295],
    ['parse 2^32 거부', 'err' in ipParseBits('4294967296'), true],
    ['parse /33 거부', 'err' in ipParseBits('1.2.3.4/33'), true],
    ['parse 마스크 비연속 거부', 'err' in ipParseBits('1.2.3.4 255.0.255.0'), true],
    ['parseMaskLine /27', ipParseMaskLine('/27'), 27],
    ['parseMaskLine 점 표기', ipParseMaskLine('255.255.255.248'), 29],
    ['bytesFor 255 → 1', ipBytesFor(255), 1],
    ['bytesFor 256 → 2', ipBytesFor(256), 2],
    ['bin4', ipBin4(200, 8), '1100 1000'],
  ];
  it('검사 수 26', () => { expect(T.length).toBe(26); });
  it.each(T)('%s', (_n, got, want) => { expect(got).toEqual(want); });
});

describe('마스크 표 (dev-masks 26개)', () => {
  const T: [string, unknown, unknown][] = [
    ['parseIp 10.0.0.1', ipParse('10.0.0.1'), 167772161],
    ['parseIp 300 거부', ipParse('10.0.0.300'), null],
    ['mask /20', ipStr(ipMask(20)), '255.255.240.0'],
    ['maskToPrefix 255.255.255.224', ipMaskToPrefix(ipParse('255.255.255.224')!), 27],
    ['maskToPrefix 비연속', ipMaskToPrefix(ipParse('255.255.0.255')!), null],
    ['hosts /26 = 62', ipHosts(26), 62],
    ['hosts /8', ipHosts(8), 16777214],
    ['hosts /30 = 2', ipHosts(30), 2],
    ['size /22 = 1024', ipSize(22), 1024],
    ['block /26 = 64 · 4번째', ipBlock(26), { size: 64, octet: 4 }],
    ['block /24 = 1 · 3번째', ipBlock(24), { size: 1, octet: 3 }],
    ['block /20 = 16 · 3번째', ipBlock(20), { size: 16, octet: 3 }],
    ['block /8 = 1 · 1번째', ipBlock(8), { size: 1, octet: 1 }],
    ['block /12 = 16 · 2번째', ipBlock(12), { size: 16, octet: 2 }],
    ['needPrefix 62 → /26', ipNeedPrefix(62), 26],
    ['needPrefix 63 → /25', ipNeedPrefix(63), 25],
    ['needPrefix 2 → /30', ipNeedPrefix(2), 30],
    ['needPrefix 254 → /24', ipNeedPrefix(254), 24],
    ['needPrefix 너무 큼', ipNeedPrefix(2 ** 25), null],
    ["query '62'", ipMaskQuery('62'), { hosts: 62, n: 26 }],
    ["query '1,000대'", ipMaskQuery('1,000대'), { hosts: 1000, n: 22 }],
    ["query '/27'", pick(ipMaskQuery('/27'), 'n'), 27],
    ['query 마스크', pick(ipMaskQuery('255.255.255.240'), 'n'), 28],
    ['query IP/n', pick(ipMaskQuery('192.168.1.0/23'), 'n'), 23],
    ['query IP 마스크', pick(ipMaskQuery('192.168.1.0 255.255.252.0'), 'n'), 22],
    ['query IP 만 → 오류', 'err' in ipMaskQuery('192.168.1.5'), true],
  ];
  it('검사 수 26', () => { expect(T.length).toBe(26); });
  it.each(T)('%s', (_n, got, want) => { expect(got).toEqual(want); });
});

describe('풀이 확인 값', () => {
  it('192.168.10.77/26', () => {
    const r = ipSubnetInfo(ipParse('192.168.10.77')!, 26);
    expect([ipStr(r.net), ipStr(r.bc), ipStr(r.first!), ipStr(r.last!), r.hosts]).toEqual(['192.168.10.64', '192.168.10.127', '192.168.10.65', '192.168.10.126', 62]);
  });
  it('/31 은 첫 · 마지막 호스트 없음', () => { const r = ipSubnetInfo(0, 31); expect(r.first).toBeNull(); expect(r.hosts).toBe(0); });
});
