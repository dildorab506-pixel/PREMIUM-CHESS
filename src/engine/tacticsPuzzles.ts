import { Chess, type Move } from 'chess.js';
import type { Language, PieceColor } from '../types/chess';

export type TacticTheme =
  | 'fools_mate'
  | 'scholars_mate'
  | 'legals_mate'
  | 'back_rank'
  | 'smothered'
  | 'arabian'
  | 'ladder'
  | 'bishop_queen'
  | 'bishop_net'
  | 'queen_hunt'
  | 'knight_strike'
  | 'sacrifice'
  | 'king_hunt'
  | 'promotion'
  | 'tactical_combo';

export interface TacticPuzzle {
  id: number;
  mateIn: 1 | 2 | 3;
  turn: PieceColor;
  theme: TacticTheme;
  fen: string;
  firstMove: string;
}

export const TACTICS_PUZZLES: TacticPuzzle[] = [
  {
    "id": 1,
    "mateIn": 1,
    "turn": "b",
    "theme": "fools_mate",
    "fen": "rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2",
    "firstMove": "d8h4"
  },
  {
    "id": 2,
    "mateIn": 1,
    "turn": "w",
    "theme": "scholars_mate",
    "fen": "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
    "firstMove": "h5f7"
  },
  {
    "id": 3,
    "mateIn": 1,
    "turn": "w",
    "theme": "back_rank",
    "fen": "6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1",
    "firstMove": "e1e8"
  },
  {
    "id": 4,
    "mateIn": 1,
    "turn": "w",
    "theme": "back_rank",
    "fen": "6k1/5ppp/8/8/8/8/4QPPP/6K1 w - - 0 1",
    "firstMove": "e2e8"
  },
  {
    "id": 5,
    "mateIn": 1,
    "turn": "w",
    "theme": "back_rank",
    "fen": "3r2k1/5ppp/8/8/8/8/1B3PPP/3Q2K1 w - - 0 1",
    "firstMove": "d1d8"
  },
  {
    "id": 6,
    "mateIn": 1,
    "turn": "w",
    "theme": "arabian",
    "fen": "7k/6pp/5N2/8/8/8/7R/6K1 w - - 0 1",
    "firstMove": "h2h7"
  },
  {
    "id": 7,
    "mateIn": 1,
    "turn": "w",
    "theme": "back_rank",
    "fen": "4r1k1/p4ppp/8/8/8/1B6/P4PPP/4R1K1 w - - 0 1",
    "firstMove": "e1e8"
  },
  {
    "id": 8,
    "mateIn": 1,
    "turn": "w",
    "theme": "bishop_net",
    "fen": "6k1/5p1p/6p1/8/8/2B5/5PPP/4R1K1 w - - 0 1",
    "firstMove": "e1e8"
  },
  {
    "id": 9,
    "mateIn": 1,
    "turn": "b",
    "theme": "back_rank",
    "fen": "2r3k1/5ppp/8/8/1b6/4P3/5PPP/2R3K1 b - - 0 1",
    "firstMove": "c8c1"
  },
  {
    "id": 10,
    "mateIn": 1,
    "turn": "w",
    "theme": "back_rank",
    "fen": "4r1k1/1b3ppp/8/8/8/5Q2/5PPP/4R1K1 w - - 0 1",
    "firstMove": "e1e8"
  },
  {
    "id": 11,
    "mateIn": 1,
    "turn": "w",
    "theme": "ladder",
    "fen": "6k1/1R3ppp/8/8/8/8/R4PPP/6K1 w - - 0 1",
    "firstMove": "b7b8"
  },
  {
    "id": 12,
    "mateIn": 1,
    "turn": "w",
    "theme": "bishop_queen",
    "fen": "6k1/5ppp/8/8/1B6/8/5PPP/3Q2K1 w - - 0 1",
    "firstMove": "d1d8"
  },
  {
    "id": 13,
    "mateIn": 1,
    "turn": "w",
    "theme": "back_rank",
    "fen": "7k/5ppp/8/8/8/1B6/R4PPP/6K1 w - - 0 1",
    "firstMove": "a2a8"
  },
  {
    "id": 14,
    "mateIn": 1,
    "turn": "w",
    "theme": "bishop_queen",
    "fen": "k7/pp6/8/6N1/8/3Q4/PP6/1K6 w - - 0 1",
    "firstMove": "d3d8"
  },
  {
    "id": 15,
    "mateIn": 1,
    "turn": "w",
    "theme": "bishop_queen",
    "fen": "7k/6pp/4Q3/8/8/5N2/6PP/6K1 w - - 0 1",
    "firstMove": "e6c8"
  },
  {
    "id": 16,
    "mateIn": 1,
    "turn": "w",
    "theme": "knight_strike",
    "fen": "k7/pp6/8/2R5/8/8/PP5Q/1K6 w - - 0 1",
    "firstMove": "c5c8"
  },
  {
    "id": 17,
    "mateIn": 1,
    "turn": "w",
    "theme": "back_rank",
    "fen": "6k1/5ppp/8/8/8/2R4B/5PPP/6K1 w - - 0 1",
    "firstMove": "c3c8"
  },
  {
    "id": 18,
    "mateIn": 1,
    "turn": "w",
    "theme": "knight_strike",
    "fen": "7k/6pp/8/Q7/8/1R6/6PP/6K1 w - - 0 1",
    "firstMove": "a5a8"
  },
  {
    "id": 19,
    "mateIn": 1,
    "turn": "w",
    "theme": "back_rank",
    "fen": "k7/pp6/3R4/6B1/8/8/PP6/1K6 w - - 0 1",
    "firstMove": "d6d8"
  },
  {
    "id": 20,
    "mateIn": 1,
    "turn": "w",
    "theme": "back_rank",
    "fen": "7k/5ppp/8/8/4R3/5B2/5PPP/6K1 w - - 0 1",
    "firstMove": "e4e8"
  },
  {
    "id": 21,
    "mateIn": 1,
    "turn": "w",
    "theme": "bishop_queen",
    "fen": "k7/pp6/8/2N4Q/8/8/PP6/1K6 w - - 0 1",
    "firstMove": "h5e8"
  },
  {
    "id": 22,
    "mateIn": 1,
    "turn": "w",
    "theme": "knight_strike",
    "fen": "6k1/6pp/2Q5/8/8/7R/6PP/6K1 w - - 0 1",
    "firstMove": "c6e8"
  },
  {
    "id": 23,
    "mateIn": 1,
    "turn": "w",
    "theme": "bishop_queen",
    "fen": "7k/6pp/8/8/8/QN6/6PP/6K1 w - - 0 1",
    "firstMove": "a3a8"
  },
  {
    "id": 24,
    "mateIn": 1,
    "turn": "w",
    "theme": "knight_strike",
    "fen": "k7/pp6/8/6R1/3Q4/8/PP6/1K6 w - - 0 1",
    "firstMove": "g5g8"
  },
  {
    "id": 25,
    "mateIn": 1,
    "turn": "w",
    "theme": "bishop_queen",
    "fen": "1k6/pp6/1Q6/N7/8/8/PP6/1K6 w - - 0 1",
    "firstMove": "b6b7"
  },
  {
    "id": 26,
    "mateIn": 1,
    "turn": "w",
    "theme": "knight_strike",
    "fen": "7k/6pp/8/8/8/5R2/4Q1PP/6K1 w - - 0 1",
    "firstMove": "f3f8"
  },
  {
    "id": 27,
    "mateIn": 1,
    "turn": "w",
    "theme": "back_rank",
    "fen": "k7/pp6/8/2B5/8/7R/PP6/1K6 w - - 0 1",
    "firstMove": "h3h8"
  },
  {
    "id": 28,
    "mateIn": 1,
    "turn": "w",
    "theme": "back_rank",
    "fen": "7k/5ppp/R7/8/8/1B6/5PPP/6K1 w - - 0 1",
    "firstMove": "a6a8"
  },
  {
    "id": 29,
    "mateIn": 1,
    "turn": "w",
    "theme": "bishop_queen",
    "fen": "k7/pp6/8/6N1/8/8/PP1Q4/1K6 w - - 0 1",
    "firstMove": "d2d8"
  },
  {
    "id": 30,
    "mateIn": 1,
    "turn": "w",
    "theme": "bishop_queen",
    "fen": "7k/6pp/8/4Q3/8/5N2/6PP/6K1 w - - 0 1",
    "firstMove": "e5b8"
  },
  {
    "id": 31,
    "mateIn": 1,
    "turn": "w",
    "theme": "knight_strike",
    "fen": "k7/pp6/7Q/2R5/8/8/PP6/1K6 w - - 0 1",
    "firstMove": "h6f8"
  },
  {
    "id": 32,
    "mateIn": 1,
    "turn": "w",
    "theme": "back_rank",
    "fen": "6k1/5ppp/8/8/8/7B/2R2PPP/6K1 w - - 0 1",
    "firstMove": "c2c8"
  },
  {
    "id": 33,
    "mateIn": 1,
    "turn": "w",
    "theme": "knight_strike",
    "fen": "7k/6pp/8/8/Q7/1R6/6PP/6K1 w - - 0 1",
    "firstMove": "a4a8"
  },
  {
    "id": 34,
    "mateIn": 1,
    "turn": "w",
    "theme": "back_rank",
    "fen": "k7/pp6/8/3R2B1/8/8/PP6/1K6 w - - 0 1",
    "firstMove": "d5d8"
  },
  {
    "id": 35,
    "mateIn": 1,
    "turn": "w",
    "theme": "bishop_queen",
    "fen": "6k1/6pp/6Q1/8/8/3N4/6PP/6K1 w - - 0 1",
    "firstMove": "g6e8"
  },
  {
    "id": 36,
    "mateIn": 1,
    "turn": "w",
    "theme": "back_rank",
    "fen": "7k/5ppp/8/8/8/4RB2/5PPP/6K1 w - - 0 1",
    "firstMove": "e3e8"
  },
  {
    "id": 37,
    "mateIn": 1,
    "turn": "w",
    "theme": "bishop_queen",
    "fen": "k7/pp6/8/2N5/7Q/8/PP6/1K6 w - - 0 1",
    "firstMove": "h4d8"
  },
  {
    "id": 38,
    "mateIn": 1,
    "turn": "w",
    "theme": "bishop_queen",
    "fen": "7k/6pp/8/8/8/1N6/Q5PP/6K1 w - - 0 1",
    "firstMove": "a2a8"
  },
  {
    "id": 39,
    "mateIn": 1,
    "turn": "w",
    "theme": "knight_strike",
    "fen": "k7/pp6/8/6R1/8/3Q4/PP6/1K6 w - - 0 1",
    "firstMove": "g5g8"
  },
  {
    "id": 40,
    "mateIn": 1,
    "turn": "w",
    "theme": "bishop_queen",
    "fen": "1k6/pp6/8/NQ6/8/8/PP6/1K6 w - - 0 1",
    "firstMove": "b5b7"
  },
  {
    "id": 41,
    "mateIn": 2,
    "turn": "w",
    "theme": "legals_mate",
    "fen": "r2qkbnr/ppp2ppp/2np4/4N3/2B1P1b1/2N5/PPPP1PPP/R1BQK2R w KQkq - 0 5",
    "firstMove": "c4f7"
  },
  {
    "id": 42,
    "mateIn": 2,
    "turn": "w",
    "theme": "queen_hunt",
    "fen": "5rk1/5p1p/5P2/8/8/8/5QPP/6K1 w - - 0 1",
    "firstMove": "f2g3"
  },
  {
    "id": 43,
    "mateIn": 2,
    "turn": "w",
    "theme": "ladder",
    "fen": "7k/6p1/5K2/8/8/8/R7/2R5 w - - 0 1",
    "firstMove": "f6f7"
  },
  {
    "id": 44,
    "mateIn": 2,
    "turn": "w",
    "theme": "ladder",
    "fen": "k7/1p6/2K3Q1/8/8/8/8/4R3 w - - 0 1",
    "firstMove": "c6c7"
  },
  {
    "id": 45,
    "mateIn": 2,
    "turn": "w",
    "theme": "ladder",
    "fen": "1k6/8/1K6/1R6/1R6/8/8/8 w - - 0 1",
    "firstMove": "b6c6"
  },
  {
    "id": 46,
    "mateIn": 2,
    "turn": "w",
    "theme": "ladder",
    "fen": "7k/6p1/5K2/8/4QB2/8/8/6R1 w - - 0 1",
    "firstMove": "f6f7"
  },
  {
    "id": 47,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "7k/pp4p1/8/1B2Q3/2R5/8/5PPP/6K1 w - - 0 1",
    "firstMove": "c4h4"
  },
  {
    "id": 48,
    "mateIn": 2,
    "turn": "w",
    "theme": "ladder",
    "fen": "7k/6p1/Q4K2/8/8/8/8/2R5 w - - 0 1",
    "firstMove": "f6f7"
  },
  {
    "id": 49,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "6k1/pp5p/8/5R2/4N2Q/8/5PPP/6K1 w - - 0 1",
    "firstMove": "h4g4"
  },
  {
    "id": 50,
    "mateIn": 2,
    "turn": "w",
    "theme": "ladder",
    "fen": "k7/1p6/2K5/8/6QB/8/8/4R3 w - - 0 1",
    "firstMove": "c6c7"
  },
  {
    "id": 51,
    "mateIn": 2,
    "turn": "w",
    "theme": "ladder",
    "fen": "7k/6p1/5K2/8/8/8/4R3/6R1 w - - 0 1",
    "firstMove": "f6f7"
  },
  {
    "id": 52,
    "mateIn": 2,
    "turn": "w",
    "theme": "ladder",
    "fen": "7k/6p1/5K2/8/QB6/8/8/2R5 w - - 0 1",
    "firstMove": "f6f7"
  },
  {
    "id": 53,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "6k1/pp5p/5R2/8/2N2Q2/8/5PPP/6K1 w - - 0 1",
    "firstMove": "f4g3"
  },
  {
    "id": 54,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "7k/pp4p1/8/1B4Q1/8/2R5/5PPP/6K1 w - - 0 1",
    "firstMove": "c3c8"
  },
  {
    "id": 55,
    "mateIn": 2,
    "turn": "w",
    "theme": "ladder",
    "fen": "k7/1p6/2K5/8/8/8/6R1/4R3 w - - 0 1",
    "firstMove": "c6c7"
  },
  {
    "id": 56,
    "mateIn": 2,
    "turn": "w",
    "theme": "ladder",
    "fen": "7k/6p1/4QK2/8/8/8/8/6R1 w - - 0 1",
    "firstMove": "f6f7"
  },
  {
    "id": 57,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "6k1/pp5p/8/5R2/2N4Q/8/5PPP/6K1 w - - 0 1",
    "firstMove": "h4g4"
  },
  {
    "id": 58,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "7k/pp4p1/8/1B1Q4/8/8/2R2PPP/6K1 w - - 0 1",
    "firstMove": "c2c8"
  },
  {
    "id": 59,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "6k1/pp5p/5R2/8/5QN1/8/5PPP/6K1 w - - 0 1",
    "firstMove": "f4g5"
  },
  {
    "id": 60,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "6k1/pp5p/8/5R2/6NQ/8/5PPP/6K1 w - - 0 1",
    "firstMove": "h4g5"
  },
  {
    "id": 61,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "7k/pp4p1/8/8/2R5/4QB2/5PPP/6K1 w - - 0 1",
    "firstMove": "e3e8"
  },
  {
    "id": 62,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "6k1/pp5p/5R2/8/4NQ2/8/5PPP/6K1 w - - 0 1",
    "firstMove": "f4g3"
  },
  {
    "id": 63,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "7k/8/5K2/8/8/8/1Q1R4/8 w - - 0 1",
    "firstMove": "d2h2"
  },
  {
    "id": 64,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "k7/8/2K5/8/2B5/8/4Q3/8 w - - 0 1",
    "firstMove": "c6c7"
  },
  {
    "id": 65,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "7k/8/5K2/8/8/3R4/1Q6/8 w - - 0 1",
    "firstMove": "b2h2"
  },
  {
    "id": 66,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "8/8/8/8/8/2K5/4B1Q1/k7 w - - 0 1",
    "firstMove": "c3c2"
  },
  {
    "id": 67,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "7k/8/5K2/8/3R4/8/1Q6/8 w - - 0 1",
    "firstMove": "b2h2"
  },
  {
    "id": 68,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "7k/8/5K2/3R4/8/8/1Q6/8 w - - 0 1",
    "firstMove": "b2h2"
  },
  {
    "id": 69,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "k7/8/2K5/8/8/8/2B1Q3/8 w - - 0 1",
    "firstMove": "e2a6"
  },
  {
    "id": 70,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "7k/8/3R1K2/8/8/8/1Q6/8 w - - 0 1",
    "firstMove": "b2h2"
  },
  {
    "id": 71,
    "mateIn": 2,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "k7/8/2K5/8/8/2B5/4Q3/8 w - - 0 1",
    "firstMove": "e2a6"
  },
  {
    "id": 72,
    "mateIn": 2,
    "turn": "w",
    "theme": "back_rank",
    "fen": "k2r4/pp6/8/8/2R5/7Q/PP6/1K6 w - - 0 1",
    "firstMove": "c4c8"
  },
  {
    "id": 73,
    "mateIn": 2,
    "turn": "w",
    "theme": "back_rank",
    "fen": "1r4k1/5ppp/8/8/8/3Q4/6PP/3R2K1 w - - 0 1",
    "firstMove": "d3d8"
  },
  {
    "id": 74,
    "mateIn": 2,
    "turn": "w",
    "theme": "back_rank",
    "fen": "1r4k1/5ppp/8/8/8/4Q3/6PP/4R1K1 w - - 0 1",
    "firstMove": "e3e8"
  },
  {
    "id": 75,
    "mateIn": 2,
    "turn": "w",
    "theme": "back_rank",
    "fen": "1r4k1/5ppp/8/8/8/2Q5/6PP/2R3K1 w - - 0 1",
    "firstMove": "c3c8"
  },
  {
    "id": 76,
    "mateIn": 2,
    "turn": "w",
    "theme": "back_rank",
    "fen": "2r3k1/5ppp/8/8/8/3Q4/6PP/3R2K1 w - - 0 1",
    "firstMove": "d3d8"
  },
  {
    "id": 77,
    "mateIn": 2,
    "turn": "w",
    "theme": "back_rank",
    "fen": "2r3k1/5ppp/8/8/8/4Q3/6PP/4R1K1 w - - 0 1",
    "firstMove": "e3e8"
  },
  {
    "id": 78,
    "mateIn": 2,
    "turn": "w",
    "theme": "back_rank",
    "fen": "3r2k1/5ppp/8/8/8/4Q3/6PP/4R1K1 w - - 0 1",
    "firstMove": "e3e8"
  },
  {
    "id": 79,
    "mateIn": 2,
    "turn": "w",
    "theme": "back_rank",
    "fen": "1k3r2/ppp5/8/8/3Q4/8/PP6/1K1R4 w - - 0 1",
    "firstMove": "d4d8"
  },
  {
    "id": 80,
    "mateIn": 2,
    "turn": "w",
    "theme": "back_rank",
    "fen": "2r3k1/5ppp/8/3B4/4Q3/8/6PP/4R1K1 w - - 0 1",
    "firstMove": "e4e8"
  },
  {
    "id": 81,
    "mateIn": 3,
    "turn": "b",
    "theme": "sacrifice",
    "fen": "6k1/5ppp/8/8/8/2r5/3q1P1P/3R2K1 b - - 0 1",
    "firstMove": "d2d1"
  },
  {
    "id": 82,
    "mateIn": 3,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "6k1/pp5p/8/8/4QRN1/8/5PPP/6K1 w - - 0 1",
    "firstMove": "e4c4"
  },
  {
    "id": 83,
    "mateIn": 3,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "7k/pp4p1/8/8/8/2R2BQ1/5PPP/6K1 w - - 0 1",
    "firstMove": "g3h4"
  },
  {
    "id": 84,
    "mateIn": 3,
    "turn": "w",
    "theme": "king_hunt",
    "fen": "6k1/pp5p/8/8/2N1QR2/8/5PPP/6K1 w - - 0 1",
    "firstMove": "e4e6"
  },
  {
    "id": 85,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "2rr2k1/5ppp/8/8/4Q3/8/4R1PP/4R1K1 w - - 0 1",
    "firstMove": "e4e8"
  },
  {
    "id": 86,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "1r1r2k1/5ppp/8/8/4Q3/8/4R1PP/4R1K1 w - - 0 1",
    "firstMove": "e4e8"
  },
  {
    "id": 87,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "r2r2k1/5ppp/8/8/4Q3/8/4R1PP/4R1K1 w - - 0 1",
    "firstMove": "e4e8"
  },
  {
    "id": 88,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "1k2rr2/ppp5/8/8/3Q4/8/PP1R4/1K1R4 w - - 0 1",
    "firstMove": "d4d8"
  },
  {
    "id": 89,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "1k2r1r1/ppp5/8/8/3Q4/8/PP1R4/1K1R4 w - - 0 1",
    "firstMove": "d4d8"
  },
  {
    "id": 90,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "2r4k/5ppp/8/1b6/8/4Q3/4R1PP/4R1K1 w - - 0 1",
    "firstMove": "e3e8"
  },
  {
    "id": 91,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "2r4k/5ppp/8/1b6/4Q3/8/4R1PP/4R1K1 w - - 0 1",
    "firstMove": "e4e8"
  },
  {
    "id": 92,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "2r4k/5ppp/8/1b2Q3/8/8/4R1PP/4R1K1 w - - 0 1",
    "firstMove": "e5e8"
  },
  {
    "id": 93,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "2r4k/5ppp/2b5/8/8/4Q3/4R1PP/4R1K1 w - - 0 1",
    "firstMove": "e3e8"
  },
  {
    "id": 94,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "2r4k/5ppp/2b5/8/4Q3/8/4R1PP/4R1K1 w - - 0 1",
    "firstMove": "e4e8"
  },
  {
    "id": 95,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "2r4k/5ppp/2b5/4Q3/8/8/4R1PP/4R1K1 w - - 0 1",
    "firstMove": "e5e8"
  },
  {
    "id": 96,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "2r4k/3b1ppp/8/8/8/4Q3/4R1PP/4R1K1 w - - 0 1",
    "firstMove": "e3e8"
  },
  {
    "id": 97,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "2r4k/3b1ppp/8/8/4Q3/8/4R1PP/4R1K1 w - - 0 1",
    "firstMove": "e4e8"
  },
  {
    "id": 98,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "2r4k/3b1ppp/8/4Q3/8/8/4R1PP/4R1K1 w - - 0 1",
    "firstMove": "e5e8"
  },
  {
    "id": 99,
    "mateIn": 3,
    "turn": "w",
    "theme": "back_rank",
    "fen": "2r4k/3b1ppp/4Q3/8/8/8/4R1PP/4R1K1 w - - 0 1",
    "firstMove": "e6e8"
  },
  {
    "id": 100,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/4q3/8/1B6/8/5PPP/2R4K b - - 0 1",
    "firstMove": "e6e1"
  },
  {
    "id": 101,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/8/4q3/1B6/8/5PPP/2R4K b - - 0 1",
    "firstMove": "e5e1"
  },
  {
    "id": 102,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/8/8/1B2q3/8/5PPP/2R4K b - - 0 1",
    "firstMove": "e4e1"
  },
  {
    "id": 103,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/4q3/8/8/2B5/5PPP/2R4K b - - 0 1",
    "firstMove": "e6e1"
  },
  {
    "id": 104,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/8/4q3/8/2B5/5PPP/2R4K b - - 0 1",
    "firstMove": "e5e1"
  },
  {
    "id": 105,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/8/8/4q3/2B5/5PPP/2R4K b - - 0 1",
    "firstMove": "e4e1"
  },
  {
    "id": 106,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/4q3/8/8/8/3B1PPP/2R4K b - - 0 1",
    "firstMove": "e6e1"
  },
  {
    "id": 107,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/8/4q3/8/8/3B1PPP/2R4K b - - 0 1",
    "firstMove": "e5e1"
  },
  {
    "id": 108,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/8/8/4q3/8/3B1PPP/2R4K b - - 0 1",
    "firstMove": "e4e1"
  },
  {
    "id": 109,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/8/8/8/4q3/3B1PPP/2R4K b - - 0 1",
    "firstMove": "e3e1"
  },
  {
    "id": 110,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/4q3/8/1B6/8/5PPP/2R3K1 b - - 0 1",
    "firstMove": "e6e1"
  },
  {
    "id": 111,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/8/4q3/1B6/8/5PPP/2R3K1 b - - 0 1",
    "firstMove": "e5e1"
  },
  {
    "id": 112,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/8/8/1B2q3/8/5PPP/2R3K1 b - - 0 1",
    "firstMove": "e4e1"
  },
  {
    "id": 113,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/4q3/8/8/2B5/5PPP/2R3K1 b - - 0 1",
    "firstMove": "e6e1"
  },
  {
    "id": 114,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/8/4q3/8/2B5/5PPP/2R3K1 b - - 0 1",
    "firstMove": "e5e1"
  },
  {
    "id": 115,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/8/8/4q3/2B5/5PPP/2R3K1 b - - 0 1",
    "firstMove": "e4e1"
  },
  {
    "id": 116,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/4q3/8/8/8/3B1PPP/2R3K1 b - - 0 1",
    "firstMove": "e6e1"
  },
  {
    "id": 117,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/8/4q3/8/8/3B1PPP/2R3K1 b - - 0 1",
    "firstMove": "e5e1"
  },
  {
    "id": 118,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/8/8/4q3/8/3B1PPP/2R3K1 b - - 0 1",
    "firstMove": "e4e1"
  },
  {
    "id": 119,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/8/8/8/4q3/3B1PPP/2R3K1 b - - 0 1",
    "firstMove": "e3e1"
  },
  {
    "id": 120,
    "mateIn": 3,
    "turn": "b",
    "theme": "back_rank",
    "fen": "4r1k1/4r1pp/4q3/B7/8/8/5PPP/2R3K1 b - - 0 1",
    "firstMove": "e6e1"
  }
];

