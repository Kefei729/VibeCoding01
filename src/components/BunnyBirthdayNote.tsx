import React from 'react';

interface BunnyBirthdayNoteProps {
  visible: boolean;
  toastKey: number;
}

export const BunnyBirthdayNote: React.FC<BunnyBirthdayNoteProps> = ({ visible, toastKey }) => {
  if (!visible) return null;

  return (
    <div
      key={toastKey}
      className="fixed top-7 left-1/2 -translate-x-1/2 z-30 pointer-events-none px-4"
      role="status"
      aria-live="polite"
    >
      <div className="sticky-note-paper birthday-note-toast relative w-[270px] sm:w-[300px] px-6 pt-7 pb-5 rounded-[3px] text-[#352b22] text-center">
        <div
          className="absolute -top-3 left-1/2 -translate-x-1/2 w-24 h-6 shadow-sm"
          style={{
            backgroundColor: '#ebb2bc',
            transform: 'rotate(-2.5deg)',
            clipPath: 'polygon(3% 0%, 97% 2%, 100% 50%, 98% 98%, 2% 96%, 0% 45%)',
          }}
          aria-hidden="true"
        />

        <div className="font-typewriter text-[11px] text-[#7c6550] tracking-wider">
          ✿ 12.16 · To Dear WenXin
        </div>
        <div className="font-typewriter text-2xl text-[#4a3728] tracking-[0.18em] mt-1.5 font-semibold">
          生日快乐
        </div>
        <div className="font-moontime text-[26px] text-[#8d615a] leading-tight mt-0.5">
          Happy 21st Birthday
        </div>
        <div className="font-typewriter text-[12px] text-[#6d5947] mt-2 pt-2 border-t border-[#8c7355]/20">
          小兔子盖好被子啦，今晚安心好梦 ~
        </div>
      </div>
    </div>
  );
};
