import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import type { GameMode, PieceColor } from '../types/chess';

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  elo: number;
  wins: number;
  losses: number;
  draws: number;
  gamesPlayed: number;
}

export interface SavedMatch {
  id: string;
  mode: GameMode;
  playerColor: PieceColor;
  opponentName: string;
  result: 'win' | 'loss' | 'draw';
  movesCount: number;
  summary: string;
  createdAtMs: number;
}

function sanitizeDisplayName(raw: string | null | undefined): string {
  const trimmed = (raw || 'Wizard').trim().slice(0, 32);
  return trimmed.length > 0 ? trimmed : 'Wizard';
}

export function isOfflineFirestoreError(error: unknown): boolean {
  if (!error) return false;
  const code = typeof error === 'object' && 'code' in error ? String((error as { code?: unknown }).code) : '';
  const msg = error instanceof Error ? error.message : String(error);
  return (
    code === 'unavailable' ||
    msg.includes('the client is offline') ||
    msg.includes('Could not reach Cloud Firestore backend') ||
    msg.includes('"unavailable"')
  );
}

async function withOfflineRetry<T>(fn: () => Promise<T>): Promise<T> {
  const delays = [450, 900];
  let lastErr: unknown;
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isOfflineFirestoreError(err) || attempt === delays.length) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, delays[attempt]));
    }
  }
  throw lastErr;
}

