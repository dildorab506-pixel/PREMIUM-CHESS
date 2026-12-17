import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Home,
  RotateCcw,
  Settings,
  Swords,
  Volume2,
  VolumeX,
  AlertTriangle,
} from 'lucide-react';
import type { BoardViewMode, CameraPreset, Language } from '../types/chess';
import type { TacticPuzzle } from '../engine/tacticsPuzzles';
import { getTacticThemeLabel } from '../engine/tacticsPuzzles';
import { TRANSLATIONS } from '../i18n/translations';

interface TacticsHUDProps {
  lang: Language;
  puzzle: TacticPuzzle;
  totalPuzzles: number;
  remainingMoves: number;
  status: 'idle' | 'continue' | 'wrong' | 'solved';
  canGoNext: boolean;
  viewMode: BoardViewMode;
  cameraPreset: CameraPreset;
  onSelectCamera: (p: CameraPreset) => void;
  muted: boolean;
  onToggleMute: () => void;
  onReset: () => void;
  onNextPuzzle: () => void;
  onOpenTacticsMenu: () => void;
  onOpenSettings: () => void;
  onExitToTitle: () => void;
}

export const TacticsHUD: React.FC<TacticsHUDProps> = ({
  lang,
  puzzle,
  totalPuzzles,
  remainingMoves,
  status,
  canGoNext,
  viewMode,
  cameraPreset,
  onSelectCamera,
  muted,
  onToggleMute,
  onReset,
  onNextPuzzle,
  onOpenTacticsMenu,
  onOpenSettings,
  onExitToTitle,
}) => {
  const t = TRANSLATIONS[lang];
  const [dockOpen, setDockOpen] = useState(true);

  const coachMessage =
    status === 'solved'
      ? t.tacticsSolvedMsg
      : status === 'wrong'
        ? t.tacticsWrongRestart
        : status === 'continue'
          ? t.tacticsCorrectContinue(remainingMoves)
          : t.tacticsPromptStart(puzzle.mateIn, puzzle.turn === 'b');

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* Top Bar + Coach Prompt */}
      <div className="flex flex-col gap-2 px-3 py-3 md:px-6 md:py-4">
        <div className="flex items-start justify-between gap-3">
          {/* Puzzle Identity */}
          <div className="pointer-events-auto bg-[#121118]/94 border border-rose-400/35 rounded-xl px-3.5 py-2 flex items-center gap-3 shadow-xl">
            <div className="w-8 h-8 rounded-lg bg-rose-500/15 border border-rose-400/35 flex items-center justify-center shrink-0">
              <Swords className="w-4 h-4 text-rose-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display text-xs sm:text-sm font-bold text-amber-200 leading-tight">
                  #{puzzle.id}/{totalPuzzles} · {getTacticThemeLabel(puzzle.theme, lang)}
                </span>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30">
                  {t.tacticsMateTag(puzzle.mateIn)}
                </span>
              </div>
              <div className="text-[11px] font-mono-tabular text-zinc-400 flex items-center gap-2 mt-0.5">
                <span className="flex items-center gap-1.5 text-zinc-200 font-semibold">
                  <span
                    className={`inline-block w-2.5 h-2.5 rounded-sm border ${
                      puzzle.turn === 'w'
                        ? 'bg-[#efe6d5] border-amber-300'
                        : 'bg-[#1c1d24] border-zinc-400'
                    }`}
                  />
                  {puzzle.turn === 'w' ? t.turnWhite : t.turnBlack}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-rose-300 font-semibold">
                  {t.tacticsMovesLeftLabel(remainingMoves)}
                </span>
              </div>
            </div>
          </div>

          {/* Top-Right Compact Utilities */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onOpenTacticsMenu}
              className="h-10 px-3 flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#1e1b29] to-[#121118] border border-rose-400/40 border-b-2 border-b-rose-700/60 text-xs font-semibold text-rose-200 hover:border-rose-400/70 transition-all cursor-pointer whitespace-nowrap shadow-md active:translate-y-[1px]"
            >
              <Swords className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.tacticsMenuBtn}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={t.settingsTitle}
              className="h-10 w-10 flex items-center justify-center rounded-xl bg-gradient-to-b from-[#1d1c27] to-[#121118] border border-amber-500/25 border-b-2 border-b-black/80 text-amber-200 hover:border-amber-400/55 transition-all cursor-pointer shadow-md active:translate-y-[1px]"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? t.soundOff : t.soundOn}
              className="h-10 w-10 flex items-center justify-center rounded-xl bg-gradient-to-b from-[#1d1c27] to-[#121118] border border-amber-500/25 border-b-2 border-b-black/80 text-amber-200 hover:border-amber-400/55 transition-all cursor-pointer shadow-md active:translate-y-[1px]"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onExitToTitle}
              aria-label={t.menu}
              className="h-10 px-3 flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#1d1c27] to-[#121118] border border-amber-500/25 border-b-2 border-b-black/80 text-xs font-medium text-zinc-200 hover:border-amber-400/55 transition-all cursor-pointer whitespace-nowrap shadow-md active:translate-y-[1px]"
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.menu}</span>
            </button>
          </div>
        </div>

        {/* Non-blocking Coach Status Banner */}
        <div className="flex justify-center">
          <div
            className={`pointer-events-auto max-w-xl w-full rounded-xl px-4 py-2.5 border shadow-xl flex items-center justify-between gap-3 text-xs ${
              status === 'solved'
                ? 'bg-[#0f2419]/96 border-emerald-400/60 text-emerald-100'
                : status === 'wrong'
                  ? 'bg-[#2a1215]/96 border-rose-500/60 text-rose-100'
                  : status === 'continue'
                    ? 'bg-[#111d2a]/96 border-sky-400/55 text-sky-100'
                    : 'bg-[#121118]/94 border-amber-400/35 text-zinc-100'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {status === 'solved' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : status === 'wrong' ? (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              ) : (
                <Swords className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span className="leading-relaxed font-medium">{coachMessage}</span>
            </div>

            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-zinc-400 shrink-0">
              <EyeOff className="w-3.5 h-3.5" />
              <span>{t.tacticsNoHintsBadge}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Tactile Collapsible Bottom Command Dock */}
      <div className="flex flex-col items-center pb-3 md:pb-5 px-3 pointer-events-none">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="pointer-events-auto -mb-[1px] z-10 px-4 py-1 rounded-t-xl bg-gradient-to-b from-[#232030] to-[#171521] border border-b-0 border-amber-400/35 text-[11px] font-semibold text-amber-200 hover:text-amber-100 flex items-center gap-1.5 cursor-pointer shadow-[0_-4px_14px_rgba(0,0,0,0.45)]"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5 text-amber-300" /> : <ChevronUp className="w-3.5 h-3.5 text-amber-300" />}
          <span>{dockOpen ? t.hideControls : t.showControls}</span>
        </button>

        {dockOpen && (
          <div className="pointer-events-auto max-w-[920px] w-fit bg-gradient-to-b from-[#171522]/96 to-[#0e0d14]/98 border border-amber-500/35 rounded-2xl px-3 py-2.5 shadow-[0_14px_38px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(251,191,36,0.2)] flex flex-wrap items-center justify-center gap-2">
            {viewMode === '3d' && (
              <>
                <div className="flex items-center gap-1 p-1 rounded-xl bg-[#09080d] border border-white/8 shadow-inner">
                  {(['classic', 'overhead', 'white', 'black'] as CameraPreset[]).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onSelectCamera(preset)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                        cameraPreset === preset
                          ? 'bg-gradient-to-b from-amber-400/30 to-amber-600/20 border border-amber-400/60 text-amber-100 shadow-[0_2px_10px_rgba(245,158,11,0.25),inset_0_1px_0_rgba(255,255,255,0.18)]'
                          : 'border border-transparent text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]'
                      }`}
                    >
                      {t.cameraPresets[preset]}
                    </button>
                  ))}
                </div>
                <div className="h-6 w-px bg-amber-500/20 hidden sm:block" />
              </>
            )}

            <div className="flex items-center gap-2 flex-wrap justify-center">
              <button
                type="button"
                onClick={onReset}
                className="h-9 px-3.5 rounded-xl bg-gradient-to-b from-[#252334] to-[#171622] border border-amber-400/25 border-b-2 border-b-black/80 hover:border-amber-400/60 hover:-translate-y-0.5 active:translate-y-[1px] text-xs font-semibold text-amber-100 flex items-center gap-1.5 cursor-pointer transition-all shadow-md whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                <span>{t.practiceRetryBtn}</span>
              </button>

              <button
                type="button"
                onClick={onOpenTacticsMenu}
                className="h-9 px-3.5 rounded-xl bg-gradient-to-b from-[#271d26] to-[#18131a] border border-rose-400/35 border-b-2 border-b-rose-950/90 hover:border-rose-400/65 hover:-translate-y-0.5 active:translate-y-[1px] text-xs font-semibold text-rose-200 flex items-center gap-1.5 cursor-pointer transition-all shadow-md whitespace-nowrap"
              >
                <Swords className="w-3.5 h-3.5 text-rose-300" />
                <span>{t.tacticsMenuBtn}</span>
              </button>

              {puzzle.id < totalPuzzles && (
                <button
                  type="button"
                  disabled={!canGoNext}
                  onClick={onNextPuzzle}
                  className={`h-9 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                    !canGoNext
                      ? 'bg-white/[0.04] border border-white/5 text-zinc-600 cursor-not-allowed'
                      : status === 'solved'
                        ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 border-t border-emerald-200/70 border-b-2 border-b-emerald-900 text-[#07150d] hover:from-emerald-300 hover:to-emerald-500 hover:-translate-y-0.5 active:translate-y-[1px] cursor-pointer shadow-lg shadow-emerald-500/25'
                        : 'bg-gradient-to-b from-[#272536] to-[#191824] border border-amber-400/35 border-b-2 border-b-black/80 text-amber-100 hover:border-amber-400/65 hover:-translate-y-0.5 active:translate-y-[1px] cursor-pointer shadow-md'
                  }`}
                >
                  <span>{t.tacticsNextBtn}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
