import type { Language, PieceColor, PieceType } from '../types/chess';

export type Pos = [number, number]; // [row 0..7, col 0..7]

export interface IsolatedLessonDef {
  kind: 'isolated';
  id: string;
  piece: Exclude<PieceType, 'k'>;
  targetPiece: Exclude<PieceType, 'k'>;
  startPos: Pos;
  targets: Pos[];
}

export interface ChessLessonDef {
  kind: 'chess';
  id: string;
  piece: 'q';
  fen: string;
  hintFrom: string;
  hintTo: string;
}

export type LessonStageDef = IsolatedLessonDef | ChessLessonDef;

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
export const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

export const LESSON_STAGES: LessonStageDef[] = [
  {
    kind: 'isolated',
    id: 'stage_pawn',
    piece: 'p',
    targetPiece: 'p',
    startPos: [6, 3], // d2
    targets: [
      [3, 2], // c5
      [2, 3], // d6
      [1, 4], // e7
    ],
  },
  {
    kind: 'isolated',
    id: 'stage_knight',
    piece: 'n',
    targetPiece: 'n',
    startPos: [7, 1], // b1
    targets: [
      [5, 2], // c3
      [4, 4], // e4
      [2, 3], // d6
      [3, 5], // f5
    ],
  },
  {
    kind: 'isolated',
    id: 'stage_bishop',
    piece: 'b',
    targetPiece: 'b',
    startPos: [7, 2], // c1
    targets: [
      [4, 5], // f4
      [2, 3], // d6
      [5, 0], // a3
    ],
  },
  {
    kind: 'isolated',
    id: 'stage_rook',
    piece: 'r',
    targetPiece: 'r',
    startPos: [7, 0], // a1
    targets: [
      [1, 0], // a7
      [1, 6], // g7
      [6, 6], // g2
    ],
  },
  {
    kind: 'isolated',
    id: 'stage_queen',
    piece: 'q',
    targetPiece: 'q',
    startPos: [7, 3], // d1
    targets: [
      [2, 3], // d6
      [2, 7], // h6
      [5, 4], // e3
      [1, 0], // a7
    ],
  },
  {
    kind: 'chess',
    id: 'stage_mate',
    piece: 'q',
    fen: '6k1/5ppp/8/8/8/8/8/4Q1K1 w - - 0 1',
    hintFrom: 'e1',
    hintTo: 'e8',
  },
];

export function posKey(p: Pos): string {
  return `${p[0]},${p[1]}`;
}

export function posToSquare(p: Pos): string {
  return `${FILES[p[1]]}${RANKS[p[0]]}`;
}

export function squareToPos(sq: string): Pos {
  const file = sq[0]?.toLowerCase() || 'a';
  const rank = sq[1] || '1';
  const c = Math.max(0, FILES.indexOf(file as (typeof FILES)[number]));
  const r = Math.max(0, RANKS.indexOf(rank as (typeof RANKS)[number]));
  return [r, c];
}

export function buildIsolatedBoardPieces(
  piece: Exclude<PieceType, 'k'>,
  targetPiece: Exclude<PieceType, 'k'>,
  playerPos: Pos,
  targets: Pos[],
): { square: string; type: PieceType; color: PieceColor }[] {
  const out: { square: string; type: PieceType; color: PieceColor }[] = [
    { square: posToSquare(playerPos), type: piece, color: 'w' },
  ];
  for (const tp of targets) {
    out.push({ square: posToSquare(tp), type: targetPiece, color: 'b' });
  }
  return out;
}

