import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { WebSocketServer, WebSocket } from 'ws';
import { Chess } from 'chess.js';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// ---------- Multiplayer Room State ----------
interface MoveSummary {
  from: string;
  to: string;
  san: string;
  piece: string;
  color: 'w' | 'b';
  captured?: string;
  promotion?: string;
  flags: string;
}

interface GameRoom {
  code: string;
  chess: Chess;
  white: WebSocket | null;
  black: WebSocket | null;
  whiteId: string | null;
  blackId: string | null;
  whiteName: string;
  blackName: string;
  history: MoveSummary[];
  lastMove: MoveSummary | null;
  result: {
    status: 'waiting' | 'playing' | 'checkmate' | 'stalemate' | 'draw' | 'resigned';
    winner: 'w' | 'b' | 'draw' | null;
    reason?: string;
  };
  drawOfferFrom: 'w' | 'b' | null;
  rematchVotes: Set<'w' | 'b'>;
  updatedAt: number;
}

const rooms = new Map<string, GameRoom>();
let quickMatchQueue: { ws: WebSocket; playerId: string; name: string } | null = null;

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function sendJson(ws: WebSocket | null, payload: unknown) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoomState(room: GameRoom) {
  const base = {
    type: 'room_state',
    roomCode: room.code,
    fen: room.chess.fen(),
    turn: room.chess.turn(),
    inCheck: room.chess.inCheck(),
    history: room.history,
    lastMove: room.lastMove,
    result: room.result,
    drawOfferFrom: room.drawOfferFrom,
    rematchCount: room.rematchVotes.size,
    players: {
      w: { name: room.whiteName, connected: Boolean(room.white && room.white.readyState === WebSocket.OPEN) },
      b: { name: room.blackName, connected: Boolean(room.black && room.black.readyState === WebSocket.OPEN) },
    },
  };
  if (room.white) {
    sendJson(room.white, { ...base, yourColor: 'w' });
  }
  if (room.black) {
    sendJson(room.black, { ...base, yourColor: 'b' });
  }
}

function evaluateGameEnd(room: GameRoom) {
  if (room.chess.isCheckmate()) {
    const winner = room.chess.turn() === 'w' ? 'b' : 'w';
    room.result = { status: 'checkmate', winner, reason: 'checkmate' };
  } else if (room.chess.isStalemate()) {
    room.result = { status: 'stalemate', winner: 'draw', reason: 'stalemate' };
  } else if (room.chess.isThreefoldRepetition()) {
    room.result = { status: 'draw', winner: 'draw', reason: 'repetition' };
  } else if (room.chess.isInsufficientMaterial()) {
    room.result = { status: 'draw', winner: 'draw', reason: 'insufficient_material' };
  } else if (room.chess.isDraw()) {
    room.result = { status: 'draw', winner: 'draw', reason: 'fifty_move' };
  }
}

