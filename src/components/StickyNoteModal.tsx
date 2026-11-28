import React from 'react';
import { NOTE_CONFIGS, NoteKey } from '../types/gift';

interface StickyNoteModalProps {
  noteKey: NoteKey | null;
  message: string;
  onClose: () => void;
}

export const StickyNoteModal: React.FC<StickyNoteModalProps> = ({ noteKey, message, onClose }) => {
  if (!noteKey) return null;
  const config = NOTE_CONFIGS[noteKey];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-6 bg-[#0d1a12]/50 transition-opacity duration-300"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={config.heading}
    >
      <div
        className="sticky-note-paper relative w-full max-w-lg px-8 pt-10 pb-8 rounded-[3px] text-[#352b22] transition-transform duration-300"
        style={{ transform: 'rotate(-0.8deg)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Decorative washi tape strip */}
        <div
          className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-32 h-7 shadow-sm"
          style={{
            backgroundColor: config.tapeColor,
            transform: 'rotate(-2deg)',
            clipPath: 'polygon(3% 0%, 97% 2%, 100% 50%, 98% 98%, 2% 96%, 0% 45%)',
          }}
          aria-hidden="true"
        />

        <div className="mb-4 flex items-baseline justify-between border-b border-[#8c7355]/25 pb-2.5">
          <h2 className="font-typewriter text-lg text-[#4a3728] tracking-wide">{config.heading}</h2>
          <span className="font-handwriting text-base text-[#7c6550]">✦ WenXin</span>
        </div>

        <p className="font-typewriter text-[15px] leading-[29px] whitespace-pre-wrap text-[#3a2e25] min-h-[160px] max-h-[60vh] overflow-y-auto pr-1">
          {message}
        </p>

        <div className="mt-6 pt-2 flex items-center justify-between text-xs font-typewriter text-[#7b6752]">
          <span>To Dear WenXin</span>
          <button
            type="button"
            onClick={onClose}
            className="underline underline-offset-4 hover:text-[#352b22] transition-colors cursor-pointer"
          >
            点击空白处收起
          </button>
        </div>
      </div>
    </div>
  );
};