export function getIsolatedLegalMoves(
  piece: Exclude<PieceType, 'k'>,
  pos: Pos,
  targets: Pos[],
): { pos: Pos; isCapture: boolean }[] {
  const [r, c] = pos;
  const targetSet = new Set(targets.map(posKey));
  const inBounds = (nr: number, nc: number) => nr >= 0 && nr < 8 && nc >= 0 && nc < 8;
  const out: { pos: Pos; isCapture: boolean }[] = [];

  if (piece === 'p') {
    if (inBounds(r - 1, c) && !targetSet.has(`${r - 1},${c}`)) {
      out.push({ pos: [r - 1, c], isCapture: false });
      if (r === 6 && inBounds(r - 2, c) && !targetSet.has(`${r - 2},${c}`)) {
        out.push({ pos: [r - 2, c], isCapture: false });
      }
    }
    for (const dc of [-1, 1]) {
      const nr = r - 1;
      const nc = c + dc;
      if (inBounds(nr, nc) && targetSet.has(`${nr},${nc}`)) {
        out.push({ pos: [nr, nc], isCapture: true });
      }
    }
    return out;
  }

  if (piece === 'n') {
    const jumps: Pos[] = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of jumps) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc)) {
        out.push({ pos: [nr, nc], isCapture: targetSet.has(`${nr},${nc}`) });
      }
    }
    return out;
  }

  const dirs: Pos[] = [];
  if (piece === 'r' || piece === 'q') {
    dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
  }
  if (piece === 'b' || piece === 'q') {
    dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
  }
  for (const [dr, dc] of dirs) {
    let nr = r + dr;
    let nc = c + dc;
    while (inBounds(nr, nc)) {
      const hasTarget = targetSet.has(`${nr},${nc}`);
      out.push({ pos: [nr, nc], isCapture: hasTarget });
      if (hasTarget) break;
      nr += dr;
      nc += dc;
    }
  }
  return out;
}

export function findNextHintMove(
  piece: Exclude<PieceType, 'k'>,
  start: Pos,
  targets: Pos[],
): Pos | null {
  if (targets.length === 0) return null;
  const targetSet = new Set(targets.map(posKey));
  const queue: { pos: Pos; firstStep: Pos | null }[] = [{ pos: start, firstStep: null }];
  const visited = new Set<string>([posKey(start)]);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const moves = getIsolatedLegalMoves(piece, cur.pos, targets);
    for (const m of moves) {
      const key = posKey(m.pos);
      const step = cur.firstStep ?? m.pos;
      if (targetSet.has(key)) {
        return step;
      }
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ pos: m.pos, firstStep: step });
      }
    }
  }
  return null;
}

export function isPawnMissedAnyTarget(pawnPos: Pos, targets: Pos[]): boolean {
  if (targets.length === 0) return false;
  const [pr, pc] = pawnPos;
  return targets.some(([tr, tc]) => tr >= pr || Math.abs(tc - pc) > pr - tr);
}

const PIECE_NAME_UZ: Record<Exclude<PieceType, 'k'>, string> = {
  p: 'Piyoda',
  n: 'Ot',
  b: 'Fil',
  r: 'Ruh',
  q: 'Farzin',
};

const TARGET_NAME_UZ: Record<Exclude<PieceType, 'k'>, string> = {
  p: 'qora piyodani',
  n: 'qora otni',
  b: 'qora filni',
  r: 'qora ruhni',
  q: 'qora farzinni',
};

const PIECE_NAME_EN: Record<Exclude<PieceType, 'k'>, string> = {
  p: 'Pawn',
  n: 'Knight',
  b: 'Bishop',
  r: 'Rook',
  q: 'Queen',
};

const TARGET_NAME_EN: Record<Exclude<PieceType, 'k'>, string> = {
  p: 'black pawn',
  n: 'black knight',
  b: 'black bishop',
  r: 'black rook',
  q: 'black queen',
};

const PIECE_NAME_RU: Record<Exclude<PieceType, 'k'>, string> = {
  p: 'Пешка',
  n: 'Конь',
  b: 'Слон',
  r: 'Ладья',
  q: 'Ферзь',
};

const TARGET_NAME_RU: Record<Exclude<PieceType, 'k'>, string> = {
  p: 'чёрную пешку',
  n: 'чёрного коня',
  b: 'чёрного слона',
  r: 'чёрную ладью',
  q: 'чёрного ферзя',
};