export function getTacticThemeLabel(theme: TacticTheme, lang: Language): string {
  const map: Record<TacticTheme, Record<Language, string>> = {
    fools_mate: { uz: 'Tezkor mot', en: "Fool's Mate", ru: 'Быстрый мат' },
    scholars_mate: { uz: 'Bolalar moti', en: "Scholar's Mate", ru: 'Детский мат' },
    legals_mate: { uz: 'Legal moti', en: "Legal's Mate", ru: 'Мат Легаля' },
    back_rank: { uz: 'Orqa qator moti', en: 'Back-Rank Mate', ru: 'Мат по 8-й линии' },
    smothered: { uz: "Bo'g'ma mot", en: 'Smothered Mate', ru: 'Спёртый мат' },
    arabian: { uz: 'Arabcha mot', en: 'Arabian Mate', ru: 'Арабский мат' },
    ladder: { uz: 'Zinapoya moti', en: 'Ladder Mate', ru: 'Линейный мат' },
    bishop_queen: { uz: 'Fil va Farzin', en: 'Bishop & Queen', ru: 'Слон и Ферзь' },
    bishop_net: { uz: 'Fil tuzog‘i', en: 'Bishop Net', ru: 'Сеть слона' },
    queen_hunt: { uz: 'Farzin hujumi', en: 'Queen Hunt', ru: 'Охота ферзём' },
    knight_strike: { uz: 'Ot zarbasi', en: 'Knight Strike', ru: 'Удар конём' },
    sacrifice: { uz: 'Qurbonlik moti', en: 'Sacrifice Mate', ru: 'Жертва ради мата' },
    king_hunt: { uz: 'Shoh ovi', en: 'King Hunt', ru: 'Охота на короля' },
    promotion: { uz: 'Piyoda aylanishi', en: 'Promotion Mate', ru: 'Превращение пешки' },
    tactical_combo: { uz: 'Taktik kombinatsiya', en: 'Tactical Combo', ru: 'Тактическая связка' },
  };
  return map[theme]?.[lang] ?? theme;
}

