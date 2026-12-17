import React, { useState } from 'react';
import {
  X,
  BookOpen,
  Crown,
  Play,
  Sparkles,
  ShieldAlert,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import type { Language, PieceType } from '../types/chess';
import { TRANSLATIONS } from '../i18n/translations';
import { LESSON_STAGES, type Pos } from '../engine/lessonStages';
import { ChessPieceSvg } from './ChessPieceSvg';

interface LearnModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  unlockedStage: number;
  passedIds: Record<string, boolean>;
  onStartLesson: (stageIdx: number) => void;
}

type LearnTab = 'practice' | 'goal' | 'pieces' | 'special' | 'endgame';

interface PieceMeta {
  type: PieceType;
  points: string;
  defaultPos: Pos;
}

const PIECE_META: PieceMeta[] = [
  { type: 'p', points: '1', defaultPos: [3, 2] },
  { type: 'r', points: '5', defaultPos: [2, 2] },
  { type: 'n', points: '3', defaultPos: [2, 2] },
  { type: 'b', points: '3', defaultPos: [2, 2] },
  { type: 'q', points: '9', defaultPos: [2, 2] },
  { type: 'k', points: '∞', defaultPos: [2, 2] },
];

function computeSandboxSquares(
  type: PieceType,
  pos: Pos,
): { moves: Pos[]; captures: Pos[] } {
  const [r, c] = pos;
  const moves: Pos[] = [];
  const captures: Pos[] = [];
  const inBounds = (nr: number, nc: number) => nr >= 0 && nr < 5 && nc >= 0 && nc < 5;

  if (type === 'p') {
    if (inBounds(r - 1, c)) moves.push([r - 1, c]);
    if (r === 3 && inBounds(r - 2, c)) moves.push([r - 2, c]);
    if (inBounds(r - 1, c - 1)) captures.push([r - 1, c - 1]);
    if (inBounds(r - 1, c + 1)) captures.push([r - 1, c + 1]);
    return { moves, captures };
  }

  if (type === 'n') {
    const jumps: Pos[] = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of jumps) {
      if (inBounds(r + dr, c + dc)) moves.push([r + dr, c + dc]);
    }
    return { moves, captures };
  }

  if (type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if ((dr !== 0 || dc !== 0) && inBounds(r + dr, c + dc)) {
          moves.push([r + dr, c + dc]);
        }
      }
    }
    return { moves, captures };
  }

  const dirs: Pos[] = [];
  if (type === 'r' || type === 'q') {
    dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
  }
  if (type === 'b' || type === 'q') {
    dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
  }
  for (const [dr, dc] of dirs) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      moves.push([nr, nc]);
      nr += dr;
      nc += dc;
    }
  }
  return { moves, captures };
}

