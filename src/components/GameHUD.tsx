import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  Flag,
  History,
  Home,
  Copy,
  Check,
  RefreshCw,
  X,
  Loader2,
  Handshake,
  User as UserIcon,
  BookOpen,
  Settings,
  Swords,
} from 'lucide-react';
import type {
  AiDifficulty,
  CameraPreset,
  GameMode,
  GameResult,
  Language,
  MoveRecord,
  OnlineState,
  PieceColor,
  PieceType,
} from '../types/chess';
import type { UserProfile } from '../services/accountService';
import { TRANSLATIONS } from '../i18n/translations';

const PIECE_UNICODE: Record<PieceColor, Record<PieceType, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};

const PIECE_POINTS: Record<PieceType, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

interface GameHUDProps {
  lang: Language;
  onToggleLang: () => void;
  muted: boolean;
  onToggleMute: () => void;
  mode: GameMode;
  aiDifficulty: AiDifficulty;
  turn: PieceColor;
  inCheck: boolean;
  isAiThinking: boolean;
  isHintLoading: boolean;
  hintText: string | null;
  aiError: string | null;
  onDismissAiBanner: () => void;
  history: MoveRecord[];
  result: GameResult;
  cameraPreset: CameraPreset;
  onSelectCamera: (p: CameraPreset) => void;
  autoFlip: boolean;
  onToggleAutoFlip: () => void;
  onUndo: () => void;
  onHint: () => void;
  onResign: () => void;
  onRestart: () => void;
  onExitToTitle: () => void;
  pendingPromotion: { from: string; to: string; color: PieceColor } | null;
  onSelectPromotion: (piece: 'q' | 'r' | 'b' | 'n') => void;
  onlineState: OnlineState;
  onOfferDraw: () => void;
  onRespondDraw: (accept: boolean) => void;
  onOnlineRematch: () => void;
  userProfile: UserProfile | null;
  onOpenAccount: () => void;
  onOpenLearn: () => void;
  onOpenTactics: () => void;
  onOpenSettings: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  lang,
  onToggleLang,
  muted,
  onToggleMute,
  mode,
  aiDifficulty,
  turn,
  inCheck,
  isAiThinking,
  isHintLoading,
  hintText,
  aiError,
  onDismissAiBanner,
  history,
  result,
  cameraPreset,
  onSelectCamera,
  autoFlip,
  onToggleAutoFlip,
  onUndo,
  onHint,
  onResign,
  onRestart,
  onExitToTitle,
  pendingPromotion,
  onSelectPromotion,
  onlineState,
  onOfferDraw,
  onRespondDraw,
  onOnlineRematch,
  userProfile,
  onOpenAccount,
  onOpenLearn,
  onOpenTactics,
  onOpenSettings,
}) => {
  const t = TRANSLATIONS[lang];
  const [dockOpen, setDockOpen] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const capturedByWhite = history
    .filter((m) => m.color === 'w' && m.captured)
    .map((m) => m.captured!);
  const capturedByBlack = history
    .filter((m) => m.color === 'b' && m.captured)
    .map((m) => m.captured!);

  const whiteScore = capturedByWhite.reduce((sum, p) => sum + PIECE_POINTS[p], 0);
  const blackScore = capturedByBlack.reduce((sum, p) => sum + PIECE_POINTS[p], 0);
  const materialDiff = whiteScore - blackScore;

  const copyInvite = () => {
    if (!onlineState.roomCode) return;
    const url = `${window.location.origin}/?room=${onlineState.roomCode}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const modeSubtitle =
    mode === 'ai'
      ? `${t.modeAi} · ${t.diffLabels[aiDifficulty]}`
      : mode === 'local'
        ? t.modeLocal
        : `${t.modeOnline}${onlineState.roomCode ? ` · ${onlineState.roomCode}` : ''}`;

  const movePairs: { num: number; w?: MoveRecord; b?: MoveRecord }[] = [];
  for (let i = 0; i < history.length; i += 2) {
    movePairs.push({
      num: Math.floor(i / 2) + 1,
      w: history[i],
      b: history[i + 1],
    });
  }

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      {/* Top Minimal Perimeter Bar */}
      <div className="flex items-start justify-between px-4 py-3 md:px-6 md:py-4 gap-3">
        {/* Top-Left: Game Title, Turn & Captured Strip */}
        <div className="pointer-events-auto bg-[#121118]/92 border border-amber-500/20 rounded-xl px-4 py-2.5 space-y-1 shadow-xl">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-display text-sm md:text-base font-bold tracking-wider text-amber-300">
              PREMIUM CHESS
            </span>
            <span className="text-zinc-500" aria-hidden="true">·</span>
            <span className="text-xs text-zinc-300">{modeSubtitle}</span>
          </div>

          <div className="flex items-center gap-2.5 text-xs">
            <span
              className={`inline-block w-2.5 h-2.5 rounded-sm border ${
                turn === 'w'
                  ? 'bg-[#efe6d5] border-amber-300'
                  : 'bg-[#1c1d24] border-zinc-500'
              }`}
            />
            <span className="font-semibold text-zinc-100">
              {turn === 'w' ? t.turnWhite : t.turnBlack}
            </span>
            {inCheck && result.status === 'playing' && (
              <>
                <span className="text-zinc-500" aria-hidden="true">·</span>
                <span className="font-bold text-rose-400 tracking-wide">{t.check}</span>
              </>
            )}
            {isAiThinking && (
              <>
                <span className="text-zinc-500" aria-hidden="true">·</span>
                <span className="text-sky-300 flex items-center gap-1.5">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {t.thinking}
                </span>
              </>
            )}
          </div>

          {(capturedByWhite.length > 0 || capturedByBlack.length > 0) && (
            <div className="flex items-center gap-3 pt-0.5 text-xs text-zinc-300 font-mono-tabular">
              {capturedByWhite.length > 0 && (
                <span className="tracking-tight">
                  {capturedByWhite.map((p, idx) => (
                    <span key={idx} className="text-zinc-400">{PIECE_UNICODE.b[p]}</span>
                  ))}
                  {materialDiff > 0 && (
                    <span className="ml-1 text-[11px] text-amber-300">+{materialDiff}</span>
                  )}
                </span>
              )}
              {capturedByBlack.length > 0 && (
                <span className="tracking-tight">
                  {capturedByBlack.map((p, idx) => (
                    <span key={idx} className="text-amber-100/90">{PIECE_UNICODE.w[p]}</span>
                  ))}
                  {materialDiff < 0 && (
                    <span className="ml-1 text-[11px] text-amber-300">+{Math.abs(materialDiff)}</span>
                  )}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Compact Utility Icons */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenLearn}
            aria-label={t.learnBtn}
            className="h-10 px-3 flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#1d2224] to-[#121118] border border-emerald-400/35 border-b-2 border-b-emerald-950/90 text-xs font-semibold text-emerald-200 hover:border-emerald-400/70 transition-all cursor-pointer whitespace-nowrap shadow-md active:translate-y-[1px]"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.learnBtn}</span>
          </button>
          <button
            type="button"
            onClick={onOpenTactics}
            aria-label={t.tacticsBtn}
            className="h-10 px-3 flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#231922] to-[#121118] border border-rose-400/35 border-b-2 border-b-rose-950/90 text-xs font-semibold text-rose-200 hover:border-rose-400/70 transition-all cursor-pointer whitespace-nowrap shadow-md active:translate-y-[1px]"
          >
            <Swords className="w-3.5 h-3.5 text-rose-300" />
            <span className="hidden sm:inline">{t.tacticsBtn}</span>
          </button>
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={t.accountBtn}
            className="h-10 px-3 flex items-center gap-1.5 rounded-lg bg-[#121118]/92 border border-amber-500/25 text-xs font-medium text-amber-100 hover:border-amber-400/55 transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserIcon className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline max-w-[90px] truncate">
              {userProfile ? userProfile.displayName : t.accountBtn}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t.settingsTitle}
            className="h-10 w-10 flex items-center justify-center rounded-lg bg-[#121118]/92 border border-amber-500/20 text-amber-200 hover:border-amber-400/50 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.soundOff : t.soundOn}
            className="h-10 w-10 flex items-center justify-center rounded-lg bg-[#121118]/92 border border-amber-500/20 text-amber-200 hover:border-amber-400/50 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onExitToTitle}
            aria-label={t.menu}
            className="h-10 px-3.5 flex items-center gap-1.5 rounded-lg bg-[#121118]/92 border border-amber-500/20 text-xs font-medium text-zinc-200 hover:border-amber-400/50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.menu}</span>
          </button>
        </div>
      </div>

      {/* Transient AI Insight / Error / Online Draw Offer Banner (Top Center, non-blocking) */}
      <div className="flex flex-col items-center gap-2 px-4 pointer-events-none">
        {(hintText || aiError) && (
          <div
            className={`pointer-events-auto max-w-lg w-full rounded-xl px-4 py-2.5 border flex items-start justify-between gap-3 text-xs shadow-xl ${
              aiError
                ? 'bg-rose-950/95 border-rose-500/40 text-rose-100'
                : 'bg-[#121118]/95 border-emerald-400/40 text-emerald-100'
            }`}
          >
            <div className="leading-relaxed">{aiError || hintText}</div>
            <button
              type="button"
              onClick={onDismissAiBanner}
              className="p-1 text-zinc-400 hover:text-white cursor-pointer shrink-0"
              aria-label={t.close}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {mode === 'online' &&
          onlineState.drawOfferFrom &&
          onlineState.drawOfferFrom !== onlineState.yourColor &&
          result.status === 'playing' && (
            <div className="pointer-events-auto rounded-xl px-4 py-2.5 bg-[#121118]/95 border border-amber-400/40 flex items-center gap-3 text-xs shadow-xl">
              <span className="text-amber-100 font-medium">{t.drawOffered}</span>
              <button
                type="button"
                onClick={() => onRespondDraw(true)}
                className="px-3 py-1.5 rounded-md bg-amber-500 text-[#0c0a09] font-semibold cursor-pointer"
              >
                {t.acceptDraw}
              </button>
              <button
                type="button"
                onClick={() => onRespondDraw(false)}
                className="px-3 py-1.5 rounded-md bg-white/10 text-zinc-200 cursor-pointer"
              >
                {t.declineDraw}
              </button>
            </div>
          )}
      </div>

      {/* Collapsible Bottom Control Dock (Tactile Obsidian & Gold Keys) */}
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
          <div className="pointer-events-auto max-w-[960px] w-fit bg-gradient-to-b from-[#171522]/96 to-[#0e0d14]/98 border border-amber-500/35 rounded-2xl px-3 py-2.5 shadow-[0_14px_38px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(251,191,36,0.2)] flex flex-wrap items-center justify-center gap-2">
            {/* Camera Presets */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#09080d] border border-white/8 shadow-inner">
              {(['classic', 'cinematic', 'overhead', 'white', 'black'] as CameraPreset[]).map((preset) => (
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

            {/* Action Controls */}
            <div className="flex items-center gap-2 flex-wrap justify-center">
              {mode !== 'online' && (
                <button
                  type="button"
                  onClick={onUndo}
                  disabled={history.length === 0 || isAiThinking}
                  className="h-9 px-3.5 rounded-xl bg-gradient-to-b from-[#252334] to-[#171622] border border-amber-400/25 border-b-2 border-b-black/85 hover:border-amber-400/60 hover:-translate-y-0.5 active:translate-y-[1px] disabled:opacity-40 disabled:hover:translate-y-0 text-xs font-semibold text-amber-100 flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-all shadow-md whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
                  <span>{t.undo}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onHint}
                disabled={isHintLoading || result.status !== 'playing'}
                className="h-9 px-3.5 rounded-xl bg-gradient-to-b from-[#172838] to-[#101924] border border-sky-400/40 border-b-2 border-b-sky-950 hover:border-sky-300/75 hover:-translate-y-0.5 active:translate-y-[1px] disabled:opacity-40 disabled:hover:translate-y-0 text-xs font-semibold text-sky-100 flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed transition-all shadow-[0_4px_14px_rgba(56,189,248,0.16)] whitespace-nowrap"
              >
                {isHintLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-300" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                )}
                <span>{isHintLoading ? t.hintLoading : t.hint}</span>
              </button>

              {mode === 'local' && (
                <button
                  type="button"
                  onClick={onToggleAutoFlip}
                  className={`h-9 px-3.5 rounded-xl border border-b-2 text-xs font-semibold cursor-pointer transition-all hover:-translate-y-0.5 active:translate-y-[1px] shadow-md whitespace-nowrap ${
                    autoFlip
                      ? 'bg-gradient-to-b from-amber-400/28 to-amber-600/18 border-amber-400/60 border-b-amber-900 text-amber-100'
                      : 'bg-gradient-to-b from-[#232130] to-[#15141f] border-white/15 border-b-black/85 text-zinc-300'
                  }`}
                >
                  {t.autoFlip}
                </button>
              )}

              <button
                type="button"
                onClick={() => setHistoryOpen((v) => !v)}
                className={`h-9 px-3.5 rounded-xl border border-b-2 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all hover:-translate-y-0.5 active:translate-y-[1px] shadow-md whitespace-nowrap ${
                  historyOpen
                    ? 'bg-gradient-to-b from-amber-400/28 to-amber-600/18 border-amber-400/60 border-b-amber-900 text-amber-100'
                    : 'bg-gradient-to-b from-[#242232] to-[#161520] border-white/15 border-b-black/85 text-zinc-100 hover:border-amber-400/45'
                }`}
              >
                <History className="w-3.5 h-3.5 text-amber-300" />
                <span>{t.history}</span>
                {history.length > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-md bg-amber-500/20 text-amber-200 font-mono-tabular text-[10px]">
                    {history.length}
                  </span>
                )}
              </button>

              {mode === 'online' && result.status === 'playing' && (
                <button
                  type="button"
                  onClick={onOfferDraw}
                  className="h-9 px-3.5 rounded-xl bg-gradient-to-b from-[#242232] to-[#161520] border border-white/15 border-b-2 border-b-black/85 hover:border-amber-400/45 hover:-translate-y-0.5 active:translate-y-[1px] text-xs font-semibold text-zinc-100 flex items-center gap-1.5 cursor-pointer transition-all shadow-md whitespace-nowrap"
                >
                  <Handshake className="w-3.5 h-3.5 text-amber-300" />
                  <span>{t.offerDraw}</span>
                </button>
              )}

              {result.status === 'playing' && (
                <button
                  type="button"
                  onClick={onResign}
                  className="h-9 px-3.5 rounded-xl bg-gradient-to-b from-[#2e171f] to-[#1b0e13] border border-rose-500/40 border-b-2 border-b-rose-950 hover:border-rose-400/75 hover:-translate-y-0.5 active:translate-y-[1px] text-xs font-semibold text-rose-200 flex items-center gap-1.5 cursor-pointer transition-all shadow-[0_4px_14px_rgba(244,63,94,0.14)] whitespace-nowrap"
                >
                  <Flag className="w-3.5 h-3.5 text-rose-400" />
                  <span>{t.resign}</span>
                </button>
              )}

              {mode !== 'online' && (
                <button
                  type="button"
                  onClick={onRestart}
                  className="h-9 px-3.5 rounded-xl bg-gradient-to-b from-[#1b2a24] to-[#111a16] border border-emerald-400/35 border-b-2 border-b-emerald-950 hover:border-emerald-400/70 hover:-translate-y-0.5 active:translate-y-[1px] text-xs font-semibold text-emerald-100 flex items-center gap-1.5 cursor-pointer transition-all shadow-md whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-300" />
                  <span>{t.restart}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Slide-out Move History Drawer */}
      {historyOpen && (
        <div className="fixed right-4 top-16 bottom-24 w-64 z-30 pointer-events-auto bg-[#121118]/96 border border-amber-500/25 rounded-xl flex flex-col shadow-2xl">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/8">
            <span className="text-xs font-semibold text-amber-200 tracking-wide">{t.history}</span>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="p-1 text-zinc-400 hover:text-white cursor-pointer"
              aria-label={t.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto chess-scroll p-3 space-y-1 text-xs font-mono-tabular">
            {movePairs.length === 0 ? (
              <div className="text-zinc-500 py-8 text-center font-sans">{t.noMovesYet}</div>
            ) : (
              movePairs.map((pair) => (
                <div
                  key={pair.num}
                  className="grid grid-cols-[2rem_1fr_1fr] items-center px-2 py-1 rounded hover:bg-white/5"
                >
                  <span className="text-zinc-500">{pair.num}.</span>
                  <span className="text-zinc-100">{pair.w?.san ?? ''}</span>
                  <span className="text-amber-200/80">{pair.b?.san ?? ''}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Online Waiting Room Overlay */}
      {mode === 'online' && result.status === 'waiting' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4 pointer-events-auto">
          <div className="max-w-sm w-full bg-[#14131c] border border-amber-500/35 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <Loader2 className="w-8 h-8 text-amber-400 animate-spin mx-auto" />
            <div className="space-y-1">
              <h3 className="font-display text-lg font-bold text-amber-200">{t.waitingOpponent}</h3>
              <p className="text-xs text-zinc-400">{onlineState.whiteName}</p>
            </div>
            {onlineState.roomCode && (
              <div className="p-3 rounded-xl bg-[#0b0a0e] border border-white/10 space-y-2">
                <div className="text-2xl font-mono-tabular font-bold tracking-[0.25em] text-amber-300">
                  {onlineState.roomCode}
                </div>
                <button
                  type="button"
                  onClick={copyInvite}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-xs font-medium text-amber-100 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? t.copied : t.copyCode}</span>
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={onExitToTitle}
              className="w-full h-10 rounded-lg bg-white/8 hover:bg-white/12 text-xs font-medium text-zinc-300 cursor-pointer"
            >
              {t.backToTitle}
            </button>
          </div>
        </div>
      )}

      {/* Pawn Promotion Modal */}
      {pendingPromotion && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4 pointer-events-auto">
          <div className="bg-[#14131c] border border-amber-500/40 rounded-2xl p-6 space-y-4 max-w-xs w-full text-center shadow-2xl">
            <h3 className="font-display text-base font-bold text-amber-200">{t.promoteTitle}</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {(['q', 'r', 'b', 'n'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSelectPromotion(p)}
                  className="p-3 rounded-xl bg-[#1d1c28] hover:bg-amber-500/20 border border-white/10 hover:border-amber-400/60 flex flex-col items-center gap-1 cursor-pointer transition-colors"
                >
                  <span className="text-3xl leading-none">{PIECE_UNICODE[pendingPromotion.color][p]}</span>
                  <span className="text-xs font-medium text-zinc-200">{t.pieces[p]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Victory / Checkmate / Draw / Resign Modal */}
      {result.status !== 'playing' && result.status !== 'waiting' && result.status !== 'idle' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4 pointer-events-auto">
          <div className="bg-[#14131c] border border-amber-500/40 rounded-2xl p-6 md:p-7 max-w-sm w-full text-center space-y-5 shadow-2xl">
            <div className="space-y-2">
              <div className="font-display text-2xl font-extrabold tracking-wider text-amber-300">
                {result.status === 'checkmate'
                  ? t.checkmate
                  : result.status === 'stalemate'
                    ? t.stalemate
                    : result.status === 'resigned'
                      ? t.resigned
                      : t.draw}
              </div>
              <p className="text-sm text-zinc-300">
                {result.winner === 'w'
                  ? t.whiteWins
                  : result.winner === 'b'
                    ? t.blackWins
                    : t.drawResult}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              {mode === 'online' ? (
                <button
                  type="button"
                  onClick={onOnlineRematch}
                  className="w-full h-11 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-[#0c0a09] font-bold text-sm cursor-pointer"
                >
                  {onlineState.rematchCount > 0 ? t.rematchWait : t.playAgain}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRestart}
                  className="w-full h-11 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-[#0c0a09] font-bold text-sm cursor-pointer"
                >
                  {t.playAgain}
                </button>
              )}
              <button
                type="button"
                onClick={onExitToTitle}
                className="w-full h-10 rounded-lg bg-white/8 hover:bg-white/12 text-xs font-medium text-zinc-300 cursor-pointer"
              >
                {t.backToTitle}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
