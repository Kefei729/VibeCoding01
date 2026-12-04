import React, { useCallback, useEffect, useRef, useState } from 'react';

interface BirthdayCakeWishSceneProps {
  prewarmedMicStreamRef?: React.RefObject<MediaStream | null>;
  prewarmedMicPromiseRef?: React.RefObject<Promise<MediaStream | null> | null>;
  prewarmedMicCtxRef?: React.RefObject<AudioContext | null>;
  onLightsDimmed?: () => void;
  onComplete: () => void;
}

type CakeStage = 'blackout' | 'forming' | 'wishing' | 'extinguished' | 'dispersing';

interface CakeParticle {
  tx: number;
  ty: number;
  sx: number;
  sy: number;
  z: number;
  size: number;
  color: string;
  alpha: number;
  phase: number;
  breathAmp: number;
  vx: number;
  vy: number;
  kind: 'cake' | 'candle' | 'berry' | 'daisy' | 'dust';
}

interface CandleAnchor {
  x: number;
  topY: number;
  z: number;
  igniteAt: number;
  swayPhase: number;
}

interface SmokeWisp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  maxLife: number;
  phase: number;
}

interface CakeSnowflake {
  x: number;
  y: number;
  speed: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  rotation: number;
  rotSpeed: number;
  radius: number;
  alpha: number;
  variant: 0 | 1;
}

function easeOutCubic(x: number): number {
  const clamped = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - clamped, 3);
}

