// 연습 메뉴 화면: 기존 플러그인을 호환 계층으로 실행 (설계 10.3)
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Exam } from '@quiz/core';
import { manifest, loadManifest } from '../state.ts';
import { subjectHome } from '../lib/nav.ts';
import { keyAction, keyEventUsable, enterUsable } from '../lib/keys.ts';
import { ensureLegacyLoaded, PRACTICE_MODULES, practiceInExam, setCurrent, pluginErrors, type PracticeModule } from '../legacy/runtime.ts';
import { Page, PageHead, Spinner, ErrorBox } from '../components/common.tsx';
import '../styles/legacy-practice.css';
import { symText, watchSymbols } from '../components/SymText.tsx';
import { PracticeAsk } from '../components/PracticeAsk.tsx';
import { CalcFab, CalcWindow } from '../components/PracticeCalc.tsx';
import { CnToolbox, CnToolsFab } from '../components/cn-tools/Toolbox.tsx';
import { cnTopicOf } from '../components/cn-tools/api.ts';

export function PracticePage({ subject, exam, id }: { subject: string; exam: Exam; id: string }) {
  const [mod, setMod] = useState<PracticeModule | null | undefined>(undefined);
  const [err, setErr] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const back = subjectHome(manifest.value, subject, exam);

  useEffect(() => {
    let alive = true;
    (async () => {
      const m = manifest.value || (await loadManifest());
      if (!m) throw new Error('매니페스트를 불러오지 못했습니다.');
      await ensureLegacyLoaded(m);
      if (alive) setMod(PRACTICE_MODULES.find((x) => x.id === id && practiceInExam(x, exam)) || null);
    })().catch((e: Error) => { if (alive) setErr(e.message); });
    return () => { alive = false; };
  }, [id, exam]);

  useEffect(() => {
    if (!mod || !root.current) return;
    setCurrent(subject, mod);
    root.current.innerHTML = '';
    const stopSym = watchSymbols(root.current);
    try { mod.mount(root.current); } catch (e) { setErr('연습 화면을 그리지 못했습니다: ' + (e as Error).message); }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') { if (enterUsable(e) && mod.onEnter) mod.onEnter(e); return; }
      if (!keyEventUsable(e)) return;
      const act = keyAction(e.code);
      if (act && mod.onKey) mod.onKey(act, e);
    };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); stopSym(); setCurrent(null, null); };
  }, [mod]);

  if (err) return <Page><ErrorBox error={err} /></Page>;
  if (mod === undefined) return <Spinner text="연습 메뉴를 불러오는 중…" />;
  if (mod === null) return <Page><div class="banner warn">연습 메뉴 "{id}"를 찾을 수 없습니다.{pluginErrors.length ? <><br />플러그인 오류: {pluginErrors.join(' / ')}</> : null}</div><a href={back}>돌아가기</a></Page>;
  return (
    <>
      <PageHead back={{ href: back, label: `${subject} ${exam}` }} title={mod.title} lead={symText(mod.desc)} />
      <div class="legacy-practice has-ask"><div class="pr-body" ref={root} /></div>
      {/* 계산기는 운영체제 연습 메뉴에만 (2026-12-17). key: 다른 메뉴로 가면 기록을 지운다 */}
      {subject === '운영체제' && <CalcWindow key={mod.id} root={root} />}
      {/* 컴네 연습 도구 상자는 컴퓨터네트워크 연습 메뉴에만 (2026-12-18, B안). key: 다른 메뉴로 가면 계산 기록 · 연습장을 지운다 */}
      {subject === '컴퓨터네트워크' && <CnToolbox key={mod.id} root={root} topic={cnTopicOf(mod.id)} />}
      <PracticeAsk root={root} meta={{ practice: mod.id, subject, title: mod.title }}
        fabTop={subject === '운영체제' ? <CalcFab /> : subject === '컴퓨터네트워크' ? <CnToolsFab /> : null} />
    </>
  );
}
