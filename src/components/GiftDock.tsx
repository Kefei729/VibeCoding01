import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface GiftDockProps {
  placedCount: number;
  muted: boolean;
  onToggleMute: () => void;
}

export const GiftDock: React.FC<GiftDockProps> = ({
  placedCount,
  muted,
  onToggleMute,
}) => {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[min(780px,95vw)] w-auto">
      <div className="flex items-center gap-3.5 px-4 py-2 rounded-xl border border-[#f5e6c8]/20 bg-[#1a291d]/92 text-xs text-[#f5e6c8] shadow-lg">
        <span className="text-[#d7e2d5] whitespace-nowrap shrink-0 tabular-nums">
          Decorations · {placedCount}/5
        </span>

        <span className="text-[#f5e6c8]/25" aria-hidden="true">
          |
        </span>

        <button
          type="button"
          onClick={onToggleMute}
          className="flex items-center gap-1.5 text-[#f5e6c8] hover:text-[#fde68a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label={muted ? 'sound on' : 'muted'}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          <span>{muted ? 'muted' : 'sound'}</span>
        </button>
      </div>
    </div>
  );
};