function findMate1Move(chess: Chess): Move | null {
  const moves = chess.moves({ verbose: true }) as Move[];
  for (const m of moves) {
    if (m.san.endsWith('#')) return m;
  }
  return null;
}

/**
 * Exact forced-mate solver for up to 3 attacker moves (used to verify alternate wins & defender replies).
 */
export function findForcedMateMove(
  chess: Chess,
  movesLeft: number,
  budget = { nodes: 0, limit: 4500 },
): Move | null {
  if (++budget.nodes > budget.limit || movesLeft <= 0) return null;
  if (movesLeft === 1) return findMate1Move(chess);

  const atkMoves = (chess.moves({ verbose: true }) as Move[]).sort((a, b) => {
    const as = (a.san.endsWith('#') ? 1000 : 0) + (a.san.includes('+') ? 200 : 0) + (a.captured ? 50 : 0) + (a.promotion ? 40 : 0);
    const bs = (b.san.endsWith('#') ? 1000 : 0) + (b.san.includes('+') ? 200 : 0) + (b.captured ? 50 : 0) + (b.promotion ? 40 : 0);
    return bs - as;
  });

  const maxTry = movesLeft >= 3 ? 16 : 24;
  for (let i = 0; i < Math.min(atkMoves.length, maxTry); i++) {
    const am = atkMoves[i];
    chess.move(am);
    if (chess.isCheckmate()) {
      chess.undo();
      return am;
    }
    if (chess.isStalemate() || chess.isDraw()) {
      chess.undo();
      continue;
    }
    const defMoves = chess.moves({ verbose: true }) as Move[];
    if (defMoves.length === 0) {
      chess.undo();
      continue;
    }
    let allDefeated = true;
    for (const dm of defMoves) {
      chess.move(dm);
      const sub = findForcedMateMove(chess, movesLeft - 1, budget);
      chess.undo();
      if (!sub) {
        allDefeated = false;
        break;
      }
    }
    chess.undo();
    if (allDefeated) return am;
  }
  return null;
}

