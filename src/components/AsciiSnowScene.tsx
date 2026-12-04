import React, { useEffect, useRef } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

interface AsciiSnowSceneProps {
  active: boolean;
  gestureActive?: boolean;
  onReturnToRoom: () => void;
}

interface Snowflake {
  x: number;
  y: number;
  speed: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  char: string;
  size: number;
  alpha: number;
}

interface TreeNode {
  rowNorm: number;
  angle: number;
  radius: number;
  kind: 'foliage' | 'redBall' | 'bow' | 'light' | 'trunk' | 'deer';
  char: string;
  lightIndex: number;
}

interface FloorRingNode {
  angle: number;
  radiusNorm: number;
  char: string;
}

interface DenseGiftBox {
  angle: number;
  radiusNorm: number;
  widthChars: number;
  heightRows: number;
  bodyColor: string;
  darkColor: string;
  ribbonColor: string;
}

interface Point2D {
  x: number;
  y: number;
}

interface SleighSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  char: string;
  color: string;
}

interface CircleTrail {
  id: string;
  label: string;
  points: { x: number; y: number; t: number }[];
  lastSeenAt: number;
  lastCastAt: number;
}

interface FrostSnowman {
  phase: 'casting' | 'whirlwind' | 'snowman';
  originX: number;
  originY: number;
  x: number;
  y: number;
  facingRight: boolean;
  scale: number;
  age: number;
  streamMotes: {
    tOffset: number;
    spread: number;
    phase: number;
    speed: number;
    char: string;
    size: number;
  }[];
  whirlMotes: {
    heightNorm: number;
    angle: number;
    angularSpeed: number;
    radialJitter: number;
    char: string;
    size: number;
  }[];
  burstSparks: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    char: string;
  }[];
}

const SNOW_CHARS = ['·', '*', '✦', '°'];
const GOLD_LIGHT_COLORS = ['#fef08a', '#fde047', '#facc15', '#fbbf24', '#fef9c3'];

const REINDEER_PATTERN = [
  '        \\ /     ',
  '         Y_     ',
  '        (o )    ',
  '     ___/ /     ',
  '   /     /      ',
  '  / /\\  \\       ',
  ' / /  \\  \\      ',
];

const DENSE_GIFTS: DenseGiftBox[] = [
  { angle: 0.75, radiusNorm: 0.42, widthChars: 7, heightRows: 5, bodyColor: '#ef4444', darkColor: '#991b1b', ribbonColor: '#fef08a' },
  { angle: 2.15, radiusNorm: 0.46, widthChars: 6, heightRows: 4, bodyColor: '#f472b6', darkColor: '#9d174d', ribbonColor: '#fde047' },
  { angle: 3.45, radiusNorm: 0.44, widthChars: 7, heightRows: 4, bodyColor: '#22c55e', darkColor: '#166534', ribbonColor: '#fca5a5' },
  { angle: 4.85, radiusNorm: 0.5, widthChars: 5, heightRows: 4, bodyColor: '#eab308', darkColor: '#854d0e', ribbonColor: '#fef9c3' },
  { angle: 5.75, radiusNorm: 0.36, widthChars: 5, heightRows: 3, bodyColor: '#60a5fa', darkColor: '#1e40af', ribbonColor: '#f8fafc' },
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Check if a MediaPipe hand has open fingers regardless of hand orientation */
function isOpenHand(lm: { x: number; y: number }[]): boolean {
  if (!lm || lm.length < 21) return false;
  const wrist = lm[0];
  const pairs: [number, number][] = [
    [8, 6],
    [12, 10],
    [16, 14],
    [20, 18],
  ];
  let extended = 0;
  for (const [tipIdx, pipIdx] of pairs) {
    const tipDist = Math.hypot(lm[tipIdx].x - wrist.x, lm[tipIdx].y - wrist.y);
    const pipDist = Math.hypot(lm[pipIdx].x - wrist.x, lm[pipIdx].y - wrist.y);
    if (tipDist > pipDist * 1.1) {
      extended++;
    }
  }
  return extended >= 3;
}

/** Check if a MediaPipe hand is pointing primarily with the index finger (single-hand circling) */
function isIndexPointing(lm: { x: number; y: number }[]): boolean {
  if (!lm || lm.length < 21) return false;
  const wrist = lm[0];
  const indexTip = Math.hypot(lm[8].x - wrist.x, lm[8].y - wrist.y);
  const indexPip = Math.hypot(lm[6].x - wrist.x, lm[6].y - wrist.y);
  if (indexTip <= indexPip * 1.12) return false;

  const otherPairs: [number, number][] = [
    [12, 10],
    [16, 14],
    [20, 18],
  ];
  let curledCount = 0;
  for (const [tipIdx, pipIdx] of otherPairs) {
    const tipDist = Math.hypot(lm[tipIdx].x - wrist.x, lm[tipIdx].y - wrist.y);
    const pipDist = Math.hypot(lm[pipIdx].x - wrist.x, lm[pipIdx].y - wrist.y);
    if (tipDist < pipDist * 1.12 || tipDist < indexTip * 0.86) {
      curledCount++;
    }
  }
  return curledCount >= 2;
}

function buildDenseTreeNodes(): TreeNode[] {
  const nodes: TreeNode[] = [];
  const foliageChars = ['#', '*', '+', '=', ':', '.', '^', '~'];

  // Longer, fuller trunk reaching down to the floor ring
  for (let r = 0; r < 18; r++) {
    const rowNorm = -0.2 + (r / 18) * 0.21;
    for (let a = 0; a < 14; a++) {
      nodes.push({
        rowNorm,
        angle: (a / 14) * Math.PI * 2,
        radius: 0.095,
        kind: 'trunk',
        char: a % 2 === 0 ? '#' : '|',
        lightIndex: 0,
      });
    }
  }

  // Tall, ultra-dense 82-row multi-tiered pine tree
  const rows = 82;
  // Exactly 1 burgundy bow per tier (5 tiers across 82 rows)
  const bowTierRows = [7, 23, 39, 55, 70];
  const bowTargetAngles = bowTierRows.map((_, idx) => (idx * 1.45 + 0.75) % (Math.PI * 2));

  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1);
    const tierPhase = (t * 5.2) % 1;
    const tierScallop = (1 - tierPhase) * 0.16 * (1 - t * 0.55);
    const outerR = Math.max(0.04, (1 - t * 0.93) * 0.94 + tierScallop);
    const ringCount = Math.max(7, Math.round(10 + outerR * 54));

    const bowTierIdx = bowTierRows.indexOf(r);
    let bowColIdx = -1;
    if (bowTierIdx !== -1) {
      let bestDiff = Infinity;
      const targetA = bowTargetAngles[bowTierIdx];
      for (let c = 0; c < ringCount; c++) {
        const rawA = ((c / ringCount) * Math.PI * 2 + r * 0.21) % (Math.PI * 2);
        const diff = Math.abs(Math.atan2(Math.sin(rawA - targetA), Math.cos(rawA - targetA)));
        if (diff < bestDiff) {
          bestDiff = diff;
          bowColIdx = c;
        }
      }
    }

    for (let c = 0; c < ringCount; c++) {
      const angle = (c / ringCount) * Math.PI * 2 + r * 0.21;
      let kind: TreeNode['kind'] = 'foliage';
      let char = foliageChars[(r * 7 + c * 5) % foliageChars.length];

      // Subtle leaping reindeer silhouette on front mid-section
      if (t >= 0.32 && t <= 0.52) {
        const deerRow = Math.floor(((0.52 - t) / 0.2) * REINDEER_PATTERN.length);
        const normAngle = ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        if (normAngle > 1.05 && normAngle < 2.05 && deerRow >= 0 && deerRow < REINDEER_PATTERN.length) {
          const line = REINDEER_PATTERN[deerRow];
          const colIdx = Math.floor(((normAngle - 1.05) / 1.0) * line.length);
          if (line[colIdx] && line[colIdx] !== ' ') {
            kind = 'deer';
            char = line[colIdx];
          }
        }
      }

      if (c === bowColIdx && kind === 'foliage') {
        kind = 'bow';
        char = '>●<';
      } else if (kind === 'foliage') {
        const spiralA = (angle + t * Math.PI * 13) % (Math.PI * 2);
        const spiralB = (angle - t * Math.PI * 10 + Math.PI) % (Math.PI * 2);
        const diffA = Math.abs(((spiralA + Math.PI * 2) % (Math.PI * 2)) - Math.PI);
        const diffB = Math.abs(((spiralB + Math.PI * 2) % (Math.PI * 2)) - Math.PI);

        if ((diffA < 0.29 || diffB < 0.25) && r > 2 && r < rows - 2) {
          kind = 'light';
          char = (r + c) % 2 === 0 ? '*' : '✦';
        } else if (
          bowTierIdx === -1 &&
          (r * 17 + c * 13) % 79 === 0 &&
          r > 5 &&
          r < rows - 6
        ) {
          kind = 'redBall';
          char = '●';
        }
      }

      nodes.push({
        rowNorm: t,
        angle,
        radius: outerR,
        kind,
        char,
        lightIndex: r * 3 + c,
      });
    }
  }

  return nodes;
}

function buildFloorRingNodes(): FloorRingNode[] {
  const ringNodes: FloorRingNode[] = [];
  const chars = ['*', '+', '.', '~', ':'];
  const ringRadii = [0.62, 0.78, 0.94, 1.12, 1.28, 1.44];
  ringRadii.forEach((rad, rIdx) => {
    const count = Math.round(34 + rIdx * 16);
    for (let i = 0; i < count; i++) {
      ringNodes.push({
        angle: (i / count) * Math.PI * 2 + rIdx * 0.2,
        radiusNorm: rad,
        char: chars[(i + rIdx) % chars.length],
      });
    }
  });
  return ringNodes;
}