export function getCachedUserProfile(uid: string): UserProfile | null {
  try {
    const raw = localStorage.getItem(`premium_chess_profile_${uid}`);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

export function setCachedUserProfile(uid: string, profile: UserProfile): void {
  try {
    localStorage.setItem(`premium_chess_profile_${uid}`, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

export function getCachedMatches(uid: string): SavedMatch[] {
  try {
    const raw = localStorage.getItem(`premium_chess_matches_${uid}`);
    return raw ? (JSON.parse(raw) as SavedMatch[]) : [];
  } catch {
    return [];
  }
}

export function setCachedMatches(uid: string, matches: SavedMatch[]): void {
  try {
    localStorage.setItem(`premium_chess_matches_${uid}`, JSON.stringify(matches.slice(0, 20)));
  } catch {
    // ignore storage quota errors
  }
}

export async function signInWithGoogleAccount(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserAccountDocs(user: User): Promise<UserProfile> {
  const userPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;
  const userRef = doc(db, 'users', user.uid);

  let snap;
  try {
    snap = await withOfflineRetry(() => getDoc(userRef));
  } catch (error) {
    if (isOfflineFirestoreError(error)) throw error;
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (snap.exists()) {
    const data = snap.data();
    return {
      uid: user.uid,
      displayName: sanitizeDisplayName(String(data.displayName || user.displayName || 'Wizard')),
      photoURL: String(data.photoURL || user.photoURL || '').slice(0, 512),
      elo: Number(data.elo ?? 1200),
      wins: Number(data.wins ?? 0),
      losses: Number(data.losses ?? 0),
      draws: Number(data.draws ?? 0),
      gamesPlayed: Number(data.gamesPlayed ?? 0),
    };
  }

  const initialProfile: UserProfile = {
    uid: user.uid,
    displayName: sanitizeDisplayName(user.displayName || user.email?.split('@')[0]),
    photoURL: (user.photoURL || '').slice(0, 512),
    elo: 1200,
    wins: 0,
    losses: 0,
    draws: 0,
    gamesPlayed: 0,
  };

  try {
    await withOfflineRetry(() =>
      setDoc(userRef, {
        ...initialProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }),
    );
  } catch (error) {
    if (isOfflineFirestoreError(error)) throw error;
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  const email = (user.email || 'user@premiumchess.app').slice(0, 254);
  try {
    await withOfflineRetry(() =>
      setDoc(doc(db, 'users', user.uid, 'private', 'info'), {
        uid: user.uid,
        email,
        updatedAt: serverTimestamp(),
      }),
    );
  } catch (error) {
    if (isOfflineFirestoreError(error)) throw error;
    handleFirestoreError(error, OperationType.CREATE, privatePath);
  }

  return initialProfile;
}

export async function updateProfileDisplayName(
  uid: string,
  displayName: string,
  photoURL: string,
): Promise<string> {
  const cleanName = sanitizeDisplayName(displayName);
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: cleanName,
      photoURL: (photoURL || '').slice(0, 512),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineFirestoreError(error)) {
      const existing = getCachedUserProfile(uid);
      if (existing) {
        setCachedUserProfile(uid, { ...existing, displayName: cleanName });
      }
      return cleanName;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  return cleanName;
}

export async function loadRecentMatches(uid: string): Promise<SavedMatch[]> {
  const matchesPath = `users/${uid}/matches`;
  try {
    const q = query(
      collection(db, 'users', uid, 'matches'),
      where('uid', '==', uid),
      limit(20),
    );
    const snap = await withOfflineRetry(() => getDocs(q));
    const rows: SavedMatch[] = snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
      return {
        id: d.id,
        mode: (data.mode as GameMode) || 'ai',
        playerColor: (data.playerColor as PieceColor) || 'w',
        opponentName: String(data.opponentName || 'Opponent'),
        result: (data.result as 'win' | 'loss' | 'draw') || 'draw',
        movesCount: Number(data.movesCount ?? 0),
        summary: String(data.summary || ''),
        createdAtMs: ts,
      };
    });
    rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
    setCachedMatches(uid, rows);
    return rows;
  } catch (error) {
    if (isOfflineFirestoreError(error)) throw error;
    handleFirestoreError(error, OperationType.LIST, matchesPath);
  }
}

export async function recordMatchResult(
  profile: UserProfile,
  input: {
    mode: GameMode;
    playerColor: PieceColor;
    opponentName: string;
    result: 'win' | 'loss' | 'draw';
    movesCount: number;
    summary: string;
  },
): Promise<{ profile: UserProfile; synced: boolean }> {
  const eloDelta = input.result === 'win' ? 24 : input.result === 'loss' ? -18 : 4;
  const nextProfile: UserProfile = {
    ...profile,
    elo: Math.max(100, Math.min(4000, profile.elo + eloDelta)),
    wins: profile.wins + (input.result === 'win' ? 1 : 0),
    losses: profile.losses + (input.result === 'loss' ? 1 : 0),
    draws: profile.draws + (input.result === 'draw' ? 1 : 0),
    gamesPlayed: profile.gamesPlayed + 1,
  };

  const matchId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const localMatch: SavedMatch = {
    id: matchId,
    mode: input.mode,
    playerColor: input.playerColor,
    opponentName: input.opponentName.trim().slice(0, 40) || 'Opponent',
    result: input.result,
    movesCount: Math.max(0, Math.min(1000, Math.floor(input.movesCount))),
    summary: input.summary.slice(0, 160),
    createdAtMs: Date.now(),
  };

  setCachedUserProfile(profile.uid, nextProfile);
  setCachedMatches(profile.uid, [localMatch, ...getCachedMatches(profile.uid)]);

  const userPath = `users/${profile.uid}`;
  try {
    await updateDoc(doc(db, 'users', profile.uid), {
      elo: nextProfile.elo,
      wins: nextProfile.wins,
      losses: nextProfile.losses,
      draws: nextProfile.draws,
      gamesPlayed: nextProfile.gamesPlayed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineFirestoreError(error)) {
      return { profile: nextProfile, synced: false };
    }
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  const matchPath = `users/${profile.uid}/matches/${matchId}`;
  try {
    await setDoc(doc(db, 'users', profile.uid, 'matches', matchId), {
      uid: profile.uid,
      mode: localMatch.mode,
      playerColor: localMatch.playerColor,
      opponentName: localMatch.opponentName,
      result: localMatch.result,
      movesCount: localMatch.movesCount,
      summary: localMatch.summary,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineFirestoreError(error)) {
      return { profile: nextProfile, synced: false };
    }
    handleFirestoreError(error, OperationType.CREATE, matchPath);
  }

  return { profile: nextProfile, synced: true };
}