function buildParticleCake(cx: number, cy: number, width: number, height: number): {
  particles: CakeParticle[];
  candles: CandleAnchor[];
  cakeRadius: number;
} {
  const particles: CakeParticle[] = [];
  // Larger centerpiece cake occupying generous screen area
  const R = Math.min(width * 0.34, height * 0.27, 236);
  const tilt = 0.33;
  const Ry = R * tilt;
  const H = R * 0.7;
  const topY = cy - H * 0.22;
  const botY = topY + H;

  const pushParticle = (
    tx: number,
    ty: number,
    z: number,
    size: number,
    color: string,
    alpha: number,
    kind: CakeParticle['kind'],
    breathAmp = 1,
  ) => {
    const angle = Math.atan2(ty - cy, tx - cx) + (Math.random() - 0.5) * 0.9;
    const dist = 75 + Math.random() * 230;
    const burstSpeed = 58 + Math.random() * 165;
    particles.push({
      tx,
      ty,
      sx: tx + Math.cos(angle) * dist,
      sy: ty + Math.sin(angle) * dist - 24,
      z,
      size,
      color,
      alpha,
      phase: Math.random() * Math.PI * 2,
      breathAmp,
      vx: Math.cos(angle) * burstSpeed * 0.7 + (Math.random() - 0.5) * 52,
      vy: -44 - Math.random() * 120,
      kind,
    });
  };

  // Egg-yolk custard cream palette
  const creamColors = ['#fff9e8', '#fcecc6', '#f7df9d', '#edd087', '#e3bf6e'];
  const creamHighlights = ['#fffdf6', '#fef5dc', '#fae9be'];

  // 1. Scalloped Ceramic Cake Stand Pedestal (dense tiny particles)
  for (let i = 0; i < 420; i++) {
    const a = Math.random() * Math.PI;
    const rad = R * (0.86 + Math.random() * 0.29);
    const px = cx + Math.cos(a) * rad;
    const py = botY + 10 + Math.sin(a) * rad * tilt * 0.92 + (Math.random() - 0.5) * 3.5;
    const z = -0.35 + Math.sin(a) * 0.45;
    pushParticle(
      px,
      py,
      z,
      0.7 + Math.random() * 0.65,
      i % 3 === 0 ? '#f6ecd7' : '#dfd0b4',
      0.58 + Math.random() * 0.28,
      'cake',
      0.6,
    );
  }
  for (let i = 0; i < 280; i++) {
    const hFrac = Math.random();
    const stemW = R * (0.13 + Math.pow(Math.max(0, hFrac - 0.58), 1.6) * 0.84);
    const px = cx + (Math.random() * 2 - 1) * stemW;
    const py = botY + 14 + hFrac * (R * 0.34);
    pushParticle(
      px,
      py,
      -0.2,
      0.68 + Math.random() * 0.6,
      hFrac > 0.7 ? '#e6d8be' : '#cfc0a2',
      0.48 + Math.random() * 0.3,
      'cake',
      0.55,
    );
  }

  // 2. Cake Cylinder Side Wall (ultra-dense fine particles)
  for (let i = 0; i < 3600; i++) {
    const a = -0.1 + Math.random() * (Math.PI + 0.2);
    const yFrac = Math.random();
    const py = topY + yFrac * H + Math.sin(a) * Ry;
    const px = cx + Math.cos(a) * R;
    const lightBias = Math.cos(a + 0.55);
    const cIdx =
      lightBias > 0.35
        ? Math.floor(Math.random() * 2)
        : lightBias > -0.2
          ? 1 + Math.floor(Math.random() * 3)
          : 2 + Math.floor(Math.random() * 3);
    const z = Math.sin(a) * 0.85;
    pushParticle(
      px + (Math.random() - 0.5) * 3.2,
      py + (Math.random() - 0.5) * 2.8,
      z,
      0.72 + Math.random() * 0.78,
      creamColors[Math.min(creamColors.length - 1, cIdx)],
      0.68 + Math.random() * 0.28,
      'cake',
      0.9,
    );
  }

  // 3. Cake Top Oval Surface (egg-yolk custard cream)
  for (let i = 0; i < 1550; i++) {
    const u = Math.sqrt(Math.random()) * 0.94;
    const a = Math.random() * Math.PI * 2;
    const px = cx + Math.cos(a) * R * u;
    const py = topY + Math.sin(a) * Ry * u;
    const z = 0.05 + Math.sin(a) * u * 0.35;
    pushParticle(
      px,
      py,
      z,
      0.72 + Math.random() * 0.75,
      creamHighlights[i % creamHighlights.length],
      0.72 + Math.random() * 0.24,
      'cake',
      0.95,
    );
  }

  // 4. Piped Whipped Cream Rosette Borders (Top & Bottom rims)
  const addRosetteRing = (
    ringY: number,
    count: number,
    radiusScale: number,
    swirlSize: number,
    zBase: number,
  ) => {
    for (let r = 0; r < count; r++) {
      const a = (r / count) * Math.PI * 2;
      const rx = cx + Math.cos(a) * R * radiusScale;
      const ry = ringY + Math.sin(a) * Ry * radiusScale;
      const z = zBase + Math.sin(a) * 0.92;
      const countPerSwirl = Math.sin(a) >= -0.25 ? 44 : 26;
      for (let p = 0; p < countPerSwirl; p++) {
        const spiralT = p / countPerSwirl;
        const sa = spiralT * Math.PI * 4.2 + r;
        const sr = spiralT * swirlSize;
        pushParticle(
          rx + Math.cos(sa) * sr,
          ry + Math.sin(sa) * sr * 0.72 - (1 - spiralT) * 3,
          z + 0.04,
          0.74 + Math.random() * 0.72,
          creamHighlights[p % creamHighlights.length],
          0.76 + Math.random() * 0.22,
          'cake',
          1.05,
        );
      }
    }
  };
  addRosetteRing(topY - 2, 18, 0.91, R * 0.082, 0.28);
  addRosetteRing(botY - 1, 18, 0.98, R * 0.068, 0.42);

  // 5. Fresh Strawberries (dense fine berry particles, seeds & leafy caps)
  const addStrawberry = (bx: number, by: number, bz: number, berryScale: number) => {
    const bw = R * 0.115 * berryScale;
    const bh = R * 0.13 * berryScale;
    const berryRed = ['#ef4444', '#dc2626', '#b91c1c', '#991b1b'];

    for (let i = 0; i < 105; i++) {
      const t = Math.random();
      const yOff = (t - 0.45) * bh * 1.4;
      const taper = Math.max(0.24, 1 - t * 0.65);
      const xOff = (Math.random() * 2 - 1) * bw * taper;
      const highlight = xOff < 0 && t < 0.45;
      pushParticle(
        bx + xOff,
        by + yOff,
        bz + 0.12,
        0.78 + Math.random() * 0.65,
        highlight ? '#f87171' : berryRed[i % berryRed.length],
        0.84 + Math.random() * 0.16,
        'berry',
        1.05,
      );
    }
    // Tiny golden seeds
    for (let s = 0; s < 14; s++) {
      pushParticle(
        bx + (Math.random() - 0.5) * bw * 1.1,
        by + (Math.random() - 0.3) * bh * 0.9,
        bz + 0.16,
        0.65 + Math.random() * 0.35,
        '#fde68a',
        0.92,
        'berry',
        1.0,
      );
    }
    // Green leafy calyx cap
    for (let l = 0; l < 18; l++) {
      const la = -Math.PI + (l / 17) * Math.PI;
      const dist = (0.45 + Math.random() * 0.55) * bw * 0.72;
      pushParticle(
        bx + Math.cos(la) * dist,
        by - bh * 0.52 + Math.sin(la) * 4.5,
        bz + 0.18,
        0.75 + Math.random() * 0.55,
        l % 2 === 0 ? '#65a30d' : '#4d7c0f',
        0.9,
        'berry',
        1.05,
      );
    }
  };

  addStrawberry(cx - R * 0.64, topY + Ry * 0.18 - 4, 0.58, 1.0);
  addStrawberry(cx - R * 0.04, topY + Ry * 0.62 - 3, 0.88, 1.12);
  addStrawberry(cx + R * 0.62, topY + Ry * 0.24 - 4, 0.62, 0.96);
  addStrawberry(cx - R * 0.26, topY - Ry * 0.46 - 2, 0.15, 0.85);
  addStrawberry(cx - R * 0.72, botY + Ry * 0.54 - 3, 0.98, 0.88);
  addStrawberry(cx + R * 0.44, botY + Ry * 0.82 - 3, 1.05, 0.95);
  addStrawberry(cx + R * 0.82, botY + Ry * 0.36 - 3, 0.92, 0.82);

  // 6. Little Daisies (white petals + egg-yolk yellow center + green leaves)
  const addDaisy = (dx: number, dy: number, dz: number, daisyScale: number) => {
    const petalLen = R * 0.09 * daisyScale;
    for (let l = 0; l < 10; l++) {
      const la = l < 5 ? 2.3 + l * 0.2 : -0.45 + (l - 5) * 0.22;
      pushParticle(
        dx + Math.cos(la) * petalLen * (0.95 + Math.random() * 0.35),
        dy + Math.sin(la) * petalLen * 0.85,
        dz + 0.12,
        0.75 + Math.random() * 0.45,
        '#4d7c0f',
        0.86,
        'daisy',
        1.05,
      );
    }
    for (let p = 0; p < 12; p++) {
      const pa = (p / 12) * Math.PI * 2;
      for (let step = 1; step <= 5; step++) {
        const dist = (step / 5) * petalLen;
        pushParticle(
          dx + Math.cos(pa) * dist + (Math.random() - 0.5) * 1.1,
          dy + Math.sin(pa) * dist * 0.76 + (Math.random() - 0.5) * 1.1,
          dz + 0.15,
          0.7 + Math.random() * 0.5,
          step >= 4 ? '#ffffff' : '#fefce8',
          0.92,
          'daisy',
          1.08,
        );
      }
    }
    for (let c = 0; c < 18; c++) {
      const ca = Math.random() * Math.PI * 2;
      const cr = Math.random() * petalLen * 0.36;
      pushParticle(
        dx + Math.cos(ca) * cr,
        dy + Math.sin(ca) * cr * 0.78,
        dz + 0.19,
        0.75 + Math.random() * 0.5,
        c % 2 === 0 ? '#facc15' : '#eab308',
        0.96,
        'daisy',
        1.05,
      );
    }
  };

  addDaisy(cx - R * 0.48, topY + Ry * 0.56 - 2, 0.82, 0.98);
  addDaisy(cx + R * 0.34, topY + Ry * 0.58 - 2, 0.85, 0.95);
  addDaisy(cx + R * 0.36, topY - Ry * 0.42 - 2, 0.18, 0.84);
  addDaisy(cx - R * 0.76, topY + H * 0.46 + Ry * 0.42, 0.96, 0.92);
  addDaisy(cx + R * 0.56, topY + H * 0.38 + Ry * 0.65, 1.02, 0.86);
  addDaisy(cx + R * 0.66, botY + Ry * 0.68 - 5, 1.06, 0.94);

  // 7. Exactly 4 Slender Silver Spiral Candles
  const candleSpecs = [
    { xNorm: -0.37, zFactor: -0.05, heightNorm: 0.46, igniteAt: 0.2 },
    { xNorm: -0.12, zFactor: 0.2, heightNorm: 0.42, igniteAt: 0.42 },
    { xNorm: 0.14, zFactor: -0.16, heightNorm: 0.55, igniteAt: 0.64 },
    { xNorm: 0.38, zFactor: 0.12, heightNorm: 0.44, igniteAt: 0.86 },
  ];

  const candles: CandleAnchor[] = [];
  candleSpecs.forEach((spec, cIdx) => {
    const kx = cx + spec.xNorm * R;
    const baseY = topY + spec.zFactor * Ry;
    const candleH = R * spec.heightNorm;
    const candleTopY = baseY - candleH;
    const halfW = Math.max(3.2, R * 0.024);
    const zDepth = 0.5 + spec.zFactor * 0.4;

    const stepsY = 48;
    for (let sy = 0; sy < stepsY; sy++) {
      const hFrac = sy / (stepsY - 1);
      const py = baseY - hFrac * candleH;
      for (let sx = -2; sx <= 2; sx++) {
        const px = kx + (sx / 2) * halfW * 0.85;
        const spiralBand = Math.sin(hFrac * 20 + sx * 0.55 + cIdx * 0.7);
        const col =
          spiralBand > 0.35
            ? '#ffffff'
            : spiralBand > -0.2
              ? '#e2e8f0'
              : spiralBand > -0.65
                ? '#cbd5e1'
                : '#94a3b8';
        pushParticle(
          px + (Math.random() - 0.5) * 0.7,
          py + (Math.random() - 0.5) * 0.7,
          zDepth,
          0.75 + Math.random() * 0.45,
          col,
          0.95,
          'candle',
          0.72,
        );
      }
    }

    candles.push({
      x: kx,
      topY: candleTopY,
      z: zDepth,
      igniteAt: spec.igniteAt,
      swayPhase: cIdx * 1.55,
    });
  });

  // 8. Fine ambient breathing stardust around the cake
  for (let i = 0; i < 240; i++) {
    const a = Math.random() * Math.PI * 2;
    const rx = R * (1.03 + Math.random() * 0.58);
    const ry = R * (0.66 + Math.random() * 0.48);
    pushParticle(
      cx + Math.cos(a) * rx,
      cy - R * 0.1 + Math.sin(a) * ry,
      -0.6 + Math.random() * 1.4,
      0.55 + Math.random() * 0.7,
      i % 3 === 0 ? '#fef3c7' : i % 3 === 1 ? '#e2e8f0' : '#fde68a',
      0.22 + Math.random() * 0.34,
      'dust',
      2.3,
    );
  }

  particles.sort((a, b) => a.z - b.z);
  return { particles, candles, cakeRadius: R };
}

