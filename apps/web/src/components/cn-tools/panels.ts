// 컴네 도구 상자 패널 6개 (데이터가 커서 처음 도구를 열 때 따로 불러온다 — Toolbox.tsx 의 loadPanels)
import { CalcPanel } from './CalcPanel.tsx';
import { BitsPanel } from './BitsPanel.tsx';
import { MasksPanel } from './MasksPanel.tsx';
import { FormulaPanel } from './FormulaPanel.tsx';
import { ScratchPanel } from './ScratchPanel.tsx';
import { LookupPanel } from './LookupPanel.tsx';

export const PANELS = { calc: CalcPanel, bits: BitsPanel, masks: MasksPanel, formula: FormulaPanel, scratch: ScratchPanel, lookup: LookupPanel };
