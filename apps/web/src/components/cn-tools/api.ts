// 컴네 연습 도구 상자: 틀(Toolbox)이 각 도구에 넘기는 약속 (시안 CONTRACT.md 의 api 를 Preact 로 옮김)
import type { CnTopic } from '../../lib/cnToolsData.ts';

export interface ToolApi {
  /** 지금 연습 메뉴 주제 (연습 메뉴 id 에서 정함) */
  topic: CnTopic;
  /** 마지막으로 누른 답 칸에 text 를 넣고 그 칸으로 커서를 옮긴다. 답 칸이 없으면 false (안내는 부르는 쪽이 한다) */
  insert(text: string): boolean;
  /** 이 도구 창 닫기 */
  close(): void;
  toast(msg: string, tone?: 'ok' | 'err' | 'info'): void;
}

/** 연습 메뉴 id(플러그인 파일 4_서브넷_슈퍼넷 · 5_라우팅_테이블 · 6_RTT_혼잡제어 · 7_IP_단편화 · 8_ARP_스위치_헤더 · 9_신호_인코딩 · 10_NAT_PAT · 11_CSMA_CA · 12_CRC · 13_TCP_흐름_연결) → 도구 상자 주제 */
export function cnTopicOf(practiceId: string): CnTopic {
  return ({ subnet: 'subnet', routing: 'routing', rttcwnd: 'rtt', tcpflow: 'rtt', frag: 'frag', arp: 'arp', encoding: 'encoding', nat: 'nat', csma: 'csma', crc: 'crc' } as Record<string, CnTopic>)[practiceId] ?? 'other';
}

/** 답 칸에 넣기, 답 칸이 없으면 클립보드에 복사 */
export function putOrCopy(api: ToolApi, text: string) {
  if (api.insert(text)) return;
  const done = () => api.toast(`답 칸이 없어 '${text}' 를 복사했습니다.`);
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, done);
  else done();
}

/** 클립보드 복사 (https 가 아니면 textarea 로) */
export function copyText(text: string, api: ToolApi, okMsg: string) {
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); api.toast(okMsg, 'ok'); } catch { api.toast('복사하지 못했습니다.', 'err'); }
    ta.remove();
  };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(() => api.toast(okMsg, 'ok'), fallback);
  else fallback();
}
