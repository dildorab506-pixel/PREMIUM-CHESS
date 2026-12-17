import React, { useMemo } from 'react';
import { Chess, type Square } from 'chess.js';
import type { PieceColor, PieceType } from '../types/chess';
import { ChessPieceSvg } from './ChessPieceSvg';

interface Board2DProps {
  fen: string;
  customPieces?: Map<string, { type: PieceType; color: PieceColor }> | null;
  selectedSquare: string | null;
  validTargets: Map<string, 'move' | 'capture'>;
  lastMoveSquares: [string, string] | null;
  checkSquare: string | null;
  hintSquares: [string, string] | null;
  flipped: boolean;
  onSquareClick: (sq: string) => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

export const Board2D: React.FC<Board2DProps> = ({
  fen,
  customPieces = null,
  selectedSquare,
  validTargets,
  lastMoveSquares,
  checkSquare,
  hintSquares,
  flipped,
  onSquareClick,
}) => {
  const chess = useMemo(() => new Chess(fen), [fen]);

  const orderedRanks = useMemo(
    () => (flipped ? [...RANKS].reverse() : RANKS),
    [flipped],
  );
  const orderedFiles = useMemo(
    () => (flipped ? [...FILES].reverse() : FILES),
    [flipped],
  );

  return (
    <div className="fixed inset-0 z-[5] flex items-center justify-center bg-radial from-[#171923] via-[#0e0f15] to-[#08090d] px-3 pt-28 sm:pt-24 pb-24 pointer-events-auto">
      {/* Stepped Obsidian & 24k Gold Tournament Frame */}
      <div className="p-2.5 sm:p-4 rounded-2xl bg-gradient-to-br from-[#23212d] via-[#15141c] to-[#0e0d13] border border-amber-400/45 shadow-[0_24px_60px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,220,130,0.2)] select-none">
        <div className="grid grid-cols-[20px_repeat(8,1fr)_20px] items-center">
          {/* Top file labels */}
          <div />
          {orderedFiles.map((f) => (
            <div
              key={`top-${f}`}
              className="text-center text-[10px] sm:text-xs font-mono-tabular font-bold uppercase text-amber-300/85 pb-1.5 tracking-wider"
            >
              {f}
            </div>
          ))}
          <div />

          {/* 8x8 Marble Grid with left/right rank labels */}
          <div className="col-span-10 grid grid-cols-[20px_1fr_20px] items-stretch">
            <div className="grid grid-rows-8">
              {orderedRanks.map((r) => (
                <div
                  key={`left-${r}`}
                  className="flex items-center justify-center text-[10px] sm:text-xs font-mono-tabular font-bold text-amber-300/85 pr-1.5"
                >
                  {r}
                </div>
              ))}
            </div>

            <div className="w-[min(82vw,49vh,460px)] aspect-square grid grid-cols-8 grid-rows-8 rounded-md overflow-hidden ring-2 ring-amber-400/60 shadow-[inset_0_0_18px_rgba(0,0,0,0.45)]">
              {orderedRanks.map((rank) =>
                orderedFiles.map((file) => {
                  const sq = `${file}${rank}` as Square;
                  const fileIdx = FILES.indexOf(file);
                  const rankNum = Number(rank);
                  const isLight = (fileIdx + rankNum) % 2 === 1;
                  const piece = customPieces ? customPieces.get(sq) ?? null : chess.get(sq);
                  const isSelected = selectedSquare === sq;
                  const targetKind = validTargets.get(sq);
                  const isLast =
                    lastMoveSquares !== null &&
                    (lastMoveSquares[0] === sq || lastMoveSquares[1] === sq);
                  const isCheck = checkSquare === sq;
                  const isHint =
                    hintSquares !== null && (hintSquares[0] === sq || hintSquares[1] === sq);

                  let tileClasses = isLight
                    ? 'bg-gradient-to-br from-[#d8cfbe] via-[#c7bda9] to-[#b8ae99]'
                    : 'bg-gradient-to-br from-[#323748] via-[#252936] to-[#1c202b]';

                  if (isCheck) {
                    tileClasses = 'bg-gradient-to-br from-rose-500 to-rose-700 animate-pulse';
                  } else if (isSelected) {
                    tileClasses = 'bg-gradient-to-br from-amber-300/90 to-amber-500/85';
                  } else if (isLast) {
                    tileClasses = isLight
                      ? 'bg-gradient-to-br from-[#e2d49a] to-[#cbb873]'
                      : 'bg-gradient-to-br from-[#5d5634] to-[#464126]';
                  }

                  return (
                    <button
                      key={sq}
                      type="button"
                      onClick={() => onSquareClick(sq)}
                      aria-label={sq}
                      className={`relative flex items-center justify-center cursor-pointer transition-all duration-150 hover:brightness-110 active:scale-[0.96] border-[0.5px] border-amber-500/15 ${tileClasses} ${
                        isHint ? 'ring-2 ring-inset ring-emerald-400 shadow-[inset_0_0_12px_rgba(52,211,153,0.45)]' : ''
                      }`}
                    >
                      {piece && (
                        <div className="w-[82%] h-[82%] flex items-center justify-center pointer-events-none">
                          <ChessPieceSvg type={piece.type} color={piece.color} />
                        </div>
                      )}

                      {targetKind === 'move' && (
                        <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-sky-400/90 ring-2 ring-sky-200/70 shadow-[0_0_12px_rgba(56,189,248,0.95)] pointer-events-none" />
                      )}

                      {targetKind === 'capture' && (
                        <span className="absolute inset-1 rounded-full border-[3px] border-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.75)] pointer-events-none" />
                      )}
                    </button>
                  );
                }),
              )}
            </div>

            <div className="grid grid-rows-8">
              {orderedRanks.map((r) => (
                <div
                  key={`right-${r}`}
                  className="flex items-center justify-center text-[10px] sm:text-xs font-mono-tabular font-bold text-amber-300/85 pl-1.5"
                >
                  {r}
                </div>
              ))}
            </div>
          </div>

          {/* Bottom file labels */}
          <div />
          {orderedFiles.map((f) => (
            <div
              key={`bot-${f}`}
              className="text-center text-[10px] sm:text-xs font-mono-tabular font-bold uppercase text-amber-300/85 pt-1.5 tracking-wider"
            >
              {f}
            </div>
          ))}
          <div />
        </div>
      </div>
    </div>
  );
};
