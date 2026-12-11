import React from 'react';
import type { ScreenRect } from '../tv/tvScene';

interface MiniKeyboardOverlayProps {
  rect: ScreenRect | null;
  text: string;
  accentHex: string;
  targetHint?: string;
  onKeyChar: (ch: string) => void;
  onBackspace: () => void;
  onClear: () => void;
  onClose: () => void;
}

const ROWS: readonly (readonly string[])[] = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'Λ', '·'],
];

/**
 * Transforms the bezel-free Top-Right Mini CRT Screen into a live interactive
 * dark-slate 905 mini keyboard when Add Text / Keyboard mode is toggled on.
 */
export function MiniKeyboardOverlay({
  rect,
  text,
  accentHex,
  targetHint,
  onKeyChar,
  onBackspace,
  onClear,
  onClose,
}: MiniKeyboardOverlayProps) {
  if (!rect || rect.width < 80 || rect.height < 60) return null;

  return (
    <div
      data-testid="mini-keyboard-overlay"
      aria-label="ΛV PRIME Mini Screen Keyboard"
      style={{
        left: `${rect.left - 2}px`,
        top: `${rect.top - 2}px`,
        width: `${rect.width + 4}px`,
        height: `${rect.height + 4}px`,
      }}
      className="pointer-events-auto fixed z-25 flex flex-col justify-between overflow-hidden rounded-lg border border-slate-700/80 bg-[#070b14]/98 p-1.5 shadow-2xl select-none"
    >
      {/* Top live mini text bar */}
      <div className="flex items-center justify-between gap-1.5 border-b border-slate-800 pb-1">
        <div className="min-w-0 flex-1 truncate font-mono text-[10px] tracking-wider text-slate-100">
          {text ? (
            <span>{text}</span>
          ) : (
            <span className="text-slate-500">{targetHint || 'TYPE TEXT FOR STUDIO...'}</span>
          )}
          <span
            className="ml-0.5 inline-block h-2.5 w-1.5 align-middle"
            style={{ backgroundColor: accentHex }}
          />
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close mini keyboard"
          className="shrink-0 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 font-mono text-[9px] text-slate-300 hover:border-slate-500 hover:text-white cursor-pointer"
        >
          DONE
        </button>
      </div>

      {/* Compact tactile key rows */}
      <div className="my-auto flex flex-col gap-1 py-1">
        {ROWS.map((row, rowIdx) => (
          <div key={rowIdx} className="flex justify-center gap-0.5">
            {row.map((key) => (
              <button
                key={key}
                type="button"
                data-testid={`mini-key-${key}`}
                onClick={() => onKeyChar(key)}
                className="flex h-5 flex-1 items-center justify-center rounded-[3px] border border-slate-700/80 bg-[#101827] font-mono text-[10px] font-semibold text-slate-200 transition-colors hover:border-sky-400/70 hover:bg-slate-800 hover:text-white active:bg-sky-500/30 cursor-pointer"
              >
                {key}
              </button>
            ))}
          </div>
        ))}

        {/* Bottom space & editing row */}
        <div className="flex gap-1 pt-0.5">
          <button
            type="button"
            data-testid="mini-key-clear"
            onClick={onClear}
            className="flex h-5 w-12 items-center justify-center rounded-[3px] border border-slate-700/80 bg-[#121926] font-mono text-[9px] text-slate-400 hover:border-rose-400/70 hover:text-rose-200 cursor-pointer"
          >
            CLR
          </button>
          <button
            type="button"
            data-testid="mini-key-space"
            onClick={() => onKeyChar(' ')}
            className="flex h-5 flex-1 items-center justify-center rounded-[3px] border border-slate-700/80 bg-[#101827] font-mono text-[9px] tracking-widest text-slate-300 hover:border-sky-400/70 hover:bg-slate-800 cursor-pointer"
          >
            SPACE
          </button>
          <button
            type="button"
            data-testid="mini-key-backspace"
            onClick={onBackspace}
            aria-label="Backspace"
            className="flex h-5 w-12 items-center justify-center rounded-[3px] border border-slate-700/80 bg-[#121926] font-mono text-[10px] text-slate-300 hover:border-amber-400/70 hover:text-amber-200 cursor-pointer"
          >
            ⌫
          </button>
        </div>
      </div>
    </div>
  );
}
