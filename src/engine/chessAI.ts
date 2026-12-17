import { Chess, Move } from 'chess.js';
import type { AiDifficulty, PieceType } from '../types/chess';

const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-Square Tables (from White's perspective, rank 8 down to rank 1)
const PST: Record<PieceType, number[][]> = {
  p: [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5, 5, 10, 27, 27, 10, 5, 5],
    [0, 0, 0, 24, 24, 0, 0, 0],
    [5, -5, -10, 0, 0, -10, -5, 5],
    [5, 10, 10, -22, -22, 10, 10, 5],
    [0, 0, 0, 0, 0, 0, 0, 0],
  ],
  n: [
    [-50, -40, -30, -30, -30, -30, -40, -50],
    [-40, -20, 0, 0, 0, 0, -20, -40],
    [-30, 0, 10, 15, 15, 10, 0, -30],
    [-30, 5, 15, 20, 20, 15, 5, -30],
    [-30, 0, 15, 20, 20, 15, 0, -30],
    [-30, 5, 10, 15, 15, 10, 5, -30],
    [-40, -20, 0, 5, 5, 0, -20, -40],
    [-50, -40, -30, -30, -30, -30, -40, -50],
  ],
  b: [
    [-20, -10, -10, -10, -10, -10, -10, -20],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-10, 0, 5, 10, 10, 5, 0, -10],
    [-10, 5, 5, 10, 10, 5, 5, -10],
    [-10, 0, 10, 10, 10, 10, 0, -10],
    [-10, 10, 10, 10, 10, 10, 10, -10],
    [-10, 5, 0, 0, 0, 0, 5, -10],
    [-20, -10, -10, -10, -10, -10, -10, -20],
  ],
  r: [
    [0, 0, 0, 0, 0, 0, 0, 0],
    [5, 10, 10, 10, 10, 10, 10, 5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [-5, 0, 0, 0, 0, 0, 0, -5],
    [0, 0, 0, 5, 5, 0, 0, 0],
  ],
  q: [
    [-20, -10, -10, -5, -5, -10, -10, -20],
    [-10, 0, 0, 0, 0, 0, 0, -10],
    [-10, 0, 5, 5, 5, 5, 0, -10],
    [-5, 0, 5, 5, 5, 5, 0, -5],
    [0, 0, 5, 5, 5, 5, 0, -5],
    [-10, 5, 5, 5, 5, 5, 0, -10],
    [-10, 0, 5, 0, 0, 0, 0, -10],
    [-20, -10, -10, -5, -5, -10, -10, -20],
  ],
  k: [
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-30, -40, -40, -50, -50, -40, -40, -30],
    [-20, -30, -30, -40, -40, -30, -30, -20],
    [-10, -20, -20, -20, -20, -20, -20, -10],
    [20, 20, 0, 0, 0, 0, 20, 20],
    [20, 30, 10, 0, 0, 10, 30, 20],
  ],
};

function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99999 : 99999;
  }
  if (chess.isDraw() || chess.isStalemate()) {
    return 0;
  }

  const board = chess.board();
  let score = 0;

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const sq = board[row][col];
      if (!sq) continue;
      const type = sq.type as PieceType;
      const val = PIECE_VALUES[type];
      const pstRow = sq.color === 'w' ? row : 7 - row;
      const positional = PST[type][pstRow][col];
      if (sq.color === 'w') {
        score += val + positional;
      } else {
        score -= val + positional;
      }
    }
  }

  return chess.turn() === 'w' ? score : -score;
}

function orderMoves(moves: Move[]): Move[] {
  return moves.sort((a, b) => {
    let scoreA = 0;
    let scoreB = 0;
    if (a.captured) {
      scoreA += 10 * PIECE_VALUES[a.captured as PieceType] - PIECE_VALUES[a.piece as PieceType];
    }
    if (b.captured) {
      scoreB += 10 * PIECE_VALUES[b.captured as PieceType] - PIECE_VALUES[b.piece as PieceType];
    }
    if (a.promotion) scoreA += PIECE_VALUES[a.promotion as PieceType];
    if (b.promotion) scoreB += PIECE_VALUES[b.promotion as PieceType];
    if (a.san.includes('+')) scoreA += 45;
    if (b.san.includes('+')) scoreB += 45;
    return scoreB - scoreA;
  });
}

function quiescence(chess: Chess, alpha: number, beta: number, depthLeft: number): number {
  const standPat = evaluateBoard(chess);
  if (depthLeft <= 0) return standPat;
  if (standPat >= beta) return beta;
  if (alpha < standPat) alpha = standPat;

  const captures = orderMoves(
    chess.moves({ verbose: true }).filter((m) => m.captured || m.promotion),
  );

  for (const move of captures) {
    chess.move(move);
    const score = -quiescence(chess, -beta, -alpha, depthLeft - 1);
    chess.undo();
    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  return alpha;
}

function negamax(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  useQuiescence: boolean,
): number {
  if (chess.isGameOver()) {
    if (chess.isCheckmate()) return -99999 - depth;
    return 0;
  }
  if (depth === 0) {
    return useQuiescence ? quiescence(chess, alpha, beta, 3) : evaluateBoard(chess);
  }

  const moves = orderMoves(chess.moves({ verbose: true }));
  let best = -Infinity;

  for (const move of moves) {
    chess.move(move);
    const score = -negamax(chess, depth - 1, -beta, -alpha, useQuiescence);
    chess.undo();
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) break;
  }

  return best;
}

export function chooseLocalAiMove(fen: string, difficulty: AiDifficulty): Move | null {
  const chess = new Chess(fen);
  const legal = orderMoves(chess.moves({ verbose: true }));
  if (legal.length === 0) return null;

  if (difficulty === 'easy') {
    // 55% top shallow move, 45% random top-4 move for friendly casual play
    if (Math.random() < 0.45) {
      const pool = legal.slice(0, Math.min(5, legal.length));
      return pool[Math.floor(Math.random() * pool.length)];
    }
    let bestMove = legal[0];
    let bestScore = -Infinity;
    for (const move of legal) {
      chess.move(move);
      const score = -negamax(chess, 0, -Infinity, Infinity, false) + (Math.random() * 40 - 20);
      chess.undo();
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }
    return bestMove;
  }

  const depth = difficulty === 'medium' ? 2 : 3;
  const useQ = difficulty === 'hard';

  let bestMoves: Move[] = [legal[0]];
  let bestScore = -Infinity;

  for (const move of legal) {
    chess.move(move);
    const score = -negamax(chess, depth - 1, -Infinity, Infinity, useQ);
    chess.undo();
    if (score > bestScore + 5) {
      bestScore = score;
      bestMoves = [move];
    } else if (Math.abs(score - bestScore) <= 5) {
      bestMoves.push(move);
    }
  }

  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}
