import React, { useEffect, useState } from 'react';
import { Crown, Cpu, Users, Globe, Volume2, VolumeX, ArrowRight, Loader2, User as UserIcon, BookOpen, Settings, Swords } from 'lucide-react';
import type { AiDifficulty, GameMode, Language, OnlineState, PieceColor } from '../types/chess';
import type { UserProfile } from '../services/accountService';
import { TRANSLATIONS } from '../i18n/translations';

interface TitleScreenProps {
  lang: Language;
  onToggleLang: () => void;
  muted: boolean;
  onToggleMute: () => void;
  mode: GameMode;
  onSelectMode: (m: GameMode) => void;
  aiDifficulty: AiDifficulty;
  onSelectDifficulty: (d: AiDifficulty) => void;
  playerSide: PieceColor | 'random';
  onSelectSide: (s: PieceColor | 'random') => void;
  autoFlip: boolean;
  onToggleAutoFlip: () => void;
  onStartLocalOrAi: () => void;
  onCreateOnlineRoom: (name: string) => void;
  onJoinOnlineRoom: (code: string, name: string) => void;
  onQuickMatch: (name: string) => void;
  onCancelQuickMatch: () => void;
  onlineState: OnlineState;
  initialRoomCode?: string;
  userProfile: UserProfile | null;
  onOpenAccount: () => void;
  onOpenLearn: () => void;
  onOpenTactics: () => void;
  onOpenSettings: () => void;
  hasModalOpen?: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  lang,
  onToggleLang,
  muted,
  onToggleMute,
  mode,
  onSelectMode,
  aiDifficulty,
  onSelectDifficulty,
  playerSide,
  onSelectSide,
  autoFlip,
  onToggleAutoFlip,
  onStartLocalOrAi,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onQuickMatch,
  onCancelQuickMatch,
  onlineState,
  initialRoomCode = '',
  userProfile,
  onOpenAccount,
  onOpenLearn,
  onOpenTactics,
  onOpenSettings,
  hasModalOpen = false,
}) => {
  const t = TRANSLATIONS[lang];
  const [playerName, setPlayerName] = useState(userProfile?.displayName || 'Player');
  const [joinCode, setJoinCode] = useState(initialRoomCode);

  useEffect(() => {
    if (userProfile?.displayName) {
      setPlayerName(userProfile.displayName);
    }
  }, [userProfile?.displayName]);

  useEffect(() => {
    if (initialRoomCode) {
      setJoinCode(initialRoomCode);
      onSelectMode('online');
    }
  }, [initialRoomCode, onSelectMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (hasModalOpen) return;
      if (e.key === 'Enter' && mode !== 'online') {
        onStartLocalOrAi();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasModalOpen, mode, onStartLocalOrAi]);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Measured contrast scrim on left side so 3D board glows cleanly on right */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#09080c]/92 via-[#09080c]/55 to-transparent pointer-events-none" />

      {/* Top utility bar */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-4 py-4 md:px-10 md:py-6 pointer-events-auto flex-wrap">
        <div className="text-xs tracking-widest text-amber-200/80 font-semibold">
          {t.subtitle}
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          <button
            type="button"
            onClick={onOpenLearn}
            className="h-10 px-3 sm:px-3.5 flex items-center gap-1.5 rounded-lg bg-[#16151e]/95 border border-emerald-400/35 text-xs font-semibold text-emerald-200 hover:border-emerald-400/65 transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{t.learnBtn}</span>
          </button>
          <button
            type="button"
            onClick={onOpenTactics}
            className="h-10 px-3 sm:px-3.5 flex items-center gap-1.5 rounded-lg bg-[#16151e]/95 border border-rose-400/40 text-xs font-semibold text-rose-200 hover:border-rose-400/75 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Swords className="w-3.5 h-3.5 shrink-0 text-rose-300" />
            <span>{t.tacticsBtn}</span>
          </button>
          <button
            type="button"
            onClick={onOpenAccount}
            className="h-10 px-3.5 flex items-center gap-2 rounded-lg bg-[#16151e]/95 border border-amber-400/30 text-xs font-medium text-amber-100 hover:border-amber-400/60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="max-w-[110px] truncate">
              {userProfile ? `${userProfile.displayName} · ${userProfile.elo}` : t.accountBtn}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t.settingsTitle}
            className="h-10 w-10 flex items-center justify-center rounded-lg bg-[#16151e]/95 border border-amber-400/20 text-amber-200 hover:border-amber-400/50 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleLang}
            className="h-10 px-3 rounded-lg bg-[#16151e]/95 border border-amber-400/20 text-xs font-medium text-amber-100 hover:border-amber-400/50 transition-colors cursor-pointer whitespace-nowrap"
          >
            {lang.toUpperCase()}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? t.soundOff : t.soundOn}
            className="h-10 w-10 flex items-center justify-center rounded-lg bg-[#16151e]/95 border border-amber-400/20 text-amber-200 hover:border-amber-400/50 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Title & Command Panel */}
      <div className="relative z-10 flex-1 flex items-center px-5 md:px-12 py-2 overflow-y-auto chess-scroll">
        <div className="w-full max-w-[490px] pointer-events-auto space-y-5">
          {/* Bespoke SVG Title Lockup */}
          <div className="space-y-2">
            <svg
              viewBox="0 0 420 92"
              className="w-full max-w-[390px] h-auto drop-shadow-[0_6px_24px_rgba(212,175,55,0.28)]"
              role="img"
              aria-label="PREMIUM CHESS"
            >
              <defs>
                <linearGradient id="goldCrest" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fde68a" />
                  <stop offset="45%" stopColor="#d4af37" />
                  <stop offset="100%" stopColor="#926c15" />
                </linearGradient>
              </defs>
              {/* Carved Crown & Crossed Blades Emblem */}
              <g transform="translate(6, 12)">
                <polygon
                  points="32,4 44,24 58,12 52,44 12,44 6,12 20,24"
                  fill="none"
                  stroke="url(#goldCrest)"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <rect x="12" y="48" width="40" height="6" rx="1.5" fill="url(#goldCrest)" />
                <circle cx="32" cy="30" r="4" fill="#38bdf8" />
              </g>
              <text
                x="78"
                y="45"
                fill="url(#goldCrest)"
                fontFamily="Cinzel, Georgia, serif"
                fontWeight="800"
                fontSize="36"
                letterSpacing="3.5"
              >
                PREMIUM
              </text>
              <text
                x="80"
                y="76"
                fill="#f4efe6"
                fontFamily="Cinzel, Georgia, serif"
                fontWeight="700"
                fontSize="26"
                letterSpacing="9"
              >
                CHESS
              </text>
              <line x1="78" y1="53" x2="390" y2="53" stroke="url(#goldCrest)" strokeOpacity="0.4" strokeWidth="1" />
            </svg>
          </div>

          {/* Mode Selector Tabs */}
          <div className="bg-[#121118]/95 border border-amber-500/20 rounded-xl p-4 md:p-5 space-y-4 shadow-2xl">
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#0b0a0e] border border-white/5">
              <button
                type="button"
                onClick={() => onSelectMode('ai')}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'ai'
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Cpu className="w-3.5 h-3.5 shrink-0" />
                <span>{t.modeAi}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectMode('local')}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'local'
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span>{t.modeLocal}</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectMode('online')}
                className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  mode === 'online'
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span>{t.modeOnline}</span>
              </button>
            </div>

            {/* Mode-Specific Controls */}
            {mode === 'ai' && (
              <div className="space-y-4">
                {/* 4 Difficulty Tiers */}
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-amber-200/80">{t.difficulty}</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['easy', 'medium', 'hard', 'oracle'] as AiDifficulty[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => onSelectDifficulty(lvl)}
                        className={`text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                          aiDifficulty === lvl
                            ? 'bg-amber-500/15 border-amber-400/60 text-amber-100'
                            : 'bg-[#181720] border-white/8 text-zinc-300 hover:border-amber-400/30'
                        }`}
                      >
                        <div className="text-xs font-semibold flex items-center justify-between">
                          <span>{t.diffLabels[lvl]}</span>
                          {lvl === 'oracle' && <Crown className="w-3.5 h-3.5 text-sky-400" />}
                        </div>
                        <div className="text-[11px] text-zinc-400 mt-0.5 leading-snug">
                          {t.diffDesc[lvl]}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Side Selection */}
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-amber-200/80">{t.playAs}</div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['w', 'random', 'b'] as const).map((side) => (
                      <button
                        key={side}
                        type="button"
                        onClick={() => onSelectSide(side)}
                        className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                          playerSide === side
                            ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                            : 'bg-[#181720] border-white/8 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {side === 'w' ? t.white : side === 'b' ? t.black : t.random}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onStartLocalOrAi}
                  className="w-full h-12 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-[#0c0a09] font-bold text-sm tracking-wide flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer shadow-lg shadow-amber-500/20"
                >
                  <span>{t.startMatch}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {mode === 'local' && (
              <div className="space-y-4">
                <label className="flex items-center justify-between p-3 rounded-lg bg-[#181720] border border-white/8 cursor-pointer">
                  <div>
                    <div className="text-xs font-semibold text-zinc-100">{t.autoFlip}</div>
                    <div className="text-[11px] text-zinc-400">{t.autoFlipHint}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={autoFlip}
                    onChange={onToggleAutoFlip}
                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                  />
                </label>

                <button
                  type="button"
                  onClick={onStartLocalOrAi}
                  className="w-full h-12 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-[#0c0a09] font-bold text-sm tracking-wide flex items-center justify-center gap-2 transition-transform active:scale-[0.99] cursor-pointer shadow-lg shadow-amber-500/20"
                >
                  <span>{t.startMatch}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {mode === 'online' && (
              <div className="space-y-3.5">
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={20}
                  placeholder={t.yourName}
                  className="w-full h-10 px-3 rounded-lg bg-[#181720] border border-white/10 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400/60"
                />

                {onlineState.error && (
                  <div className="text-xs text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-lg px-3 py-2">
                    {onlineState.error}
                  </div>
                )}

                {onlineState.quickMatchSearching ? (
                  <div className="flex items-center justify-between p-3 rounded-lg bg-amber-500/10 border border-amber-400/30">
                    <div className="flex items-center gap-2 text-xs text-amber-200">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t.searchingMatch}</span>
                    </div>
                    <button
                      type="button"
                      onClick={onCancelQuickMatch}
                      className="text-xs font-medium text-zinc-300 hover:text-white px-2.5 py-1 rounded bg-white/10 cursor-pointer"
                    >
                      {t.cancelSearch}
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onCreateOnlineRoom(playerName.trim() || 'Player')}
                        className="h-11 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-[#0c0a09] font-bold text-xs tracking-wide cursor-pointer"
                      >
                        {t.createRoom}
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickMatch(playerName.trim() || 'Player')}
                        className="h-11 rounded-lg bg-[#1c1b26] border border-amber-400/35 hover:border-amber-400/70 text-amber-100 font-semibold text-xs cursor-pointer"
                      >
                        {t.quickMatch}
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        maxLength={8}
                        placeholder={t.roomCodePlaceholder}
                        className="flex-1 h-10 px-3 rounded-lg bg-[#181720] border border-white/10 text-sm font-mono-tabular uppercase text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400/60"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (joinCode.trim()) {
                            onJoinOnlineRoom(joinCode.trim(), playerName.trim() || 'Player');
                          }
                        }}
                        className="h-10 px-4 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                      >
                        {t.joinRoom}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Single flat control hint line */}
      <div className="relative z-10 px-5 py-3 md:px-10 text-xs text-zinc-400/90 pointer-events-none">
        {t.controlsHint}
      </div>
    </div>
  );
};
