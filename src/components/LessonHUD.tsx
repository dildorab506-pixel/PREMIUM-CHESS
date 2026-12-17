import React from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Home,
  Lightbulb,
  RotateCcw,
  Settings,
  Sparkles,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { BoardViewMode, CameraPreset, Language, PieceType } from '../types/chess';
import { TRANSLATIONS } from '../i18n/translations';
import { ChessPieceSvg } from './ChessPieceSvg';

interface LessonHUDProps {
  lang: Language;
  stageIdx: number;
  totalStages: number;
  pieceType: PieceType;
  targetsLeft: number | null;
  status: 'idle' | 'success' | 'wrong' | 'missed';
  coachMessage: string;
  canUndo: boolean;
  canGoNext: boolean;
  showHint: boolean;
  viewMode: BoardViewMode;
  cameraPreset: CameraPreset;
  onSelectCamera: (p: CameraPreset) => void;
  muted: boolean;
  onToggleMute: () => void;
  onToggleHint: () => void;
  onUndo: () => void;
  onReset: () => void;
  onNextStage: () => void;
  onOpenLearnMenu: () => void;
  onOpenSettings: () => void;
  onExitToTitle: () => void;
}

export const LessonHUD: React.FC<LessonHUDProps> = ({
  lang,
  stageIdx,
  totalStages,
  pieceType,
  targetsLeft,
  status,
  coachMessage,
  canUndo,
  canGoNext,
  showHint,
  viewMode,
  cameraPreset,
  onSelectCamera,
  muted,
  onToggleMute,
  onToggleHint,
  onUndo,
  onReset,
  onNextStage,
  onOpenLearnMenu,
  onOpenSettings,
  onExitToTitle,
}) => {
  const t = TRANSLATIONS[lang];
  const stageCopy = t.practiceStages[stageIdx] ?? t.practiceStages[0];

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* Top Bar + Coach Guidance Card */}
      <div className="flex flex-col gap-2 px-3 py-3 md:px-6 md:py-4">
        <div className="flex items-start justify-between gap-3">
          {/* Lesson Identity */}
          <div className="pointer-events-auto bg-[#121118]/94 border border-amber-500/30 rounded-xl px-3.5 py-2 flex items-center gap-3 shadow-xl">
            <div className="w-8 h-8 rounded-lg bg-[#0b0a0e] border border-white/10 p-1 shrink-0">
              <ChessPieceSvg type={pieceType} color="w" />
            </div>
            <div>
              <div className="font-display text-xs sm:text-sm font-bold text-amber-200 leading-tight">
                {stageCopy.title}
              </div>
              <div className="text-[11px] font-mono-tabular text-zinc-400 flex items-center gap-2 mt-0.5">
                <span>
                  {stageIdx + 1}/{totalStages}
                </span>
                {targetsLeft !== null && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-300 font-semibold">
                      {t.targetsLeftLabel}: {targetsLeft}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Compact Utility Controls */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onOpenLearnMenu}
              className="h-10 px-3 flex items-center gap-1.5 rounded-lg bg-[#121118]/94 border border-emerald-400/35 text-xs font-semibold text-emerald-200 hover:border-emerald-400/65 transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.lessonMenuBtn}</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={t.settingsTitle}
              className="h-10 w-10 flex items-center justify-center rounded-lg bg-[#121118]/94 border border-amber-500/20 text-amber-200 hover:border-amber-400/50 transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? t.soundOff : t.soundOn}
              className="h-10 w-10 flex items-center justify-center rounded-lg bg-[#121118]/94 border border-amber-500/20 text-amber-200 hover:border-amber-400/50 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onExitToTitle}
              aria-label={t.menu}
              className="h-10 px-3 flex items-center gap-1.5 rounded-lg bg-[#121118]/94 border border-amber-500/20 text-xs font-medium text-zinc-200 hover:border-amber-400/50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.menu}</span>
            </button>
          </div>
        </div>

        {/* Live Coach Banner Explaining Moves Clearly */}
        <div className="flex justify-center">
          <div
            className={`pointer-events-auto max-w-xl w-full rounded-xl px-4 py-2.5 border shadow-xl flex items-start justify-between gap-3 text-xs ${
              status === 'success'
                ? 'bg-[#0f2419]/96 border-emerald-400/55 text-emerald-100'
                : status === 'missed' || status === 'wrong'
                  ? 'bg-[#281611]/96 border-orange-400/55 text-orange-100'
                  : 'bg-[#121118]/94 border-sky-400/35 text-zinc-100'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {status === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <Sparkles className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              )}
              <span className="leading-relaxed font-medium">{coachMessage}</span>
            </div>

            <div className="hidden sm:flex items-center gap-3 shrink-0 text-[11px] text-zinc-300 pt-0.5">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-sky-400 inline-block" />
                {t.moveDotLabel}
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full border-2 border-orange-500 inline-block" />
                {t.captureDotLabel}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Dock: Camera + Tactile Lesson Controls */}
      <div className="flex flex-col items-center pb-3 md:pb-5 px-3 pointer-events-none">
        <div className="pointer-events-auto max-w-[920px] w-fit bg-gradient-to-b from-[#171522]/96 to-[#0e0d14]/98 border border-amber-500/35 rounded-2xl px-3 py-2.5 shadow-[0_14px_38px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(251,191,36,0.2)] flex flex-wrap items-center justify-center gap-2">
          {viewMode === '3d' && (
            <>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#09080d] border border-white/8 shadow-inner">
                {(['classic', 'overhead', 'white'] as CameraPreset[]).map((preset) => (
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
            {status !== 'success' && status !== 'missed' && (
              <button
                type="button"
                onClick={onToggleHint}
                className={`h-9 px-3.5 rounded-xl border border-b-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all hover:-translate-y-0.5 active:translate-y-[1px] shadow-md ${
                  showHint
                    ? 'bg-gradient-to-b from-amber-400/28 to-amber-600/18 border-amber-400/60 border-b-amber-900 text-amber-100'
                    : 'bg-gradient-to-b from-[#172838] to-[#101924] border-sky-400/35 border-b-sky-950 text-sky-100 hover:border-sky-300/70'
                }`}
              >
                <Lightbulb className="w-3.5 h-3.5 text-amber-300" />
                <span>{t.practiceHintBtn}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className={`h-9 px-3.5 rounded-xl border border-b-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap disabled:opacity-40 disabled:hover:translate-y-0 hover:-translate-y-0.5 active:translate-y-[1px] transition-all shadow-md ${
                status === 'missed' && canUndo
                  ? 'bg-gradient-to-b from-orange-500/30 to-orange-700/20 border-orange-400/65 border-b-orange-950 text-orange-100'
                  : 'bg-gradient-to-b from-[#252334] to-[#171622] border-amber-400/25 border-b-black/85 hover:border-amber-400/60 text-amber-100'
              }`}
            >
              <Undo2 className="w-3.5 h-3.5 text-amber-300" />
              <span>{t.undo}</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              className={`h-9 px-3.5 rounded-xl border border-b-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap hover:-translate-y-0.5 active:translate-y-[1px] transition-all shadow-md ${
                status === 'missed'
                  ? 'bg-gradient-to-b from-amber-500/30 to-amber-700/20 border-amber-400/65 border-b-amber-950 text-amber-100'
                  : 'bg-gradient-to-b from-[#1b2a24] to-[#111a16] border-emerald-400/30 border-b-emerald-950 hover:border-emerald-400/65 text-emerald-100'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5 text-emerald-300" />
              <span>{t.practiceRetryBtn}</span>
            </button>

            {stageIdx < totalStages - 1 ? (
              <button
                type="button"
                disabled={!canGoNext}
                onClick={onNextStage}
                className={`h-9 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap ${
                  !canGoNext
                    ? 'bg-white/[0.04] border border-white/5 text-zinc-600 cursor-not-allowed'
                    : status === 'success'
                      ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 border-t border-emerald-200/70 border-b-2 border-b-emerald-900 text-[#07150d] hover:from-emerald-300 hover:to-emerald-500 hover:-translate-y-0.5 active:translate-y-[1px] cursor-pointer shadow-lg shadow-emerald-500/25'
                      : 'bg-gradient-to-b from-[#272536] to-[#191824] border border-amber-400/35 border-b-2 border-b-black/85 text-amber-100 hover:border-amber-400/65 hover:-translate-y-0.5 active:translate-y-[1px] cursor-pointer shadow-md'
                }`}
              >
                <span>{t.practiceNextBtn}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              status === 'success' && (
                <button
                  type="button"
                  onClick={onOpenLearnMenu}
                  className="h-9 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all whitespace-nowrap bg-gradient-to-b from-emerald-400 to-emerald-600 border-t border-emerald-200/70 border-b-2 border-b-emerald-900 text-[#07150d] hover:from-emerald-300 hover:to-emerald-500 hover:-translate-y-0.5 active:translate-y-[1px] cursor-pointer shadow-lg shadow-emerald-500/25"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{t.lessonMenuBtn}</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
