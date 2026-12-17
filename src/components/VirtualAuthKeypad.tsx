import React, { useState, useEffect } from 'react';
import {
  Delete,
  X,
  Check,
  Eye,
  EyeOff,
  Smartphone,
  Lock,
  Save,
  ClipboardPaste,
} from 'lucide-react';

interface KeypadProps {
  value: string;
  onChange: (val: string) => void;
  onClose: () => void;
  title?: string;
  savedAccounts: { whatsapp: string; password: string }[];
  onSaveAccount: () => void;
  onDeleteSavedAccount: (w: string, e: React.MouseEvent) => void;
  onSelectAccount?: (acc: { whatsapp: string; password: string }) => void;
}

const NUMERIC_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'backspace'] as const;

interface SharedNumericPadProps extends KeypadProps {
  mode: 'phone' | 'password';
  maxLength?: number;
}

function SharedNumericPad({
  mode,
  value,
  onChange,
  onClose,
  title,
  savedAccounts,
  onSaveAccount,
  onDeleteSavedAccount,
  onSelectAccount,
  maxLength = 32,
}: SharedNumericPadProps) {
  const [showPlainPassword, setShowPlainPassword] = useState(true);

  const isPhone = mode === 'phone';
  const resolvedTitle = title || (isPhone ? 'WhatsApp / Phone Number' : 'Access Password');

  const handleDigit = (digit: string) => {
    if (value.length < maxLength) {
      onChange(value + digit);
    }
  };

  const handleBackspace = () => onChange(value.slice(0, -1));
  const handleClear = () => onChange('');

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const cleaned = text.replace(/[^0-9]/g, '');
      if (cleaned) {
        onChange((value + cleaned).slice(0, maxLength));
      }
    } catch (err) {
      console.warn('Failed to read clipboard', err);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        if (value.length < maxLength) onChange(value + e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        onChange(value.slice(0, -1));
      } else if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [value, maxLength, onChange, onClose]);

  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/35 backdrop-blur-[2px] z-[9998] animate-fade-in"
      />

      <div className="fixed inset-x-0 bottom-0 z-[9999] flex justify-center pointer-events-none animate-slide-up">
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-[380px] bg-slate-950/55 backdrop-blur-2xl backdrop-saturate-150 border border-b-0 border-white/25 shadow-[0_-16px_48px_rgba(2,6,23,0.6),inset_0_1px_0_rgba(255,255,255,0.28)] rounded-t-3xl px-4 pt-3 pb-5 pointer-events-auto select-none text-white"
        >
          {/* Sheet Handle */}
          <div className="w-10 h-1 rounded-full bg-white/35 mx-auto mb-3" />

          {/* Header Bar */}
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-white/15 border border-white/20 text-sky-300 flex items-center justify-center shrink-0">
                {isPhone ? <Smartphone size={14} strokeWidth={2} /> : <Lock size={14} strokeWidth={2} />}
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-white/95 truncate drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]">
                {resolvedTitle}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] text-white/75 font-mono tabular-nums font-semibold">
                {value.length} {value.length === 1 ? 'digit' : 'digits'}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close keypad"
                className="w-8 h-8 rounded-lg bg-white/12 hover:bg-white/22 border border-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Digital Readout Screen */}
          <div className="mb-3 bg-white/10 backdrop-blur-md rounded-2xl px-3.5 py-2.5 border border-white/25 focus-within:border-sky-300/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] flex items-center justify-between gap-2 min-h-[52px]">
            <div className="flex items-center overflow-x-auto custom-scrollbar flex-1 min-w-0">
              {value ? (
                <span className="text-[22px] font-bold font-mono tabular-nums text-white tracking-[0.14em] leading-none drop-shadow-[0_1px_4px_rgba(0,0,0,0.4)]">
                  {isPhone || showPlainPassword ? value : '•'.repeat(value.length)}
                </span>
              ) : (
                <span className="text-sm font-medium text-white/60">
                  {isPhone ? 'Enter phone digits (0–9)...' : 'Enter PIN / password digits...'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handlePaste}
                className="w-8 h-8 rounded-lg bg-white/12 hover:bg-white/22 border border-white/20 text-sky-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Paste numeric digits"
              >
                <ClipboardPaste size={14} />
              </button>

              {(isPhone ? value.length >= 10 : value.length > 0) && (
                <button
                  type="button"
                  onClick={onSaveAccount}
                  className="w-8 h-8 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-300/35 text-emerald-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                  title="Save Credentials"
                >
                  <Save size={14} />
                </button>
              )}

              {!isPhone && value && (
                <button
                  type="button"
                  onClick={() => setShowPlainPassword((prev) => !prev)}
                  className="w-8 h-8 rounded-lg bg-white/12 hover:bg-white/22 border border-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                  title={showPlainPassword ? 'Hide password' : 'Show password'}
                >
                  {showPlainPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              )}
            </div>
          </div>

          {/* Saved Accounts Quick Autofill */}
          {savedAccounts.length > 0 && (
            <div className="mb-3 flex gap-1.5 overflow-x-auto custom-scrollbar pb-0.5">
              {savedAccounts.map((acc, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    if (onSelectAccount) onSelectAccount(acc);
                    else onChange(isPhone ? acc.whatsapp : acc.password);
                  }}
                  className="flex items-center gap-1.5 bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/22 hover:border-sky-300/65 cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-white shrink-0 transition-colors"
                >
                  <span className="font-mono tabular-nums">{acc.whatsapp}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSavedAccount(acc.whatsapp, e);
                    }}
                    className="text-white/60 hover:text-rose-300 p-0.5 cursor-pointer"
                    aria-label="Remove saved account"
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Frosted Glass Key Well (Strictly 1–0 Digits) */}
          <div className="bg-white/[0.06] backdrop-blur-md border border-white/15 rounded-2xl p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
            <div className="grid grid-cols-3 gap-2">
              {NUMERIC_KEYS.map((key) => {
                if (key === 'clear') {
                  return (
                    <button
                      key="clear"
                      type="button"
                      onClick={handleClear}
                      className="h-12 sm:h-[50px] rounded-xl bg-rose-500/20 hover:bg-rose-500/32 active:bg-rose-500/45 text-rose-200 hover:text-white font-bold text-[11px] uppercase tracking-wider border border-rose-300/35 shadow-[0_4px_12px_rgba(2,6,23,0.22),inset_0_1px_0_rgba(255,255,255,0.18)] active:scale-[0.96] transition-all duration-100 flex items-center justify-center cursor-pointer"
                    >
                      Clear
                    </button>
                  );
                }

                if (key === 'backspace') {
                  return (
                    <button
                      key="backspace"
                      type="button"
                      onClick={handleBackspace}
                      aria-label="Delete"
                      className="h-12 sm:h-[50px] rounded-xl bg-white/12 hover:bg-white/22 active:bg-white/30 text-white/90 hover:text-white border border-white/22 shadow-[0_4px_12px_rgba(2,6,23,0.22),inset_0_1px_0_rgba(255,255,255,0.22)] active:scale-[0.96] transition-all duration-100 flex items-center justify-center cursor-pointer"
                    >
                      <Delete size={20} strokeWidth={1.85} />
                    </button>
                  );
                }

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleDigit(key)}
                    className="h-12 sm:h-[50px] rounded-xl bg-white/14 hover:bg-white/24 active:bg-[#0B4F9C]/85 text-white border border-white/25 hover:border-sky-300/60 shadow-[0_4px_14px_rgba(2,6,23,0.25),inset_0_1px_0_rgba(255,255,255,0.28)] active:scale-[0.96] transition-all duration-100 flex items-center justify-center cursor-pointer"
                  >
                    <span className="text-[22px] font-bold font-mono tabular-nums leading-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.4)]">
                      {key}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Confirm Action */}
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 mt-3 bg-[#0B4F9C]/85 hover:bg-[#0D5BB5] backdrop-blur-md text-white font-bold text-sm rounded-xl border border-white/30 flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(11,79,156,0.45),inset_0_1px_0_rgba(255,255,255,0.25)] active:scale-[0.99] transition-all duration-150 cursor-pointer"
          >
            <Check size={16} strokeWidth={2.5} />
            <span>Done</span>
          </button>
        </div>
      </div>
    </>
  );
}

export function PhoneKeypad(props: KeypadProps) {
  return <SharedNumericPad {...props} mode="phone" maxLength={15} />;
}

export function PasswordKeyboard(props: KeypadProps) {
  return <SharedNumericPad {...props} mode="password" maxLength={32} />;
}
