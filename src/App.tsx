import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Chess, Move } from 'chess.js';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ChessSceneManager } from './three/ChessSceneManager';
import { TitleScreen } from './components/TitleScreen';
import { GameHUD } from './components/GameHUD';
import { AccountModal } from './components/AccountModal';
import { LearnModal } from './components/LearnModal';
import { LessonHUD } from './components/LessonHUD';
import { TacticsModal } from './components/TacticsModal';
import { TacticsHUD } from './components/TacticsHUD';
import { SettingsModal } from './components/SettingsModal';
import { Board2D } from './components/Board2D';
import { chooseLocalAiMove } from './engine/chessAI';
import {
  LESSON_STAGES,
  buildIsolatedBoardPieces,
  findNextHintMove,
  getIsolatedLegalMoves,
  getLessonCoachMessage,
  isPawnMissedAnyTarget,
  posKey,
  posToSquare,
  type Pos,
} from './engine/lessonStages';
import {
  TACTICS_PUZZLES,
  isWinningTacticContinuation,
  pickBestTacticsDefense,
} from './engine/tacticsPuzzles';
import { soundEngine } from './audio/soundEngine';
import { auth } from './firebase';
import {
  ensureUserAccountDocs,
  getCachedMatches,
  getCachedUserProfile,
  isOfflineFirestoreError,
  loadRecentMatches,
  recordMatchResult,
  setCachedUserProfile,
  signInWithGoogleAccount,
  signOutAccount,
  updateProfileDisplayName,
  type SavedMatch,
  type UserProfile,
} from './services/accountService';
import type {
  AiDifficulty,
  BoardViewMode,
  CameraPreset,
  CombatAnimationEvent,
  GameMode,
  GameResult,
  Language,
  MoveRecord,
  OnlineState,
  PieceColor,
  PieceType,
  UndoAnimationEvent,
} from './types/chess';

const DEFAULT_ONLINE_STATE: OnlineState = {
  connected: false,
  roomCode: null,
  yourColor: null,
  whiteName: 'White',
  blackName: 'Black',
  whiteConnected: false,
  blackConnected: false,
  drawOfferFrom: null,
  rematchCount: 0,
  quickMatchSearching: false,
  error: null,
};