export function getLessonCoachMessage(params: {
  lang: Language;
  stage: LessonStageDef;
  playerPos: Pos;
  targets: Pos[];
  status: 'idle' | 'success' | 'wrong' | 'missed';
  isLastStage: boolean;
  allCleared: boolean;
}): string {
  const { lang, stage, playerPos, targets, status, isLastStage, allCleared } = params;

  if (status === 'success') {
    if (isLastStage || allCleared) {
      if (lang === 'ru') return 'Отлично! Вы успешно прошли все учебные этапы!';
      return lang === 'uz'
        ? "Barakalla! Barcha bo'limlarni muvaffaqiyatli tugatdingiz!"
        : 'Well done! You completed all beginner piece lessons!';
    }
    if (lang === 'ru') return 'Прекрасно! Этап пройден — следующая фигура открыта.';
    return lang === 'uz'
      ? "Ajoyib! Bo'limdan o'tdingiz — keyingi dona ochildi."
      : 'Great job! Stage cleared — the next piece is now unlocked.';
  }

  if (status === 'missed') {
    if (lang === 'ru') return 'Пешка не ходит назад, цель осталась позади. Нажмите Назад или Заново.';
    return lang === 'uz'
      ? "Piyoda ortga yurolmaydi, nishon orqada qoldi. 'Ortga' yoki 'Qayta' tugmasini bosing."
      : 'Pawns cannot move backward and a target was left behind. Tap Undo or Reset.';
  }

  if (status === 'wrong') {
    if (lang === 'ru') return 'Этот ход не ставит мат. Проведите ферзя с E1 прямо на E8!';
    return lang === 'uz'
      ? 'Bu katak Mot qilmaydi. E1 Farzinni to‘g‘riga E8 ga yurib ko‘ring!'
      : 'That move is not checkmate. Try sliding the e1 Queen straight to e8!';
  }

  if (stage.kind === 'chess') {
    if (lang === 'ru') return 'Нажмите белого Ферзя на E1 и проведите его на E8, чтобы поставить Мат в 1 ход!';
    return lang === 'uz'
      ? 'E1 dagi oq Farzinni bosing va to‘g‘riga E8 ga yurib qora Shohni Mot qiling!'
      : 'Tap the white Queen on e1 and slide straight to e8 for Checkmate!';
  }

  const sqLabel = posToSquare(playerPos).toUpperCase();
  const legal = getIsolatedLegalMoves(stage.piece, playerPos, targets);
  const captureSquares = legal.filter((m) => m.isCapture).map((m) => posToSquare(m.pos).toUpperCase());
  const quietSquares = legal.filter((m) => !m.isCapture).map((m) => posToSquare(m.pos).toUpperCase());

  if (lang === 'uz') {
    const pName = PIECE_NAME_UZ[stage.piece];
    const tName = TARGET_NAME_UZ[stage.targetPiece];

    if (captureSquares.length > 0) {
      const capList = captureSquares.slice(0, 3).join(', ');
      if (stage.piece === 'p') {
        return `${pName} ${sqLabel} da: old-diagonalda ${tName} ko‘rindi (${capList}). To‘q sariq katakni bosib uni urib oling!`;
      }
      if (stage.piece === 'n') {
        return `${pName} ${sqLabel} da: "L" shaklida sakrab ${capList} dagi ${tName} ura oladi!`;
      }
      if (stage.piece === 'b') {
        return `${pName} ${sqLabel} da: diagonal chiziqda ${capList} dagi ${tName} turibdi — bosib oling!`;
      }
      if (stage.piece === 'r') {
        return `${pName} ${sqLabel} da: to‘g‘ri chiziqda ${capList} dagi ${tName} turibdi — bosib oling!`;
      }
      return `${pName} ${sqLabel} da: ${capList} dagi ${tName} ura olasiz!`;
    }

    const previewMoves = quietSquares.slice(0, 4).join(', ');
    if (stage.piece === 'p') {
      const firstStepNote =
        playerPos[0] === 6 ? 'boshlang‘ich qatordan 1 yoki 2 katak' : 'faqat to‘g‘riga 1 katak';
      return `${pName} ${sqLabel} da: oldinga ${firstStepNote} (${previewMoves}) yura oladi. Diagonalda urish uchun oldinga yuring.`;
    }
    if (stage.piece === 'n') {
      return `${pName} ${sqLabel} da: "L" shaklida (2+1 katak) ${previewMoves} kataklariga sakraydi. Ko‘k kataklardan biriga bosing.`;
    }
    if (stage.piece === 'b') {
      return `${pName} ${sqLabel} da: faqat diagonal bo‘ylab yuradi. ${tName.replace('ni', 'ga')} yaqinlashish uchun ko‘k katakka yuring.`;
    }
    if (stage.piece === 'r') {
      return `${pName} ${sqLabel} da: to‘g‘riga (yuqori, past, chap, o‘ng) yuradi. Ko‘k kataklardan birini tanlang.`;
    }
    return `${pName} ${sqLabel} da: to‘g‘riga ham, diagonalga ham yuradi. Ko‘k kataklardan birini tanlang.`;
  }

  if (lang === 'ru') {
    const pName = PIECE_NAME_RU[stage.piece];
    const tName = TARGET_NAME_RU[stage.targetPiece];
    if (captureSquares.length > 0) {
      const capList = captureSquares.slice(0, 3).join(', ');
      if (stage.piece === 'p') {
        return `${pName} на ${sqLabel}: по диагонали вперёд стоит цель (${capList}). Нажмите оранжевую клетку, чтобы забрать ${tName}!`;
      }
      if (stage.piece === 'n') {
        return `${pName} на ${sqLabel}: прыгните буквой «Г» на ${capList}, чтобы забрать ${tName}!`;
      }
      return `${pName} на ${sqLabel}: цель на ${capList}. Нажмите оранжевую клетку и заберите ${tName}!`;
    }
    const previewMoves = quietSquares.slice(0, 4).join(', ');
    if (stage.piece === 'p') {
      const stepNote = playerPos[0] === 6 ? 'на 1 или 2 клетки вперёд' : 'только на 1 клетку вперёд';
      return `${pName} на ${sqLabel}: ходит ${stepNote} (${previewMoves}). Пешка бьёт по диагонали вперёд.`;
    }
    if (stage.piece === 'n') {
      return `${pName} на ${sqLabel}: прыгает буквой «Г» (2+1) на ${previewMoves}. Выберите синюю клетку.`;
    }
    if (stage.piece === 'b') {
      return `${pName} на ${sqLabel}: ходит только по диагоналям. Нажмите синюю клетку ближе к цели.`;
    }
    if (stage.piece === 'r') {
      return `${pName} на ${sqLabel}: ходит по прямым линиям. Выберите любую синюю клетку.`;
    }
    return `${pName} на ${sqLabel}: ходит и по прямой, и по диагонали. Выберите синюю клетку.`;
  }

  const pName = PIECE_NAME_EN[stage.piece];
  const tName = TARGET_NAME_EN[stage.targetPiece];
  if (captureSquares.length > 0) {
    const capList = captureSquares.slice(0, 3).join(', ');
    return `${pName} on ${sqLabel}: ${tName} is in reach on ${capList}. Tap the orange ring to capture it!`;
  }
  const previewMoves = quietSquares.slice(0, 4).join(', ');
  if (stage.piece === 'p') {
    const stepNote = playerPos[0] === 6 ? '1 or 2 squares forward' : '1 square straight ahead';
    return `${pName} on ${sqLabel}: move ${stepNote} (${previewMoves}). Pawns capture diagonally forward.`;
  }
  if (stage.piece === 'n') {
    return `${pName} on ${sqLabel}: leaps in an L-shape to ${previewMoves}. Tap any blue highlight to jump.`;
  }
  return `${pName} on ${sqLabel}: tap any highlighted blue square to move closer to the ${tName}.`;
}
