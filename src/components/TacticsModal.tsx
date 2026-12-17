import React, { useMemo, useState } from 'react';
import { X, Swords, CheckCircle2, Lock, Play, Crown } from 'lucide-react';
import type { Language } from '../types/chess';
import { TRANSLATIONS } from '../i18n/translations';
import { TACTICS_PUZZLES, getTacticThemeLabel } from '../engine/tacticsPuzzles';

interface TacticsModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  unlockedIdx: number;
  solvedIds: Record<number, boolean>;
  onSelectPuzzle: (idx: number) => void;
}

type FilterTab = 'all' | 1 | 2 | 3;

export const TacticsModal: React.FC<TacticsModalProps> = ({
  open,
  onClose,
  lang,
  unlockedIdx,
  solvedIds,
  onSelectPuzzle,
}) => {
  const t = TRANSLATIONS[lang];
  const [filter, setFilter] = useState<FilterTab>('all');

  const solvedCount = useMemo(
    () => TACTICS_PUZZLES.filter((p) => Boolean(solvedIds[p.id])).length,
    [solvedIds],
  );

  const visiblePuzzles = useMemo(
    () =>
      TACTICS_PUZZLES.map((puzzle, index) => ({ puzzle, index })).filter(
        ({ puzzle }) => filter === 'all' || puzzle.mateIn === filter,
      ),
    [filter],
  );

  const nextToPlayIdx = useMemo(() => {
    const firstUnsolved = TACTICS_PUZZLES.findIndex((p, idx) => idx <= unlockedIdx && !solvedIds[p.id]);
    if (firstUnsolved !== -1) return firstUnsolved;
    return Math.min(unlockedIdx, TACTICS_PUZZLES.length - 1);
  }, [solvedIds, unlockedIdx]);

  if (!open) return null;

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-3 sm:p-4 pointer-events-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl rounded-2xl bg-[#14131c] border border-rose-400/35 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#100f17]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-500/15 border border-rose-400/40 flex items-center justify-center">
              <Swords className="w-4 h-4 text-rose-300" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold tracking-wide text-amber-200 leading-tight">
                {t.tacticsTitle}
              </h2>
              <div className="text-[11px] text-zinc-400 font-mono-tabular">
                {t.tacticsSolvedCount}: <span className="text-emerald-300 font-semibold">{solvedCount}</span> / {TACTICS_PUZZLES.length}
              </div>
            </div>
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

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 px-4 py-2.5 bg-[#0d0c13] border-b border-white/8 overflow-x-auto chess-scroll">
          {(
            [
              ['all', t.tacticsFilterAll],
              [1, t.tacticsFilterM1],
              [2, t.tacticsFilterM2],
              [3, t.tacticsFilterM3],
            ] as [FilterTab, string][]
          ).map(([id, label]) => (
            <button
              key={String(id)}
              type="button"
              onClick={() => setFilter(id)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                filter === id
                  ? 'bg-gradient-to-b from-amber-500/25 to-amber-600/15 text-amber-200 border border-amber-400/55 shadow-[0_2px_10px_rgba(245,158,11,0.18)]'
                  : 'text-zinc-400 hover:text-zinc-200 bg-white/[0.03] border border-white/5'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Puzzle Grid */}
        <div className="p-4 sm:p-5 overflow-y-auto chess-scroll space-y-3.5">
          <p className="text-xs text-zinc-300 leading-relaxed">{t.tacticsSubtitle}</p>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {visiblePuzzles.map(({ puzzle, index }) => {
              const isSolved = Boolean(solvedIds[puzzle.id]);
              const isLocked = index > unlockedIdx && !isSolved;
              const isCurrent = index === nextToPlayIdx && !isSolved;

              return (
                <button
                  key={puzzle.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => onSelectPuzzle(index)}
                  className={`text-left p-3 rounded-xl border-t border-x border-b-2 transition-all flex flex-col gap-1.5 ${
                    isLocked
                      ? 'bg-[#100f16] border-white/6 border-b-black/60 opacity-45 cursor-not-allowed'
                      : isCurrent
                        ? 'bg-gradient-to-b from-amber-500/18 to-[#191724] border-amber-400/60 border-b-amber-600/80 hover:-translate-y-0.5 cursor-pointer shadow-lg shadow-amber-500/10'
                        : isSolved
                          ? 'bg-gradient-to-b from-emerald-500/12 to-[#171620] border-emerald-400/40 border-b-emerald-700/60 hover:-translate-y-0.5 cursor-pointer'
                          : 'bg-[#181722] border-white/12 border-b-black/70 hover:border-amber-400/45 hover:-translate-y-0.5 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono-tabular text-xs font-extrabold text-amber-200">
                      #{puzzle.id}
                    </span>
                    {isLocked ? (
                      <Lock className="w-3.5 h-3.5 text-zinc-500" />
                    ) : isSolved ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <span
                        className={`w-2.5 h-2.5 rounded-sm border ${
                          puzzle.turn === 'w'
                            ? 'bg-[#efe6d5] border-amber-300'
                            : 'bg-[#1d1e26] border-zinc-400'
                        }`}
                        title={puzzle.turn === 'w' ? t.white : t.black}
                      />
                    )}
                  </div>

                  <div className="text-[11px] font-semibold text-zinc-100 truncate">
                    {getTacticThemeLabel(puzzle.theme, lang)}
                  </div>

                  <div className="flex items-center justify-between gap-1 pt-0.5">
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                        puzzle.mateIn === 1
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : puzzle.mateIn === 2
                            ? 'bg-amber-500/15 text-amber-300'
                            : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {t.tacticsMateTag(puzzle.mateIn)}
                    </span>
                    {puzzle.mateIn === 3 && <Crown className="w-3 h-3 text-amber-400/75" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-[#100f17] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl bg-white/8 hover:bg-white/12 border border-white/10 border-b-2 border-b-black/60 text-xs font-medium text-zinc-300 cursor-pointer"
          >
            {t.close}
          </button>
          <button
            type="button"
            onClick={() => onSelectPuzzle(nextToPlayIdx)}
            className="h-10 px-5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 border-t border-amber-200/60 border-b-2 border-b-amber-800 text-[#0c0a09] font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-lg shadow-amber-500/20 active:translate-y-[1px]"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{solvedCount > 0 ? t.tacticsContinueBtn : t.tacticsStartBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
