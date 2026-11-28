import React from 'react';

export interface HeartBubbleItem {
  id: number;
  leftPercent: number;
  size: number;
  swayPx: number;
  durationSec: number;
  delayMs: number;
}

interface HeartBubblesOverlayProps {
  bubbles: HeartBubbleItem[];
}

export const HeartBubblesOverlay: React.FC<HeartBubblesOverlayProps> = ({ bubbles }) => {
  if (bubbles.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
      {bubbles.map((b) => (
        <div
          key={b.id}
          className="heart-bubble-animate absolute"
          style={
            {
              left: `${b.leftPercent}%`,
              bottom: '-110px',
              opacity: 0,
              width: `${b.size}px`,
              height: `${b.size}px`,
              animationDelay: `${b.delayMs}ms`,
              '--sway-x': `${b.swayPx}px`,
              '--rise-dur': `${b.durationSec}s`,
            } as React.CSSProperties
          }
        >
          {/* Soft, borderless airbrushed pastel pink heart glow */}
          <div className="relative w-full h-full flex items-center justify-center">
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(244, 114, 182, 0.34) 0%, rgba(249, 168, 212, 0.16) 45%, rgba(251, 207, 232, 0) 75%)',
                filter: 'blur(6px)',
              }}
            />
            <svg
              viewBox="0 0 32 32"
              className="relative w-[92%] h-[92%] overflow-visible"
              style={{ filter: 'blur(2.4px)' }}
            >
              <defs>
                <radialGradient id={`pink-mist-${b.id}`} cx="50%" cy="48%" r="54%">
                  <stop offset="0%" stopColor="#f472b6" stopOpacity="0.92" />
                  <stop offset="48%" stopColor="#f9a8d4" stopOpacity="0.72" />
                  <stop offset="82%" stopColor="#fbcfe8" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#fdf2f8" stopOpacity="0" />
                </radialGradient>
              </defs>
              <path
                d="M16 27.6l-1.8-1.65C7.8 20.15 3.6 16.35 3.6 11.7 3.6 7.9 6.6 4.9 10.4 4.9c2.15 0 4.22 1 5.6 2.58C17.38 5.9 19.45 4.9 21.6 4.9c3.8 0 6.8 3 6.8 6.8 0 4.65-4.2 8.45-10.6 14.25L16 27.6z"
                fill={`url(#pink-mist-${b.id})`}
              />
            </svg>
          </div>
        </div>
      ))}
    </div>
  );
};
