// 숨긴 문제 목록 (/hidden?subject=&exam=): 과목 · 시험에서 내가 숨긴 문항을 장별로, 하나씩 또는 모두 되돌리기
import { useEffect, useState } from 'preact/hooks';
import type { Exam, HiddenItemView } from '@quiz/core';
import { manifest, toast } from '../state.ts';
import { subjectHome } from '../lib/nav.ts';
import { fmtDate, unitSort } from '../lib/util.ts';
import { Page, Spinner } from '../components/common.tsx';
import { RichText, hasCode, plainLead } from '../components/RichText.tsx';
import { hiddenItems, loadHidden, restoreAllHidden, restoreHidden } from '../lib/hidden.ts';
import { symText } from '../components/SymText.tsx';

export function HiddenPage({ subject, exam }: { subject: string; exam: Exam }) {
  useEffect(() => { void loadHidden(true); }, []);
  const [busy, setBusy] = useState<string | null>(null);
  // 이 화면에서 되돌린 문항도 흐리게 남겨 둔다(바로 사라지면 무엇을 되돌렸는지 헷갈려서)
  const [undone, setUndone] = useState<Map<string, HiddenItemView>>(new Map());
  const back = subjectHome(manifest.value, subject, exam);
  if (!hiddenItems.value) return <Spinner />;
  const live = [...hiddenItems.value.values()].filter((x) => x.subject === subject && x.exam === exam);
  const shown = [...live, ...[...undone.values()].filter((x) => !hiddenItems.value!.has(x.itemId))];
  const units = [...new Set(shown.map((x) => x.unit))].sort(unitSort);
  const undo = async (x: HiddenItemView) => {
    setBusy(x.itemId);
    try { await restoreHidden([x.itemId]); setUndone((m) => new Map(m).set(x.itemId, x)); }
    catch (e) { toast((e as Error).message, 'err'); }
    finally { setBusy(null); }
  };
  const undoAll = async () => {
    if (!live.length || !confirm(`숨긴 문제 ${live.length}개를 모두 되돌릴까요?`)) return;
    setBusy('*');
    try { await restoreAllHidden(subject, exam); setUndone((m) => { const n = new Map(m); live.forEach((x) => n.set(x.itemId, x)); return n; }); toast('모두 되돌렸어요.', 'ok'); }
    catch (e) { toast((e as Error).message, 'err'); }
    finally { setBusy(null); }
  };
  return (
    <Page narrow back={{ href: back, label: `${subject} ${exam}` }} title={<>숨긴 문제<span class="aside">{live.length}개</span></>}
      lead={`${subject} ${exam}에서 내 화면에서만 뺀 문제예요. 다른 사람에게는 그대로 보여요.`}>
      <div class="hid-top">
        <span class="note">숨긴 문제는 세트 풀이 · 복습 · 끝없이 풀기 · 다시 풀 목록 · 시험 모드에서 빠지고, 세트 점수도 빼고 계산해요. 이미 푼 기록과 리더보드는 그대로예요.</span>
        <button class="btn sm ghost" disabled={!live.length || busy != null} onClick={undoAll}>모두 되돌리기</button>
      </div>
      {!shown.length && <div class="banner">숨긴 문제가 없어요. 풀이 화면에서 정답을 확인한 뒤 '숨기기'로 숨길 수 있어요.</div>}
      {units.map((u) => {
        const xs = shown.filter((x) => x.unit === u);
        return (
          <section key={u} class="hid-unit">
            <div class="unithead"><span class="u">{u}</span><span class="c">{xs.filter((x) => hiddenItems.value!.has(x.itemId)).length}개</span></div>
            <div class="panel" style={{ padding: 0 }}>
              {xs.map((x) => {
                const off = !hiddenItems.value!.has(x.itemId);
                return (
                  <div key={x.itemId} class={'hid-row' + (off ? ' undone' : '')}>
                    <div class="q">{hasCode(x.question) ? <>{symText(plainLead(x.question))} <span class="muted">[코드]</span></> : <RichText text={x.question} />}</div>
                    <div class="meta">
                      <span class="why">{x.reason}</span><span>{x.setTitle}</span><span>{fmtDate(x.createdAt)} 숨김{x.reported ? ' · 신고함' : ''}</span>
                      {x.changed && !x.gone && <span class="fixed" title="관리자가 문제를 고쳐 번호가 바뀌었어요">숨긴 뒤 고쳐졌어요</span>}
                      {x.gone && <span class="gone">지금은 없는 문제</span>}
                    </div>
                    {x.note && <div class="memo">메모 — {x.note}</div>}
                    <button type="button" class="undo" disabled={off || busy != null} onClick={() => undo(x)}>{off ? '되돌림' : '되돌리기'}</button>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      {shown.some((x) => x.changed) && <p class="note" style={{ paddingTop: 14 }}>'숨긴 뒤 고쳐졌어요'는 관리자가 문제를 고쳐 번호가 바뀐 문항이에요. 고친 문제가 괜찮으면 되돌려 다시 풀어 보세요.</p>}
    </Page>
  );
}
