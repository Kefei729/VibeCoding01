import React, { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_INTRO_VOICE_URL } from '../audio/soundscape';

interface IntroGramophoneSceneProps {
  onFirstAudioGesture: () => void;
  onVoiceEnded: () => void;
  onReplayVoice: () => void;
  onEnterRoom: () => void;
}

type VoiceStatus = 'idle' | 'playing' | 'paused' | 'ended';

interface FlowerParticle {
  id: number;
  variant: 0 | 1 | 2 | 3;
  size: number;
  dx: number;
  dy: number;
  rot: number;
  durSec: number;
  originLeftPct: number;
  originTopPct: number;
}

const GRAMOPHONE_URL = `${import.meta.env.BASE_URL}assets/aistudio/img_v3_0217u_bece36f2-a5e2-494f-88de-00e7530781fg_66132525.png`;
const STICKER_URL = `${import.meta.env.BASE_URL}assets/aistudio/WhatsApp_Sticker_2026-11-30_at_01.15_c04822ca.png`;

const LEFT_WAVE_INDICES = Array.from({ length: 14 }, (_, i) => i);
const RIGHT_WAVE_INDICES = Array.from({ length: 14 }, (_, i) => i);

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const FlowerGlyph: React.FC<{ variant: FlowerParticle['variant']; size: number }> = ({
  variant,
  size,
}) => {
  const palettes = [
    { petal: '#e9a6b3', inner: '#fbe4a2', stroke: '#c77d8c' }, // dusty rose
    { petal: '#b894be', inner: '#f7dfa0', stroke: '#8c6b94' }, // morning-glory plum
    { petal: '#f7ebd4', inner: '#efc46d', stroke: '#d6c19e' }, // warm cream daisy
    { petal: '#f2cf7e', inner: '#fff4d6', stroke: '#cfa24d' }, // soft butter blossom
  ];
  const p = palettes[variant];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="drop-shadow-[0_4px_10px_rgba(255,224,160,0.28)]"
    >
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx="18"
          cy="8.6"
          rx="4.6"
          ry="7.4"
          fill={p.petal}
          stroke={p.stroke}
          strokeWidth="0.7"
          transform={`rotate(${deg} 18 18)`}
        />
      ))}
      <circle cx="18" cy="18" r="3.9" fill={p.inner} />
      <circle cx="17" cy="17" r="1.2" fill="#fffaf0" opacity="0.75" />
    </svg>
  );
};

