import React, { useEffect, useState } from 'react';
import { X, LogIn, LogOut, Trophy, Save, Loader2, Shield, History, User as UserIcon } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { Language } from '../types/chess';
import { TRANSLATIONS } from '../i18n/translations';
import type { SavedMatch, UserProfile } from '../services/accountService';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  matches: SavedMatch[];
  loadingMatches: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSaveName: (newName: string) => Promise<void>;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  onClose,
  lang,
  authReady,
  user,
  profile,
  matches,
  loadingMatches,
  onSignIn,
  onSignOut,
  onSaveName,
}) => {
  const t = TRANSLATIONS[lang];
  const [nameInput, setNameInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.displayName) {
      setNameInput(profile.displayName);
    }
  }, [profile?.displayName]);

  if (!open) return null;

  const handleSignInClick = async () => {
    setBusy(true);
    setAuthError(null);
    try {
      await onSignIn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOutClick = async () => {
    setBusy(true);
    setAuthError(null);
    try {
      await onSignOut();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || savingName) return;
    setSavingName(true);
    setAuthError(null);
    setSavedNotice(false);
    try {
      await onSaveName(nameInput.trim());
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : String(err));
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#14131c] border border-amber-500/35 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#100f17]">
          <div className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-amber-400" />
            <h2 className="font-display text-base font-bold tracking-wide text-amber-200">
              {t.accountTitle}
            </h2>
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

        {/* Content */}
        <div className="p-5 overflow-y-auto chess-scroll space-y-5">
          {authError && (
            <div className="rounded-lg bg-rose-950/60 border border-rose-500/40 px-3.5 py-2.5 text-xs text-rose-200">
              {authError}
            </div>
          )}

          {!authReady ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-zinc-400">
              <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
              <span>{t.accountLoading}</span>
            </div>
          ) : !user ? (
            <div className="space-y-5 py-2 text-center">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
                <UserIcon className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-zinc-100">{t.accountConnectHeading}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed max-w-sm mx-auto">
                  {t.accountConnectDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignInClick}
                disabled={busy}
                className="w-full h-11 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-60 text-[#0c0a09] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                <span>{t.signInGoogle}</span>
              </button>
            </div>
          ) : (
            <>
              {/* Profile Card */}
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#0e0d14] border border-white/8">
                <div className="flex items-center gap-3 min-w-0">
                  {profile?.photoURL ? (
                    <img
                      src={profile.photoURL}
                      alt={profile.displayName}
                      className="w-11 h-11 rounded-full border border-amber-400/50 object-cover shrink-0"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-amber-500/20 border border-amber-400/40 flex items-center justify-center font-bold text-amber-200 shrink-0">
                      {(profile?.displayName || 'W').slice(0, 1).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-zinc-100 truncate">
                      {profile?.displayName || user.displayName || 'Wizard'}
                    </div>
                    <div className="text-[11px] text-zinc-400 truncate">{user.email}</div>
                  </div>
                </div>

                <div className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-right shrink-0">
                  <div className="text-[10px] uppercase tracking-wider text-amber-200/75">{t.eloLabel}</div>
                  <div className="text-sm font-mono-tabular font-bold text-amber-300 flex items-center gap-1 justify-end">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>{profile?.elo ?? 1200}</span>
                  </div>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-4 gap-2">
                <div className="p-2.5 rounded-lg bg-[#181722] border border-white/6 text-center">
                  <div className="text-base font-mono-tabular font-bold text-zinc-100">
                    {profile?.gamesPlayed ?? 0}
                  </div>
                  <div className="text-[11px] text-zinc-400">{t.gamesLabel}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#181722] border border-white/6 text-center">
                  <div className="text-base font-mono-tabular font-bold text-emerald-400">
                    {profile?.wins ?? 0}
                  </div>
                  <div className="text-[11px] text-zinc-400">{t.winsLabel}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#181722] border border-white/6 text-center">
                  <div className="text-base font-mono-tabular font-bold text-rose-400">
                    {profile?.losses ?? 0}
                  </div>
                  <div className="text-[11px] text-zinc-400">{t.lossesLabel}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#181722] border border-white/6 text-center">
                  <div className="text-base font-mono-tabular font-bold text-amber-300">
                    {profile?.draws ?? 0}
                  </div>
                  <div className="text-[11px] text-zinc-400">{t.drawsLabel}</div>
                </div>
              </div>

              {/* Edit Display Name */}
              <form onSubmit={handleSaveProfile} className="space-y-1.5">
                <label className="text-xs font-medium text-amber-200/80 block">{t.displayNameLabel}</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    maxLength={32}
                    className="flex-1 h-10 px-3 rounded-lg bg-[#181722] border border-white/10 text-sm text-zinc-100 focus:outline-none focus:border-amber-400/60"
                  />
                  <button
                    type="submit"
                    disabled={savingName || !nameInput.trim()}
                    className="h-10 px-4 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-semibold text-amber-100 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    {savingName ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span>{savedNotice ? t.savedLabel : t.saveName}</span>
                  </button>
                </div>
              </form>

              {/* Recent Matches */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200/85">
                  <History className="w-3.5 h-3.5" />
                  <span>{t.savedMatchesTitle}</span>
                </div>

                {loadingMatches ? (
                  <div className="py-5 flex items-center justify-center text-xs text-zinc-400 gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t.accountLoading}</span>
                  </div>
                ) : matches.length === 0 ? (
                  <div className="p-4 rounded-xl bg-[#0e0d14] border border-white/6 text-center text-xs text-zinc-500">
                    {t.noSavedMatches}
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto chess-scroll pr-1">
                    {matches.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#181722] border border-white/6 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-zinc-200 truncate">
                            {m.opponentName} · {m.mode.toUpperCase()}
                          </div>
                          <div className="text-[11px] text-zinc-400 truncate">
                            {m.movesCount} {t.movesUnit} · {m.summary}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold shrink-0 ${
                            m.result === 'win'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                              : m.result === 'loss'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                                : 'bg-amber-500/20 text-amber-200 border border-amber-400/30'
                          }`}
                        >
                          {m.result === 'win' ? t.resultWin : m.result === 'loss' ? t.resultLoss : t.resultDraw}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Sign Out */}
              <button
                type="button"
                onClick={handleSignOutClick}
                disabled={busy}
                className="w-full h-10 rounded-lg bg-white/8 hover:bg-white/12 border border-white/10 text-xs font-medium text-zinc-300 flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.signOut}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