function getInitialPlayerId(): string {
  try {
    const existing = localStorage.getItem('premium_chess_pid');
    if (existing) return existing;
    const created = `wiz_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem('premium_chess_pid', created);
    return created;
  } catch {
    return `wiz_${Math.random().toString(36).slice(2, 10)}`;
  }
}

function findCheckedKingSquare(chess: Chess): string | null {
  if (!chess.inCheck()) return null;
  const turn = chess.turn();
  const board = chess.board();
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (sq && sq.type === 'k' && sq.color === turn) {
        return `${files[c]}${8 - r}`;
      }
    }
  }
  return null;
}

function buildCombatEvent(move: Move, chessAfter: Chess): CombatAnimationEvent {
  const isEnPassant = move.flags.includes('e');
  const capturedSquare = isEnPassant ? `${move.to[0]}${move.from[1]}` : move.to;
  const isCastle = move.flags.includes('k')
    ? 'kingside'
    : move.flags.includes('q')
      ? 'queenside'
      : undefined;

  return {
    from: move.from,
    to: move.to,
    piece: move.piece as PieceType,
    color: move.color as PieceColor,
    captured: move.captured as PieceType | undefined,
    capturedSquare: move.captured ? capturedSquare : undefined,
    promotion: move.promotion as PieceType | undefined,
    isCastle,
    isCheck: chessAfter.inCheck(),
    isCheckmate: chessAfter.isCheckmate(),
  };
}

function buildUndoEvent(rec: MoveRecord): UndoAnimationEvent {
  const isEnPassant = rec.flags.includes('e');
  const capturedSquare = isEnPassant ? `${rec.to[0]}${rec.from[1]}` : rec.to;
  const isCastle = rec.flags.includes('k')
    ? 'kingside'
    : rec.flags.includes('q')
      ? 'queenside'
      : undefined;

  return {
    from: rec.from,
    to: rec.to,
    piece: rec.piece,
    color: rec.color,
    captured: rec.captured,
    capturedColor: rec.captured ? (rec.color === 'w' ? 'b' : 'w') : undefined,
    capturedSquare: rec.captured ? capturedSquare : undefined,
    promotion: rec.promotion,
    isCastle,
  };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<ChessSceneManager | null>(null);
  const chessRef = useRef<Chess>(new Chess());
  const wsRef = useRef<WebSocket | null>(null);
  const playerIdRef = useRef<string>(getInitialPlayerId());
  const isAnimatingRef = useRef<boolean>(false);

  const [screen, setScreen] = useState<'title' | 'playing'>('title');
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('premium_chess_lang');
      return saved === 'ru' || saved === 'en' ? saved : 'uz';
    } catch {
      return 'uz';
    }
  });
  const [muted, setMuted] = useState(false);

  const [mode, setMode] = useState<GameMode>('ai');
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('medium');
  const [playerSideChoice, setPlayerSideChoice] = useState<PieceColor | 'random'>('w');
  const [humanAiColor, setHumanAiColor] = useState<PieceColor>('w');
  const [autoFlip, setAutoFlip] = useState(false);
  const [autoZoom, setAutoZoom] = useState<boolean>(() => {
    try {
      return localStorage.getItem('premium_chess_auto_zoom') === '1';
    } catch {
      return false;
    }
  });
  const [viewMode, setViewMode] = useState<BoardViewMode>(() => {
    try {
      return localStorage.getItem('premium_chess_view_mode') === '2d' ? '2d' : '3d';
    } catch {
      return '3d';
    }
  });
  const [shadowsEnabled, setShadowsEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('premium_chess_shadows') !== '0';
    } catch {
      return true;
    }
  });
  const [effectsEnabled, setEffectsEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('premium_chess_effects') !== '0';
    } catch {
      return true;
    }
  });
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('classic');

  const [boardFen, setBoardFen] = useState<string>(() => new Chess().fen());
  const [turn, setTurn] = useState<PieceColor>('w');
  const [inCheck, setInCheck] = useState(false);
  const [history, setHistory] = useState<MoveRecord[]>([]);
  const [result, setResult] = useState<GameResult>({ status: 'idle', winner: null });
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
    color: PieceColor;
  } | null>(null);

  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isHintLoading, setIsHintLoading] = useState(false);
  const [hintText, setHintText] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [hintSquares, setHintSquares] = useState<[string, string] | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const [onlineState, setOnlineState] = useState<OnlineState>(DEFAULT_ONLINE_STATE);
  const [initialRoomCode] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '').toUpperCase();
  });

  // Firebase User Account & Match History State
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [recentMatches, setRecentMatches] = useState<SavedMatch[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [learnOpen, setLearnOpen] = useState(false);
  const [tacticsOpen, setTacticsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const matchRecordedRef = useRef<boolean>(false);
  const savedMenuModeRef = useRef<'ai' | 'local' | 'online'>('ai');

  // Beginner "0 Dan" on-table interactive lesson state
  const [unlockedStage, setUnlockedStage] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('premium_chess_learn_unlocked') || '0');
      return Number.isFinite(saved) ? Math.max(0, Math.min(LESSON_STAGES.length - 1, saved)) : 0;
    } catch {
      return 0;
    }
  });
  const [passedIds, setPassedIds] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem('premium_chess_learn_passed');
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [lessonStageIdx, setLessonStageIdx] = useState<number>(0);
  const [lessonPlayerPos, setLessonPlayerPos] = useState<Pos>([6, 3]);
  const [lessonTargets, setLessonTargets] = useState<Pos[]>([[3, 2], [2, 3], [1, 4]]);
  const [lessonStatus, setLessonStatus] = useState<'idle' | 'success' | 'wrong' | 'missed'>('idle');
  const [lessonShowHint, setLessonShowHint] = useState<boolean>(false);
  const [lessonLastPair, setLessonLastPair] = useState<[string, string] | null>(null);
  const [lessonUndoStack, setLessonUndoStack] = useState<
    { pos: Pos; targets: Pos[]; capturedAt: Pos | null }[]
  >([]);

  // 120 Checkmate Tactics state
  const [tacticsUnlockedIdx, setTacticsUnlockedIdx] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('premium_chess_tactics_unlocked') || '0');
      return Number.isFinite(saved) ? Math.max(0, Math.min(TACTICS_PUZZLES.length - 1, saved)) : 0;
    } catch {
      return 0;
    }
  });
  const [tacticsSolvedIds, setTacticsSolvedIds] = useState<Record<number, boolean>>(() => {
    try {
      const raw = localStorage.getItem('premium_chess_tactics_solved');
      return raw ? (JSON.parse(raw) as Record<number, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [tacticsIdx, setTacticsIdx] = useState<number>(0);
  const [tacticsRemainingMoves, setTacticsRemainingMoves] = useState<number>(1);
  const [tacticsStatus, setTacticsStatus] = useState<'idle' | 'continue' | 'wrong' | 'solved'>('idle');
  const [tacticsLastPair, setTacticsLastPair] = useState<[string, string] | null>(null);
  const tacticsTimerRef = useRef<number | null>(null);

  const prevViewModeRef = useRef<BoardViewMode>(viewMode);
  const wrongLessonTimerRef = useRef<number | null>(null);
  const aiStartTimerRef = useRef<number | null>(null);
  const gameSessionRef = useRef<number>(0);

  // Mutable ref to latest square click handler so Three.js scene never re-initializes
  const squareClickHandlerRef = useRef<(sq: string) => void>(() => {});

  useEffect(() => {
    if (!canvasMountRef.current) return;
    const manager = new ChessSceneManager(canvasMountRef.current, {
      onSquareClick: (sq) => squareClickHandlerRef.current(sq),
      onWebGlError: (msg) => setWebglError(msg),
    });
    manager.setAutoBattleCam(autoZoom);
    manager.setShadowsEnabled(shadowsEnabled);
    manager.setEffectsEnabled(effectsEnabled);
    manager.setPaused(viewMode === '2d');
    sceneRef.current = manager;
    return () => {
      gameSessionRef.current += 1;
      if (wrongLessonTimerRef.current !== null) {
        window.clearTimeout(wrongLessonTimerRef.current);
        wrongLessonTimerRef.current = null;
      }
      if (tacticsTimerRef.current !== null) {
        window.clearTimeout(tacticsTimerRef.current);
        tacticsTimerRef.current = null;
      }
      if (aiStartTimerRef.current !== null) {
        window.clearTimeout(aiStartTimerRef.current);
        aiStartTimerRef.current = null;
      }
      manager.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setAutoBattleCam(autoZoom);
    try {
      localStorage.setItem('premium_chess_auto_zoom', autoZoom ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [autoZoom]);

  useEffect(() => {
    sceneRef.current?.setShadowsEnabled(shadowsEnabled);
    try {
      localStorage.setItem('premium_chess_shadows', shadowsEnabled ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [shadowsEnabled]);

  useEffect(() => {
    sceneRef.current?.setEffectsEnabled(effectsEnabled);
    try {
      localStorage.setItem('premium_chess_effects', effectsEnabled ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [effectsEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem('premium_chess_lang', lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem('premium_chess_learn_unlocked', String(unlockedStage));
      localStorage.setItem('premium_chess_learn_passed', JSON.stringify(passedIds));
    } catch {
      // ignore storage errors
    }
  }, [unlockedStage, passedIds]);

  useEffect(() => {
    try {
      localStorage.setItem('premium_chess_tactics_unlocked', String(tacticsUnlockedIdx));
      localStorage.setItem('premium_chess_tactics_solved', JSON.stringify(tacticsSolvedIds));
    } catch {
      // ignore storage errors
    }
  }, [tacticsUnlockedIdx, tacticsSolvedIds]);

  useEffect(() => {
    sceneRef.current?.setInteractionBlocked(accountOpen || learnOpen || tacticsOpen || settingsOpen);
  }, [accountOpen, learnOpen, settingsOpen, tacticsOpen]);

  useEffect(() => {
    const prevView = prevViewModeRef.current;
    prevViewModeRef.current = viewMode;
    const scene = sceneRef.current;
    if (scene) {
      scene.setPaused(viewMode === '2d');
      if (prevView === '2d' && viewMode === '3d') {
        const curStage = LESSON_STAGES[lessonStageIdx];
        if (mode === 'lesson' && curStage?.kind === 'isolated') {
          scene.syncBoardFromPieces(
            buildIsolatedBoardPieces(
              curStage.piece,
              curStage.targetPiece,
              lessonPlayerPos,
              lessonTargets,
            ),
          );
          const targetsMap = new Map<string, 'move' | 'capture'>();
          if (lessonStatus !== 'success' && selectedSquare === posToSquare(lessonPlayerPos)) {
            for (const m of getIsolatedLegalMoves(curStage.piece, lessonPlayerPos, lessonTargets)) {
              targetsMap.set(posToSquare(m.pos), m.isCapture ? 'capture' : 'move');
            }
          }
          let hintPair: [string, string] | null = null;
          if (lessonShowHint && lessonStatus !== 'success' && lessonStatus !== 'missed') {
            const next = findNextHintMove(curStage.piece, lessonPlayerPos, lessonTargets);
            if (next) hintPair = [posToSquare(lessonPlayerPos), posToSquare(next)];
          }
          scene.setSelectionHighlights(selectedSquare, targetsMap, lessonLastPair, null, hintPair);
        } else if (mode === 'tactics') {
          const chess = chessRef.current;
          scene.syncBoardFromFen(chess.fen());
          scene.setSelectionHighlights(
            selectedSquare,
            new Map(),
            tacticsLastPair,
            findCheckedKingSquare(chess),
            null,
          );
        } else {
          const chess = chessRef.current;
          scene.syncBoardFromFen(chess.fen());
          const targetsMap = new Map<string, 'move' | 'capture'>();
          if (selectedSquare) {
            const moves = chess.moves({ square: selectedSquare as never, verbose: true }) as Move[];
            for (const m of moves) {
              targetsMap.set(m.to, m.captured ? 'capture' : 'move');
            }
          }
          const last = history.length > 0 ? history[history.length - 1] : null;
          const lastPair: [string, string] | null =
            mode === 'lesson' ? lessonLastPair : last ? [last.from, last.to] : null;
          const activeHint: [string, string] | null =
            mode === 'lesson' && curStage?.kind === 'chess' && lessonShowHint && lessonStatus !== 'success'
              ? [curStage.hintFrom, curStage.hintTo]
              : hintSquares;
          scene.setSelectionHighlights(
            selectedSquare,
            targetsMap,
            lastPair,
            findCheckedKingSquare(chess),
            activeHint,
          );
        }
      }
    }
    try {
      localStorage.setItem('premium_chess_view_mode', viewMode);
    } catch {
      // ignore storage errors
    }
    // Only run when viewMode toggles so active 3D piece animations are never interrupted mid-move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode]);

  // Subscribe to Firebase Auth & hydrate user profile + recent matches when signed in
  useEffect(() => {
    let activeUid: string | null = null;

    const syncSignedInAccount = async (u: User) => {
      setLoadingMatches(true);
      try {
        const prof = await ensureUserAccountDocs(u);
        setUserProfile(prof);
        setCachedUserProfile(u.uid, prof);
        const matches = await loadRecentMatches(u.uid);
        setRecentMatches(matches);
      } catch (err) {
        if (isOfflineFirestoreError(err)) {
          const cachedProfile = getCachedUserProfile(u.uid);
          if (cachedProfile) {
            setUserProfile(cachedProfile);
          } else {
            setUserProfile({
              uid: u.uid,
              displayName: (u.displayName || u.email?.split('@')[0] || 'Wizard').slice(0, 32),
              photoURL: (u.photoURL || '').slice(0, 512),
              elo: 1200,
              wins: 0,
              losses: 0,
              draws: 0,
              gamesPlayed: 0,
            });
          }
          setRecentMatches(getCachedMatches(u.uid));
        } else {
          console.error('Account sync error:', err);
        }
      } finally {
        setLoadingMatches(false);
      }
    };

    const handleOnline = () => {
      const current = auth.currentUser;
      if (current && current.uid === activeUid) {
        void syncSignedInAccount(current);
      }
    };

    window.addEventListener('online', handleOnline);
    const unsubscribe = onAuthStateChanged(auth, async (u) => {
      activeUid = u?.uid ?? null;
      setAuthUser(u);
      setAuthReady(true);

      if (!u) {
        setUserProfile(null);
        setRecentMatches([]);
        return;
      }

      await syncSignedInAccount(u);
    });

    return () => {
      window.removeEventListener('online', handleOnline);
      unsubscribe();
    };
  }, []);

  const evaluateLocalResult = useCallback((chess: Chess): GameResult => {
    if (chess.isCheckmate()) {
      return { status: 'checkmate', winner: chess.turn() === 'w' ? 'b' : 'w' };
    }
    if (chess.isStalemate()) {
      return { status: 'stalemate', winner: 'draw' };
    }
    if (chess.isDraw()) {
      return { status: 'draw', winner: 'draw' };
    }
    return { status: 'playing', winner: null };
  }, []);

  const syncHighlights = useCallback(
    (selSq: string | null, activeHint: [string, string] | null, lastHist: MoveRecord[]) => {
      const scene = sceneRef.current;
      if (!scene) return;
      const chess = chessRef.current;

      const targets = new Map<string, 'move' | 'capture'>();
      if (selSq) {
        const moves = chess.moves({ square: selSq as never, verbose: true }) as Move[];
        for (const m of moves) {
          targets.set(m.to, m.captured ? 'capture' : 'move');
        }
      }

      const last = lastHist.length > 0 ? lastHist[lastHist.length - 1] : null;
      const lastPair: [string, string] | null = last ? [last.from, last.to] : null;
      const checkSq = findCheckedKingSquare(chess);
      scene.setSelectionHighlights(selSq, targets, lastPair, checkSq, activeHint);
    },
    [],
  );

  const handleSelectCamera = useCallback((preset: CameraPreset) => {
    soundEngine.playUiClick();
    setCameraPreset(preset);
    sceneRef.current?.setCameraPreset(preset, true);
  }, []);

  const triggerAiTurn = useCallback(
    async (currentHistory: MoveRecord[], expectedSession?: number) => {
      const sessionId = expectedSession ?? gameSessionRef.current;
      const chess = chessRef.current;
      if (chess.isGameOver()) return;

      setIsAiThinking(true);
      setAiError(null);

      try {
        let chosenFrom = '';
        let chosenTo = '';
        let chosenPromo: 'q' | 'r' | 'b' | 'n' | undefined;
        let commentary = '';

        if (aiDifficulty === 'oracle') {
          const res = await fetch('/api/ai-move', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fen: chess.fen(),
              history: currentHistory.map((m) => m.san),
              lang,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'AI error');
          }
          chosenFrom = data.from;
          chosenTo = data.to;
          chosenPromo = data.promotion;
          commentary = data.commentary || '';
        } else {
          // Slight natural pacing so player sees their move settle before AI responds
          await new Promise((r) => setTimeout(r, 380));
          if (gameSessionRef.current !== sessionId) return;
          const move = chooseLocalAiMove(chess.fen(), aiDifficulty);
          if (!move) return;
          chosenFrom = move.from;
          chosenTo = move.to;
          chosenPromo = move.promotion as 'q' | 'r' | 'b' | 'n' | undefined;
        }

        // Verify game hasn't been reset, undone, or exited while awaiting
        if (gameSessionRef.current !== sessionId) return;
        const latestChess = chessRef.current;
        if (latestChess.isGameOver()) return;

        const executed = latestChess.move({
          from: chosenFrom,
          to: chosenTo,
          promotion: chosenPromo,
        });
        if (!executed) return;

        const record: MoveRecord = {
          from: executed.from,
          to: executed.to,
          san: executed.san,
          piece: executed.piece as PieceType,
          color: executed.color as PieceColor,
          captured: executed.captured as PieceType | undefined,
          promotion: executed.promotion as PieceType | undefined,
          flags: executed.flags,
        };
        const nextHistory = [...currentHistory, record];
        const nextRes = evaluateLocalResult(latestChess);

        setBoardFen(latestChess.fen());
        setHistory(nextHistory);
        setTurn(latestChess.turn());
        setInCheck(latestChess.inCheck());
        setSelectedSquare(null);
        setHintSquares(null);
        if (commentary) setHintText(commentary);
        setResult(nextRes);

        isAnimatingRef.current = true;
        sceneRef.current?.playMoveAnimation(buildCombatEvent(executed, latestChess), () => {
          isAnimatingRef.current = false;
          if (gameSessionRef.current === sessionId) {
            syncHighlights(null, null, nextHistory);
          }
        });
      } catch (err) {
        if (gameSessionRef.current === sessionId) {
          setAiError(err instanceof Error ? err.message : 'AI move failed.');
        }
      } finally {
        if (gameSessionRef.current === sessionId) {
          setIsAiThinking(false);
        }
      }
    },
    [aiDifficulty, evaluateLocalResult, lang, syncHighlights],
  );

  const executeLocalOrAiMove = useCallback(
    (from: string, to: string, promotion?: 'q' | 'r' | 'b' | 'n') => {
      const chess = chessRef.current;
      const move = chess.move({ from, to, promotion });
      if (!move) return false;

      const record: MoveRecord = {
        from: move.from,
        to: move.to,
        san: move.san,
        piece: move.piece as PieceType,
        color: move.color as PieceColor,
        captured: move.captured as PieceType | undefined,
        promotion: move.promotion as PieceType | undefined,
        flags: move.flags,
      };
      const nextHistory = [...history, record];
      const nextResult = evaluateLocalResult(chess);

      setBoardFen(chess.fen());
      setHistory(nextHistory);
      setTurn(chess.turn());
      setInCheck(chess.inCheck());
      setSelectedSquare(null);
      setHintSquares(null);
      setHintText(null);
      setAiError(null);
      setResult(nextResult);

      const moveSessionId = gameSessionRef.current;
      const onMoveAnimDone = () => {
        isAnimatingRef.current = false;
        if (gameSessionRef.current !== moveSessionId) return;
        syncHighlights(null, null, nextHistory);

        if (mode === 'local' && autoFlip && nextResult.status === 'playing') {
          const nextCam: CameraPreset = chess.turn() === 'w' ? 'white' : 'black';
          setCameraPreset(nextCam);
          sceneRef.current?.setCameraPreset(nextCam, true);
        }

        if (mode === 'ai' && nextResult.status === 'playing' && chess.turn() !== humanAiColor) {
          triggerAiTurn(nextHistory, moveSessionId);
        }
      };

      if (sceneRef.current) {
        isAnimatingRef.current = true;
        sceneRef.current.playMoveAnimation(buildCombatEvent(move, chess), onMoveAnimDone);
      } else {
        onMoveAnimDone();
      }

      return true;
    },
    [autoFlip, evaluateLocalResult, history, humanAiColor, mode, syncHighlights, triggerAiTurn],
  );

  // WebSocket Multiplayer Connection Management
  const ensureSocket = useCallback((): Promise<WebSocket> => {
    return new Promise((resolve, reject) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        resolve(wsRef.current);
        return;
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setOnlineState((prev) => ({ ...prev, connected: true, error: null }));
        resolve(ws);
      };

      ws.onerror = () => {
        setOnlineState((prev) => ({ ...prev, error: 'WebSocket connection failed' }));
        reject(new Error('WebSocket failed'));
      };

      ws.onclose = () => {
        setOnlineState((prev) => ({ ...prev, connected: false, quickMatchSearching: false }));
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === 'error') {
            setOnlineState((prev) => ({ ...prev, error: msg.message, quickMatchSearching: false }));
            return;
          }

          if (msg.type === 'quick_match_waiting') {
            setOnlineState((prev) => ({ ...prev, quickMatchSearching: true, error: null }));
            return;
          }

          if (msg.type === 'match_found') {
            setOnlineState((prev) => ({
              ...prev,
              quickMatchSearching: false,
              roomCode: msg.roomCode,
              yourColor: msg.yourColor,
            }));
            return;
          }

          if (msg.type === 'room_state') {
            const prevFen = chessRef.current.fen();
            const incomingFen: string = msg.fen;
            const incomingHistory: MoveRecord[] = msg.history || [];
            const lastMove: MoveRecord | null = msg.lastMove || null;
            const yourColor: PieceColor = msg.yourColor;

            if (incomingHistory.length === 0) {
              gameSessionRef.current += 1;
              matchRecordedRef.current = false;
            }
            setMode('online');
            setScreen('playing');
            sceneRef.current?.setTitleMode(false);

            const targetCam: CameraPreset = yourColor === 'b' ? 'black' : 'white';
            setCameraPreset((prevCam) => {
              if (prevCam === 'classic') {
                sceneRef.current?.setCameraPreset(targetCam, true);
                return targetCam;
              }
              return prevCam;
            });

            setOnlineState((prev) => ({
              ...prev,
              connected: true,
              quickMatchSearching: false,
              roomCode: msg.roomCode,
              yourColor,
              whiteName: msg.players?.w?.name || 'White',
              blackName: msg.players?.b?.name || 'Black',
              whiteConnected: Boolean(msg.players?.w?.connected),
              blackConnected: Boolean(msg.players?.b?.connected),
              drawOfferFrom: msg.drawOfferFrom ?? null,
              rematchCount: msg.rematchCount ?? 0,
              error: null,
            }));

            setBoardFen(incomingFen);
            setHistory(incomingHistory);
            setTurn(msg.turn);
            setInCheck(Boolean(msg.inCheck));
            setResult(msg.result);
            setSelectedSquare(null);
            setHintSquares(null);

            if (prevFen !== incomingFen && lastMove) {
              // Apply the move locally on chessRef if it matches cleanly so we can play the full combat animation!
              const tempChess = new Chess(prevFen);
              const matched = tempChess.move({
                from: lastMove.from,
                to: lastMove.to,
                promotion: lastMove.promotion,
              });
              if (matched && tempChess.fen() === incomingFen) {
                chessRef.current.load(incomingFen);
                isAnimatingRef.current = true;
                sceneRef.current?.playMoveAnimation(buildCombatEvent(matched, chessRef.current), () => {
                  isAnimatingRef.current = false;
                  syncHighlights(null, null, incomingHistory);
                });
              } else {
                chessRef.current.load(incomingFen);
                sceneRef.current?.syncBoardFromFen(incomingFen);
                syncHighlights(null, null, incomingHistory);
              }
            } else {
              chessRef.current.load(incomingFen);
              sceneRef.current?.syncBoardFromFen(incomingFen);
              syncHighlights(null, null, incomingHistory);
            }
          }
        } catch (err) {
          console.error('WS parse error:', err);
        }
      };
    });
  }, [syncHighlights]);

  const syncLessonHighlights = useCallback(
    (
      stageIdx: number,
      playerPos: Pos,
      targets: Pos[],
      selSq: string | null,
      showHint: boolean,
      lastPair: [string, string] | null,
      status: 'idle' | 'success' | 'wrong' | 'missed',
    ) => {
      const scene = sceneRef.current;
      if (!scene) return;
      const stage = LESSON_STAGES[stageIdx];
      if (!stage) return;

      const targetsMap = new Map<string, 'move' | 'capture'>();
      let hintPair: [string, string] | null = null;
      let checkSq: string | null = null;

      if (stage.kind === 'isolated') {
        if (status !== 'success' && selSq === posToSquare(playerPos)) {
          const moves = getIsolatedLegalMoves(stage.piece, playerPos, targets);
          for (const m of moves) {
            targetsMap.set(posToSquare(m.pos), m.isCapture ? 'capture' : 'move');
          }
        }
        if (showHint && status !== 'success' && status !== 'missed') {
          const next = findNextHintMove(stage.piece, playerPos, targets);
          if (next) {
            hintPair = [posToSquare(playerPos), posToSquare(next)];
          }
        }
      } else {
        const chess = chessRef.current;
        if (status !== 'success' && selSq) {
          const moves = chess.moves({ square: selSq as never, verbose: true }) as Move[];
          for (const m of moves) {
            targetsMap.set(m.to, m.captured ? 'capture' : 'move');
          }
        }
        if (showHint && status !== 'success') {
          hintPair = [stage.hintFrom, stage.hintTo];
        }
        checkSq = findCheckedKingSquare(chess);
      }

      scene.setSelectionHighlights(selSq, targetsMap, lastPair, checkSq, hintPair);
    },
    [],
  );

  const markLessonPassed = useCallback((idx: number) => {
    const def = LESSON_STAGES[idx];
    if (!def) return;
    setPassedIds((prev) => ({ ...prev, [def.id]: true }));
    setUnlockedStage((prev) => Math.max(prev, Math.min(LESSON_STAGES.length - 1, idx + 1)));
    setLessonStatus('success');
    setLessonShowHint(false);
    soundEngine.playVictorySound();
  }, []);

  const startLessonStage = useCallback(
    (idx: number) => {
      if (idx > unlockedStage) return;
      const stage = LESSON_STAGES[idx];
      if (!stage) return;

      gameSessionRef.current += 1;
      if (aiStartTimerRef.current !== null) {
        window.clearTimeout(aiStartTimerRef.current);
        aiStartTimerRef.current = null;
      }
      if (wrongLessonTimerRef.current !== null) {
        window.clearTimeout(wrongLessonTimerRef.current);
        wrongLessonTimerRef.current = null;
      }
      if (tacticsTimerRef.current !== null) {
        window.clearTimeout(tacticsTimerRef.current);
        tacticsTimerRef.current = null;
      }
      setIsAiThinking(false);
      setIsHintLoading(false);

      soundEngine.playUiClick();
      setLearnOpen(false);
      setTacticsOpen(false);
      setMode('lesson');
      setScreen('playing');
      setCameraPreset('white');
      setResult({ status: 'playing', winner: null });
      setPendingPromotion(null);
      setHintSquares(null);
      setHintText(null);
      setAiError(null);
      setHistory([]);
      setLessonStageIdx(idx);
      setLessonStatus('idle');
      setLessonShowHint(false);
      setLessonLastPair(null);
      setLessonUndoStack([]);
      isAnimatingRef.current = false;

      if (stage.kind === 'isolated') {
        const startSq = posToSquare(stage.startPos);
        setLessonPlayerPos(stage.startPos);
        setLessonTargets(stage.targets);
        setSelectedSquare(startSq);
        sceneRef.current?.syncBoardFromPieces(
          buildIsolatedBoardPieces(stage.piece, stage.targetPiece, stage.startPos, stage.targets),
        );
        sceneRef.current?.setTitleMode(false);
        sceneRef.current?.setCameraPreset('white', true);
        syncLessonHighlights(idx, stage.startPos, stage.targets, startSq, false, null, 'idle');
      } else {
        const fresh = new Chess(stage.fen);
        chessRef.current = fresh;
        setBoardFen(fresh.fen());
        setTurn('w');
        setInCheck(false);
        setSelectedSquare(stage.hintFrom);
        sceneRef.current?.syncBoardFromFen(fresh.fen());
        sceneRef.current?.setTitleMode(false);
        sceneRef.current?.setCameraPreset('white', true);
        syncLessonHighlights(idx, [7, 4], [], stage.hintFrom, false, null, 'idle');
      }
    },
    [syncLessonHighlights, unlockedStage],
  );

  const syncTacticsHighlights = useCallback(
    (selSq: string | null, lastPair: [string, string] | null) => {
      const scene = sceneRef.current;
      if (!scene) return;
      // Strictly never show valid destination dots or hint squares in Tactics mode
      scene.setSelectionHighlights(
        selSq,
        new Map(),
        lastPair,
        findCheckedKingSquare(chessRef.current),
        null,
      );
    },
    [],
  );

  const startTacticsPuzzle = useCallback(
    (idx: number, silent = false) => {
      const puzzle = TACTICS_PUZZLES[idx];
      if (!puzzle) return;

      gameSessionRef.current += 1;
      if (aiStartTimerRef.current !== null) {
        window.clearTimeout(aiStartTimerRef.current);
        aiStartTimerRef.current = null;
      }
      if (tacticsTimerRef.current !== null) {
        window.clearTimeout(tacticsTimerRef.current);
        tacticsTimerRef.current = null;
      }
      if (wrongLessonTimerRef.current !== null) {
        window.clearTimeout(wrongLessonTimerRef.current);
        wrongLessonTimerRef.current = null;
      }
      setIsAiThinking(false);
      setIsHintLoading(false);

      if (!silent) {
        soundEngine.playUiClick();
      }
      setTacticsOpen(false);
      setLearnOpen(false);
      setMode('tactics');
      setScreen('playing');

      const cam: CameraPreset = puzzle.turn === 'b' ? 'black' : 'white';
      setCameraPreset(cam);
      setResult({ status: 'playing', winner: null });
      setPendingPromotion(null);
      setHintSquares(null);
      setHintText(null);
      setAiError(null);
      setHistory([]);
      setTacticsIdx(idx);
      setTacticsRemainingMoves(puzzle.mateIn);
      setTacticsStatus('idle');
      setTacticsLastPair(null);
      setSelectedSquare(null);
      isAnimatingRef.current = false;

      const fresh = new Chess(puzzle.fen);
      chessRef.current = fresh;
      setBoardFen(fresh.fen());
      setTurn(puzzle.turn);
      setInCheck(fresh.inCheck());

      sceneRef.current?.syncBoardFromFen(fresh.fen());
      sceneRef.current?.setTitleMode(false);
      sceneRef.current?.setCameraPreset(cam, true);
      syncTacticsHighlights(null, null);
    },
    [syncTacticsHighlights],
  );

  // Square click interaction handler
  useEffect(() => {
    squareClickHandlerRef.current = (sq: string) => {
      if (accountOpen || learnOpen || tacticsOpen || settingsOpen) return;
      if (screen !== 'playing' || result.status !== 'playing') return;
      if (isAnimatingRef.current || isAiThinking || pendingPromotion) return;

      // Dedicated piece-only lesson mode on the 3D/2D table
      if (mode === 'lesson') {
        const stage = LESSON_STAGES[lessonStageIdx];
        if (!stage || lessonStatus === 'success') return;

        if (stage.kind === 'isolated') {
          const curSq = posToSquare(lessonPlayerPos);
          const legal = getIsolatedLegalMoves(stage.piece, lessonPlayerPos, lessonTargets);
          const match = legal.find((m) => posToSquare(m.pos) === sq);

          if (match) {
            const nextPos = match.pos;
            const nextTargets = lessonTargets.filter((tp) => posKey(tp) !== posKey(nextPos));
            const nextLastPair: [string, string] = [curSq, sq];

            setLessonUndoStack((prev) => [
              ...prev,
              {
                pos: lessonPlayerPos,
                targets: lessonTargets,
                capturedAt: match.isCapture ? nextPos : null,
              },
            ]);
            setLessonPlayerPos(nextPos);
            setLessonTargets(nextTargets);
            setLessonLastPair(nextLastPair);
            setLessonShowHint(false);

            let nextStatus: 'idle' | 'success' | 'wrong' | 'missed' = 'idle';
            if (nextTargets.length === 0) {
              nextStatus = 'success';
              markLessonPassed(lessonStageIdx);
            } else if (stage.piece === 'p' && isPawnMissedAnyTarget(nextPos, nextTargets)) {
              nextStatus = 'missed';
              setLessonStatus('missed');
              soundEngine.playErrorSound();
            } else {
              setLessonStatus('idle');
            }

            const nextSel = nextStatus === 'success' ? null : sq;
            setSelectedSquare(nextSel);

            const ev: CombatAnimationEvent = {
              from: curSq,
              to: sq,
              piece: stage.piece,
              color: 'w',
              captured: match.isCapture ? stage.targetPiece : undefined,
              capturedSquare: match.isCapture ? sq : undefined,
            };
            const finishIsoMove = () => {
              isAnimatingRef.current = false;
              syncLessonHighlights(
                lessonStageIdx,
                nextPos,
                nextTargets,
                nextSel,
                false,
                nextLastPair,
                nextStatus,
              );
            };
            if (sceneRef.current) {
              isAnimatingRef.current = true;
              sceneRef.current.playMoveAnimation(ev, finishIsoMove);
            } else {
              finishIsoMove();
            }
            return;
          }

          // Re-select own single piece if user tapped elsewhere so legal moves stay visible
          soundEngine.playSelectSound();
          setSelectedSquare(curSq);
          syncLessonHighlights(
            lessonStageIdx,
            lessonPlayerPos,
            lessonTargets,
            curSq,
            lessonShowHint,
            lessonLastPair,
            lessonStatus,
          );
          return;
        }

        // Checkmate puzzle stage (stage 6)
        const chess = chessRef.current;
        const clickedPiece = chess.get(sq as never);
        if (selectedSquare && selectedSquare !== sq) {
          const legalFromSel = (
            chess.moves({ square: selectedSquare as never, verbose: true }) as Move[]
          ).filter((m) => m.to === sq);
          if (legalFromSel.length > 0) {
            const move = chess.move({ from: selectedSquare, to: sq, promotion: 'q' });
            if (!move) return;
            const rec: MoveRecord = {
              from: move.from,
              to: move.to,
              san: move.san,
              piece: move.piece as PieceType,
              color: move.color as PieceColor,
              captured: move.captured as PieceType | undefined,
              promotion: move.promotion as PieceType | undefined,
              flags: move.flags,
            };
            setHistory((prev) => [...prev, rec]);
            setBoardFen(chess.fen());
            setTurn(chess.turn());
            setInCheck(chess.inCheck());
            const pair: [string, string] = [move.from, move.to];
            setLessonLastPair(pair);
            setLessonShowHint(false);
            setSelectedSquare(null);

            const isMate = chess.isCheckmate();
            const nextStatus = isMate ? 'success' : 'wrong';
            if (isMate) {
              markLessonPassed(lessonStageIdx);
            } else {
              setLessonStatus('wrong');
              soundEngine.playErrorSound();
            }

            const lessonMoveSessionId = gameSessionRef.current;
            const finishMateMove = () => {
              isAnimatingRef.current = false;
              if (gameSessionRef.current !== lessonMoveSessionId) return;
              syncLessonHighlights(lessonStageIdx, [7, 4], [], null, false, pair, nextStatus);
              if (!isMate) {
                if (wrongLessonTimerRef.current !== null) {
                  window.clearTimeout(wrongLessonTimerRef.current);
                }
                wrongLessonTimerRef.current = window.setTimeout(() => {
                  wrongLessonTimerRef.current = null;
                  if (gameSessionRef.current !== lessonMoveSessionId) return;
                  const curChess = chessRef.current;
                  if (curChess.turn() === 'b') {
                    curChess.undo();
                    setHistory([]);
                    setBoardFen(curChess.fen());
                    setTurn(curChess.turn());
                    setInCheck(curChess.inCheck());
                    setLessonLastPair(null);
                    setSelectedSquare(stage.hintFrom);
                    const scene = sceneRef.current;
                    if (scene) {
                      isAnimatingRef.current = true;
                      scene.playUndoAnimation(buildUndoEvent(rec), () => {
                        isAnimatingRef.current = false;
                        if (gameSessionRef.current !== lessonMoveSessionId) return;
                        syncLessonHighlights(
                          lessonStageIdx,
                          [7, 4],
                          [],
                          stage.hintFrom,
                          false,
                          null,
                          'wrong',
                        );
                      });
                    } else {
                      syncLessonHighlights(
                        lessonStageIdx,
                        [7, 4],
                        [],
                        stage.hintFrom,
                        false,
                        null,
                        'wrong',
                      );
                    }
                  }
                }, 780);
              }
            };

            if (sceneRef.current) {
              isAnimatingRef.current = true;
              sceneRef.current.playMoveAnimation(buildCombatEvent(move, chess), finishMateMove);
            } else {
              finishMateMove();
            }
            return;
          }
        }
        if (clickedPiece && clickedPiece.color === 'w' && chess.turn() === 'w') {
          soundEngine.playSelectSound();
          setSelectedSquare(sq);
          syncLessonHighlights(
            lessonStageIdx,
            [7, 4],
            [],
            sq,
            lessonShowHint,
            lessonLastPair,
            lessonStatus,
          );
        }
        return;
      }

      if (mode === 'tactics') {
        const puzzle = TACTICS_PUZZLES[tacticsIdx];
        if (!puzzle || tacticsStatus === 'solved' || tacticsStatus === 'wrong' || tacticsTimerRef.current !== null) {
          return;
        }

        const chess = chessRef.current;
        if (chess.turn() !== puzzle.turn) return;
        const clickedPiece = chess.get(sq as never);

        if (selectedSquare) {
          if (selectedSquare === sq) {
            setSelectedSquare(null);
            syncTacticsHighlights(null, tacticsLastPair);
            return;
          }

          const legalFromSel = (
            chess.moves({ square: selectedSquare as never, verbose: true }) as Move[]
          ).filter((m) => m.to === sq);

          if (legalFromSel.length > 0) {
            let chosenPromo: 'q' | 'r' | 'b' | 'n' | undefined = legalFromSel.some((m) => m.promotion)
              ? 'q'
              : undefined;

            // Support underpromotion mates automatically if Queen promo doesn't force mate
            if (chosenPromo) {
              for (const promoOpt of ['q', 'n', 'r', 'b'] as const) {
                const probe = new Chess(chess.fen());
                const testMove = probe.move({ from: selectedSquare, to: sq, promotion: promoOpt });
                if (!testMove) continue;
                const uci = `${testMove.from}${testMove.to}${testMove.promotion || ''}`;
                if (
                  probe.isCheckmate() ||
                  (tacticsRemainingMoves === puzzle.mateIn && uci === puzzle.firstMove) ||
                  isWinningTacticContinuation(probe, tacticsRemainingMoves - 1)
                ) {
                  chosenPromo = promoOpt;
                  break;
                }
              }
            }

            const move = chess.move({ from: selectedSquare, to: sq, promotion: chosenPromo });
            if (!move) return;

            const playedUci = `${move.from}${move.to}${move.promotion || ''}`;
            const remainingAfter = tacticsRemainingMoves - 1;
            const isMate = chess.isCheckmate();
            const isVerifiedFirstMove =
              tacticsRemainingMoves === puzzle.mateIn && playedUci === puzzle.firstMove;
            const isWinning =
              isMate ||
              (remainingAfter > 0 &&
                (isVerifiedFirstMove || isWinningTacticContinuation(chess, remainingAfter)));

            const pair: [string, string] = [move.from, move.to];
            setBoardFen(chess.fen());
            setTurn(chess.turn());
            setInCheck(chess.inCheck());
            setTacticsLastPair(pair);
            setSelectedSquare(null);

            const tacticSessionId = gameSessionRef.current;
            const finishTacticPlayerMove = () => {
              isAnimatingRef.current = false;
              if (gameSessionRef.current !== tacticSessionId) return;
              syncTacticsHighlights(null, pair);

              if (isMate) {
                setTacticsRemainingMoves(0);
                setTacticsStatus('solved');
                setTacticsSolvedIds((prev) => ({ ...prev, [puzzle.id]: true }));
                setTacticsUnlockedIdx((prev) =>
                  Math.max(prev, Math.min(TACTICS_PUZZLES.length - 1, tacticsIdx + 1)),
                );
                return;
              }

              if (isWinning && remainingAfter > 0) {
                setTacticsRemainingMoves(remainingAfter);
                setTacticsStatus('continue');

                if (tacticsTimerRef.current !== null) {
                  window.clearTimeout(tacticsTimerRef.current);
                }
                tacticsTimerRef.current = window.setTimeout(() => {
                  tacticsTimerRef.current = null;
                  if (gameSessionRef.current !== tacticSessionId) return;
                  const cur = chessRef.current;
                  if (cur.isGameOver()) return;
                  const reply = pickBestTacticsDefense(cur, remainingAfter);
                  if (!reply) return;

                  const executed = cur.move(reply);
                  if (!executed) return;
                  const defPair: [string, string] = [executed.from, executed.to];
                  setBoardFen(cur.fen());
                  setTurn(cur.turn());
                  setInCheck(cur.inCheck());
                  setTacticsLastPair(defPair);

                  if (sceneRef.current) {
                    isAnimatingRef.current = true;
                    sceneRef.current.playMoveAnimation(buildCombatEvent(executed, cur), () => {
                      isAnimatingRef.current = false;
                      if (gameSessionRef.current === tacticSessionId) {
                        syncTacticsHighlights(null, defPair);
                      }
                    });
                  } else {
                    syncTacticsHighlights(null, defPair);
                  }
                }, 460);
                return;
              }

              // Wrong path: play error tone and restart puzzle from Move 1
              soundEngine.playErrorSound();
              setTacticsStatus('wrong');
              if (tacticsTimerRef.current !== null) {
                window.clearTimeout(tacticsTimerRef.current);
              }
              tacticsTimerRef.current = window.setTimeout(() => {
                tacticsTimerRef.current = null;
                if (gameSessionRef.current !== tacticSessionId) return;
                startTacticsPuzzle(tacticsIdx, true);
              }, 820);
            };

            if (sceneRef.current) {
              isAnimatingRef.current = true;
              sceneRef.current.playMoveAnimation(buildCombatEvent(move, chess), finishTacticPlayerMove);
            } else {
              finishTacticPlayerMove();
            }
            return;
          }
        }

        if (clickedPiece && clickedPiece.color === puzzle.turn) {
          soundEngine.playSelectSound();
          setSelectedSquare(sq);
          syncTacticsHighlights(sq, tacticsLastPair);
        } else {
          setSelectedSquare(null);
          syncTacticsHighlights(null, tacticsLastPair);
        }
        return;
      }

      const chess = chessRef.current;

      // Turn ownership check
      if (mode === 'ai' && chess.turn() !== humanAiColor) return;
      if (mode === 'online' && chess.turn() !== onlineState.yourColor) return;

      const clickedPiece = chess.get(sq as never);

      // If a piece is already selected, check if clicked square is a valid move destination
      if (selectedSquare) {
        if (selectedSquare === sq) {
          setSelectedSquare(null);
          syncHighlights(null, hintSquares, history);
          return;
        }

        const legalFromSelected = (chess.moves({ square: selectedSquare as never, verbose: true }) as Move[]).filter(
          (m) => m.to === sq,
        );

        if (legalFromSelected.length > 0) {
          // Check pawn promotion
          if (legalFromSelected.some((m) => Boolean(m.promotion))) {
            soundEngine.playUiClick();
            setPendingPromotion({
              from: selectedSquare,
              to: sq,
              color: chess.turn(),
            });
            return;
          }

          if (mode === 'online') {
            wsRef.current?.send(
              JSON.stringify({
                type: 'make_move',
                roomCode: onlineState.roomCode,
                playerId: playerIdRef.current,
                from: selectedSquare,
                to: sq,
              }),
            );
            setSelectedSquare(null);
            return;
          }

          executeLocalOrAiMove(selectedSquare, sq);
          return;
        }
      }

      // Select own piece
      if (clickedPiece && clickedPiece.color === chess.turn()) {
        soundEngine.playSelectSound();
        setSelectedSquare(sq);
        syncHighlights(sq, hintSquares, history);
      } else {
        setSelectedSquare(null);
        syncHighlights(null, hintSquares, history);
      }
    };
  }, [
    accountOpen,
    executeLocalOrAiMove,
    hintSquares,
    history,
    humanAiColor,
    isAiThinking,
    learnOpen,
    lessonLastPair,
    lessonPlayerPos,
    lessonShowHint,
    lessonStageIdx,
    lessonStatus,
    lessonTargets,
    markLessonPassed,
    mode,
    onlineState.roomCode,
    onlineState.yourColor,
    pendingPromotion,
    result.status,
    screen,
    selectedSquare,
    settingsOpen,
    startTacticsPuzzle,
    syncHighlights,
    syncLessonHighlights,
    syncTacticsHighlights,
    tacticsIdx,
    tacticsLastPair,
    tacticsOpen,
    tacticsRemainingMoves,
    tacticsStatus,
  ]);

  const startLocalOrAiGame = useCallback(() => {
    soundEngine.playUiClick();
    gameSessionRef.current += 1;
    const startSessionId = gameSessionRef.current;
    if (aiStartTimerRef.current !== null) {
      window.clearTimeout(aiStartTimerRef.current);
      aiStartTimerRef.current = null;
    }
    if (wrongLessonTimerRef.current !== null) {
      window.clearTimeout(wrongLessonTimerRef.current);
      wrongLessonTimerRef.current = null;
    }
    if (tacticsTimerRef.current !== null) {
      window.clearTimeout(tacticsTimerRef.current);
      tacticsTimerRef.current = null;
    }
    setIsAiThinking(false);
    setIsHintLoading(false);

    const fresh = new Chess();
    chessRef.current = fresh;
    isAnimatingRef.current = false;
    matchRecordedRef.current = false;

    let resolvedHumanColor: PieceColor = 'w';
    if (mode === 'ai') {
      resolvedHumanColor =
        playerSideChoice === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : playerSideChoice;
      setHumanAiColor(resolvedHumanColor);
    }

    const startPreset: CameraPreset =
      mode === 'ai' && resolvedHumanColor === 'b' ? 'black' : 'white';
    setCameraPreset(startPreset);

    setBoardFen(fresh.fen());
    setHistory([]);
    setTurn('w');
    setInCheck(false);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setHintSquares(null);
    setHintText(null);
    setAiError(null);
    setResult({ status: 'playing', winner: null });
    setScreen('playing');

    sceneRef.current?.syncBoardFromFen(fresh.fen());
    sceneRef.current?.setTitleMode(false);
    sceneRef.current?.setCameraPreset(startPreset, true);
    syncHighlights(null, null, []);

    if (mode === 'ai' && resolvedHumanColor === 'b') {
      // AI plays White first!
      aiStartTimerRef.current = window.setTimeout(() => {
        aiStartTimerRef.current = null;
        if (gameSessionRef.current === startSessionId) {
          triggerAiTurn([], startSessionId);
        }
      }, 450);
    }
  }, [mode, playerSideChoice, syncHighlights, triggerAiTurn]);

  const handleCreateOnlineRoom = useCallback(
    async (name: string) => {
      soundEngine.playUiClick();
      try {
        const ws = await ensureSocket();
        ws.send(
          JSON.stringify({
            type: 'create_room',
            playerId: playerIdRef.current,
            playerName: name,
          }),
        );
      } catch {
        // Error surfaced in onlineState
      }
    },
    [ensureSocket],
  );

  const handleJoinOnlineRoom = useCallback(
    async (code: string, name: string) => {
      soundEngine.playUiClick();
      try {
        const ws = await ensureSocket();
        ws.send(
          JSON.stringify({
            type: 'join_room',
            roomCode: code,
            playerId: playerIdRef.current,
            playerName: name,
          }),
        );
      } catch {
        // Error surfaced in onlineState
      }
    },
    [ensureSocket],
  );

  const handleQuickMatch = useCallback(
    async (name: string) => {
      soundEngine.playUiClick();
      try {
        const ws = await ensureSocket();
        ws.send(
          JSON.stringify({
            type: 'quick_match',
            playerId: playerIdRef.current,
            playerName: name,
          }),
        );
      } catch {
        // Error surfaced in onlineState
      }
    },
    [ensureSocket],
  );

  const handleCancelQuickMatch = useCallback(() => {
    wsRef.current?.send(JSON.stringify({ type: 'cancel_quick_match' }));
    setOnlineState((prev) => ({ ...prev, quickMatchSearching: false }));
  }, []);

  const handleUndo = useCallback(() => {
    if (mode === 'online' || isAiThinking || isAnimatingRef.current) return;
    soundEngine.playUiClick();
    gameSessionRef.current += 1;
    const chess = chessRef.current;
    if (history.length === 0) return;

    const pliesToUndo = mode === 'ai' && history.length >= 2 && chess.turn() === humanAiColor ? 2 : 1;
    const poppedEvents: UndoAnimationEvent[] = [];
    for (let i = 0; i < pliesToUndo; i++) {
      const rec = history[history.length - 1 - i];
      if (rec) {
        poppedEvents.push(buildUndoEvent(rec));
      }
      chess.undo();
    }

    const nextHist = history.slice(0, history.length - pliesToUndo);
    setBoardFen(chess.fen());
    setHistory(nextHist);
    setTurn(chess.turn());
    setInCheck(chess.inCheck());
    setSelectedSquare(null);
    setHintSquares(null);
    setHintText(null);
    setResult({ status: 'playing', winner: null });

    const scene = sceneRef.current;
    if (!scene || poppedEvents.length === 0) {
      scene?.syncBoardFromFen(chess.fen());
      syncHighlights(null, null, nextHist);
      return;
    }

    isAnimatingRef.current = true;
    const playStep = (idx: number) => {
      if (idx >= poppedEvents.length) {
        isAnimatingRef.current = false;
        syncHighlights(null, null, nextHist);
        return;
      }
      scene.playUndoAnimation(poppedEvents[idx], () => {
        playStep(idx + 1);
      });
    };
    playStep(0);
  }, [history, humanAiColor, isAiThinking, mode, syncHighlights]);

  const handleHint = useCallback(async () => {
    if (isHintLoading || result.status !== 'playing') return;
    soundEngine.playUiClick();
    const hintSessionId = gameSessionRef.current;
    setIsHintLoading(true);
    setAiError(null);
    setHintText(null);

    try {
      const res = await fetch('/api/ai-hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fen: chessRef.current.fen(),
          history: history.map((m) => m.san),
          lang,
        }),
      });
      const data = await res.json();
      if (gameSessionRef.current !== hintSessionId) return;
      if (!res.ok) {
        throw new Error(data.error || 'AI hint request failed');
      }
      const pair: [string, string] = [data.from, data.to];
      setHintSquares(pair);
      setHintText(`${data.san}: ${data.explanation}`);
      syncHighlights(selectedSquare, pair, history);
    } catch (err) {
      if (gameSessionRef.current === hintSessionId) {
        setAiError(err instanceof Error ? err.message : 'AI hint unavailable.');
      }
    } finally {
      if (gameSessionRef.current === hintSessionId) {
        setIsHintLoading(false);
      }
    }
  }, [history, isHintLoading, lang, result.status, selectedSquare, syncHighlights]);

  const handleResign = useCallback(() => {
    soundEngine.playUiClick();
    if (result.status !== 'playing') return;
    if (mode === 'online') {
      wsRef.current?.send(
        JSON.stringify({
          type: 'resign',
          roomCode: onlineState.roomCode,
          playerId: playerIdRef.current,
        }),
      );
      return;
    }
    const loser = chessRef.current.turn();
    setResult({ status: 'resigned', winner: loser === 'w' ? 'b' : 'w' });
  }, [mode, onlineState.roomCode, result.status]);

  const handleLessonUndo = useCallback(() => {
    if (mode !== 'lesson' || isAnimatingRef.current) return;
    if (wrongLessonTimerRef.current !== null) {
      window.clearTimeout(wrongLessonTimerRef.current);
      wrongLessonTimerRef.current = null;
    }
    const stage = LESSON_STAGES[lessonStageIdx];
    if (!stage) return;

    if (stage.kind === 'isolated') {
      if (lessonUndoStack.length === 0) return;
      const last = lessonUndoStack[lessonUndoStack.length - 1];
      const nextStack = lessonUndoStack.slice(0, -1);
      const fromSq = posToSquare(last.pos);
      const toSq = posToSquare(lessonPlayerPos);

      setLessonUndoStack(nextStack);
      setLessonPlayerPos(last.pos);
      setLessonTargets(last.targets);
      setLessonLastPair(null);
      setLessonShowHint(false);
      setLessonStatus('idle');
      setSelectedSquare(fromSq);

      const undoEv: UndoAnimationEvent = {
        from: fromSq,
        to: toSq,
        piece: stage.piece,
        color: 'w',
        captured: last.capturedAt ? stage.targetPiece : undefined,
        capturedColor: last.capturedAt ? 'b' : undefined,
        capturedSquare: last.capturedAt ? posToSquare(last.capturedAt) : undefined,
      };

      const scene = sceneRef.current;
      if (!scene) {
        syncLessonHighlights(lessonStageIdx, last.pos, last.targets, fromSq, false, null, 'idle');
        return;
      }
      isAnimatingRef.current = true;
      scene.playUndoAnimation(undoEv, () => {
        isAnimatingRef.current = false;
        syncLessonHighlights(lessonStageIdx, last.pos, last.targets, fromSq, false, null, 'idle');
      });
      return;
    }

    if (history.length === 0) return;
    const lastRec = history[history.length - 1];
    chessRef.current.undo();
    const nextHist = history.slice(0, -1);
    setHistory(nextHist);
    setBoardFen(chessRef.current.fen());
    setTurn(chessRef.current.turn());
    setInCheck(chessRef.current.inCheck());
    setLessonStatus('idle');
    setLessonLastPair(null);
    setLessonShowHint(false);
    setSelectedSquare(stage.hintFrom);

    const scene = sceneRef.current;
    if (!scene) {
      syncLessonHighlights(lessonStageIdx, [7, 4], [], stage.hintFrom, false, null, 'idle');
      return;
    }
    isAnimatingRef.current = true;
    scene.playUndoAnimation(buildUndoEvent(lastRec), () => {
      isAnimatingRef.current = false;
      syncLessonHighlights(lessonStageIdx, [7, 4], [], stage.hintFrom, false, null, 'idle');
    });
  }, [history, lessonPlayerPos, lessonStageIdx, lessonUndoStack, mode, syncLessonHighlights]);

  const handleExitToTitle = useCallback(() => {
    gameSessionRef.current += 1;
    if (aiStartTimerRef.current !== null) {
      window.clearTimeout(aiStartTimerRef.current);
      aiStartTimerRef.current = null;
    }
    if (wrongLessonTimerRef.current !== null) {
      window.clearTimeout(wrongLessonTimerRef.current);
      wrongLessonTimerRef.current = null;
    }
    if (tacticsTimerRef.current !== null) {
      window.clearTimeout(tacticsTimerRef.current);
      tacticsTimerRef.current = null;
    }
    isAnimatingRef.current = false;
    setIsAiThinking(false);
    setIsHintLoading(false);
    soundEngine.playUiClick();
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setOnlineState(DEFAULT_ONLINE_STATE);
    setMode((prev) => (prev === 'lesson' || prev === 'tactics' ? savedMenuModeRef.current : prev));
    setScreen('title');
    setResult({ status: 'idle', winner: null });
    setSelectedSquare(null);
    setPendingPromotion(null);
    setHintSquares(null);
    setHintText(null);
    setAiError(null);
    setLessonShowHint(false);
    setLessonStatus('idle');
    setLessonLastPair(null);
    setTacticsStatus('idle');
    setTacticsLastPair(null);

    const fresh = new Chess();
    chessRef.current = fresh;
    setBoardFen(fresh.fen());
    setHistory([]);
    setTurn('w');
    setInCheck(false);
    matchRecordedRef.current = false;
    sceneRef.current?.setSelectionHighlights(null, new Map(), null, null, null);
    sceneRef.current?.syncBoardFromFen(fresh.fen());
    sceneRef.current?.setTitleMode(true);
  }, []);

  // Persist completed match results & ELO rating into Firestore once per game
  useEffect(() => {
    if (
      mode === 'lesson' ||
      mode === 'tactics' ||
      !authReady ||
      !authUser ||
      !userProfile ||
      matchRecordedRef.current ||
      (result.status !== 'checkmate' &&
        result.status !== 'stalemate' &&
        result.status !== 'draw' &&
        result.status !== 'resigned')
    ) {
      return;
    }

    matchRecordedRef.current = true;
    const playerColor: PieceColor =
      mode === 'ai' ? humanAiColor : mode === 'online' ? onlineState.yourColor || 'w' : 'w';
    const outcome: 'win' | 'loss' | 'draw' =
      result.winner === 'draw' || result.winner === null
        ? 'draw'
        : result.winner === playerColor
          ? 'win'
          : 'loss';

    const opponentName =
      mode === 'ai'
        ? `AI (${aiDifficulty})`
        : mode === 'online'
          ? playerColor === 'w'
            ? onlineState.blackName
            : onlineState.whiteName
          : '2P Local';

    const summary = `${result.status.toUpperCase()} · ${history.length} moves`;

    recordMatchResult(userProfile, {
      mode,
      playerColor,
      opponentName,
      result: outcome,
      movesCount: history.length,
      summary,
    })
      .then(async ({ profile: updated, synced }) => {
        setUserProfile(updated);
        if (synced) {
          const rows = await loadRecentMatches(authUser.uid);
          setRecentMatches(rows);
        } else {
          setRecentMatches(getCachedMatches(authUser.uid));
        }
      })
      .catch((err) => {
        if (!isOfflineFirestoreError(err)) {
          console.error('Failed to record match:', err);
        }
      });
  }, [
    aiDifficulty,
    authReady,
    authUser,
    history.length,
    humanAiColor,
    mode,
    onlineState.blackName,
    onlineState.whiteName,
    onlineState.yourColor,
    result.status,
    result.winner,
    userProfile,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (tacticsOpen) {
        setTacticsOpen(false);
        return;
      }
      if (learnOpen) {
        setLearnOpen(false);
        return;
      }
      if (settingsOpen) {
        setSettingsOpen(false);
        return;
      }
      if (accountOpen) {
        setAccountOpen(false);
        return;
      }
      if (screen === 'playing') {
        handleExitToTitle();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [accountOpen, handleExitToTitle, learnOpen, screen, settingsOpen, tacticsOpen]);

  const handleSelectPromotion = (piece: 'q' | 'r' | 'b' | 'n') => {
    if (!pendingPromotion) return;
    const { from, to } = pendingPromotion;
    setPendingPromotion(null);
    if (mode === 'online') {
      wsRef.current?.send(
        JSON.stringify({
          type: 'make_move',
          roomCode: onlineState.roomCode,
          playerId: playerIdRef.current,
          from,
          to,
          promotion: piece,
        }),
      );
      setSelectedSquare(null);
      return;
    }
    executeLocalOrAiMove(from, to, piece);
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const toggleLang = () => {
    soundEngine.playUiClick();
    setLang((l) => (l === 'uz' ? 'ru' : l === 'ru' ? 'en' : 'uz'));
  };

  const activeLessonStage = LESSON_STAGES[lessonStageIdx] ?? LESSON_STAGES[0];
  const activeTactic = TACTICS_PUZZLES[tacticsIdx] ?? TACTICS_PUZZLES[0];

  const board2DCustomPieces = React.useMemo(() => {
    if (mode !== 'lesson' || activeLessonStage.kind !== 'isolated') return null;
    const map = new Map<string, { type: PieceType; color: PieceColor }>();
    for (const item of buildIsolatedBoardPieces(
      activeLessonStage.piece,
      activeLessonStage.targetPiece,
      lessonPlayerPos,
      lessonTargets,
    )) {
      map.set(item.square, { type: item.type, color: item.color });
    }
    return map;
  }, [activeLessonStage, lessonPlayerPos, lessonTargets, mode]);

  const board2DTargets = React.useMemo(() => {
    const map = new Map<string, 'move' | 'capture'>();
    if (viewMode !== '2d' || mode === 'tactics') return map;

    if (mode === 'lesson' && activeLessonStage.kind === 'isolated') {
      if (lessonStatus !== 'success' && selectedSquare === posToSquare(lessonPlayerPos)) {
        for (const m of getIsolatedLegalMoves(
          activeLessonStage.piece,
          lessonPlayerPos,
          lessonTargets,
        )) {
          map.set(posToSquare(m.pos), m.isCapture ? 'capture' : 'move');
        }
      }
      return map;
    }

    if (!selectedSquare) return map;
    const g = new Chess(boardFen);
    const moves = g.moves({ square: selectedSquare as never, verbose: true }) as Move[];
    for (const m of moves) {
      map.set(m.to, m.captured ? 'capture' : 'move');
    }
    return map;
  }, [
    activeLessonStage,
    boardFen,
    lessonPlayerPos,
    lessonStatus,
    lessonTargets,
    mode,
    selectedSquare,
    viewMode,
  ]);

  const board2DHintSquares: [string, string] | null = React.useMemo(() => {
    if (mode === 'tactics') return null;
    if (mode !== 'lesson') return hintSquares;
    if (!lessonShowHint || lessonStatus === 'success' || lessonStatus === 'missed') return null;
    if (activeLessonStage.kind === 'isolated') {
      const next = findNextHintMove(activeLessonStage.piece, lessonPlayerPos, lessonTargets);
      return next ? [posToSquare(lessonPlayerPos), posToSquare(next)] : null;
    }
    return [activeLessonStage.hintFrom, activeLessonStage.hintTo];
  }, [
    activeLessonStage,
    hintSquares,
    lessonPlayerPos,
    lessonShowHint,
    lessonStatus,
    lessonTargets,
    mode,
  ]);

  const board2DLastMove: [string, string] | null =
    mode === 'lesson'
      ? lessonLastPair
      : mode === 'tactics'
        ? tacticsLastPair
        : history.length > 0
          ? [history[history.length - 1].from, history[history.length - 1].to]
          : null;
  const board2DCheckSq = React.useMemo(
    () =>
      viewMode === '2d' && !(mode === 'lesson' && activeLessonStage.kind === 'isolated')
        ? findCheckedKingSquare(new Chess(boardFen))
        : null,
    [activeLessonStage.kind, boardFen, mode, viewMode],
  );
  const board2DFlipped =
    mode !== 'lesson' &&
    (cameraPreset === 'black' ||
      (cameraPreset !== 'white' &&
        ((mode === 'ai' && humanAiColor === 'b') ||
          (mode === 'online' && onlineState.yourColor === 'b') ||
          (mode === 'tactics' && activeTactic.turn === 'b'))));

  const handleSelectTitleMode = useCallback((nextMode: GameMode) => {
    if (nextMode === 'ai' || nextMode === 'local' || nextMode === 'online') {
      savedMenuModeRef.current = nextMode;
    }
    setMode(nextMode);
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b0a0e]">
      {/* Isolated WebGL Viewport Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {viewMode === '2d' && screen === 'playing' && (
        <Board2D
          fen={boardFen}
          customPieces={board2DCustomPieces}
          selectedSquare={selectedSquare}
          validTargets={board2DTargets}
          lastMoveSquares={board2DLastMove}
          checkSquare={board2DCheckSq}
          hintSquares={board2DHintSquares}
          flipped={board2DFlipped}
          onSquareClick={(sq) => squareClickHandlerRef.current(sq)}
        />
      )}

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b0a0e] p-6 text-center">
          <div className="max-w-md space-y-2 border border-amber-500/30 rounded-2xl p-6 bg-[#14131c]">
            <h2 className="font-display text-xl font-bold text-amber-300">PREMIUM CHESS</h2>
            <p className="text-sm text-zinc-300">{webglError}</p>
          </div>
        </div>
      )}

      {screen === 'title' && (
        <TitleScreen
          lang={lang}
          onToggleLang={toggleLang}
          muted={muted}
          onToggleMute={toggleMute}
          mode={mode}
          onSelectMode={handleSelectTitleMode}
          aiDifficulty={aiDifficulty}
          onSelectDifficulty={setAiDifficulty}
          playerSide={playerSideChoice}
          onSelectSide={setPlayerSideChoice}
          autoFlip={autoFlip}
          onToggleAutoFlip={() => setAutoFlip((v) => !v)}
          onStartLocalOrAi={startLocalOrAiGame}
          onCreateOnlineRoom={handleCreateOnlineRoom}
          onJoinOnlineRoom={handleJoinOnlineRoom}
          onQuickMatch={handleQuickMatch}
          onCancelQuickMatch={handleCancelQuickMatch}
          onlineState={onlineState}
          initialRoomCode={initialRoomCode}
          userProfile={userProfile}
          onOpenAccount={() => {
            soundEngine.playUiClick();
            setAccountOpen(true);
          }}
          onOpenLearn={() => {
            soundEngine.playUiClick();
            setLearnOpen(true);
          }}
          onOpenTactics={() => {
            soundEngine.playUiClick();
            setTacticsOpen(true);
          }}
          onOpenSettings={() => {
            soundEngine.playUiClick();
            setSettingsOpen(true);
          }}
          hasModalOpen={accountOpen || learnOpen || tacticsOpen || settingsOpen}
        />
      )}

      {screen === 'playing' && mode === 'lesson' && (
        <LessonHUD
          lang={lang}
          stageIdx={lessonStageIdx}
          totalStages={LESSON_STAGES.length}
          pieceType={activeLessonStage.piece}
          targetsLeft={activeLessonStage.kind === 'isolated' ? lessonTargets.length : null}
          status={lessonStatus}
          coachMessage={getLessonCoachMessage({
            lang,
            stage: activeLessonStage,
            playerPos: lessonPlayerPos,
            targets: lessonTargets,
            status: lessonStatus,
            isLastStage: lessonStageIdx === LESSON_STAGES.length - 1,
            allCleared: unlockedStage >= LESSON_STAGES.length - 1 && Boolean(passedIds[LESSON_STAGES[LESSON_STAGES.length - 1].id]),
          })}
          canUndo={
            activeLessonStage.kind === 'isolated'
              ? lessonUndoStack.length > 0
              : history.length > 0
          }
          canGoNext={
            lessonStageIdx < LESSON_STAGES.length - 1 && lessonStageIdx + 1 <= unlockedStage
          }
          showHint={lessonShowHint}
          viewMode={viewMode}
          cameraPreset={cameraPreset}
          onSelectCamera={handleSelectCamera}
          muted={muted}
          onToggleMute={toggleMute}
          onToggleHint={() => {
            const next = !lessonShowHint;
            setLessonShowHint(next);
            syncLessonHighlights(
              lessonStageIdx,
              lessonPlayerPos,
              lessonTargets,
              selectedSquare,
              next,
              lessonLastPair,
              lessonStatus,
            );
          }}
          onUndo={handleLessonUndo}
          onReset={() => startLessonStage(lessonStageIdx)}
          onNextStage={() => startLessonStage(lessonStageIdx + 1)}
          onOpenLearnMenu={() => {
            soundEngine.playUiClick();
            setLearnOpen(true);
          }}
          onOpenSettings={() => {
            soundEngine.playUiClick();
            setSettingsOpen(true);
          }}
          onExitToTitle={handleExitToTitle}
        />
      )}

      {screen === 'playing' && mode === 'tactics' && (
        <TacticsHUD
          lang={lang}
          puzzle={activeTactic}
          totalPuzzles={TACTICS_PUZZLES.length}
          remainingMoves={tacticsRemainingMoves}
          status={tacticsStatus}
          canGoNext={
            tacticsIdx < TACTICS_PUZZLES.length - 1 &&
            (tacticsIdx + 1 <= tacticsUnlockedIdx || Boolean(tacticsSolvedIds[activeTactic.id]))
          }
          viewMode={viewMode}
          cameraPreset={cameraPreset}
          onSelectCamera={handleSelectCamera}
          muted={muted}
          onToggleMute={toggleMute}
          onReset={() => startTacticsPuzzle(tacticsIdx)}
          onNextPuzzle={() => startTacticsPuzzle(tacticsIdx + 1)}
          onOpenTacticsMenu={() => {
            soundEngine.playUiClick();
            setTacticsOpen(true);
          }}
          onOpenSettings={() => {
            soundEngine.playUiClick();
            setSettingsOpen(true);
          }}
          onExitToTitle={handleExitToTitle}
        />
      )}

      {screen === 'playing' && mode !== 'lesson' && mode !== 'tactics' && (
        <GameHUD
          lang={lang}
          onToggleLang={toggleLang}
          muted={muted}
          onToggleMute={toggleMute}
          mode={mode}
          aiDifficulty={aiDifficulty}
          turn={turn}
          inCheck={inCheck}
          isAiThinking={isAiThinking}
          isHintLoading={isHintLoading}
          hintText={hintText}
          aiError={aiError}
          onDismissAiBanner={() => {
            setHintText(null);
            setAiError(null);
          }}
          history={history}
          result={result}
          cameraPreset={cameraPreset}
          onSelectCamera={handleSelectCamera}
          autoFlip={autoFlip}
          onToggleAutoFlip={() => setAutoFlip((v) => !v)}
          onUndo={handleUndo}
          onHint={handleHint}
          onResign={handleResign}
          onRestart={startLocalOrAiGame}
          onExitToTitle={handleExitToTitle}
          pendingPromotion={pendingPromotion}
          onSelectPromotion={handleSelectPromotion}
          onlineState={onlineState}
          onOfferDraw={() => {
            soundEngine.playUiClick();
            wsRef.current?.send(
              JSON.stringify({
                type: 'offer_draw',
                roomCode: onlineState.roomCode,
                playerId: playerIdRef.current,
              }),
            );
          }}
          onRespondDraw={(accept) => {
            soundEngine.playUiClick();
            wsRef.current?.send(
              JSON.stringify({
                type: 'respond_draw',
                roomCode: onlineState.roomCode,
                playerId: playerIdRef.current,
                accept,
              }),
            );
          }}
          onOnlineRematch={() => {
            soundEngine.playUiClick();
            matchRecordedRef.current = false;
            wsRef.current?.send(
              JSON.stringify({
                type: 'rematch',
                roomCode: onlineState.roomCode,
                playerId: playerIdRef.current,
              }),
            );
          }}
          userProfile={userProfile}
          onOpenAccount={() => {
            soundEngine.playUiClick();
            setAccountOpen(true);
          }}
          onOpenLearn={() => {
            soundEngine.playUiClick();
            setLearnOpen(true);
          }}
          onOpenTactics={() => {
            soundEngine.playUiClick();
            setTacticsOpen(true);
          }}
          onOpenSettings={() => {
            soundEngine.playUiClick();
            setSettingsOpen(true);
          }}
        />
      )}

      <AccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        lang={lang}
        authReady={authReady}
        user={authUser}
        profile={userProfile}
        matches={recentMatches}
        loadingMatches={loadingMatches}
        onSignIn={async () => {
          await signInWithGoogleAccount();
        }}
        onSignOut={async () => {
          await signOutAccount();
        }}
        onSaveName={async (newName) => {
          if (!authUser || !userProfile) return;
          const saved = await updateProfileDisplayName(authUser.uid, newName, userProfile.photoURL);
          setUserProfile({ ...userProfile, displayName: saved });
        }}
      />

      <LearnModal
        open={learnOpen}
        onClose={() => setLearnOpen(false)}
        lang={lang}
        unlockedStage={unlockedStage}
        passedIds={passedIds}
        onStartLesson={startLessonStage}
      />

      <TacticsModal
        open={tacticsOpen}
        onClose={() => setTacticsOpen(false)}
        lang={lang}
        unlockedIdx={tacticsUnlockedIdx}
        solvedIds={tacticsSolvedIds}
        onSelectPuzzle={(idx) => startTacticsPuzzle(idx)}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        lang={lang}
        onSelectLang={(next) => {
          soundEngine.playUiClick();
          setLang(next);
        }}
        muted={muted}
        onToggleMute={toggleMute}
        autoZoom={autoZoom}
        onToggleAutoZoom={() => setAutoZoom((v) => !v)}
        autoFlip={autoFlip}
        onToggleAutoFlip={() => setAutoFlip((v) => !v)}
        viewMode={viewMode}
        onChangeViewMode={(next) => {
          soundEngine.playUiClick();
          setViewMode(next);
        }}
        shadowsEnabled={shadowsEnabled}
        onToggleShadows={() => setShadowsEnabled((v) => !v)}
        effectsEnabled={effectsEnabled}
        onToggleEffects={() => setEffectsEnabled((v) => !v)}
      />
    </div>
  );
}