const PIP_HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
];

export const AsciiSnowScene: React.FC<AsciiSnowSceneProps> = ({
  active,
  gestureActive,
  onReturnToRoom,
}) => {
  const isGestureEnabled = gestureActive ?? active;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const pipCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Live 2-open-hand path endpoints in screen pixels (updated by MediaPipe or pointer fallback)
  const handPathRef = useRef<{
    left: Point2D | null;
    right: Point2D | null;
    lastDetectedAt: number;
  }>({
    left: null,
    right: null,
    lastDetectedAt: 0,
  });

  // Pointer drag fallback path when user drags on Scene 2 canvas without 2 hands in view
  const pointerPathRef = useRef<{
    dragging: boolean;
    start: Point2D | null;
    end: Point2D | null;
  }>({
    dragging: false,
    start: null,
    end: null,
  });

  // Multi-hand / pointer circling trails & unlimited Frozen-inspired ice-magic snowmen
  const circleTrailsRef = useRef<Map<string, CircleTrail>>(new Map());
  const nextTrailIdRef = useRef(1);
  const frostSnowmenRef = useRef<FrostSnowman[]>([]);

  const recordCirclePoint = (
    trail: CircleTrail,
    px: number,
    py: number,
    now: number,
    w: number,
    h: number,
  ): boolean => {
    const pts = trail.points;
    const lastPt = pts[pts.length - 1];
    if (!lastPt || Math.hypot(px - lastPt.x, py - lastPt.y) >= 4) {
      pts.push({ x: px, y: py, t: now });
    }
    trail.lastSeenAt = now;
    while (pts.length > 0 && now - pts[0].t > 1900) {
      pts.shift();
    }

    if (pts.length >= 10 && now - trail.lastCastAt >= 750) {
      let cx = 0;
      let cy = 0;
      for (const pt of pts) {
        cx += pt.x;
        cy += pt.y;
      }
      cx /= pts.length;
      cy /= pts.length;

      let avgR = 0;
      for (const pt of pts) {
        avgR += Math.hypot(pt.x - cx, pt.y - cy);
      }
      avgR /= pts.length;

      if (avgR >= 18 && avgR <= 340) {
        let totalAngle = 0;
        for (let k = 1; k < pts.length; k++) {
          const a1 = Math.atan2(pts[k - 1].y - cy, pts[k - 1].x - cx);
          const a2 = Math.atan2(pts[k].y - cy, pts[k].x - cx);
          let dA = a2 - a1;
          if (dA > Math.PI) dA -= Math.PI * 2;
          if (dA < -Math.PI) dA += Math.PI * 2;
          totalAngle += dA;
        }

        if (Math.abs(totalAngle) >= Math.PI * 1.25) {
          const originX = Math.max(70, Math.min(w - 70, cx));
          const originY = Math.max(85, Math.min(h * 0.68, cy));

          const tHeight = Math.min(h * 0.48, 415);
          const fCenterY = h * 0.62 + tHeight * 0.2 + 10;
          const groundY = Math.min(h - 48, fCenterY + 34);

          let targetX = Math.max(84, Math.min(w - 84, originX));
          const trunkCenter = w * 0.5;
          if (Math.abs(targetX - trunkCenter) < 68) {
            targetX = originX >= trunkCenter ? trunkCenter + 96 : trunkCenter - 96;
          }

          // Gently separate if another snowman is already right on this exact spot
          const existing = frostSnowmenRef.current;
          for (let attempt = 0; attempt < 6; attempt++) {
            const crowded = existing.some((sm) => Math.abs(sm.x - targetX) < 38);
            if (!crowded) break;
            const stepDir = attempt % 2 === 0 ? 1 : -1;
            const offset = (Math.floor(attempt / 2) + 1) * 44 * stepDir;
            const candidate = Math.max(72, Math.min(w - 72, targetX + offset));
            if (Math.abs(candidate - trunkCenter) >= 64) {
              targetX = candidate;
            }
          }

          const existingCount = existing.length;
          const targetY = groundY + ((existingCount % 3) - 1) * 6;
          const snowmanScale = 0.92 + ((existingCount * 7) % 5) * 0.04;
          const facingRight = targetX <= trunkCenter;

          const frostChars = ['❄', '*', '✦', '·', '~', '°'];
          frostSnowmenRef.current.push({
            phase: 'casting',
            originX,
            originY,
            x: targetX,
            y: targetY,
            facingRight,
            scale: snowmanScale,
            age: 0,
            streamMotes: Array.from({ length: 56 }, (_, idx) => ({
              tOffset: (idx / 56) * 0.85,
              spread: (Math.random() - 0.5) * 26,
              phase: Math.random() * Math.PI * 2,
              speed: 4.5 + Math.random() * 4.5,
              char: frostChars[idx % frostChars.length],
              size: 6.5 + (idx % 3) * 1.5,
            })),
            whirlMotes: Array.from({ length: 68 }, (_, idx) => ({
              heightNorm: idx / 68,
              angle: (idx / 68) * Math.PI * 8 + Math.random() * 0.4,
              angularSpeed: (totalAngle >= 0 ? 1 : -1) * (6.2 + Math.random() * 3.5),
              radialJitter: 0.75 + Math.random() * 0.55,
              char: frostChars[idx % frostChars.length],
              size: 6.5 + (idx % 3) * 1.6,
            })),
            burstSparks: [],
          });
          trail.points = [];
          trail.lastCastAt = now;
          return true;
        }
      }
    }
    return false;
  };

  // Auto-enable 2-hand MediaPipe gesture detection upon entering Scene 2 (zero Chinese text)
  useEffect(() => {
    if (!isGestureEnabled) {
      handPathRef.current = { left: null, right: null, lastDetectedAt: 0 };
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let handLandmarker: HandLandmarker | null = null;
    let rafId = 0;

    let smoothLeft: Point2D | null = null;
    let smoothRight: Point2D | null = null;

    const initGesture = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) return;
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const vid = videoRef.current;
        if (vid) {
          vid.srcObject = stream;
          await vid.play();
        }

        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm',
        );
        if (cancelled) return;

        const createLandmarker = async (delegate: 'GPU' | 'CPU') =>
          HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath:
                'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
              delegate,
            },
            runningMode: 'VIDEO',
            numHands: 2,
          });

        try {
          handLandmarker = await createLandmarker('GPU');
        } catch {
          handLandmarker = await createLandmarker('CPU');
        }
        if (cancelled) {
          handLandmarker.close();
          return;
        }

        const loop = () => {
          if (cancelled) return;
          const now = performance.now();
          const videoEl = videoRef.current;

          if (videoEl && videoEl.readyState >= 2 && handLandmarker) {
            const results = handLandmarker.detectForVideo(videoEl, now);
            const hands = results.landmarks ?? [];

            // Draw live hand capture points & open-hand connecting line inside top-left PiP window
            const pipCanvas = pipCanvasRef.current;
            if (pipCanvas) {
              const pctx = pipCanvas.getContext('2d');
              if (pctx) {
                pctx.clearRect(0, 0, pipCanvas.width, pipCanvas.height);

                const bothOpenNow =
                  hands.length >= 2 && isOpenHand(hands[0]) && isOpenHand(hands[1]);

                if (bothOpenNow) {
                  const p1x = (1 - hands[0][9].x) * pipCanvas.width;
                  const p1y = hands[0][9].y * pipCanvas.height;
                  const p2x = (1 - hands[1][9].x) * pipCanvas.width;
                  const p2y = hands[1][9].y * pipCanvas.height;

                  pctx.save();
                  pctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
                  pctx.lineWidth = 1.6;
                  pctx.setLineDash([4, 4]);
                  pctx.beginPath();
                  pctx.moveTo(p1x, p1y);
                  pctx.lineTo(p2x, p2y);
                  pctx.stroke();
                  pctx.restore();
                }

                hands.forEach((hand) => {
                  if (hand.length < 21) return;
                  pctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
                  pctx.lineWidth = 1.1;
                  pctx.beginPath();
                  for (const [a, b] of PIP_HAND_CONNECTIONS) {
                    pctx.moveTo((1 - hand[a].x) * pipCanvas.width, hand[a].y * pipCanvas.height);
                    pctx.lineTo((1 - hand[b].x) * pipCanvas.width, hand[b].y * pipCanvas.height);
                  }
                  pctx.stroke();

                  const open = isOpenHand(hand);
                  const pointing = !bothOpenNow && isIndexPointing(hand);
                  for (let i = 0; i < hand.length; i++) {
                    const px = (1 - hand[i].x) * pipCanvas.width;
                    const py = hand[i].y * pipCanvas.height;
                    const isPalmOrTip = i === 9 || i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
                    pctx.beginPath();
                    pctx.arc(
                      px,
                      py,
                      (i === 9 && open) || (i === 8 && pointing) ? 4.2 : isPalmOrTip ? 2.6 : 1.6,
                      0,
                      Math.PI * 2,
                    );
                    pctx.fillStyle =
                      i === 8 && pointing
                        ? '#7dd3fc'
                        : i === 9 && open
                          ? '#fde047'
                          : isPalmOrTip
                            ? '#ffffff'
                            : 'rgba(226, 232, 240, 0.8)';
                    pctx.fill();
                  }
                });
              }
            }

            if (hands.length >= 2 && isOpenHand(hands[0]) && isOpenHand(hands[1])) {
              for (const [key, trail] of circleTrailsRef.current.entries()) {
                if (key !== 'pointer') {
                  trail.points = [];
                }
              }
              const w = window.innerWidth;
              const h = window.innerHeight;
              const pA: Point2D = {
                x: (1 - hands[0][9].x) * w,
                y: hands[0][9].y * h,
              };
              const pB: Point2D = {
                x: (1 - hands[1][9].x) * w,
                y: hands[1][9].y * h,
              };

              const rawLeft = pA.x <= pB.x ? pA : pB;
              const rawRight = pA.x <= pB.x ? pB : pA;

              if (!smoothLeft || !smoothRight) {
                smoothLeft = { ...rawLeft };
                smoothRight = { ...rawRight };
              } else {
                const alpha = 0.28;
                smoothLeft.x += (rawLeft.x - smoothLeft.x) * alpha;
                smoothLeft.y += (rawLeft.y - smoothLeft.y) * alpha;
                smoothRight.x += (rawRight.x - smoothRight.x) * alpha;
                smoothRight.y += (rawRight.y - smoothRight.y) * alpha;
              }

              handPathRef.current = {
                left: { ...smoothLeft },
                right: { ...smoothRight },
                lastDetectedAt: now,
              };
            } else {
              if (now - handPathRef.current.lastDetectedAt > 420) {
                smoothLeft = null;
                smoothRight = null;
                handPathRef.current.left = null;
                handPathRef.current.right = null;
              }

              // Track index-finger circling independently for EVERY pointing hand (left, right, or both)
              const w = window.innerWidth;
              const h = window.innerHeight;
              const trails = circleTrailsRef.current;
              const matchedIds = new Set<string>();

              hands.forEach((hand, hIdx) => {
                if (!isIndexPointing(hand)) return;
                const ix = (1 - hand[8].x) * w;
                const iy = hand[8].y * h;
                const label = results.handednesses?.[hIdx]?.[0]?.categoryName ?? `H${hIdx}`;

                let bestTrail: CircleTrail | null = null;
                let bestDist = 185;
                for (const trail of trails.values()) {
                  if (trail.id === 'pointer' || matchedIds.has(trail.id)) continue;
                  if (now - trail.lastSeenAt > 700) continue;
                  const lastPt = trail.points[trail.points.length - 1];
                  if (!lastPt) {
                    if (trail.label === label && !bestTrail) {
                      bestTrail = trail;
                    }
                    continue;
                  }
                  const d = Math.hypot(ix - lastPt.x, iy - lastPt.y);
                  if (d < bestDist) {
                    bestDist = d;
                    bestTrail = trail;
                  }
                }

                if (!bestTrail) {
                  const id = `hand-${nextTrailIdRef.current++}`;
                  bestTrail = {
                    id,
                    label,
                    points: [],
                    lastSeenAt: now,
                    lastCastAt: 0,
                  };
                  trails.set(id, bestTrail);
                } else {
                  bestTrail.label = label;
                }

                matchedIds.add(bestTrail.id);
                recordCirclePoint(bestTrail, ix, iy, now, w, h);
              });

              // Age out unmatched hand trails cleanly
              for (const [id, trail] of trails.entries()) {
                if (id === 'pointer' || matchedIds.has(id)) continue;
                while (trail.points.length > 0 && now - trail.points[0].t > 650) {
                  trail.points.shift();
                }
                if (trail.points.length === 0 && now - trail.lastSeenAt > 1200) {
                  trails.delete(id);
                }
              }
            }
          }

          rafId = requestAnimationFrame(loop);
        };

        rafId = requestAnimationFrame(loop);
      } catch {
        // Silent fallback if camera unavailable or denied; pointer-drag path remains available
      }
    };

    void initGesture();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (handLandmarker) handLandmarker.close();
      if (stream) stream.getTracks().forEach((t) => t.stop());
    };
  }, [isGestureEnabled]);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Pointer/Touch drag: straight drag draws sky sleigh path, circular drag casts Frost Snowman
    const onPointerDown = (e: PointerEvent) => {
      const now = performance.now();
      const existingPointer = circleTrailsRef.current.get('pointer');
      circleTrailsRef.current.set('pointer', {
        id: 'pointer',
        label: 'pointer',
        points: [{ x: e.clientX, y: e.clientY, t: now }],
        lastSeenAt: now,
        lastCastAt: existingPointer?.lastCastAt ?? 0,
      });
      pointerPathRef.current = {
        dragging: true,
        start: { x: e.clientX, y: e.clientY },
        end: { x: e.clientX, y: e.clientY },
      };
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!pointerPathRef.current.dragging) return;
      pointerPathRef.current.end = { x: e.clientX, y: e.clientY };
      const pointerTrail = circleTrailsRef.current.get('pointer');
      if (
        pointerTrail &&
        recordCirclePoint(pointerTrail, e.clientX, e.clientY, performance.now(), width, height)
      ) {
        pointerPathRef.current.dragging = false;
      }
    };
    const onPointerUp = () => {
      pointerPathRef.current.dragging = false;
    };
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    // Small crisp background-only falling ASCII snowflakes (no blur/glow)
    const flakeCount = 135;
    const flakes: Snowflake[] = Array.from({ length: flakeCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      speed: 26 + Math.random() * 40,
      swayAmp: 7 + Math.random() * 15,
      swayFreq: 0.5 + Math.random() * 1.0,
      phase: Math.random() * Math.PI * 2,
      char: SNOW_CHARS[i % SNOW_CHARS.length],
      size: 5.5 + (i % 3) * 1.1,
      alpha: 0.34 + Math.random() * 0.5,
    }));

    const treeNodes = buildDenseTreeNodes();
    const floorRingNodes = buildFloorRingNodes();

    const orbitingWishes = [
      { text: 'Happy Birthday', color: '#ebdebc', angleOffset: 0, yNorm: 0.42 },
      { text: 'Alles Gute zum Geburtstag', color: '#ebdebc', angleOffset: (Math.PI * 2) / 3, yNorm: 0.55 },
      { text: 'Merry Christmas', color: '#ebdebc', angleOffset: (Math.PI * 4) / 3, yNorm: 0.68 },
    ];

    const startTime = performance.now();
    let lastTime = startTime;
    let rafId = 0;
    const spiralTrail: { x: number; y: number; alpha: number }[] = [];
    const sleighSparks: SleighSpark[] = [];
    let flightT = 0;

    /** Compact, slender faceted golden Bethlehem star inspired by vintage illustration */
    const drawBethlehemStar = (cx: number, cy: number, elapsed: number, scale = 1) => {
      const pulse = 1 + Math.sin(elapsed * 2.8) * 0.05;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      // Tight warm golden aura (never oversized)
      const halo = ctx.createRadialGradient(0, 0, 1, 0, 0, 26 * pulse);
      halo.addColorStop(0, 'rgba(255, 250, 214, 0.92)');
      halo.addColorStop(0.45, 'rgba(250, 204, 21, 0.34)');
      halo.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, 26 * pulse, 0, Math.PI * 2);
      ctx.fill();

      // 8 slender faceted rays: top spike, 4 diagonal rays, 2 horizontal rays, slightly longer bottom stem
      const rayTips: { angle: number; len: number }[] = [
        { angle: -Math.PI / 2, len: 14.5 },     // top
        { angle: -Math.PI / 4, len: 9.8 },      // upper-right
        { angle: 0, len: 12.2 },                // right
        { angle: Math.PI / 4, len: 9.4 },       // lower-right
        { angle: Math.PI / 2, len: 18.2 },      // bottom stem
        { angle: (3 * Math.PI) / 4, len: 9.4 }, // lower-left
        { angle: Math.PI, len: 12.2 },          // left
        { angle: -(3 * Math.PI) / 4, len: 9.8 },// upper-left
      ];
      const valleyR = 3.1 * pulse;

      ctx.save();
      ctx.shadowColor = 'rgba(250, 204, 21, 0.72)';
      ctx.shadowBlur = 10;

      // Draw each ray as two beveled triangular facets (light gold half + burnished antique gold half)
      for (let i = 0; i < rayTips.length; i++) {
        const curr = rayTips[i];
        const prev = rayTips[(i - 1 + rayTips.length) % rayTips.length];
        const next = rayTips[(i + 1) % rayTips.length];

        const tipX = Math.cos(curr.angle) * curr.len * pulse;
        const tipY = Math.sin(curr.angle) * curr.len * pulse;

        const leftAngle = (curr.angle + prev.angle) * 0.5;
        let leftDelta = curr.angle - prev.angle;
        if (leftDelta < 0) leftDelta += Math.PI * 2;
        const vLeftAngle = curr.angle - leftDelta * 0.5;
        let rightDelta = next.angle - curr.angle;
        if (rightDelta < 0) rightDelta += Math.PI * 2;
        const vRightAngle = curr.angle + rightDelta * 0.5;
        void leftAngle;

        const lx = Math.cos(vLeftAngle) * valleyR;
        const ly = Math.sin(vLeftAngle) * valleyR;
        const rx = Math.cos(vRightAngle) * valleyR;
        const ry = Math.sin(vRightAngle) * valleyR;

        // Lit facet
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(lx, ly);
        ctx.lineTo(tipX, tipY);
        ctx.closePath();
        ctx.fillStyle = '#f6d167';
        ctx.fill();

        // Shaded gold facet
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(rx, ry);
        ctx.closePath();
        ctx.fillStyle = '#c8871c';
        ctx.fill();

        // Crisp subtle antique-gold edge
        ctx.strokeStyle = 'rgba(146, 94, 15, 0.78)';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(rx, ry);
        ctx.stroke();

        // Highlight ridge line down the spine of the ray
        ctx.strokeStyle = 'rgba(255, 251, 224, 0.72)';
        ctx.lineWidth = 0.55;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(tipX * 0.88, tipY * 0.88);
        ctx.stroke();
      }

      // Bright pale-cream starburst glint right at the center
      ctx.fillStyle = '#fffef2';
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = -Math.PI / 2 + (k * Math.PI) / 4;
        const r = k % 2 === 0 ? 4.4 : 1.3;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.restore();
      ctx.restore();
    };

    /**
     * Draw ASCII Santa sitting in the sleigh pulled by galloping reindeer,
     * with animated leg motion highlighted by two slightly brighter snowflakes.
     * Local origin (0,0) is centered on the sleigh-reindeer rig facing LEFT (-x).
     */
    const drawAsciiSantaSleigh = (
      cx: number,
      cy: number,
      angleRad: number,
      facingRight: boolean,
      elapsed: number,
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      if (facingRight) {
        ctx.scale(-1, 1);
      }
      ctx.rotate(angleRad);

      const gallopPhase = elapsed * 3.8;
      const strideA = Math.sin(gallopPhase);
      const strideB = Math.cos(gallopPhase);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // --- 1. Reins connecting Santa's hands to reindeer team (moonlight silver silhouette) ---
      ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      for (let rx = -34; rx <= 26; rx += 7) {
        const sag = Math.sin(((rx + 34) / 60) * Math.PI) * 3.5;
        ctx.fillText('~', rx, -2 + sag);
      }

      // --- 2. Two staggered galloping ASCII Reindeer silhouettes (almost pure white, tiny touch of color) ---
      const reindeerSpecs = [
        { ox: -54, oy: -4, bodyColor: '#e2e8f0', highlightColor: '#f8fafc', phaseOffset: 0 },
        { ox: -34, oy: 2, bodyColor: '#cbd5e1', highlightColor: '#e2e8f0', phaseOffset: 1.05 },
      ];

      reindeerSpecs.forEach((deer, idx) => {
        const p = gallopPhase + deer.phaseOffset;
        const frontLift = Math.sin(p);
        const backLift = Math.sin(p + Math.PI * 0.82);

        ctx.save();
        ctx.translate(deer.ox, deer.oy);

        // Antlers (near-white silhouette)
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
        ctx.fillText('\\Y/', -7, -21);

        // Head & snout facing left
        ctx.fillStyle = deer.highlightColor;
        ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
        ctx.fillText('<o)', -11, -13);

        // Subtle rosy nose touch on lead reindeer
        if (idx === 0) {
          ctx.fillStyle = '#fca5a5';
          ctx.shadowColor = '#fda4af';
          ctx.shadowBlur = 5;
          ctx.fillText('●', -21, -13);
          ctx.shadowBlur = 0;
        }

        // Neck & torso silhouette
        ctx.fillStyle = deer.bodyColor;
        ctx.fillText('//', -6, -7);
        ctx.fillStyle = deer.highlightColor;
        ctx.fillText('=##===', 2, -2);
        ctx.fillStyle = deer.bodyColor;
        ctx.fillText('~', 22, -4);

        // Animated front & rear legs
        const fSpreadX = frontLift * 8.5;
        const fLiftY = Math.max(0, frontLift) * 4.5;
        const bSpreadX = backLift * 8.5;
        const bLiftY = Math.max(0, -backLift) * 4.5;

        ctx.fillStyle = deer.highlightColor;
        ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
        // Front legs
        ctx.fillText(frontLift > 0.2 ? '/' : '|', -10 - fSpreadX * 0.45, 5 - fLiftY * 0.35);
        ctx.fillText(frontLift > 0 ? '/' : '\\', -14 - fSpreadX, 11 - fLiftY);
        // Hind legs
        ctx.fillText(backLift > 0 ? '\\' : '|', 12 + bSpreadX * 0.45, 5 - bLiftY * 0.35);
        ctx.fillText(backLift > 0 ? '\\' : '/', 16 + bSpreadX, 11 - bLiftY);

        // Highlight the lead reindeer's leg motion with TWO slightly brighter snowflakes!
        if (idx === 0) {
          const frontHoofX = -15 - fSpreadX;
          const frontHoofY = 14 - fLiftY;
          const rearHoofX = 18 + bSpreadX;
          const rearHoofY = 14 - bLiftY;

          ctx.save();
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = '#f0f9ff';
          ctx.shadowBlur = 14;
          ctx.globalAlpha = 1;
          ctx.font = 'bold 13px "JetBrains Mono", monospace';
          ctx.fillText('❄', frontHoofX, frontHoofY);
          ctx.fillText('❄', rearHoofX, rearHoofY);
          ctx.restore();
        }

        ctx.restore();
      });

      void strideA;
      void strideB;

      // --- 3. Santa sitting inside the trailing sleigh silhouette (almost white + subtle color) ---
      ctx.save();
      ctx.translate(42, 0);

      // Santa silhouette: mostly snow-white with faint rosy-red hat/coat hint
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.fillText('*', -2, -25); // hat pom
      ctx.fillStyle = '#fecdd3';
      ctx.fillText('/^\\', 2, -20); // subtle pale rose hat
      ctx.fillStyle = '#f8fafc';
      ctx.fillText('(o)', 2, -14); // Santa face silhouette
      ctx.fillStyle = '#ffffff';
      ctx.fillText('{~}', 0, -9); // Fluffy beard
      ctx.fillStyle = '#fda4af';
      ctx.fillText('###', 3, -3); // subtle muted red coat
      // Waving arm silhouette + faint champagne star
      ctx.fillStyle = '#f8fafc';
      ctx.fillText('\\', -9, -10);
      ctx.fillStyle = '#fef08a';
      ctx.fillText('✦', -14, -15);

      // Sleigh body silhouette (soft white with faint shadow)
      ctx.fillStyle = '#f1f5f9';
      ctx.shadowColor = 'rgba(248, 250, 252, 0.35)';
      ctx.shadowBlur = 5;
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.fillText('\\______/|', 4, 3);
      ctx.fillText(' \\######|', 5, 10);
      ctx.shadowBlur = 0;

      // Subtle pale-gold / white sleigh runners
      ctx.fillStyle = '#fef9c3';
      ctx.shadowColor = 'rgba(254, 240, 138, 0.4)';
      ctx.shadowBlur = 6;
      ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
      ctx.fillText('`~=======~/', 4, 17);

      ctx.restore();
      ctx.restore();
    };

    /** Three solid white-filled snowballs snowman with detailed facial features, scarf, buttons & twig arms */
    const drawAsciiSnowman = (
      cx: number,
      cy: number,
      facingRight: boolean,
      elapsed: number,
      alpha = 1,
      scale = 1,
    ) => {
      const bobY = Math.abs(Math.sin(elapsed * 3.1)) * 2.2;
      const waddle = Math.sin(elapsed * 3.1) * 0.035;
      const armWave = Math.sin(elapsed * 2.8) * 0.16;
      const scarfSway = Math.sin(elapsed * 3.6) * 2.2;
      const dir = facingRight ? 1 : -1;

      ctx.save();
      ctx.translate(cx, cy - bobY);
      ctx.scale(scale, scale);
      ctx.rotate(waddle);
      ctx.globalAlpha = alpha;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const drawWhiteSnowball = (bx: number, by: number, rx: number, ry: number) => {
        ctx.save();
        ctx.shadowColor = 'rgba(186, 230, 253, 0.55)';
        ctx.shadowBlur = 12;

        const grad = ctx.createRadialGradient(
          bx - rx * 0.28,
          by - ry * 0.32,
          rx * 0.12,
          bx + rx * 0.08,
          by + ry * 0.1,
          Math.max(rx, ry) * 1.08,
        );
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.68, '#f8fafc');
        grad.addColorStop(0.92, '#e2effa');
        grad.addColorStop(1, '#cbe3f7');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(186, 222, 247, 0.72)';
        ctx.stroke();
        ctx.restore();
      };

      // --- 1. Three white-filled spheres (bottom -> middle -> head) ---
      drawWhiteSnowball(0, 3, 19.5, 16); // Bottom snowball
      drawWhiteSnowball(0, -15.5, 14.5, 12.2); // Middle snowball

      // Twig arms emerging from both sides of the middle snowball
      const drawTwigArm = (side: -1 | 1) => {
        ctx.save();
        ctx.translate(side * 13.5, -16);
        ctx.rotate(side * (-0.28 + armWave));
        ctx.strokeStyle = '#9a6b44';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(side * 14, -7.5);
        // Forked little twig fingers
        ctx.moveTo(side * 9.5, -5.2);
        ctx.lineTo(side * 13, -11.5);
        ctx.moveTo(side * 11.5, -6.2);
        ctx.lineTo(side * 17, -4.8);
        ctx.stroke();
        ctx.restore();
      };
      drawTwigArm(-1);
      drawTwigArm(1);

      // 3 dark coal buttons down the middle white snowball
      ctx.fillStyle = '#1e293b';
      [-17, -12, -7].forEach((btnY) => {
        ctx.beginPath();
        ctx.arc(dir * 1.2, btnY, 1.45, 0, Math.PI * 2);
        ctx.fill();
      });

      // Top snowball (head)
      drawWhiteSnowball(0, -33.5, 11.2, 10.2);

      // --- 2. Cozy Crimson & Cream Knit Scarf around the neck ---
      ctx.save();
      // Fluttering scarf tail draping over the upper chest
      ctx.beginPath();
      ctx.moveTo(-4 * dir, -23.5);
      ctx.quadraticCurveTo(-8.5 * dir + scarfSway * 0.4, -15.5, -6.5 * dir + scarfSway, -7.5);
      ctx.lineTo(-1.2 * dir + scarfSway, -8.3);
      ctx.quadraticCurveTo(-2.5 * dir + scarfSway * 0.3, -16, 0.8 * dir, -23.5);
      ctx.closePath();
      ctx.fillStyle = '#be123c';
      ctx.fill();

      // Cream stripe & fringe on hanging scarf tail
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-5.8 * dir + scarfSway * 0.82, -10.4);
      ctx.lineTo(-1.9 * dir + scarfSway * 0.82, -11);
      ctx.stroke();

      ctx.strokeStyle = '#fda4af';
      ctx.lineWidth = 0.9;
      [-5.8, -4.0, -2.2].forEach((fx) => {
        ctx.beginPath();
        ctx.moveTo(fx * dir + scarfSway, -7.8);
        ctx.lineTo(fx * dir + scarfSway * 1.1, -5.3);
        ctx.stroke();
      });

      // Snug scarf collar wrapping neck
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.ellipse(0, -24.5, 11.4, 3.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9f1239';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Subtle cream knit dots along scarf collar
      ctx.fillStyle = '#fef3c7';
      for (let sx = -7; sx <= 7; sx += 3.5) {
        ctx.beginPath();
        ctx.arc(sx, -24.5, 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // --- 3. Detailed Snowman Facial Features ---
      const faceShift = dir * 1.4;

      // Rosy winter cheeks
      ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
      ctx.beginPath();
      ctx.ellipse(faceShift - 5.4, -32.2, 2.1, 1.3, 0, 0, Math.PI * 2);
      ctx.ellipse(faceShift + 5.4, -32.2, 2.1, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Shiny coal eyes with tiny white highlight glint
      [-3.6, 3.6].forEach((ex) => {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(faceShift + ex, -35.8, 1.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(faceShift + ex - 0.45, -36.3, 0.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Happy coal-pebble smile arc
      ctx.fillStyle = '#1e293b';
      const smileOffsets: [number, number][] = [
        [-3.6, -30.5],
        [-1.9, -29.4],
        [0, -29.0],
        [1.9, -29.4],
        [3.6, -30.5],
      ];
      smileOffsets.forEach(([mx, my]) => {
        ctx.beginPath();
        ctx.arc(faceShift + mx, my, 0.75, 0, Math.PI * 2);
        ctx.fill();
      });

      // Carrot nose (orange tapered cone pointing slightly forward)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(faceShift, -34.2);
      ctx.lineTo(faceShift + dir * 7.8, -32.8);
      ctx.lineTo(faceShift, -31.8);
      ctx.closePath();
      ctx.fillStyle = '#fb923c';
      ctx.fill();
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 0.6;
      ctx.stroke();
      ctx.restore();

      // --- 4. Cozy Top Hat with Crimson Ribbon Band ---
      ctx.save();
      ctx.translate(0, -42.5);
      ctx.rotate(-0.05 * dir);
      // Hat crown
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(-6.8, -11, 13.6, 11, [2.5, 2.5, 0, 0]);
      ctx.fill();
      // Hat crimson ribbon band
      ctx.fillStyle = '#be123c';
      ctx.fillRect(-6.8, -3.2, 13.6, 2.5);
      // Hat brim
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 10.8, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
      ctx.lineWidth = 0.75;
      ctx.stroke();
      ctx.restore();

      // Tiny orbiting winter ice sparkles around snowman
      ctx.shadowColor = 'rgba(125, 211, 252, 0.7)';
      ctx.shadowBlur = 5;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.86)';
      ctx.font = '8px "JetBrains Mono", monospace';
      const cA = elapsed * 2.1;
      ctx.fillText('❄', Math.cos(cA) * 30, Math.sin(cA) * 18 - 14);
      ctx.fillText('·', Math.cos(cA + Math.PI) * 28, Math.sin(cA + Math.PI) * 16 - 4);

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      const elapsed = (now - startTime) / 1000;

      ctx.fillStyle = '#06070a';
      ctx.fillRect(0, 0, width, height);

      const treeCenterX = width * 0.5;
      const treeBaseY = height * 0.62;
      const treeHeight = Math.min(height * 0.48, 415);
      const treeHalfWidth = Math.min(width * 0.16, 152);
      const floorCenterY = treeBaseY + treeHeight * 0.2 + 10;

      const descentDur = 1.85;
      const pauseDur = 0.4;
      const growStart = descentDur + pauseDur;
      const growDur = 4.2;
      const growProgress = elapsed < growStart ? 0 : Math.min(1, (elapsed - growStart) / growDur);

      const isInsideTreeSilhouette = (px: number, py: number): boolean => {
        if (growProgress <= 0.02) return false;
        const visibleTopY = treeBaseY - treeHeight * growProgress - 14;
        // Star at top once grown
        if (growProgress >= 0.98 && Math.hypot(px - treeCenterX, py - (treeBaseY - treeHeight - 18)) < 28) {
          return true;
        }
        // Foliage cone envelope
        if (py >= visibleTopY && py <= treeBaseY + 18) {
          const tClamped = Math.max(0, Math.min(1, (treeBaseY - py) / treeHeight));
          const halfSpan = ((1 - tClamped * 0.93) * 1.08 + 0.07) * treeHalfWidth + 10;
          if (Math.abs(px - treeCenterX) < halfSpan) return true;
        }
        // Trunk envelope below canopy
        if (py > treeBaseY + 10 && py <= floorCenterY + 6) {
          if (Math.abs(px - treeCenterX) < treeHalfWidth * 0.2 + 8) return true;
        }
        return false;
      };

      const bgGlow = ctx.createRadialGradient(
        treeCenterX,
        treeBaseY - treeHeight * 0.42,
        14,
        treeCenterX,
        treeBaseY - treeHeight * 0.42,
        treeHeight * 0.95,
      );
      bgGlow.addColorStop(0, 'rgba(34, 58, 38, 0.24)');
      bgGlow.addColorStop(0.55, 'rgba(18, 22, 30, 0.12)');
      bgGlow.addColorStop(1, 'rgba(6, 7, 10, 0)');
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, width, height);

      // 1. Small crisp pure-white falling snowflakes strictly in background (never over the tree)
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speed * dt;
        if (f.y > height + 16) {
          f.y = -14;
          f.x = Math.random() * width;
        }
        const drawX = f.x + Math.sin(elapsed * f.swayFreq + f.phase) * f.swayAmp;
        if (isInsideTreeSilhouette(drawX, f.y)) continue;
        const bottomFade = f.y > height * 0.85 ? Math.max(0, 1 - (f.y - height * 0.85) / (height * 0.15)) : 1;

        ctx.globalAlpha = f.alpha * bottomFade;
        ctx.font = `${f.size}px "JetBrains Mono", "Courier New", monospace`;
        ctx.fillText(f.char, drawX, f.y);
      }
      ctx.globalAlpha = 1;

      // 2. Two-Open-Hand Connected ASCII Flight Path + Silhouette Santa & Reindeer Sleigh (BEHIND the Christmas tree)
      const hp = handPathRef.current;
      const pp = pointerPathRef.current;
      let pathStart: Point2D | null = null;
      let pathEnd: Point2D | null = null;

      if (hp.left && hp.right) {
        pathStart = hp.right;
        pathEnd = hp.left;
      } else if (pp.dragging && pp.start && pp.end && Math.hypot(pp.end.x - pp.start.x, pp.end.y - pp.start.y) > 40) {
        pathStart = pp.start;
        pathEnd = pp.end;
      }

      if (pathStart && pathEnd) {
        const span = Math.hypot(pathEnd.x - pathStart.x, pathEnd.y - pathStart.y);
        if (span > 35) {
          const ctrlX = (pathStart.x + pathEnd.x) * 0.5;
          const ctrlY = (pathStart.y + pathEnd.y) * 0.5 - Math.min(130, span * 0.24);

          // Subtle glowing ASCII anchor stars at both open-hand endpoints
          [pathStart, pathEnd].forEach((pt, idx) => {
            ctx.save();
            ctx.fillStyle = '#f8fafc';
            ctx.shadowColor = '#fef08a';
            ctx.shadowBlur = 10;
            ctx.globalAlpha = 0.78;
            ctx.font = 'bold 13px "JetBrains Mono", monospace';
            ctx.fillText('✦', pt.x, pt.y);
            ctx.font = '8px "JetBrains Mono", monospace';
            for (let k = 0; k < 6; k++) {
              const ringA = (k / 6) * Math.PI * 2 + elapsed * (idx === 0 ? 1.1 : -1.1);
              ctx.globalAlpha = 0.42;
              ctx.fillText('·', pt.x + Math.cos(ringA) * 14, pt.y + Math.sin(ringA) * 14);
            }
            ctx.restore();
          });

          // Dotted ASCII path connecting the two open hands behind the tree
          const steps = Math.max(12, Math.floor(span / 24));
          const pathChars = ['·', '⋆', '·', '*'];
          for (let s = 1; s < steps; s++) {
            const u = s / steps;
            const omt = 1 - u;
            const px = omt * omt * pathStart.x + 2 * omt * u * ctrlX + u * u * pathEnd.x;
            const py = omt * omt * pathStart.y + 2 * omt * u * ctrlY + u * u * pathEnd.y;
            const pulse = 0.24 + 0.3 * (0.5 + 0.5 * Math.sin(elapsed * 4.5 - s * 0.6));
            ctx.save();
            ctx.globalAlpha = pulse;
            ctx.fillStyle = s % 4 === 0 ? '#fef9c3' : '#e2e8f0';
            ctx.font = '9px "JetBrains Mono", monospace';
            ctx.fillText(pathChars[s % pathChars.length], px, py);
            ctx.restore();
          }

          // Advance Santa & Reindeer sleigh smoothly along the connected path
          flightT = (flightT + dt * 0.14) % 1;
          const omt = 1 - flightT;
          const sx = omt * omt * pathStart.x + 2 * omt * flightT * ctrlX + flightT * flightT * pathEnd.x;
          const sy = omt * omt * pathStart.y + 2 * omt * flightT * ctrlY + flightT * flightT * pathEnd.y;

          const tx = 2 * omt * (ctrlX - pathStart.x) + 2 * flightT * (pathEnd.x - ctrlX);
          const ty = 2 * omt * (ctrlY - pathStart.y) + 2 * flightT * (pathEnd.y - ctrlY);
          const facingRight = tx > 0;
          const tiltAngle = Math.atan2(ty, Math.abs(tx) + 0.001) * 0.65;

          if (Math.random() < 0.4) {
            const backDir = facingRight ? -1 : 1;
            sleighSparks.push({
              x: sx + backDir * 44 + (Math.random() - 0.5) * 14,
              y: sy + (Math.random() - 0.5) * 16,
              vx: backDir * (12 + Math.random() * 16),
              vy: 6 + Math.random() * 14,
              life: 0,
              maxLife: 0.8 + Math.random() * 0.45,
              char: Math.random() > 0.45 ? '✦' : '·',
              color: Math.random() > 0.25 ? '#f8fafc' : '#fef08a',
            });
          }

          drawAsciiSantaSleigh(sx, sy, tiltAngle, facingRight, elapsed);
        }
      }

      // Render & update sleigh wake sparkles behind the Christmas tree
      for (let i = sleighSparks.length - 1; i >= 0; i--) {
        const sp = sleighSparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sleighSparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        const alpha = 1 - sp.life / sp.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha * 0.78;
        ctx.fillStyle = sp.color;
        ctx.font = '9px "JetBrains Mono", monospace';
        ctx.fillText(sp.char, sp.x, sp.y);
        ctx.restore();
      }

      if (elapsed < descentDur) {
        const p = elapsed / descentDur;
        const eased = 1 - Math.pow(1 - p, 2.2);
        const sy = eased * treeBaseY;
        const sx = treeCenterX + Math.sin(p * Math.PI * 2.5) * 12 * (1 - p);

        ctx.save();
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 18px "JetBrains Mono", monospace';
        ctx.fillText('❄', sx, sy);
        ctx.restore();
      } else if (elapsed < growStart) {
        ctx.save();
        ctx.shadowColor = '#fde68a';
        ctx.shadowBlur = 20;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px "JetBrains Mono", monospace';
        ctx.fillText('❄', treeCenterX, treeBaseY);
        ctx.restore();
      } else {
        const rotAngle = elapsed * 0.52;

        // Golden concentric ASCII floor rings anchored around the foot of the longer trunk
        const floorAlpha = smoothstep(0, 1.4, elapsed - growStart);
        ctx.font = '9px "JetBrains Mono", monospace';
        for (let i = 0; i < floorRingNodes.length; i++) {
          const fn = floorRingNodes[i];
          const a = fn.angle + rotAngle * 0.55;
          const fx = treeCenterX + Math.cos(a) * fn.radiusNorm * treeHalfWidth * 1.18;
          const fy = floorCenterY + Math.sin(a) * fn.radiusNorm * 52;
          const depth = (Math.sin(a) + 1) * 0.5;
          ctx.globalAlpha = floorAlpha * (0.25 + depth * 0.58);
          ctx.fillStyle = depth > 0.55 ? '#fde047' : '#ca8a04';
          ctx.fillText(fn.char, fx, fy);
        }
        ctx.globalAlpha = 1;

        type DrawItem = { z: number; draw: () => void };
        const renderQueue: DrawItem[] = [];

        const growWindow = 0.14;
        for (let i = 0; i < treeNodes.length; i++) {
          const node = treeNodes[i];
          const nodeStart = node.rowNorm * (1 - growWindow);
          const bloom = smoothstep(nodeStart, nodeStart + growWindow, growProgress);
          if (bloom <= 0.005) continue;

          const a = node.angle + rotAngle;
          const rScaled = node.radius * (0.65 + 0.35 * bloom);
          const x3d = Math.cos(a) * rScaled * treeHalfWidth;
          const z3d = Math.sin(a) * rScaled;
          const y2d = treeBaseY - node.rowNorm * treeHeight + (1 - bloom) * 6;

          const drawX = treeCenterX + x3d * (1 + z3d * 0.06);
          const drawY = y2d + z3d * 18;

          renderQueue.push({
            z: z3d,
            draw: () => {
              const depthRatio = (z3d + 1) * 0.5;
              const litSide = Math.max(0, -Math.cos(a) * 0.35 + depthRatio * 0.75);
              ctx.globalAlpha = bloom * (0.4 + depthRatio * 0.6);

              if (node.kind === 'trunk') {
                ctx.fillStyle = depthRatio > 0.5 ? '#9a6b44' : '#5e3c22';
                ctx.font = 'bold 9px "JetBrains Mono", monospace';
                ctx.fillText(node.char, drawX, drawY);
              } else if (node.kind === 'deer') {
                ctx.save();
                ctx.fillStyle = '#fef3c7';
                ctx.shadowColor = '#fde68a';
                ctx.shadowBlur = 5;
                ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
                ctx.fillText(node.char, drawX, drawY);
                ctx.restore();
              } else if (node.kind === 'bow') {
                ctx.save();
                ctx.fillStyle = depthRatio > 0.45 ? '#9f1239' : '#4c0519';
                if (depthRatio > 0.48) {
                  ctx.shadowColor = 'rgba(190, 18, 60, 0.6)';
                  ctx.shadowBlur = 6;
                }
                ctx.font = 'bold 11.5px "JetBrains Mono", monospace';
                ctx.fillText('>●<', drawX, drawY);
                ctx.font = 'bold 8.5px "JetBrains Mono", monospace';
                ctx.fillText('/ \\', drawX, drawY + 6);
                ctx.restore();
              } else if (node.kind === 'redBall') {
                ctx.save();
                ctx.fillStyle = depthRatio > 0.45 ? '#ef4444' : '#991b1b';
                if (depthRatio > 0.5) {
                  ctx.shadowColor = '#ef4444';
                  ctx.shadowBlur = 6;
                }
                ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
                ctx.fillText(node.char, drawX, drawY);
                ctx.restore();
              } else if (node.kind === 'light') {
                const cIdx = (node.lightIndex + Math.floor(elapsed * 3.0)) % GOLD_LIGHT_COLORS.length;
                const twinkle = 0.62 + 0.38 * Math.sin(elapsed * 5.2 + node.lightIndex);
                ctx.save();
                ctx.globalAlpha = bloom * twinkle;
                ctx.fillStyle = GOLD_LIGHT_COLORS[cIdx];
                ctx.shadowColor = '#fde047';
                ctx.shadowBlur = 7;
                ctx.font = 'bold 10.5px "JetBrains Mono", monospace';
                ctx.fillText(node.char, drawX, drawY);
                ctx.restore();
              } else {
                ctx.fillStyle =
                  litSide > 0.65
                    ? '#86efac'
                    : litSide > 0.42
                      ? '#4ade80'
                      : litSide > 0.22
                        ? '#16a34a'
                        : '#14532d';
                ctx.font = '9px "JetBrains Mono", monospace';
                ctx.fillText(node.char, drawX, drawY);
              }
            },
          });
        }

        // Dense colorful ASCII Gift Boxes around base
        const giftsStart = growStart + growDur - 0.2;
        if (elapsed > giftsStart) {
          const giftElapsed = elapsed - giftsStart;
          DENSE_GIFTS.forEach((gift, gIdx) => {
            const spawnAt = gIdx * 0.26;
            if (giftElapsed < spawnAt) return;
            const popP = Math.min(1, (giftElapsed - spawnAt) / 0.45);
            const scale = popP < 0.7 ? (popP / 0.7) * 1.08 : 1.08 - ((popP - 0.7) / 0.3) * 0.08;

            const ga = gift.angle + rotAngle * 0.55;
            const gx = treeCenterX + Math.cos(ga) * gift.radiusNorm * treeHalfWidth * 1.18;
            const gy = floorCenterY - 4 + Math.sin(ga) * gift.radiusNorm * 50;
            const gz = Math.sin(ga) * 0.65;

            renderQueue.push({
              z: gz,
              draw: () => {
                ctx.save();
                ctx.translate(gx, gy);
                ctx.scale(scale, scale);
                ctx.globalAlpha = Math.min(1, popP * 1.3);
                ctx.font = 'bold 10px "JetBrains Mono", monospace';

                const halfW = Math.floor(gift.widthChars / 2);
                const midW = Math.floor(gift.widthChars / 2);
                const midH = Math.floor(gift.heightRows / 2);

                ctx.fillStyle = gift.ribbonColor;
                ctx.fillText('(\\/)', 0, -gift.heightRows * 9 - 2);

                for (let row = 0; row < gift.heightRows; row++) {
                  for (let col = 0; col < gift.widthChars; col++) {
                    const cx = (col - halfW) * 7.5;
                    const cy = (row - gift.heightRows + 1) * 9;
                    const isRibbon = col === midW || row === midH;
                    ctx.fillStyle = isRibbon
                      ? gift.ribbonColor
                      : col >= gift.widthChars - 2
                        ? gift.darkColor
                        : gift.bodyColor;
                    ctx.fillText(isRibbon ? '+' : '#', cx, cy);
                  }
                }
                ctx.restore();
              },
            });
          });
        }

        // Forward-reading 3D orbiting multilingual wishes synchronized with tree in Scene 1's cursive font
        const wishesStart = growStart + 1.0;
        if (elapsed > wishesStart) {
          const wishElapsed = elapsed - wishesStart;
          const orbitSpeed = 0.52;
          const wishFontFamily = '"Moontime", "MoonTime", "Alex Brush", "Sacramento", cursive';

          orbitingWishes.forEach((wish, wIdx) => {
            const fadeIn = Math.min(1, Math.max(0, (wishElapsed - wIdx * 0.8) / 1.0));
            if (fadeIn <= 0) return;

            const baseY = treeBaseY - wish.yNorm * treeHeight;
            const orbitRadiusX = treeHalfWidth * 1.52;
            const centerAngle = wish.angleOffset + elapsed * orbitSpeed;
            const chars = Array.from(wish.text);

            ctx.font = `27px ${wishFontFamily}`;
            const charWidths = chars.map((ch) => (ch === ' ' ? 7 : Math.max(4, ctx.measureText(ch).width * 1.04)));
            const totalWidth = charWidths.reduce((sum, w) => sum + w, 0);
            let cursorX = -totalWidth * 0.5;

            chars.forEach((ch, cIdx) => {
              const cw = charWidths[cIdx];
              const charCenterPx = cursorX + cw * 0.5;
              cursorX += cw;
              if (ch === ' ') return;

              const charOffset = charCenterPx / orbitRadiusX;
              const theta = centerAngle + charOffset;
              const wx = treeCenterX + Math.sin(theta) * orbitRadiusX;
              const wz = Math.cos(theta) * 1.15;
              const wy = baseY + Math.cos(theta) * 32;

              renderQueue.push({
                z: wz,
                draw: () => {
                  const depthNorm = (wz / 1.15 + 1) * 0.5;
                  const frontAlpha = wz >= 0 ? 0.62 + depthNorm * 0.38 : 0.14;
                  const fontSize = Math.round(22 + depthNorm * 8);

                  ctx.save();
                  ctx.globalAlpha = fadeIn * frontAlpha;
                  ctx.fillStyle = wish.color;
                  if (wz >= 0) {
                    ctx.shadowColor = wish.color;
                    ctx.shadowBlur = 10;
                  }
                  ctx.font = `${fontSize}px ${wishFontFamily}`;
                  ctx.fillText(ch, wx, wy);
                  ctx.restore();
                },
              });
            });
          });
        }

        renderQueue.sort((a, b) => a.z - b.z);
        for (let i = 0; i < renderQueue.length; i++) {
          renderQueue[i].draw();
        }
        ctx.globalAlpha = 1;

        if (growProgress < 1) {
          const spiralTheta = growProgress * Math.PI * 12;
          const spiralR = (1 - growProgress * 0.92) * treeHalfWidth * 0.92;
          const sx = treeCenterX + Math.cos(spiralTheta) * spiralR;
          const sy = treeBaseY - growProgress * treeHeight;

          spiralTrail.push({ x: sx, y: sy, alpha: 1 });
          if (spiralTrail.length > 26) spiralTrail.shift();

          for (let i = 0; i < spiralTrail.length; i++) {
            const pt = spiralTrail[i];
            pt.alpha *= 0.91;
            ctx.globalAlpha = pt.alpha * 0.85;
            ctx.fillStyle = '#fde68a';
            ctx.font = '10px "JetBrains Mono", monospace';
            ctx.fillText('✦', pt.x, pt.y);
          }
          ctx.globalAlpha = 1;

          ctx.save();
          ctx.shadowColor = '#ffffff';
          ctx.shadowBlur = 16;
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 16px "JetBrains Mono", monospace';
          ctx.fillText('❄', sx, sy);
          ctx.restore();
        } else {
          drawBethlehemStar(treeCenterX, treeBaseY - treeHeight - 13, elapsed, 1.0);
        }
      }

      // 3. Per-hand / pointer circling trails -> Frozen magic ribbons descending -> frost whirlwinds -> unlimited grounded snowmen
      for (const [id, trailObj] of circleTrailsRef.current.entries()) {
        const pts = trailObj.points;
        if (!(id === 'pointer' && pointerPathRef.current.dragging)) {
          while (pts.length > 0 && now - pts[0].t > 1900) {
            pts.shift();
          }
        }
        if (pts.length > 1) {
          for (let i = 0; i < pts.length; i++) {
            const pt = pts[i];
            const ageAlpha = Math.max(0, 1 - (now - pt.t) / 1900);
            ctx.save();
            ctx.globalAlpha = ageAlpha * 0.78;
            ctx.fillStyle = i % 2 === 0 ? '#bae6fd' : '#e0f2fe';
            ctx.shadowColor = '#7dd3fc';
            ctx.shadowBlur = 7;
            ctx.font = `${i === pts.length - 1 ? 12 : 8}px "JetBrains Mono", monospace`;
            ctx.fillText(i === pts.length - 1 ? '❄' : '·', pt.x, pt.y);
            ctx.restore();
          }
        }
      }

      const drawGroundSnowPatch = (gx: number, gy: number, alpha: number, spread = 1) => {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = alpha * 0.72;
        const patchGlow = ctx.createRadialGradient(gx, gy + 17, 2, gx, gy + 17, 36 * spread);
        patchGlow.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
        patchGlow.addColorStop(0.55, 'rgba(255, 255, 255, 0.14)');
        patchGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = patchGlow;
        ctx.beginPath();
        ctx.ellipse(gx, gy + 17, 36 * spread, 10 * spread, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = '8.5px "JetBrains Mono", monospace';
        ctx.fillText('· ~ _ * _ ~ ·', gx, gy + 18);
        ctx.restore();
      };

      const expiredSnowmen = new Set<FrostSnowman>();
      const snowmen = frostSnowmenRef.current;
      // Sort by y so snowmen slightly further forward layer naturally in front
      const orderedSnowmen = snowmen.length > 1 ? [...snowmen].sort((a, b) => a.y - b.y) : snowmen;

      for (let sIdx = 0; sIdx < orderedSnowmen.length; sIdx++) {
        const fsm = orderedSnowmen[sIdx];
        fsm.age += dt;

        if (fsm.phase === 'casting') {
          const castDur = 0.95;
          const p = Math.min(1, fsm.age / castDur);
          const easeP = 1 - Math.pow(1 - p, 1.8);

          // Sweeping Frozen S-curve magic path from fingertip swirl down to the snowy ground spot
          const ctrl1X = fsm.originX + (fsm.x >= fsm.originX ? 75 : -75);
          const ctrl1Y = fsm.originY + (fsm.y - fsm.originY) * 0.25;
          const ctrl2X = fsm.x - (fsm.x >= fsm.originX ? 55 : -55);
          const ctrl2Y = fsm.y - 75;

          const evalStreamPoint = (u: number): Point2D => {
            const omt = 1 - u;
            return {
              x:
                omt * omt * omt * fsm.originX +
                3 * omt * omt * u * ctrl1X +
                3 * omt * u * u * ctrl2X +
                u * u * u * fsm.x,
              y:
                omt * omt * omt * fsm.originY +
                3 * omt * omt * u * ctrl1Y +
                3 * omt * u * u * ctrl2Y +
                u * u * u * (fsm.y + 12),
            };
          };

          // Hand-sparkling Elsa palm frost flare at origin while casting
          const flareAlpha = Math.max(0, 1 - p * 1.15);
          if (flareAlpha > 0) {
            ctx.save();
            ctx.globalAlpha = flareAlpha * 0.8;
            const handGlow = ctx.createRadialGradient(fsm.originX, fsm.originY, 1, fsm.originX, fsm.originY, 34);
            handGlow.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
            handGlow.addColorStop(0.5, 'rgba(125, 211, 252, 0.35)');
            handGlow.addColorStop(1, 'rgba(125, 211, 252, 0)');
            ctx.fillStyle = handGlow;
            ctx.beginPath();
            ctx.arc(fsm.originX, fsm.originY, 34, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Render shimmering ribbon of Frozen ice dust & snowflakes streaming down toward ground
          fsm.streamMotes.forEach((m, idx) => {
            const localU = easeP - m.tOffset * 0.42;
            if (localU < 0 || localU > 1) return;
            const pt = evalStreamPoint(localU);
            const curl = Math.sin(elapsed * m.speed + m.phase) * (8 + localU * 14);
            const fadeTail = Math.max(0, 1 - (easeP - localU) * 2.2);

            ctx.save();
            ctx.globalAlpha = fadeTail * 0.92;
            ctx.fillStyle = idx % 3 === 0 ? '#ffffff' : idx % 3 === 1 ? '#bae6fd' : '#7dd3fc';
            ctx.shadowColor = '#7dd3fc';
            ctx.shadowBlur = 7;
            ctx.font = `${m.size}px "JetBrains Mono", monospace`;
            ctx.fillText(m.char, pt.x + curl + m.spread * (1 - localU * 0.35), pt.y + Math.cos(m.phase + elapsed * 3) * 5);
            ctx.restore();
          });

          // Bright leading ice-magic comet tip reaching the ground
          const headPt = evalStreamPoint(easeP);
          ctx.save();
          ctx.fillStyle = '#e0f2fe';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 16;
          ctx.font = 'bold 14px "JetBrains Mono", monospace';
          ctx.fillText('❄', headPt.x, headPt.y);
          ctx.restore();

          if (fsm.age >= castDur) {
            fsm.phase = 'whirlwind';
            fsm.age = 0;
          }
        } else if (fsm.phase === 'whirlwind') {
          const whirlDur = 1.35;
          const p = Math.min(1, fsm.age / whirlDur);
          const buildP = smoothstep(0.18, 0.96, p);

          // Frosty ground mist splash spreading beneath the snowman on the floor
          drawGroundSnowPatch(fsm.x, fsm.y, Math.min(1, p * 2.2), (0.75 + Math.sin(p * Math.PI) * 0.55) * fsm.scale);

          // Snowman crystallizes upward out of the ground snow whirlwind
          if (buildP > 0.05) {
            drawAsciiSnowman(
              fsm.x,
              fsm.y,
              fsm.facingRight,
              elapsed + sIdx * 0.7,
              buildP * 0.95,
              fsm.scale * (0.75 + buildP * 0.25),
            );
          }

          // Flying twig branches spiraling inward from the air into the snowman's sides (Frozen Olaf moment)
          if (p < 0.82) {
            const twigP = smoothstep(0.1, 0.78, p);
            const leftTwigX = fsm.x - (1 - twigP) * 95 - 16;
            const leftTwigY = fsm.y - 26 * (1 - twigP) - 18;
            const rightTwigX = fsm.x + (1 - twigP) * 105 + 16;
            const rightTwigY = fsm.y - 34 * (1 - twigP) - 18;
            ctx.save();
            ctx.globalAlpha = 0.9 * (1 - Math.max(0, (twigP - 0.85) * 6));
            ctx.fillStyle = '#d6b48a';
            ctx.shadowColor = '#bae6fd';
            ctx.shadowBlur = 5;
            ctx.font = 'bold 11px "JetBrains Mono", monospace';
            ctx.fillText('\\_', leftTwigX, leftTwigY);
            ctx.fillText('_/', rightTwigX, rightTwigY);
            ctx.restore();
          }

          // Upward-twisting Frozen snow whirlwind rising from groundY around the forming snowman
          const swirlFade = p > 0.75 ? Math.max(0, 1 - (p - 0.75) / 0.25) : 1;
          fsm.whirlMotes.forEach((m, idx) => {
            m.angle += m.angularSpeed * dt;
            const hNorm = (m.heightNorm + p * 0.65) % 1;
            const coneR = (48 - hNorm * 24) * m.radialJitter * (0.7 + (1 - p * 0.35) * 0.45);
            const wx = fsm.x + Math.cos(m.angle) * coneR;
            const wy = fsm.y + 18 - hNorm * 82;

            ctx.save();
            ctx.globalAlpha = swirlFade * (0.45 + (1 - hNorm) * 0.5);
            ctx.fillStyle = idx % 3 === 0 ? '#ffffff' : idx % 3 === 1 ? '#bae6fd' : '#7dd3fc';
            ctx.shadowColor = '#7dd3fc';
            ctx.shadowBlur = 8;
            ctx.font = `bold ${m.size}px "JetBrains Mono", monospace`;
            ctx.fillText(m.char, wx, wy);
            ctx.restore();
          });

          if (fsm.age >= whirlDur) {
            fsm.phase = 'snowman';
            fsm.age = 0;
            fsm.streamMotes = [];
            fsm.whirlMotes = [];
            fsm.burstSparks = Array.from({ length: 22 }, (_, idx) => {
              const a = (idx / 22) * Math.PI * 2 + Math.random() * 0.25;
              const spd = 24 + Math.random() * 44;
              return {
                x: fsm.x,
                y: fsm.y - 6,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd - 12,
                life: 0,
                maxLife: 0.75 + Math.random() * 0.4,
                char: idx % 2 === 0 ? '❄' : '✦',
              };
            });
          }
        } else {
          const holdDur = 2.45;
          const fadeDur = 0.55;

          for (let i = fsm.burstSparks.length - 1; i >= 0; i--) {
            const sp = fsm.burstSparks[i];
            sp.life += dt;
            if (sp.life >= sp.maxLife) {
              fsm.burstSparks.splice(i, 1);
              continue;
            }
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            const spAlpha = 1 - sp.life / sp.maxLife;
            ctx.save();
            ctx.globalAlpha = spAlpha * 0.85;
            ctx.fillStyle = '#bae6fd';
            ctx.shadowColor = '#7dd3fc';
            ctx.shadowBlur = 8;
            ctx.font = '10px "JetBrains Mono", monospace';
            ctx.fillText(sp.char, sp.x, sp.y);
            ctx.restore();
          }

          const smAlpha = fsm.age > holdDur ? Math.max(0, 1 - (fsm.age - holdDur) / fadeDur) : 1;
          if (smAlpha > 0.01) {
            drawGroundSnowPatch(fsm.x, fsm.y, smAlpha, fsm.scale);
            drawAsciiSnowman(fsm.x, fsm.y, fsm.facingRight, elapsed + sIdx * 0.7, smAlpha, fsm.scale);
          }

          if (fsm.age >= holdDur + fadeDur) {
            expiredSnowmen.add(fsm);
          }
        }
      }

      if (expiredSnowmen.size > 0) {
        frostSnowmenRef.current = snowmen.filter((item) => !expiredSnowmen.has(item));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      circleTrailsRef.current.clear();
      frostSnowmenRef.current = [];
    };
  }, [active]);

  if (!active) return null;

  return (
    <div className="fixed inset-0 z-20 bg-[#06070a]">
      <canvas ref={canvasRef} className="block w-full h-full touch-none" />

      {/* Top-left mirrored webcam PiP window with live hand capture points & connecting line */}
      <div className="fixed top-6 left-6 z-30 w-44 rounded-xl overflow-hidden border border-[#e2e8f0]/20 bg-[#0b0e14]/85 shadow-xl">
        <div className="relative aspect-[4/3] bg-[#06070a]">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full h-full object-cover scale-x-[-1]"
          />
          <canvas
            ref={pipCanvasRef}
            width={176}
            height={132}
            className="pointer-events-none absolute inset-0 w-full h-full"
          />
        </div>
      </div>

      {/* Right-side Santa hat + hand-drawn snowflake English gesture discovery hints */}
      <div
        className="pointer-events-none fixed top-7 right-8 z-30 flex flex-col items-end gap-2 text-[#f8fafc]/85"
        style={{ textShadow: '0 0 10px rgba(255, 255, 255, 0.25)' }}
      >
        <div className="flex items-center gap-2.5">
          <svg
            viewBox="0 0 36 36"
            className="w-7 h-7 shrink-0 drop-shadow-[0_0_8px_rgba(239,68,68,0.45)]"
            aria-hidden="true"
          >
            {/* Red Santa hat body */}
            <path
              d="M7 23 C9 11, 18 5, 29 10 C25 13, 24 18, 25 23 Z"
              fill="#dc2626"
              stroke="#fca5a5"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            {/* White fluffy pom-pom */}
            <circle cx="30" cy="11" r="3.4" fill="#f8fafc" />
            {/* White fluffy brim */}
            <rect x="5" y="21.5" width="21.5" height="5.5" rx="2.75" fill="#f8fafc" />
          </svg>
          <span className="font-mono text-xs sm:text-sm tracking-wide">
            open your hands to the camera
          </span>
        </div>

        <div
          className="flex items-center gap-2.5 text-[#e0f2fe]/85"
          style={{ textShadow: '0 0 10px rgba(125, 211, 252, 0.35)' }}
        >
          <svg
            viewBox="0 0 32 32"
            className="w-6 h-6 shrink-0 drop-shadow-[0_0_6px_rgba(186,230,253,0.55)]"
            fill="none"
            aria-hidden="true"
          >
            {/* Hand-drawn organic snowflake stems & tiny twig forks */}
            <path
              d="M16 4.2 Q16.6 16 15.8 27.8 M5.6 10.4 Q16 16.3 26.4 21.7 M26.1 10.1 Q15.7 15.8 5.9 21.9"
              stroke="#e0f2fe"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M13.2 7.2 Q16 9.5 18.8 7.1 M13.1 24.7 Q16 22.4 18.9 24.9 M7.8 13.7 Q10.1 12.6 9.4 9.9 M22.4 22.1 Q21.9 19.4 24.6 18.4 M22.1 9.8 Q21.8 12.6 24.5 13.5 M7.6 18.4 Q10.2 19.3 9.7 22.1"
              stroke="#bae6fd"
              strokeWidth="1.35"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="16" cy="16" r="1.4" fill="#ffffff" />
            <circle cx="16" cy="3.8" r="0.9" fill="#bae6fd" />
            <circle cx="15.8" cy="28.1" r="0.9" fill="#bae6fd" />
            <circle cx="5.2" cy="10.2" r="0.9" fill="#bae6fd" />
            <circle cx="26.7" cy="21.9" r="0.9" fill="#bae6fd" />
            <circle cx="26.4" cy="9.9" r="0.9" fill="#bae6fd" />
            <circle cx="5.5" cy="22.1" r="0.9" fill="#bae6fd" />
          </svg>
          <span className="font-mono text-xs sm:text-sm tracking-wide">
            twirl your magical finger
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onReturnToRoom}
        aria-label="Back to room"
        className="fixed bottom-7 right-8 z-30 text-2xl text-[#e2e8f0]/80 hover:text-[#fde68a] transition-colors cursor-pointer bg-transparent border-none p-2"
        style={{
          textShadow: '0 0 12px rgba(255, 255, 255, 0.35)',
        }}
      >
        ◀
      </button>
    </div>
  );
};