/**
 * Verifies whether the player's just-played move (resulting in chessAfter) still guarantees forced mate
 * within remainingMovesAfter (0 if already checkmate).
 */
export function isWinningTacticContinuation(chessAfter: Chess, remainingMovesAfter: number): boolean {
  if (chessAfter.isCheckmate()) return true;
  if (remainingMovesAfter <= 0 || chessAfter.isStalemate() || chessAfter.isDraw()) return false;

  const defMoves = chessAfter.moves({ verbose: true }) as Move[];
  if (defMoves.length === 0) return false;

  const budget = { nodes: 0, limit: 5000 };
  for (const dm of defMoves) {
    chessAfter.move(dm);
    const reply = findForcedMateMove(chessAfter, remainingMovesAfter, budget);
    chessAfter.undo();
    if (!reply) return false;
  }
  return true;
}

/**
 * Picks the defender's toughest legal reply (preferring lines that still require the full remaining moves).
 */
export function pickBestTacticsDefense(chessAfter: Chess, remainingMovesAfter: number): Move | null {
  const defMoves = chessAfter.moves({ verbose: true }) as Move[];
  if (defMoves.length === 0) return null;
  if (defMoves.length === 1) return defMoves[0];

  if (remainingMovesAfter >= 2) {
    for (const dm of defMoves) {
      chessAfter.move(dm);
      const m1 = findMate1Move(chessAfter);
      const forced = !m1 ? findForcedMateMove(chessAfter, remainingMovesAfter) : null;
      chessAfter.undo();
      if (!m1 && forced) return dm;
    }
  }
  return defMoves[0];
}