// Cleanup inactive rooms every 5 minutes
setInterval(() => {
  const cutoff = Date.now() - 1000 * 60 * 60;
  for (const [code, room] of rooms.entries()) {
    const whiteOpen = room.white?.readyState === WebSocket.OPEN;
    const blackOpen = room.black?.readyState === WebSocket.OPEN;
    if (!whiteOpen && !blackOpen && room.updatedAt < cutoff) {
      rooms.delete(code);
    }
  }
}, 5 * 60 * 1000);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  // Server-side Deep Thinking Gemini AI move endpoint
  app.post('/api/ai-move', async (req, res) => {
    try {
      const { fen, history = [], lang = 'uz' } = req.body ?? {};
      if (typeof fen !== 'string' || !fen.trim()) {
        return res.status(400).json({ error: 'Invalid FEN provided.' });
      }

      let chess: Chess;
      try {
        chess = new Chess(fen);
      } catch {
        return res.status(400).json({ error: 'Invalid FEN provided.' });
      }
      if (chess.isGameOver()) {
        return res.status(400).json({ error: 'Game is already over.' });
      }

      const legalMoves = chess.moves({ verbose: true });
      const uciList = legalMoves.map(
        (m) => `${m.from}${m.to}${m.promotion ? m.promotion : ''} (${m.san})`,
      );

      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            lang === 'uz'
              ? 'AI xizmati sozlanmagan. API kalitini tekshiring.'
              : lang === 'ru'
                ? 'Сервис ИИ не настроен. Проверьте API-ключ.'
                : 'AI service is not configured. Please check your API key.',
        });
      }

      const sideName = chess.turn() === 'w' ? 'White' : 'Black';
      const targetLang = lang === 'uz' ? 'Uzbek' : lang === 'ru' ? 'Russian' : 'English';
      const prompt = [
        `You are a Grandmaster Chess Oracle playing as ${sideName}.`,
        `Current FEN: ${fen}`,
        history.length > 0 ? `Recent moves: ${history.slice(-12).join(' ')}` : 'Opening position.',
        `Legal moves (UCI and SAN): ${uciList.join(', ')}`,
        `Analyze tactics, king safety, piece activity, captures, and threats deeply.`,
        `Pick the strongest single legal move from the provided Legal moves list.`,
        `Return uci (4-5 chars like e2e4 or e7e8q) and a concise 1-sentence tactical insight in ${targetLang}.`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are an elite chess grandmaster. Always return a strictly legal UCI move from the provided list and concise tactical commentary.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              uci: {
                type: Type.STRING,
                description: 'The chosen legal move in UCI format, e.g. g1f3 or e7e8q.',
              },
              commentary: {
                type: Type.STRING,
                description: 'Brief 1-sentence tactical explanation in the requested language.',
              },
            },
            required: ['uci', 'commentary'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        uci?: string;
        commentary?: string;
      };

      const rawUci = (parsed.uci ?? '').trim().toLowerCase();
      const matched = legalMoves.find(
        (m) => `${m.from}${m.to}${m.promotion ?? ''}` === rawUci || m.san.toLowerCase() === rawUci,
      );

      if (!matched) {
        return res.status(502).json({
          error:
            lang === 'uz'
              ? 'AI mos yurish tanlay olmadi, qayta urinib ko‘ring.'
              : 'AI returned an invalid move candidate. Please retry.',
        });
      }

      return res.json({
        from: matched.from,
        to: matched.to,
        promotion: matched.promotion,
        san: matched.san,
        commentary: parsed.commentary ?? '',
      });
    } catch (err) {
      console.error('AI Move Error:', err);
      const message = err instanceof Error ? err.message : 'AI request failed.';
      return res.status(500).json({ error: message });
    }
  });

  // Server-side Deep Thinking Gemini AI Strategic Hint endpoint
  app.post('/api/ai-hint', async (req, res) => {
    try {
      const { fen, history = [], lang = 'uz' } = req.body ?? {};
      if (typeof fen !== 'string' || !fen.trim()) {
        return res.status(400).json({ error: 'Invalid FEN provided.' });
      }

      let chess: Chess;
      try {
        chess = new Chess(fen);
      } catch {
        return res.status(400).json({ error: 'Invalid FEN provided.' });
      }
      if (chess.isGameOver()) {
        return res.status(400).json({ error: 'Game is already over.' });
      }

      const legalMoves = chess.moves({ verbose: true });
      const uciList = legalMoves.map(
        (m) => `${m.from}${m.to}${m.promotion ? m.promotion : ''} (${m.san})`,
      );

      const ai = getAiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            lang === 'uz'
              ? 'AI xizmati sozlanmagan. API kalitini tekshiring.'
              : lang === 'ru'
                ? 'Сервис ИИ не настроен. Проверьте API-ключ.'
                : 'AI service is not configured. Please check your API key.',
        });
      }

      const sideName = chess.turn() === 'w' ? 'White' : 'Black';
      const targetLang = lang === 'uz' ? 'Uzbek' : lang === 'ru' ? 'Russian' : 'English';
      const prompt = [
        `You are a Grandmaster Chess Coach advising the ${sideName} player.`,
        `FEN: ${fen}`,
        history.length > 0 ? `Recent moves: ${history.slice(-12).join(' ')}` : 'Opening position.',
        `Legal moves: ${uciList.join(', ')}`,
        `Recommend the strongest candidate move from Legal moves and explain the strategic idea in 1-2 crisp sentences in ${targetLang}.`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a helpful grandmaster chess coach. Output valid JSON with a legal UCI move and concise explanation.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              uci: { type: Type.STRING },
              san: { type: Type.STRING },
              explanation: { type: Type.STRING },
            },
            required: ['uci', 'san', 'explanation'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        uci?: string;
        san?: string;
        explanation?: string;
      };

      const rawUci = (parsed.uci ?? '').trim().toLowerCase();
      const matched = legalMoves.find(
        (m) => `${m.from}${m.to}${m.promotion ?? ''}` === rawUci || m.san.toLowerCase() === rawUci,
      );

      if (!matched) {
        return res.status(502).json({ error: 'Invalid hint move returned by AI.' });
      }

      return res.json({
        from: matched.from,
        to: matched.to,
        san: matched.san,
        explanation: parsed.explanation ?? '',
      });
    } catch (err) {
      console.error('AI Hint Error:', err);
      const message = err instanceof Error ? err.message : 'AI hint failed.';
      return res.status(500).json({ error: message });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let currentRoomCode: string | null = null;
    let playerColor: 'w' | 'b' | null = null;

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type: string;
          roomCode?: string;
          playerId?: string;
          playerName?: string;
          from?: string;
          to?: string;
          promotion?: string;
          accept?: boolean;
        };

        const playerId = msg.playerId || 'anon';
        const playerName = (msg.playerName || 'Wizard').slice(0, 20);

        if (msg.type === 'create_room') {
          const code = generateRoomCode();
          const room: GameRoom = {
            code,
            chess: new Chess(),
            white: ws,
            black: null,
            whiteId: playerId,
            blackId: null,
            whiteName: playerName,
            blackName: 'Waiting...',
            history: [],
            lastMove: null,
            result: { status: 'waiting', winner: null },
            drawOfferFrom: null,
            rematchVotes: new Set(),
            updatedAt: Date.now(),
          };
          rooms.set(code, room);
          currentRoomCode = code;
          playerColor = 'w';
          broadcastRoomState(room);
          return;
        }

        if (msg.type === 'join_room') {
          const code = (msg.roomCode || '').trim().toUpperCase();
          const room = rooms.get(code);
          if (!room) {
            sendJson(ws, { type: 'error', message: 'Room not found' });
            return;
          }

          // Check if reconnecting by playerId
          if (room.whiteId === playerId) {
            room.white = ws;
            room.whiteName = playerName;
            currentRoomCode = code;
            playerColor = 'w';
            room.updatedAt = Date.now();
            broadcastRoomState(room);
            return;
          }
          if (room.blackId === playerId) {
            room.black = ws;
            room.blackName = playerName;
            currentRoomCode = code;
            playerColor = 'b';
            room.updatedAt = Date.now();
            broadcastRoomState(room);
            return;
          }

          if (!room.black || room.black.readyState !== WebSocket.OPEN) {
            room.black = ws;
            room.blackId = playerId;
            room.blackName = playerName;
            if (room.result.status === 'waiting') {
              room.result = { status: 'playing', winner: null };
            }
            currentRoomCode = code;
            playerColor = 'b';
            room.updatedAt = Date.now();
            broadcastRoomState(room);
            return;
          }

          sendJson(ws, { type: 'error', message: 'Room is already full' });
          return;
        }

        if (msg.type === 'quick_match') {
          if (
            quickMatchQueue &&
            quickMatchQueue.ws !== ws &&
            quickMatchQueue.ws.readyState === WebSocket.OPEN
          ) {
            const opponent = quickMatchQueue;
            quickMatchQueue = null;
            const code = generateRoomCode();
            const room: GameRoom = {
              code,
              chess: new Chess(),
              white: opponent.ws,
              black: ws,
              whiteId: opponent.playerId,
              blackId: playerId,
              whiteName: opponent.name,
              blackName: playerName,
              history: [],
              lastMove: null,
              result: { status: 'playing', winner: null },
              drawOfferFrom: null,
              rematchVotes: new Set(),
              updatedAt: Date.now(),
            };
            rooms.set(code, room);
            // Notify both sockets via room_state; attach metadata via room lookup
            currentRoomCode = code;
            playerColor = 'b';
            sendJson(opponent.ws, { type: 'match_found', roomCode: code, yourColor: 'w' });
            sendJson(ws, { type: 'match_found', roomCode: code, yourColor: 'b' });
            broadcastRoomState(room);
          } else {
            quickMatchQueue = { ws, playerId, name: playerName };
            sendJson(ws, { type: 'quick_match_waiting' });
          }
          return;
        }

        if (msg.type === 'cancel_quick_match') {
          if (quickMatchQueue?.ws === ws) {
            quickMatchQueue = null;
          }
          return;
        }

        // Handle match_found attach on opponent socket if needed
        const code = msg.roomCode?.toUpperCase() || currentRoomCode;
        if (!code) return;
        const room = rooms.get(code);
        if (!room) return;

        const resolvedColor: 'w' | 'b' | null =
          room.white === ws ? 'w' : room.black === ws ? 'b' : playerColor;
        if (!resolvedColor) return;

        if (msg.type === 'make_move') {
          if (room.result.status !== 'playing') return;
          if (room.chess.turn() !== resolvedColor) {
            sendJson(ws, { type: 'error', message: 'Not your turn' });
            return;
          }
          const move = room.chess.move({
            from: msg.from ?? '',
            to: msg.to ?? '',
            promotion: msg.promotion as 'q' | 'r' | 'b' | 'n' | undefined,
          });
          if (!move) {
            sendJson(ws, { type: 'error', message: 'Illegal move' });
            return;
          }
          const summary: MoveSummary = {
            from: move.from,
            to: move.to,
            san: move.san,
            piece: move.piece,
            color: move.color,
            captured: move.captured,
            promotion: move.promotion,
            flags: move.flags,
          };
          room.history.push(summary);
          room.lastMove = summary;
          room.drawOfferFrom = null;
          room.updatedAt = Date.now();
          evaluateGameEnd(room);
          broadcastRoomState(room);
          return;
        }

        if (msg.type === 'resign') {
          if (room.result.status !== 'playing') return;
          const winner = resolvedColor === 'w' ? 'b' : 'w';
          room.result = { status: 'resigned', winner, reason: 'resignation' };
          room.updatedAt = Date.now();
          broadcastRoomState(room);
          return;
        }

        if (msg.type === 'offer_draw') {
          if (room.result.status !== 'playing') return;
          room.drawOfferFrom = resolvedColor;
          room.updatedAt = Date.now();
          broadcastRoomState(room);
          return;
        }

        if (msg.type === 'respond_draw') {
          if (room.result.status !== 'playing' || !room.drawOfferFrom) return;
          if (room.drawOfferFrom === resolvedColor) return;
          if (msg.accept) {
            room.result = { status: 'draw', winner: 'draw', reason: 'agreement' };
          }
          room.drawOfferFrom = null;
          room.updatedAt = Date.now();
          broadcastRoomState(room);
          return;
        }

        if (msg.type === 'rematch') {
          room.rematchVotes.add(resolvedColor);
          if (room.rematchVotes.size >= 2) {
            room.chess.reset();
            room.history = [];
            room.lastMove = null;
            room.drawOfferFrom = null;
            room.rematchVotes.clear();
            room.result = { status: 'playing', winner: null };
            // Swap colors for fairness on rematch
            const prevW = room.white;
            const prevWId = room.whiteId;
            const prevWName = room.whiteName;
            room.white = room.black;
            room.whiteId = room.blackId;
            room.whiteName = room.blackName;
            room.black = prevW;
            room.blackId = prevWId;
            room.blackName = prevWName;
          }
          room.updatedAt = Date.now();
          broadcastRoomState(room);
        }
      } catch (e) {
        console.error('WebSocket message error:', e);
      }
    });

    ws.on('close', () => {
      if (quickMatchQueue?.ws === ws) {
        quickMatchQueue = null;
      }
      if (currentRoomCode) {
        const room = rooms.get(currentRoomCode);
        if (room) {
          if (room.white === ws) room.white = null;
          if (room.black === ws) room.black = null;
          room.updatedAt = Date.now();
          broadcastRoomState(room);
        }
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`PREMIUM CHESS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