export const BirthdayCakeWishScene: React.FC<BirthdayCakeWishSceneProps> = ({
  prewarmedMicStreamRef,
  prewarmedMicPromiseRef,
  prewarmedMicCtxRef,
  onLightsDimmed,
  onComplete,
}) => {
  const [stage, setStage] = useState<CakeStage>('blackout');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<CakeStage>('blackout');
  const stageStartRef = useRef<number>(performance.now());
  const breathLevelRef = useRef(0);
  const blowChargeRef = useRef(0);
  const manualBlowingRef = useRef(false);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const micDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const micFreqRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const noiseFloorRef = useRef(0.03);
  const ambientPeakRef = useRef(0.045);

  const onLightsDimmedRef = useRef(onLightsDimmed);
  onLightsDimmedRef.current = onLightsDimmed;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const stopMicrophone = useCallback(() => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (prewarmedMicStreamRef?.current) {
      prewarmedMicStreamRef.current.getTracks().forEach((t) => t.stop());
      prewarmedMicStreamRef.current = null;
    }
    if (micCtxRef.current) {
      void micCtxRef.current.close().catch(() => {});
      micCtxRef.current = null;
    }
    if (prewarmedMicCtxRef?.current && prewarmedMicCtxRef.current.state !== 'closed') {
      void prewarmedMicCtxRef.current.close().catch(() => {});
      prewarmedMicCtxRef.current = null;
    }
    micAnalyserRef.current = null;
    micDataRef.current = null;
    micFreqRef.current = null;
  }, [prewarmedMicCtxRef, prewarmedMicStreamRef]);

  const triggerExtinguish = useCallback(() => {
    if (stageRef.current !== 'wishing') return;
    stageRef.current = 'extinguished';
    stageStartRef.current = performance.now();
    setStage('extinguished');
    stopMicrophone();
  }, [stopMicrophone]);

  const startMicrophone = useCallback(async () => {
    if (micCtxRef.current && micCtxRef.current.state === 'suspended') {
      void micCtxRef.current.resume().catch(() => {});
    }
    if (micAnalyserRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia) return;

    try {
      let stream = prewarmedMicStreamRef?.current ?? null;
      if (!stream && prewarmedMicPromiseRef?.current) {
        stream = await prewarmedMicPromiseRef.current.catch(() => null);
      }
      if (stream) {
        const audioTracks = stream.getAudioTracks();
        const hasLiveTrack = audioTracks.some((t) => t.readyState === 'live');
        if (hasLiveTrack) {
          audioTracks.forEach((t) => {
            t.enabled = true;
          });
          if (prewarmedMicStreamRef) {
            prewarmedMicStreamRef.current = null;
          }
        } else {
          stream = null;
        }
      }

      if (!stream) {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: false,
              noiseSuppression: false,
              autoGainControl: false,
            },
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        }
      }

      if (stageRef.current === 'extinguished' || stageRef.current === 'dispersing') {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      let ctx = prewarmedMicCtxRef?.current ?? null;
      if (ctx && ctx.state !== 'closed') {
        if (prewarmedMicCtxRef) {
          prewarmedMicCtxRef.current = null;
        }
      } else {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        ctx = new AudioCtx();
      }

      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.35;
      source.connect(analyser);

      micStreamRef.current = stream;
      micCtxRef.current = ctx;
      micAnalyserRef.current = analyser;
      micDataRef.current = new Uint8Array(new ArrayBuffer(analyser.fftSize));
      micFreqRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      noiseFloorRef.current = 0.03;
      ambientPeakRef.current = 0.045;
    } catch {
      // Fallback: tapping/holding canvas also blows out candles cleanly
    }
  }, [prewarmedMicCtxRef, prewarmedMicPromiseRef, prewarmedMicStreamRef]);

  // Activate microphone immediately right as the lights go out ('blackout')
  useEffect(() => {
    void startMicrophone();
  }, [startMicrophone]);

  // Main Canvas animation loop (lights-out flicker -> particle cake -> breathing -> smoke -> scatter)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let cakeData = buildParticleCake(width * 0.5, height * 0.45, width, height);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cakeData = buildParticleCake(width * 0.5, height * 0.45, width, height);
    };
    resize();
    window.addEventListener('resize', resize);

    const startTime = performance.now();
    let lastTime = startTime;
    let rafId = 0;
    let dimmedNotified = false;
    let completedNotified = false;
    const smokeWisps: SmokeWisp[] = [];
    let smokeSpawned = false;

    // Delicate background crystal snowflakes (distinct shape without stealing focus from the cake)
    const cakeSnowflakes: CakeSnowflake[] = Array.from({ length: 44 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      speed: 20 + Math.random() * 28,
      swayAmp: 8 + Math.random() * 14,
      swayFreq: 0.45 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.55,
      radius: 3.8 + (i % 4) * 0.9 + Math.random() * 0.8,
      alpha: 0.18 + Math.random() * 0.24,
      variant: (i % 2) as 0 | 1,
    }));

    const drawCrystalSnowflake = (
      sx: number,
      sy: number,
      radius: number,
      rot: number,
      alpha: number,
      variant: 0 | 1,
    ) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = variant === 0 ? '#f8fafc' : '#e0f2fe';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(186, 230, 253, 0.28)';
      ctx.shadowBlur = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(0.72, radius * 0.115);

      for (let arm = 0; arm < 6; arm++) {
        ctx.save();
        ctx.rotate((arm * Math.PI) / 3);

        // Main crystal spoke
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -radius);
        ctx.stroke();

        // Outer V-shaped crystal fork
        const f1 = radius * 0.62;
        const f1Len = radius * 0.3;
        ctx.beginPath();
        ctx.moveTo(-f1Len * 0.72, -(f1 + f1Len * 0.68));
        ctx.lineTo(0, -f1);
        ctx.lineTo(f1Len * 0.72, -(f1 + f1Len * 0.68));
        ctx.stroke();

        // Inner smaller crystal fork for intricate silhouette
        if (variant === 0 || radius > 5.8) {
          const f2 = radius * 0.35;
          const f2Len = radius * 0.2;
          ctx.beginPath();
          ctx.moveTo(-f2Len * 0.74, -(f2 + f2Len * 0.66));
          ctx.lineTo(0, -f2);
          ctx.lineTo(f2Len * 0.74, -(f2 + f2Len * 0.66));
          ctx.stroke();
        }

        // Tiny hexagonal tip dot
        ctx.beginPath();
        ctx.arc(0, -radius, Math.max(0.55, radius * 0.08), 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      // Subtle luminous center core
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.75, radius * 0.14), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.06);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;
      const stageElapsed = (now - stageStartRef.current) / 1000;

      // Stage transitions
      if (stageRef.current === 'blackout' && stageElapsed >= 0.85) {
        if (!dimmedNotified) {
          dimmedNotified = true;
          onLightsDimmedRef.current?.();
        }
        stageRef.current = 'forming';
        stageStartRef.current = now;
        setStage('forming');
      } else if (stageRef.current === 'forming' && stageElapsed >= 1.35) {
        stageRef.current = 'wishing';
        stageStartRef.current = now;
        setStage('wishing');
      } else if (stageRef.current === 'extinguished') {
        if (!smokeSpawned) {
          smokeSpawned = true;
          cakeData.candles.forEach((c) => {
            for (let k = 0; k < 16; k++) {
              smokeWisps.push({
                x: c.x + (Math.random() - 0.5) * 4,
                y: c.topY - 6 - k * 2,
                vx: (Math.random() - 0.5) * 16,
                vy: -26 - Math.random() * 32,
                radius: 2.2 + Math.random() * 3.6,
                life: 0,
                maxLife: 1.0 + Math.random() * 0.65,
                phase: Math.random() * Math.PI * 2,
              });
            }
          });
        }
        if (stageElapsed >= 0.82) {
          stageRef.current = 'dispersing';
          stageStartRef.current = now;
          setStage('dispersing');
        }
      } else if (stageRef.current === 'dispersing' && stageElapsed >= 1.55 && !completedNotified) {
        completedNotified = true;
        onCompleteRef.current();
      }

      // Calibrate laptop fan + BGM noise floor during blackout/forming/first 0.45s, then detect real breath spikes
      let liveBreath = manualBlowingRef.current ? 0.92 : 0;
      const inCalibration =
        stageRef.current === 'blackout' ||
        stageRef.current === 'forming' ||
        (stageRef.current === 'wishing' && stageElapsed < 0.45);

      if (
        (inCalibration || stageRef.current === 'wishing') &&
        micAnalyserRef.current &&
        micDataRef.current
      ) {
        micAnalyserRef.current.getByteTimeDomainData(micDataRef.current);
        const buf = micDataRef.current;
        let sumSq = 0;
        for (let i = 0; i < buf.length; i++) {
          const v = (buf[i] - 128) / 128;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / buf.length);

        let subBassWind = 0;
        if (micFreqRef.current) {
          micAnalyserRef.current.getByteFrequencyData(micFreqRef.current);
          const fBuf = micFreqRef.current;
          const bins = Math.min(7, fBuf.length);
          let fSum = 0;
          for (let b = 1; b < bins; b++) {
            fSum += fBuf[b];
          }
          subBassWind = fSum / ((bins - 1) * 255);
        }

        const signal = rms * 0.85 + subBassWind * 0.14;

        if (inCalibration) {
          noiseFloorRef.current = noiseFloorRef.current * 0.86 + signal * 0.14;
          if (signal > ambientPeakRef.current) {
            ambientPeakRef.current = ambientPeakRef.current * 0.65 + signal * 0.35;
          }
          blowChargeRef.current = 0;
        } else {
          const blowThreshold = Math.max(
            0.062,
            noiseFloorRef.current * 1.95,
            ambientPeakRef.current * 1.38,
          );
          if (signal < blowThreshold * 0.92) {
            noiseFloorRef.current = noiseFloorRef.current * 0.96 + signal * 0.04;
            ambientPeakRef.current = ambientPeakRef.current * 0.992 + signal * 0.008;
          }
          const micStrength = Math.max(0, Math.min(1, (signal - blowThreshold) / 0.075));
          liveBreath = Math.max(liveBreath, micStrength);
        }
      }

      breathLevelRef.current += (liveBreath - breathLevelRef.current) * 0.28;
      if (stageRef.current === 'wishing' && stageElapsed >= 0.45) {
        if (breathLevelRef.current > 0.22) {
          blowChargeRef.current = Math.min(
            1,
            blowChargeRef.current + dt * (0.9 + breathLevelRef.current * 1.4),
          );
          if (blowChargeRef.current >= 1) {
            triggerExtinguish();
          }
        } else {
          blowChargeRef.current = Math.max(0, blowChargeRef.current - dt * 0.9);
        }
      }

      // Compute hazy dark veil opacity (sudden blackout flicker -> dim hazy darkness -> mist clears on disperse)
      let veilAlpha = 0.87;
      if (stageRef.current === 'blackout') {
        const p = Math.min(1, stageElapsed / 0.85);
        if (p < 0.26) veilAlpha = 0.16;
        else if (p < 0.38) veilAlpha = 0.88;
        else if (p < 0.5) veilAlpha = 0.44;
        else veilAlpha = 0.44 + easeOutCubic((p - 0.5) / 0.5) * 0.43;
      } else if (stageRef.current === 'dispersing') {
        const dp = Math.min(1, stageElapsed / 1.45);
        veilAlpha = 0.87 * (1 - easeOutCubic(dp));
      }

      ctx.clearRect(0, 0, width, height);

      if (veilAlpha > 0.004) {
        ctx.fillStyle = `rgba(11, 13, 17, ${veilAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);

        const mistGlow = ctx.createRadialGradient(
          width * 0.5,
          height * 0.46,
          12,
          width * 0.5,
          height * 0.46,
          Math.max(width, height) * 0.62,
        );
        mistGlow.addColorStop(0, `rgba(68, 63, 56, ${(veilAlpha * 0.28).toFixed(3)})`);
        mistGlow.addColorStop(0.55, `rgba(34, 38, 46, ${(veilAlpha * 0.22).toFixed(3)})`);
        mistGlow.addColorStop(1, 'rgba(8, 10, 14, 0)');
        ctx.fillStyle = mistGlow;
        ctx.fillRect(0, 0, width, height);
      }

      if (stageRef.current === 'blackout') {
        rafId = requestAnimationFrame(tick);
        return;
      }

      // 1. Background falling crystal snowflakes behind the misty particle cake
      const snowSceneVisibility =
        stageRef.current === 'forming'
          ? easeOutCubic(stageElapsed / 0.9)
          : stageRef.current === 'dispersing'
            ? Math.max(0, 1 - easeOutCubic(Math.min(1, stageElapsed / 1.35)))
            : 1;

      if (snowSceneVisibility > 0.01) {
        for (let i = 0; i < cakeSnowflakes.length; i++) {
          const sf = cakeSnowflakes[i];
          sf.y += sf.speed * dt;
          sf.rotation += sf.rotSpeed * dt;
          if (sf.y > height + sf.radius + 14) {
            sf.y = -(sf.radius + 14);
            sf.x = Math.random() * width;
          }
          const drawX = sf.x + Math.sin(elapsed * sf.swayFreq + sf.phase) * sf.swayAmp;
          const edgeFade =
            sf.y > height * 0.85
              ? Math.max(0, 1 - (sf.y - height * 0.85) / (height * 0.15))
              : 1;
          drawCrystalSnowflake(
            drawX,
            sf.y,
            sf.radius,
            sf.rotation,
            sf.alpha * edgeFade * snowSceneVisibility,
            sf.variant,
          );
        }
      }

      // Cake formation / breathing / dispersion factor
      const formP = stageRef.current === 'forming' ? easeOutCubic(stageElapsed / 1.2) : 1;
      const disperseP =
        stageRef.current === 'dispersing' ? Math.min(1, stageElapsed / 1.45) : 0;
      const disperseEase = disperseP * disperseP;
      const breathGlobal = Math.sin(elapsed * 1.85);
      const cakeCx = width * 0.5;
      const cakeCy = height * 0.45;

      // Subtle warm candlelight ambient glow behind cake top while lit
      if (stageRef.current === 'forming' || stageRef.current === 'wishing') {
        const candleGlowAlpha =
          stageRef.current === 'forming' ? Math.max(0, (stageElapsed - 0.5) / 0.85) : 1;
        const glowRadius = cakeData.cakeRadius * (1.75 + breathGlobal * 0.06);
        const topCandleCenterY = cakeCy - cakeData.cakeRadius * 0.72;
        const ambientCandleGlow = ctx.createRadialGradient(
          cakeCx,
          topCandleCenterY,
          8,
          cakeCx,
          topCandleCenterY,
          glowRadius,
        );
        ambientCandleGlow.addColorStop(
          0,
          `rgba(255, 224, 145, ${(0.24 * candleGlowAlpha).toFixed(3)})`,
        );
        ambientCandleGlow.addColorStop(
          0.5,
          `rgba(249, 185, 88, ${(0.09 * candleGlowAlpha).toFixed(3)})`,
        );
        ambientCandleGlow.addColorStop(1, 'rgba(249, 185, 88, 0)');
        ctx.fillStyle = ambientCandleGlow;
        ctx.beginPath();
        ctx.arc(cakeCx, topCandleCenterY, glowRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Render ultra-dense fine breathing particles cleanly via fillRect for smooth 60fps
      const list = cakeData.particles;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const baseX = p.sx + (p.tx - p.sx) * formP;
        const baseY = p.sy + (p.ty - p.sy) * formP;

        const localBreath = Math.sin(elapsed * 1.9 + p.phase) * 0.5 + breathGlobal * 0.5;
        const breathScale = 1 + localBreath * 0.02 * p.breathAmp;

        let px = cakeCx + (baseX - cakeCx) * breathScale;
        let py =
          cakeCy +
          (baseY - cakeCy) * breathScale +
          Math.cos(elapsed * 1.4 + p.phase) * 0.8 * p.breathAmp;

        let pAlpha = p.alpha * (0.86 + 0.14 * Math.sin(elapsed * 2.6 + p.phase)) * formP;
        if (disperseP > 0) {
          px += p.vx * disperseEase * 2.2;
          py += p.vy * disperseEase * 2.1;
          pAlpha *= Math.max(0, 1 - disperseP * 1.08);
        }
        if (pAlpha <= 0.01) continue;

        const r = p.size * (0.94 + 0.08 * localBreath) * (1 - disperseP * 0.35);
        ctx.globalAlpha = pAlpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(px - r, py - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;

      // Draw the 4 silver candle wicks + dancing flames (while lit)
      const windTilt = breathLevelRef.current * 11.5;
      const windShrink = 1 - Math.min(0.68, blowChargeRef.current * 0.65);

      cakeData.candles.forEach((c) => {
        const breatheOffY = Math.sin(elapsed * 1.85) * 2.4;
        const cx = c.x;
        const wickBaseY = c.topY + breatheOffY;

        if (disperseP < 0.7) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - disperseP * 1.4) * formP;
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx, wickBaseY);
          ctx.lineTo(cx, wickBaseY - 5.5);
          ctx.stroke();
          ctx.restore();
        }

        if (stageRef.current === 'forming' || stageRef.current === 'wishing') {
          const igniteAlpha =
            stageRef.current === 'forming'
              ? easeOutCubic((stageElapsed - c.igniteAt * 0.9) / 0.32)
              : 1;
          if (igniteAlpha > 0.01) {
            const flickerX =
              Math.sin(elapsed * 11.5 + c.swayPhase) * (1.0 + breathLevelRef.current * 3.0) +
              windTilt;
            const flickerH = (1 + Math.sin(elapsed * 14 + c.swayPhase) * 0.1) * windShrink;
            const flameBaseY = wickBaseY - 5.5;
            const flameTipY = flameBaseY - 17 * flickerH;

            ctx.save();
            ctx.globalAlpha = igniteAlpha;

            const fGlow = ctx.createRadialGradient(
              cx + flickerX * 0.4,
              flameBaseY - 7,
              1,
              cx + flickerX * 0.4,
              flameBaseY - 7,
              26 * flickerH,
            );
            fGlow.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
            fGlow.addColorStop(0.45, 'rgba(251, 146, 60, 0.28)');
            fGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
            ctx.fillStyle = fGlow;
            ctx.beginPath();
            ctx.arc(cx + flickerX * 0.4, flameBaseY - 7, 26 * flickerH, 0, Math.PI * 2);
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(cx, flameBaseY);
            ctx.quadraticCurveTo(
              cx - 5.2,
              flameBaseY - 7.5 * flickerH,
              cx + flickerX,
              flameTipY,
            );
            ctx.quadraticCurveTo(cx + 5.2, flameBaseY - 7.5 * flickerH, cx, flameBaseY);
            ctx.fillStyle = '#fb923c';
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(cx, flameBaseY - 1);
            ctx.quadraticCurveTo(
              cx - 3.0,
              flameBaseY - 5.8 * flickerH,
              cx + flickerX * 0.72,
              flameBaseY - 12.8 * flickerH,
            );
            ctx.quadraticCurveTo(cx + 3.0, flameBaseY - 5.8 * flickerH, cx, flameBaseY - 1);
            ctx.fillStyle = '#fef08a';
            ctx.fill();

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(cx + flickerX * 0.25, flameBaseY - 3.8 * flickerH, 1.6, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
          }
        }
      });

      // Render rising silver smoke wisps after extinguishing
      for (let i = smokeWisps.length - 1; i >= 0; i--) {
        const sw = smokeWisps[i];
        sw.life += dt;
        if (sw.life >= sw.maxLife) {
          smokeWisps.splice(i, 1);
          continue;
        }
        sw.x += (sw.vx + Math.sin(elapsed * 4.5 + sw.phase) * 12) * dt;
        sw.y += sw.vy * dt;
        const p = sw.life / sw.maxLife;
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.44;
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius * (1 + p * 1.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [triggerExtinguish]);

  useEffect(() => {
    return () => {
      stopMicrophone();
    };
  }, [stopMicrophone]);

  return (
    <div
      className={`fixed inset-0 z-30 select-none transition-[backdrop-filter] duration-700 ${
        stage === 'dispersing' ? 'backdrop-blur-0 pointer-events-none' : 'backdrop-blur-[10px]'
      }`}
      onPointerDown={() => {
        if (stageRef.current === 'wishing') {
          manualBlowingRef.current = true;
          void startMicrophone();
        }
      }}
      onPointerUp={() => {
        manualBlowingRef.current = false;
      }}
      onPointerLeave={() => {
        manualBlowingRef.current = false;
      }}
      onPointerCancel={() => {
        manualBlowingRef.current = false;
      }}
      role="dialog"
      aria-modal="true"
      aria-label="make a wish"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />

      {stage === 'wishing' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[4.5%] sm:bottom-[5.5%] z-40 flex justify-center px-6 text-center">
          <h2
            className="font-moontime text-4xl sm:text-5xl text-[#fdf3d1] tracking-wide"
            style={{ textShadow: '0 0 22px rgba(253, 224, 138, 0.36)' }}
          >
            make a wish
          </h2>
        </div>
      )}
    </div>
  );
};
