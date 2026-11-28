import React, { useEffect, useRef, useState } from 'react';
import { Camera, Hand, Heart, Sparkles } from 'lucide-react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import type { RoomGestureBridge } from './RoomDioramaCanvas';

interface GestureCameraOverlayProps {
  enabled: boolean;
  gestureBridgeRef: React.RefObject<RoomGestureBridge | null>;
  onCapturePhoto: (dataUrl: string) => void;
  onTriggerHearts: () => void;
}

const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
];

export const GestureCameraOverlay: React.FC<GestureCameraOverlayProps> = ({
  enabled,
  gestureBridgeRef,
  onCapturePhoto,
  onTriggerHearts,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [statusText, setStatusText] = useState<string>('正在开启手势识别…');
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; pinching: boolean } | null>(null);
  const [peaceProgress, setPeaceProgress] = useState<number>(0);
  const [heartProgress, setHeartProgress] = useState<number>(0);
  const [flashActive, setFlashActive] = useState(false);

  const onCapturePhotoRef = useRef(onCapturePhoto);
  onCapturePhotoRef.current = onCapturePhoto;
  const onTriggerHeartsRef = useRef(onTriggerHearts);
  onTriggerHeartsRef.current = onTriggerHearts;

  const snapPhotoFromVideo = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;

    const size = Math.min(video.videoWidth, video.videoHeight);
    const sx = (video.videoWidth - size) / 2;
    const sy = (video.videoHeight - size) / 2;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.translate(512, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, sx, sy, size, size, 0, 0, 512, 512);
    ctx.restore();

    ctx.fillStyle = 'rgba(255, 224, 178, 0.1)';
    ctx.fillRect(0, 0, 512, 512);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setFlashActive(true);
    setTimeout(() => setFlashActive(false), 260);
    onCapturePhotoRef.current(dataUrl);
  };

  useEffect(() => {
    if (!enabled) {
      setCursorPos(null);
      setPeaceProgress(0);
      setHeartProgress(0);
      return;
    }

    let cancelled = false;
    let stream: MediaStream | null = null;
    let handLandmarker: HandLandmarker | null = null;
    let rafId = 0;

    let peaceHoldMs = 0;
    let lastPeaceSnapAt = 0;
    let heartHoldMs = 0;
    let lastHeartAt = 0;
    let wasPinching = false;
    let lastSx = window.innerWidth * 0.5;
    let lastSy = window.innerHeight * 0.5;
    let lastFrameTs = performance.now();

    const drawCapturePoints = (hands: { x: number; y: number }[][], pinchingPrimary: boolean) => {
      const oc = overlayCanvasRef.current;
      if (!oc) return;
      const octx = oc.getContext('2d');
      if (!octx) return;
      octx.clearRect(0, 0, oc.width, oc.height);

      hands.forEach((hand, hIdx) => {
        if (hand.length < 21) return;

        // Faint connecting skeleton lines
        octx.strokeStyle = 'rgba(253, 230, 138, 0.45)';
        octx.lineWidth = 1.25;
        octx.beginPath();
        for (const [a, b] of HAND_CONNECTIONS) {
          const ax = (1 - hand[a].x) * oc.width;
          const ay = hand[a].y * oc.height;
          const bx = (1 - hand[b].x) * oc.width;
          const by = hand[b].y * oc.height;
          octx.moveTo(ax, ay);
          octx.lineTo(bx, by);
        }
        octx.stroke();

        // Hand capture landmark points
        for (let i = 0; i < hand.length; i++) {
          const px = (1 - hand[i].x) * oc.width;
          const py = hand[i].y * oc.height;
          const isKeyPoint = i === 4 || i === 8 || i === 12 || i === 9;
          octx.beginPath();
          octx.arc(px, py, isKeyPoint ? 3.2 : 1.9, 0, Math.PI * 2);
          octx.fillStyle =
            hIdx === 0 && pinchingPrimary && (i === 4 || i === 8)
              ? '#fde047'
              : isKeyPoint
                ? '#fef3c7'
                : 'rgba(245, 230, 200, 0.85)';
          octx.fill();
        }
      });
    };

    const start = async () => {
      try {
        setStatusText('正在请求摄像头权限…');
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
        }

        setStatusText('加载手势模型中…');
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm',
        );
        if (cancelled) return;

        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
        });
        if (cancelled) {
          handLandmarker.close();
          return;
        }

        setStatusText('手指捏合开灯，小兔子放回床上 · 比✌ · 比心');

        const detectLoop = () => {
          if (cancelled) return;
          const now = performance.now();
          const dtMs = Math.min(now - lastFrameTs, 120);
          lastFrameTs = now;

          const vid = videoRef.current;
          if (vid && vid.readyState >= 2 && handLandmarker) {
            const results = handLandmarker.detectForVideo(vid, now);
            const allHands = results.landmarks ?? [];
            const lm = allHands[0];

            if (lm && lm.length >= 21) {
              const sx = (1 - lm[8].x) * window.innerWidth;
              const sy = lm[8].y * window.innerHeight;
              const moveSpeed = Math.hypot(sx - lastSx, sy - lastSy);
              lastSx = sx;
              lastSy = sy;

              const pinchDist = Math.hypot(lm[4].x - lm[8].x, lm[4].y - lm[8].y);
              const pinching = pinchDist < 0.055;

              drawCapturePoints(allHands, pinching);
              setCursorPos({ x: sx, y: sy, pinching });
              gestureBridgeRef.current?.onHandMove(sx, sy);

              if (pinching && !wasPinching) {
                gestureBridgeRef.current?.onPinchDown(sx, sy);
              } else if (!pinching && wasPinching) {
                gestureBridgeRef.current?.onPinchUp(sx, sy);
              }
              wasPinching = pinching;

              // Peace sign ✌
              const indexExtended = lm[8].y < lm[6].y - 0.03;
              const middleExtended = lm[12].y < lm[10].y - 0.03;
              const ringCurled = lm[16].y > lm[14].y - 0.01;
              const pinkyCurled = lm[20].y > lm[18].y - 0.01;
              const vSpread = Math.hypot(lm[8].x - lm[12].x, lm[8].y - lm[12].y) > 0.05;

              const isPeace =
                indexExtended && middleExtended && ringCurled && pinkyCurled && vSpread;

              if (isPeace && now - lastPeaceSnapAt > 2400) {
                peaceHoldMs += dtMs;
                const progress = Math.min(1, peaceHoldMs / 650);
                setPeaceProgress(progress);
                if (progress >= 1) {
                  peaceHoldMs = 0;
                  lastPeaceSnapAt = now;
                  setPeaceProgress(0);
                  snapPhotoFromVideo();
                }
              } else {
                peaceHoldMs = Math.max(0, peaceHoldMs - dtMs * 2);
                setPeaceProgress(Math.min(1, peaceHoldMs / 650));
              }

              // Heart gesture
              let isHeart = false;
              if (allHands.length >= 2 && allHands[1].length >= 21) {
                const hA = allHands[0];
                const hB = allHands[1];
                const thumbsClose = Math.hypot(hA[4].x - hB[4].x, hA[4].y - hB[4].y) < 0.11;
                const indexesClose = Math.hypot(hA[8].x - hB[8].x, hA[8].y - hB[8].y) < 0.11;
                const wristsApart = Math.hypot(hA[0].x - hB[0].x, hA[0].y - hB[0].y) > 0.08;
                const archAboveThumbs = (hA[8].y + hB[8].y) * 0.5 < (hA[4].y + hB[4].y) * 0.5 - 0.015;
                isHeart = thumbsClose && indexesClose && wristsApart && archAboveThumbs;
              } else if (!isPeace) {
                const thumbIndexClose = pinchDist < 0.048;
                const middleCurled = lm[12].y > lm[10].y + 0.01;
                const ringCurledStrict = lm[16].y > lm[14].y + 0.01;
                const pinkyCurledStrict = lm[20].y > lm[18].y + 0.01;
                const steadyHand = moveSpeed < 18;
                isHeart =
                  thumbIndexClose &&
                  middleCurled &&
                  ringCurledStrict &&
                  pinkyCurledStrict &&
                  steadyHand;
              }

              if (isHeart && now - lastHeartAt > 2200) {
                heartHoldMs += dtMs;
                const hProg = Math.min(1, heartHoldMs / 440);
                setHeartProgress(hProg);
                if (hProg >= 1) {
                  heartHoldMs = 0;
                  lastHeartAt = now;
                  setHeartProgress(0);
                  onTriggerHeartsRef.current();
                }
              } else {
                heartHoldMs = Math.max(0, heartHoldMs - dtMs * 2);
                setHeartProgress(Math.min(1, heartHoldMs / 440));
              }
            } else {
              drawCapturePoints([], false);
              if (wasPinching) {
                gestureBridgeRef.current?.onPinchUp(lastSx, lastSy);
                wasPinching = false;
              }
              setCursorPos(null);
              peaceHoldMs = 0;
              heartHoldMs = 0;
              setPeaceProgress(0);
              setHeartProgress(0);
            }
          }

          rafId = requestAnimationFrame(detectLoop);
        };

        rafId = requestAnimationFrame(detectLoop);
      } catch {
        setStatusText('手指捏合开灯，小兔子放回床上 · 比✌ · 比心');
      }
    };

    void start();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (wasPinching) {
        gestureBridgeRef.current?.onPinchUp(lastSx, lastSy);
      }
      if (handLandmarker) {
        handLandmarker.close();
      }
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [enabled, gestureBridgeRef]);

  if (!enabled) return null;

  return (
    <>
      {/* Live Hand Cursor Ring */}
      {cursorPos && (
        <div
          className="pointer-events-none fixed z-40 -translate-x-1/2 -translate-y-1/2 transition-transform duration-75"
          style={{ left: `${cursorPos.x}px`, top: `${cursorPos.y}px` }}
        >
          <div
            className={`w-7 h-7 rounded-full border-2 transition-transform ${
              cursorPos.pinching
                ? 'scale-75 border-[#fde047] bg-[#fde047]/35'
                : 'scale-100 border-[#f5e6c8]/85 bg-[#f5e6c8]/15'
            }`}
            style={{ boxShadow: '0 0 14px rgba(253, 224, 71, 0.55)' }}
          />
        </div>
      )}

      {/* Camera shutter flash */}
      {flashActive && (
        <div className="pointer-events-none fixed inset-0 z-50 bg-white/75 transition-opacity duration-200" />
      )}

      {/* Discreet corner camera PiP window with live hand capture points */}
      <div className="fixed top-6 right-7 z-30 w-52 rounded-xl overflow-hidden border border-[#f5e6c8]/25 bg-[#16241a]/92 shadow-xl">
        <div className="relative aspect-[4/3] bg-[#0e1811]">
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full h-full object-cover scale-x-[-1]"
          />
          <canvas
            ref={overlayCanvasRef}
            width={208}
            height={156}
            className="pointer-events-none absolute inset-0 w-full h-full"
          />

          {peaceProgress > 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
              <div className="px-2.5 py-1 rounded-md bg-[#16241a]/90 text-[#fde68a] text-xs font-medium flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                ✌ {Math.round(peaceProgress * 100)}%
              </div>
            </div>
          )}

          {peaceProgress === 0 && heartProgress > 0 && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/25">
              <div className="px-2.5 py-1 rounded-md bg-[#2d1a24]/90 text-[#fbcfe8] text-xs font-medium flex items-center gap-1">
                <Heart className="w-3.5 h-3.5 fill-current" />
                {Math.round(heartProgress * 100)}%
              </div>
            </div>
          )}
        </div>

        <div className="p-2.5 flex flex-col gap-2 text-[11px] text-[#d7e3d4]">
          <div className="flex items-start gap-1.5 leading-snug">
            <Hand className="w-3.5 h-3.5 text-[#fde68a] shrink-0 mt-0.5" />
            <span>{statusText}</span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={snapPhotoFromVideo}
              aria-label="拍照"
              className="flex items-center justify-center py-1.5 rounded-md bg-[#2a4232] hover:bg-[#35533f] text-[#f5e6c8] transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onTriggerHearts}
              aria-label="比心气泡"
              className="flex items-center justify-center py-1.5 rounded-md bg-[#482939] hover:bg-[#5b3448] text-[#fbcfe8] transition-colors cursor-pointer"
            >
              <Heart className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