export const IntroGramophoneScene: React.FC<IntroGramophoneSceneProps> = ({
  onFirstAudioGesture,
  onVoiceEnded,
  onReplayVoice,
  onEnterRoom,
}) => {
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(144);
  const [flowers, setFlowers] = useState<FlowerParticle[]>([]);
  const [audioLoadError, setAudioLoadError] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const leftBarRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const rightBarRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const waveAmpRef = useRef(0);
  const flowerIdRef = useRef(1);
  const endedNotifiedRef = useRef(false);
  const onVoiceEndedRef = useRef(onVoiceEnded);
  onVoiceEndedRef.current = onVoiceEnded;

  // Initialize single dedicated HTMLAudioElement for reliable iPad & desktop playback
  useEffect(() => {
    const audio = new Audio(DEFAULT_INTRO_VOICE_URL);
    audio.preload = 'auto';
    audioRef.current = audio;

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };
    const handlePlay = () => {
      setStatus('playing');
      setAudioLoadError(false);
    };
    const handlePause = () => {
      if (!audio.ended) {
        setStatus((prev) => (prev === 'ended' ? 'ended' : 'paused'));
      }
    };
    const handleEnded = () => {
      setStatus('ended');
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setCurrentTime(audio.duration);
      }
      if (!endedNotifiedRef.current) {
        endedNotifiedRef.current = true;
        onVoiceEndedRef.current();
      }
    };
    const handleError = () => {
      setAudioLoadError(true);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  // Animate vertical line soundwaves smoothly around the gramophone (compositor transforms only)
  useEffect(() => {
    let rafId = 0;

    const animateWaves = (ts: number) => {
      const targetAmp = status === 'playing' ? 1 : 0.08;
      waveAmpRef.current += (targetAmp - waveAmpRef.current) * 0.08;
      const amp = waveAmpRef.current;
      const t = ts * 0.001;

      const updateSide = (refs: (HTMLSpanElement | null)[], mirrorDir: number) => {
        for (let i = 0; i < refs.length; i++) {
          const el = refs[i];
          if (!el) continue;
          const distRatio = i / (refs.length - 1);
          const envelope = Math.sin(Math.PI * (0.14 + distRatio * 0.72));
          const waveA = Math.sin(t * 4.3 + i * 0.58 * mirrorDir);
          const waveB = Math.sin(t * 7.1 - i * 0.92 + mirrorDir);
          const waveC = Math.cos(t * 2.4 + i * 0.35);

          const scaleY = 0.22 + amp * envelope * (0.48 + 0.34 * waveA + 0.22 * waveB);
          const floatY = amp * (waveA * 9 + waveC * 5);
          const opacity = status === 'playing' ? 0.42 + envelope * 0.45 : 0.14 + envelope * 0.14;

          el.style.transform = `translate3d(0, ${floatY.toFixed(2)}px, 0) scaleY(${Math.max(
            0.14,
            scaleY,
          ).toFixed(3)})`;
          el.style.opacity = opacity.toFixed(2);
        }
      };

      updateSide(leftBarRefs.current, 1);
      updateSide(rightBarRefs.current, -1);
      rafId = requestAnimationFrame(animateWaves);
    };

    rafId = requestAnimationFrame(animateWaves);
    return () => cancelAnimationFrame(rafId);
  }, [status]);

  // Spawn floral blossoms drifting out from the morning-glory horn during playback
  useEffect(() => {
    if (status !== 'playing') return;

    const spawnFlower = () => {
      const id = flowerIdRef.current++;
      const variant = (id % 4) as FlowerParticle['variant'];
      const particle: FlowerParticle = {
        id,
        variant,
        size: 18 + (id % 4) * 5,
        dx: -85 - Math.random() * 145,
        dy: -95 - Math.random() * 135,
        rot: (Math.random() - 0.35) * 140,
        durSec: 2.8 + Math.random() * 1.1,
        originLeftPct: 37 + Math.random() * 13,
        originTopPct: 19 + Math.random() * 11,
      };

      setFlowers((prev) => [...prev.slice(-16), particle]);

      window.setTimeout(() => {
        setFlowers((prev) => prev.filter((item) => item.id !== id));
      }, (particle.durSec + 0.2) * 1000);
    };

    spawnFlower();
    const timer = window.setInterval(spawnFlower, 460);
    return () => clearInterval(timer);
  }, [status]);

  const handleToggleVinyl = useCallback(() => {
    onFirstAudioGesture();
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.ended || status === 'ended') {
      endedNotifiedRef.current = false;
      onReplayVoice();
      audio.currentTime = 0;
      setCurrentTime(0);
      void audio.play().catch(() => setAudioLoadError(true));
      return;
    }

    if (audio.paused) {
      void audio.play().catch(() => setAudioLoadError(true));
    } else {
      audio.pause();
    }
  }, [onFirstAudioGesture, onReplayVoice, status]);

  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const nextTime = Number(e.target.value);
    if (Number.isFinite(nextTime)) {
      audio.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  }, []);

  const handleReplay = useCallback(() => {
    endedNotifiedRef.current = false;
    onReplayVoice();
    onFirstAudioGesture();
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    setCurrentTime(0);
    void audio.play().catch(() => {});
  }, [onFirstAudioGesture, onReplayVoice]);

  const handleClickOpen = useCallback(() => {
    onEnterRoom();
  }, [onEnterRoom]);

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <section
      className="fixed inset-0 z-30 overflow-hidden select-none bg-[#171c19] text-[#f6ead0]"
      aria-label="入口留声机片头"
    >
      {/* Layer 1: Warm amber/yellow lights glowing behind frosted water mist */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="mist-orb-a absolute -top-[10%] left-[12%] w-[46vw] max-w-[540px] aspect-square rounded-full blur-[54px]"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 219, 134, 0.34) 0%, rgba(247, 193, 92, 0.14) 48%, rgba(247, 193, 92, 0) 76%)',
          }}
        />
        <div
          className="mist-orb-b absolute top-[18%] right-[8%] w-[42vw] max-w-[480px] aspect-square rounded-full blur-[62px]"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 224, 152, 0.3) 0%, rgba(244, 190, 94, 0.12) 45%, rgba(244, 190, 94, 0) 74%)',
          }}
        />
        <div
          className="mist-orb-a absolute bottom-[8%] left-[32%] w-[44vw] max-w-[500px] aspect-square rounded-full blur-[68px]"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 210, 122, 0.22) 0%, rgba(235, 178, 84, 0.08) 50%, rgba(235, 178, 84, 0) 76%)',
          }}
        />
        <div
          className="mist-orb-b absolute top-[46%] left-[20%] w-[26vw] max-w-[280px] aspect-square rounded-full blur-[46px]"
          style={{
            background:
              'radial-gradient(circle, rgba(255, 232, 178, 0.24) 0%, rgba(255, 215, 135, 0) 72%)',
          }}
        />
      </div>

      {/* Layer 2: Blurred water-vapor mist overlay */}
      <div
        className="pointer-events-none absolute inset-0 backdrop-blur-[38px] bg-[#1a201d]/48"
        aria-hidden="true"
      />
      <div
        className="mist-veil pointer-events-none absolute -inset-10 opacity-75"
        style={{
          background:
            'radial-gradient(ellipse at 25% 30%, rgba(238, 243, 238, 0.11) 0%, transparent 52%), radial-gradient(ellipse at 74% 62%, rgba(252, 232, 190, 0.09) 0%, transparent 54%), linear-gradient(180deg, rgba(26, 33, 29, 0.24) 0%, rgba(21, 26, 24, 0.42) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Center Stage: Gramophone + Flanking Line Soundwaves + Horn Flowers */}
      <div className="relative z-10 flex flex-col items-center justify-center w-full h-full px-4 pb-10 sm:pb-6">
        <div className="relative flex items-center justify-center gap-3 sm:gap-7 md:gap-10">
          {/* Left Line Soundwaves */}
          <div
            className="flex items-center gap-[5px] sm:gap-[7px] h-28 sm:h-36 pointer-events-none"
            aria-hidden="true"
          >
            {LEFT_WAVE_INDICES.map((idx) => (
              <span
                key={idx}
                ref={(el) => {
                  leftBarRefs.current[idx] = el;
                }}
                className="block w-[2px] h-20 sm:h-28 rounded-full bg-gradient-to-b from-[#fef3c7]/35 via-[#fde68a]/85 to-[#fef3c7]/35 origin-center will-change-transform"
              />
            ))}
          </div>

          {/* Centered Gramophone (exact crop of 2048x2048 artwork [680..1460, 340..1770]) */}
          <div className="relative h-[min(56vh,430px)] sm:h-[min(62vh,470px)] aspect-[780/1430] shrink-0">
            <div className="relative w-full h-full overflow-visible">
              <img
                src={GRAMOPHONE_URL}
                alt="复古留声机"
                referrerPolicy="no-referrer"
                draggable={false}
                className="pointer-events-none absolute max-w-none drop-shadow-[0_24px_42px_rgba(6,9,7,0.68)]"
                style={{
                  width: '262.564%',
                  height: '143.217%',
                  left: '-87.179%',
                  top: '-23.776%',
                }}
              />

              {/* Flowers blooming out of the morning-glory horn opening */}
              <div className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
                {flowers.map((flower) => (
                  <div
                    key={flower.id}
                    className="horn-flower-particle absolute will-change-transform"
                    style={
                      {
                        left: `${flower.originLeftPct}%`,
                        top: `${flower.originTopPct}%`,
                        '--fx': `${flower.dx}px`,
                        '--fy': `${flower.dy}px`,
                        '--frot': `${flower.rot}deg`,
                        '--fdur': `${flower.durSec}s`,
                      } as React.CSSProperties
                    }
                  >
                    <FlowerGlyph variant={flower.variant} size={flower.size} />
                  </div>
                ))}
              </div>

              {/* Interactive Black Vinyl Platter Button */}
              <button
                type="button"
                onClick={handleToggleVinyl}
                aria-label={
                  status === 'playing' ? '暂停录音播放' : '点击黑胶开始播放录音'
                }
                className="group absolute left-[48.2%] top-[73.4%] -translate-x-1/2 -translate-y-1/2 w-[56%] h-[12.5%] rounded-[50%] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fde68a]"
              >
                {/* Gentle highlight ring around the black vinyl record */}
                <span
                  className={`block w-full h-full rounded-[50%] transition-all duration-500 ${
                    status === 'idle'
                      ? 'border border-[#fde68a]/75 shadow-[0_0_22px_rgba(253,230,138,0.45)] animate-pulse'
                      : status === 'playing'
                        ? 'border border-[#fde68a]/40 shadow-[0_0_26px_rgba(253,220,126,0.34)]'
                        : 'border border-transparent group-hover:border-[#fde68a]/60'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Right Line Soundwaves */}
          <div
            className="flex items-center gap-[5px] sm:gap-[7px] h-28 sm:h-36 pointer-events-none"
            aria-hidden="true"
          >
            {RIGHT_WAVE_INDICES.map((idx) => (
              <span
                key={idx}
                ref={(el) => {
                  rightBarRefs.current[idx] = el;
                }}
                className="block w-[2px] h-20 sm:h-28 rounded-full bg-gradient-to-b from-[#fef3c7]/35 via-[#fde68a]/85 to-[#fef3c7]/35 origin-center will-change-transform"
              />
            ))}
          </div>
        </div>

        {/* Prompt / Subtle Voice Progress Below Gramophone */}
        <div className="mt-5 sm:mt-6 flex flex-col items-center gap-2.5 text-center max-w-sm px-4">
          {status === 'idle' && (
            <>
              <button
                type="button"
                onClick={handleToggleVinyl}
                className="font-typewriter text-sm sm:text-[15px] tracking-wide text-[#faeccd] hover:text-[#fde68a] transition-colors cursor-pointer"
              >
                点击黑胶，开始播放录音
              </button>
            </>
          )}

          {(status === 'playing' || status === 'paused') && (
            <div className="w-60 sm:w-72 flex flex-col items-center gap-1.5">
              <input
                type="range"
                min={0}
                max={Math.max(1, duration)}
                step={0.1}
                value={Math.min(currentTime, duration)}
                onChange={handleSeek}
                aria-label="录音播放进度"
                className="w-full h-1 accent-[#f4d484] cursor-pointer opacity-85 hover:opacity-100"
                style={{
                  background: `linear-gradient(to right, rgba(244, 212, 132, 0.85) ${progressPct}%, rgba(255, 245, 224, 0.2) ${progressPct}%)`,
                }}
              />
              <div className="w-full flex items-center justify-between font-typewriter text-[11px] tabular-nums text-[#e6dac0]/80">
                <button
                  type="button"
                  onClick={handleToggleVinyl}
                  className="hover:text-[#fde68a] transition-colors cursor-pointer"
                >
                  {status === 'playing' ? 'Pause ||' : 'Play ▶'}
                </button>
                <span>
                  {formatSeconds(currentTime)} / {formatSeconds(duration)}
                </span>
              </div>
            </div>
          )}

          {audioLoadError && (
            <p className="font-typewriter text-xs text-[#f4c095]">
              录音加载稍慢，再点一次黑胶试试看 ~
            </p>
          )}
        </div>
      </div>

      {/* Bottom-Left Uploaded Sticker */}
      <img
        src={STICKER_URL}
        alt="WenXin 贴纸"
        referrerPolicy="no-referrer"
        draggable={false}
        className="pointer-events-none fixed bottom-3 left-3 sm:bottom-5 sm:left-6 z-20 w-[108px] sm:w-[154px] md:w-[184px] h-auto -rotate-2 drop-shadow-[0_14px_28px_rgba(0,0,0,0.52)]"
      />

      {/* Post-Playback Sticky Note Prompt with Open Action */}
      {status === 'ended' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-5 bg-[#101613]/42 backdrop-blur-[4px]"
          role="dialog"
          aria-modal="true"
          aria-label="进入主页面"
        >
          <div className="sticky-note-paper open-note-enter relative w-full max-w-[330px] sm:max-w-[360px] px-7 pt-9 pb-7 rounded-[3px] text-[#352b22] text-center">
            <div
              className="absolute -top-3.5 left-1/2 -translate-x-1/2 w-28 h-6 shadow-sm"
              style={{
                backgroundColor: 'rgba(139, 174, 146, 0.82)',
                transform: 'rotate(-2deg)',
                clipPath: 'polygon(3% 0%, 97% 2%, 100% 50%, 98% 98%, 2% 96%, 0% 45%)',
              }}
              aria-hidden="true"
            />

            <div className="font-typewriter text-[11px] tracking-wider text-[#7c6550]">
              ✿ To WenXin
            </div>
            <h2 className="font-moontime text-[34px] text-[#4a3728] leading-tight mt-1">
              Welcome Home
            </h2>
            <p className="font-typewriter text-[14px] leading-relaxed text-[#4f3e30] mt-2 pb-4 border-b border-[#8c7355]/20">
              <span className="block">录音听完啦，准备好许愿吹蜡烛！</span>
              <span className="block text-[12px] text-[#7b6752] mt-1">（Laptop体验更佳）</span>
            </p>

            <div className="mt-5 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={handleClickOpen}
                className="px-9 py-2.5 rounded-[3px] bg-[#2e4333] hover:bg-[#3c5742] text-[#fbf4e2] font-typewriter text-base tracking-[0.12em] shadow-md transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4a3728]"
              >
                Open
              </button>
              <button
                type="button"
                onClick={handleReplay}
                className="font-typewriter text-xs text-[#7b6752] hover:text-[#352b22] underline underline-offset-4 transition-colors cursor-pointer"
              >
                replay
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
