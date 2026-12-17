import React from 'react';
import { Settings, X, Volume2, VolumeX } from 'lucide-react';
import type { BoardViewMode, Language } from '../types/chess';
import { TRANSLATIONS } from '../i18n/translations';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  onSelectLang: (lang: Language) => void;
  muted: boolean;
  onToggleMute: () => void;
  autoZoom: boolean;
  onToggleAutoZoom: () => void;
  autoFlip: boolean;
  onToggleAutoFlip: () => void;
  viewMode: BoardViewMode;
  onChangeViewMode: (mode: BoardViewMode) => void;
  shadowsEnabled: boolean;
  onToggleShadows: () => void;
  effectsEnabled: boolean;
  onToggleEffects: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  lang,
  onSelectLang,
  muted,
  onToggleMute,
  autoZoom,
  onToggleAutoZoom,
  autoFlip,
  onToggleAutoFlip,
  viewMode,
  onChangeViewMode,
  shadowsEnabled,
  onToggleShadows,
  effectsEnabled,
  onToggleEffects,
}) => {
  if (!open) return null;
  const t = TRANSLATIONS[lang];

  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-[#14131c] border border-amber-500/35 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#100f17]">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-amber-400" />
            <h2 className="font-display text-base font-bold tracking-wide text-amber-200">
              {t.settingsTitle}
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

        <div className="p-4 space-y-2.5 text-xs overflow-y-auto chess-scroll">
          {/* 3D / 2D Game View Mode */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#181722] border border-white/8">
            <span className="font-semibold text-zinc-100">{t.viewModeLabel}</span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0e0d14] border border-white/10">
              {(['3d', '2d'] as BoardViewMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeViewMode(m)}
                  className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                    viewMode === m
                      ? 'bg-amber-500/25 text-amber-200 border border-amber-400/45'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {m === '3d' ? t.view3D : t.view2D}
                </button>
              ))}
            </div>
          </div>

          {/* Shadows toggle */}
          <label
            className={`flex items-center justify-between gap-3 p-3 rounded-xl bg-[#181722] border border-white/8 ${
              viewMode === '2d' ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            <div>
              <div className="font-semibold text-zinc-100">{t.shadowsLabel}</div>
              <div className="text-[11px] text-zinc-400">{t.shadowsHint}</div>
            </div>
            <input
              type="checkbox"
              checked={shadowsEnabled}
              disabled={viewMode === '2d'}
              onChange={onToggleShadows}
              className="w-4 h-4 accent-amber-500 cursor-pointer shrink-0"
            />
          </label>

          {/* Effects & Particles toggle */}
          <label
            className={`flex items-center justify-between gap-3 p-3 rounded-xl bg-[#181722] border border-white/8 ${
              viewMode === '2d' ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            <div>
              <div className="font-semibold text-zinc-100">{t.effectsLabel}</div>
              <div className="text-[11px] text-zinc-400">{t.effectsHint}</div>
            </div>
            <input
              type="checkbox"
              checked={effectsEnabled}
              disabled={viewMode === '2d'}
              onChange={onToggleEffects}
              className="w-4 h-4 accent-amber-500 cursor-pointer shrink-0"
            />
          </label>

          {/* Auto Zoom on Capture (OFF by default) */}
          <label
            className={`flex items-center justify-between gap-3 p-3 rounded-xl bg-[#181722] border border-white/8 ${
              viewMode === '2d' ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            <div>
              <div className="font-semibold text-zinc-100">{t.autoZoom}</div>
              <div className="text-[11px] text-zinc-400">{t.autoZoomHint}</div>
            </div>
            <input
              type="checkbox"
              checked={autoZoom}
              disabled={viewMode === '2d'}
              onChange={onToggleAutoZoom}
              className="w-4 h-4 accent-amber-500 cursor-pointer shrink-0"
            />
          </label>

          {/* Auto Flip in 2P */}
          <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#181722] border border-white/8 cursor-pointer">
            <div>
              <div className="font-semibold text-zinc-100">{t.autoFlip}</div>
              <div className="text-[11px] text-zinc-400">{t.autoFlipHint}</div>
            </div>
            <input
              type="checkbox"
              checked={autoFlip}
              onChange={onToggleAutoFlip}
              className="w-4 h-4 accent-amber-500 cursor-pointer shrink-0"
            />
          </label>

          {/* Sound */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#181722] border border-white/8">
            <span className="font-semibold text-zinc-100">{t.soundLabel}</span>
            <button
              type="button"
              onClick={onToggleMute}
              className="h-8 px-3 rounded-lg bg-[#0e0d14] border border-amber-400/30 text-amber-200 flex items-center gap-1.5 cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{muted ? t.soundOff : t.soundOn}</span>
            </button>
          </div>

          {/* Language */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#181722] border border-white/8">
            <span className="font-semibold text-zinc-100">{t.languageLabel}</span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0e0d14] border border-white/10">
              {(
                [
                  ['uz', "O'z"],
                  ['ru', 'Ру'],
                  ['en', 'En'],
                ] as [Language, string][]
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onSelectLang(code)}
                  className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer transition-colors ${
                    lang === code
                      ? 'bg-amber-500/25 text-amber-200 border border-amber-400/45'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
