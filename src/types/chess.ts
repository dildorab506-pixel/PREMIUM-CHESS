export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type PieceColor = 'w' | 'b';

export type GameMode = 'ai' | 'local' | 'online' | 'lesson' | 'tactics';
export type AiDifficulty = 'easy' | 'medium' | 'hard' | 'oracle';
export type CameraPreset = 'classic' | 'cinematic' | 'overhead' | 'white' | 'black';
export type BoardViewMode = '3d' | '2d';
export type Language = 'uz' | 'ru' | 'en';

export interface MoveRecord {
  from: string;
  to: string;
  san: string;
  piece: PieceType;
  color: PieceColor;
  captured?: PieceType;
  promotion?: PieceType;
  flags: string;
}

export interface GameResult {
  status: 'idle' | 'waiting' | 'playing' | 'checkmate' | 'stalemate' | 'draw' | 'resigned';
  winner: 'w' | 'b' | 'draw' | null;
  reason?: string;
}

export interface OnlineState {
  connected: boolean;
  roomCode: string | null;
  yourColor: PieceColor | null;
  whiteName: string;
  blackName: string;
  whiteConnected: boolean;
  blackConnected: boolean;
  drawOfferFrom: PieceColor | null;
  rematchCount: number;
  quickMatchSearching: boolean;
  error: string | null;
}

export interface CombatAnimationEvent {
  from: string;
  to: string;
  piece: PieceType;
  color: PieceColor;
  captured?: PieceType;
  capturedSquare?: string; // handles en passant!
  promotion?: PieceType;
  isCastle?: 'kingside' | 'queenside';
  isCheck?: boolean;
  isCheckmate?: boolean;
}

export interface UndoAnimationEvent {
  from: string;
  to: string;
  piece: PieceType;
  color: PieceColor;
  captured?: PieceType;
  capturedColor?: PieceColor;
  capturedSquare?: string;
  promotion?: PieceType;
  isCastle?: 'kingside' | 'queenside';
}