export const LearnModal: React.FC<LearnModalProps> = ({
  open,
  onClose,
  lang,
  unlockedStage,
  passedIds,
  onStartLesson,
}) => {
  const t = TRANSLATIONS[lang];
  const [tab, setTab] = useState<LearnTab>('practice');
  const [activePiece, setActivePiece] = useState<PieceType>('p');
  const [sandboxPos, setSandboxPos] = useState<Pos>([3, 2]);

  if (!open) return null;

  const activeMeta = PIECE_META.find((p) => p.type === activePiece) ?? PIECE_META[0];
  const sandboxSquares = computeSandboxSquares(activePiece, sandboxPos);
  const recommendedStageIdx = Math.min(unlockedStage, LESSON_STAGES.length - 1);

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 pointer-events-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-[#14131c] border border-amber-500/35 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 bg-[#100f17]">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-400" />
            <h2 className="font-display text-base font-bold tracking-wide text-amber-200">
              {t.learnTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 5 Navigation Tabs */}
        <div className="flex sm:grid sm:grid-cols-5 gap-1 p-2 bg-[#0d0c13] border-b border-white/8 overflow-x-auto chess-scroll">
          {(
            [
              ['practice', t.learnTabPractice],
              ['goal', t.learnTabGoal],
              ['pieces', t.learnTabPieces],
              ['special', t.learnTabSpecial],
              ['endgame', t.learnTabEnd],
            ] as [LearnTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`shrink-0 py-2 px-3 sm:px-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === id
                  ? 'bg-amber-500/20 text-amber-200 border border-amber-400/45'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 overflow-y-auto chess-scroll space-y-4">
          {tab === 'practice' && (
            <div className="space-y-3.5">
              <p className="text-xs text-zinc-300 leading-relaxed">{t.lessonMenuSubtitle}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {LESSON_STAGES.map((stage, idx) => {
                  const isLocked = idx > unlockedStage;
                  const isDone = Boolean(passedIds[stage.id]);
                  const isCurrent = !isLocked && !isDone;
                  const copy = t.practiceStages[idx];
                  const iconPiece: PieceType = stage.kind === 'isolated' ? stage.piece : 'k';

                  return (
                    <button
                      key={stage.id}
                      type="button"
                      disabled={isLocked}
                      onClick={() => onStartLesson(idx)}
                      title={isLocked ? t.practiceLockedHint : copy?.title}
                      className={`text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                        isLocked
                          ? 'bg-[#111017] border-white/6 opacity-55 cursor-not-allowed'
                          : isCurrent
                            ? 'bg-gradient-to-br from-amber-500/16 to-[#181722] border-amber-400/55 hover:border-amber-300 cursor-pointer shadow-lg shadow-amber-500/10'
                            : 'bg-[#181722] border-emerald-400/35 hover:border-emerald-300 cursor-pointer'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-xl bg-[#0e0d14] border border-white/10 flex items-center justify-center shrink-0 p-1.5 relative">
                        <ChessPieceSvg type={iconPiece} color="w" />
                        {isLocked && (
                          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#1a1925] border border-white/15 flex items-center justify-center">
                            <Lock className="w-2.5 h-2.5 text-zinc-400" />
                          </span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-display text-xs font-bold text-amber-200 truncate">
                            {copy?.title}
                          </span>
                          {isDone && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-300 leading-snug line-clamp-2">
                          {copy?.task}
                        </p>
                        {!isLocked && (
                          <div className="pt-1 flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                            <Play className="w-3 h-3 fill-current" />
                            <span>{t.practiceOnBoardBtn}</span>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'goal' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-[176px_1fr] gap-4 items-center">
                <div className="mx-auto bg-[#0b0a0e] p-2.5 rounded-xl border border-amber-500/30">
                  <div className="grid grid-cols-[14px_repeat(4,32px)] gap-0.5 text-[10px] font-mono-tabular">
                    {['8', '7', '2', '1'].map((rank, rIdx) => (
                      <React.Fragment key={rank}>
                        <div className="flex items-center justify-center text-amber-300 font-bold">
                          {rank}
                        </div>
                        {['A', 'B', 'C', 'D'].map((file, cIdx) => {
                          const light = (rIdx + cIdx) % 2 === 0;
                          const pieceType: PieceType =
                            rIdx === 0 || rIdx === 3
                              ? (['r', 'n', 'b', 'q'][cIdx] as PieceType)
                              : 'p';
                          const pieceColor = rIdx >= 2 ? 'w' : 'b';
                          return (
                            <div
                              key={file + rank}
                              className={`w-8 h-8 flex items-center justify-center p-1 rounded-xs ${
                                light ? 'bg-[#bfb6a4]' : 'bg-[#262936]'
                              }`}
                            >
                              <ChessPieceSvg type={pieceType} color={pieceColor} />
                            </div>
                          );
                        })}
                      </React.Fragment>
                    ))}
                    <div />
                    {['A', 'B', 'C', 'D'].map((f) => (
                      <div key={f} className="text-center text-amber-300 font-bold pt-0.5">
                        {f}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 text-xs text-zinc-200">
                  <div className="p-2.5 rounded-lg bg-[#181722] border border-white/8 flex items-start gap-2.5">
                    <span className="text-amber-300 font-bold">1.</span>
                    <span>{t.learnGoal1}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#181722] border border-white/8 flex items-start gap-2.5">
                    <span className="text-amber-300 font-bold">2.</span>
                    <span>{t.learnGoal2}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#181722] border border-white/8 flex items-start gap-2.5">
                    <span className="text-amber-300 font-bold">3.</span>
                    <span>{t.learnGoal3}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'pieces' && (
            <div className="space-y-4">
              <div className="grid grid-cols-6 gap-1.5">
                {PIECE_META.map((p) => (
                  <button
                    key={p.type}
                    type="button"
                    onClick={() => {
                      setActivePiece(p.type);
                      setSandboxPos(p.defaultPos);
                    }}
                    className={`py-2 px-1 rounded-xl border flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                      activePiece === p.type
                        ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                        : 'bg-[#181722] border-white/8 text-zinc-300 hover:border-amber-400/35'
                    }`}
                  >
                    <div className="w-7 h-7">
                      <ChessPieceSvg type={p.type} color="w" />
                    </div>
                    <span className="text-[11px] font-medium truncate max-w-full">
                      {t.pieces[p.type]}
                    </span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[185px_1fr] gap-4 items-center bg-[#0e0d14] p-4 rounded-xl border border-white/8">
                <div className="mx-auto grid grid-cols-5 gap-0.5 p-1.5 rounded-lg bg-[#181722] border border-amber-500/25">
                  {Array.from({ length: 5 }).map((_, r) =>
                    Array.from({ length: 5 }).map((__, c) => {
                      const isCenter = sandboxPos[0] === r && sandboxPos[1] === c;
                      const isMove = sandboxSquares.moves.some(([mr, mc]) => mr === r && mc === c);
                      const isCap = sandboxSquares.captures.some(([cr, cc]) => cr === r && cc === c);
                      const light = (r + c) % 2 === 0;
                      const clickable = isMove || isCap;
                      return (
                        <button
                          key={`${r}-${c}`}
                          type="button"
                          disabled={!clickable}
                          onClick={() => {
                            if (clickable) {
                              if (activePiece === 'p' && r === 0) {
                                setSandboxPos(activeMeta.defaultPos);
                              } else {
                                setSandboxPos([r, c]);
                              }
                            }
                          }}
                          className={`w-8 h-8 flex items-center justify-center rounded-xs relative ${
                            clickable ? 'cursor-pointer hover:brightness-110' : 'cursor-default'
                          } ${
                            isCenter
                              ? 'bg-amber-500/35 ring-1 ring-amber-400 p-0.5'
                              : light
                                ? 'bg-[#b7ae9d]'
                                : 'bg-[#262936]'
                          }`}
                        >
                          {isCenter && <ChessPieceSvg type={activeMeta.type} color="w" />}
                          {isMove && (
                            <span className="w-3 h-3 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.85)]" />
                          )}
                          {isCap && (
                            <span className="w-3.5 h-3.5 rounded-full border-2 border-orange-500 bg-orange-500/35" />
                          )}
                        </button>
                      );
                    }),
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-amber-200">
                      {t.pieces[activeMeta.type]}
                    </span>
                    <span className="text-xs font-mono-tabular text-amber-300">
                      {t.pieceValueLabel}: {activeMeta.points}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-200 leading-relaxed">
                    {t.pieceRules[activeMeta.type]}
                  </p>
                  <p className="text-[11px] text-zinc-400">{t.pieceSandboxHint}</p>
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-4 text-[11px] text-zinc-400">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block" />
                        {t.moveDotLabel}
                      </span>
                      {activePiece === 'p' && (
                        <span className="flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-full border-2 border-orange-500 inline-block" />
                          {t.captureDotLabel}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSandboxPos(activeMeta.defaultPos)}
                      className="text-[11px] font-medium text-amber-300 hover:text-amber-200 cursor-pointer"
                    >
                      {t.pieceSandboxReset}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'special' && (
            <div className="space-y-2.5 text-xs">
              <div className="p-3.5 rounded-xl bg-[#181722] border border-white/8 space-y-1">
                <div className="font-bold text-amber-200 flex items-center gap-2">
                  <span>♔ ⇄ ♖</span>
                  <span>{t.specialCastleTitle}</span>
                </div>
                <p className="text-zinc-300 leading-relaxed">{t.specialCastleDesc}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#181722] border border-white/8 space-y-1">
                <div className="font-bold text-amber-200 flex items-center gap-2">
                  <span>♙ → ♕</span>
                  <span>{t.specialPromoTitle}</span>
                </div>
                <p className="text-zinc-300 leading-relaxed">{t.specialPromoDesc}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#181722] border border-white/8 space-y-1">
                <div className="font-bold text-amber-200 flex items-center gap-2">
                  <span>♙ ⚔ ♟</span>
                  <span>{t.specialEnPassantTitle}</span>
                </div>
                <p className="text-zinc-300 leading-relaxed">{t.specialEnPassantDesc}</p>
              </div>
            </div>
          )}

          {tab === 'endgame' && (
            <div className="space-y-2.5 text-xs">
              <div className="p-3.5 rounded-xl bg-[#181722] border border-amber-400/25 flex items-start gap-3">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-amber-200">{t.endCheckTitle}</div>
                  <p className="text-zinc-300 mt-0.5">{t.endCheckDesc}</p>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#181722] border border-emerald-400/25 flex items-start gap-3">
                <Crown className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-emerald-300">{t.endMateTitle}</div>
                  <p className="text-zinc-300 mt-0.5">{t.endMateDesc}</p>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#181722] border border-white/10 flex items-start gap-3">
                <Sparkles className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-sky-200">{t.endDrawTitle}</div>
                  <p className="text-zinc-300 mt-0.5">{t.endDrawDesc}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA: "Sinab ko'rish" menu (no AI full-match shortcut!) */}
        <div className="px-5 py-3 border-t border-white/10 bg-[#100f17] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-lg bg-white/8 hover:bg-white/12 text-xs font-medium text-zinc-300 cursor-pointer"
          >
            {t.close}
          </button>
          <button
            type="button"
            onClick={() => {
              if (tab !== 'practice') {
                setTab('practice');
              } else {
                onStartLesson(recommendedStageIdx);
              }
            }}
            className="h-10 px-5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-[#0c0a09] font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/20"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{tab === 'practice' ? t.practiceOnBoardBtn : t.practiceMenuBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
