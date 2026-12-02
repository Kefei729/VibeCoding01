import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus, Pause, Play, X } from 'lucide-react';
import { MAX_ALBUM_PHOTOS } from '../types/gift';

interface PolaroidAlbumModalProps {
  open: boolean;
  photoUrls: (string | null)[];
  onUploadPhoto: (index: number, file: File | null) => void;
  onDeletePhoto: (index: number) => void;
  onClose: () => void;
}

const DEFAULT_CAPTIONS = [
  'Mirror Selfie',
  'Plushie Memories',
  'Lantern Reflection',
  'Blue Horizon',
  'Golden Ginkgo',
  'Cozy Winter',
  'Autumn Breeze',
  'Evening Smile',
  'Peace & Butterflies',
  'Stage Spotlight',
  'Tulip Garden',
  'Starry Night',
  'Blossom Light',
  'Snowy Courtyard',
  'Dear WenXin',
];
const PHOTO_OBJECT_POSITIONS: Record<number, string> = {
  // (Golden Ginkgo, index=4): 
  4: '58% 53%',
};

interface PolaroidPageCardProps {
  photoIndex: number;
  totalPhotos: number;
  url: string | null;
  side: 'left' | 'right';
  onUploadPhoto: (index: number, file: File | null) => void;
  onDeletePhoto: (index: number) => void;
}

const PolaroidPageCard: React.FC<PolaroidPageCardProps> = ({
  photoIndex,
  totalPhotos,
  url,
  side,
  onUploadPhoto,
  onDeletePhoto,
}) => {
  return (
    <div
      className={`w-full h-full bg-[#f8f1e2] p-3.5 sm:p-4 flex flex-col justify-between border border-[#d6c7ab] ${
        side === 'left'
          ? 'rounded-l-[6px] shadow-[inset_-8px_0_18px_rgba(92,74,52,0.12)]'
          : 'rounded-r-[6px] shadow-[inset_8px_0_18px_rgba(92,74,52,0.1)]'
      }`}
    >
      {/* Inner Polaroid Frame */}
      <div className="bg-[#fdfaf2] p-2.5 pb-4 shadow-sm border border-[#e3d7c0] flex-1 flex flex-col">
        <div className="relative aspect-square w-full overflow-hidden bg-[#261c17] border border-[#c6b9a0]">
          {url ? (
            <img
              src={url}
              alt={`Memory ${photoIndex + 1}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
                style={{ 
    objectPosition: PHOTO_OBJECT_POSITIONS[photoIndex] || '50% 50%' 
  }}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-3 text-center bg-gradient-to-br from-[#314435] via-[#26362a] to-[#1b271e] text-[#f5e6c8]">
              <span className="font-moontime text-2xl sm:text-3xl text-[#fde68a]">Dear WenXin</span>
              <p className="font-typewriter text-[11px] text-[#d6dfd2]">
                {photoIndex >= totalPhotos ? 'Happy 21st Birthday ✦' : `Photo ${photoIndex + 1} / ${totalPhotos}`}
              </p>
              <label className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#f5e6c8]/30 bg-[#1a281d] hover:bg-[#2a402e] text-[11px] cursor-pointer transition-colors">
                <ImagePlus className="w-3 h-3" />
                <span>添加照片</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onUploadPhoto(photoIndex, e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          )}

          {url && photoIndex >= MAX_ALBUM_PHOTOS && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDeletePhoto(photoIndex);
              }}
              aria-label={`delete ${photoIndex + 1} `}
              title={`delete ${photoIndex + 1} `}
              className="absolute top-1.5 right-1.5 z-10 w-6 h-6 flex items-center justify-center rounded-full bg-black/55 hover:bg-[#9b3b3b] text-[#f5e6c8] transition-colors cursor-pointer shadow-sm"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}

          {url && (
            <label
              className="absolute bottom-1.5 right-1.5 p-1.5 rounded bg-black/55 hover:bg-black/75 text-[#f5e6c8] cursor-pointer transition-colors"
              title={`replace ${photoIndex + 1} `}
            >
              <ImagePlus className="w-3 h-3" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onUploadPhoto(photoIndex, e.target.files?.[0] ?? null)}
              />
            </label>
          )}
        </div>

        <div className="mt-2.5 flex items-baseline justify-between text-[#4a392d] px-0.5">
          <span className="font-moontime text-xl sm:text-2xl truncate">
            {DEFAULT_CAPTIONS[photoIndex] ?? 'Sweet Snapshot'}
          </span>
          <span className="font-typewriter text-[11px] tabular-nums text-[#7b6754] shrink-0">
            {String(photoIndex + 1).padStart(2, '0')}
          </span>
        </div>
      </div>
    </div>
  );
};

export const PolaroidAlbumModal: React.FC<PolaroidAlbumModalProps> = ({
  open,
  photoUrls,
  onUploadPhoto,
  onDeletePhoto,
  onClose,
}) => {
  const [spreadIdx, setSpreadIdx] = useState(0);
  const [nextSpreadIdx, setNextSpreadIdx] = useState<number | null>(null);
  const [isFlippingRtl, setIsFlippingRtl] = useState(false);
  const [autoFlip, setAutoFlip] = useState(true);
  const flipTimerRef = useRef<number | null>(null);

  const totalPhotos = Math.max(MAX_ALBUM_PHOTOS, photoUrls.length);
  const totalSpreads = Math.ceil(totalPhotos / 2);

  useEffect(() => {
    if (spreadIdx >= totalSpreads) {
      setSpreadIdx(Math.max(0, totalSpreads - 1));
    }
    if (nextSpreadIdx !== null && nextSpreadIdx >= totalSpreads) {
      setNextSpreadIdx(Math.max(0, totalSpreads - 1));
    }
  }, [nextSpreadIdx, spreadIdx, totalSpreads]);

  useEffect(() => {
    if (!open) {
      if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
      setIsFlippingRtl(false);
      setNextSpreadIdx(null);
      return;
    }
    const firstReal = photoUrls.findIndex((u) => Boolean(u));
    setSpreadIdx(firstReal >= 0 ? Math.floor(firstReal / 2) : 0);
    setAutoFlip(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const flipForward = useCallback(() => {
    if (isFlippingRtl) return;
    const target = (spreadIdx + 1) % totalSpreads;
    setNextSpreadIdx(target);
    setIsFlippingRtl(true);
    if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
    flipTimerRef.current = window.setTimeout(() => {
      setSpreadIdx(target);
      setIsFlippingRtl(false);
      setNextSpreadIdx(null);
    }, 780);
  }, [isFlippingRtl, spreadIdx, totalSpreads]);

  const flipBackward = useCallback(() => {
    if (isFlippingRtl) return;
    setSpreadIdx((prev) => (prev - 1 + totalSpreads) % totalSpreads);
  }, [isFlippingRtl, totalSpreads]);

  useEffect(() => {
    if (!open || !autoFlip) return;
    const interval = window.setInterval(() => {
      flipForward();
    }, 3400);
    return () => clearInterval(interval);
  }, [open, autoFlip, flipForward]);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
    };
  }, []);

  if (!open) return null;

  const currentLeftIdx = spreadIdx * 2;
  const currentRightIdx = spreadIdx * 2 + 1;
  const incomingLeftIdx = nextSpreadIdx !== null ? nextSpreadIdx * 2 : currentLeftIdx;
  const incomingRightIdx = nextSpreadIdx !== null ? nextSpreadIdx * 2 + 1 : currentRightIdx;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-8 bg-[#111b13]/58 transition-opacity duration-300"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Polaroid Photo Book"
    >
      <div
        className="relative w-full max-w-[680px] flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Decorative top washi tape */}
        <div
          className="relative z-20 -mb-2.5 w-32 h-6 bg-[#d9959e]/85 shadow-sm"
          style={{
            transform: 'rotate(-1deg)',
            clipPath: 'polygon(3% 0%, 97% 2%, 100% 50%, 98% 98%, 2% 96%, 0% 45%)',
          }}
          aria-hidden="true"
        />

        {/* Open 2-Page Book Spread */}
        <div
          className="relative w-full grid grid-cols-2 rounded-[8px] shadow-[0_28px_64px_rgba(4,10,6,0.72)] bg-[#4f3c2d] p-1.5"
          style={{ perspective: '1600px' }}
        >
          {/* Left Page */}
          <div className="relative aspect-[4/4.7]">
            <PolaroidPageCard
              photoIndex={currentLeftIdx}
              totalPhotos={totalPhotos}
              url={photoUrls[currentLeftIdx] ?? null}
              side="left"
              onUploadPhoto={onUploadPhoto}
              onDeletePhoto={onDeletePhoto}
            />
          </div>

          {/* Right Page (shows incoming right page underneath when flipping right-to-left) */}
          <div className="relative aspect-[4/4.7]">
            <PolaroidPageCard
              photoIndex={isFlippingRtl ? incomingRightIdx : currentRightIdx}
              totalPhotos={totalPhotos}
              url={photoUrls[isFlippingRtl ? incomingRightIdx : currentRightIdx] ?? null}
              side="right"
              onUploadPhoto={onUploadPhoto}
              onDeletePhoto={onDeletePhoto}
            />

            {/* Animated Flipping Page Leaf (Right -> Left across center spine) */}
            {isFlippingRtl && (
              <div className="book-flipping-leaf absolute inset-0 z-20 pointer-events-none">
                <div className="book-page-face absolute inset-0">
                  <PolaroidPageCard
                    photoIndex={currentRightIdx}
                    totalPhotos={totalPhotos}
                    url={photoUrls[currentRightIdx] ?? null}
                    side="right"
                    onUploadPhoto={onUploadPhoto}
                    onDeletePhoto={onDeletePhoto}
                  />
                </div>
                <div className="book-page-back absolute inset-0">
                  <PolaroidPageCard
                    photoIndex={incomingLeftIdx}
                    totalPhotos={totalPhotos}
                    url={photoUrls[incomingLeftIdx] ?? null}
                    side="left"
                    onUploadPhoto={onUploadPhoto}
                    onDeletePhoto={onDeletePhoto}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Center Book Spine Shadow */}
          <div
            className="pointer-events-none absolute top-1.5 bottom-1.5 left-1/2 -translate-x-1/2 w-5 z-10"
            style={{
              background:
                'linear-gradient(to right, rgba(60,42,28,0), rgba(48,32,20,0.34) 50%, rgba(60,42,28,0))',
            }}
          />
        </div>

        {/* Book Controls */}
        <div className="mt-5 flex items-center gap-3 px-4 py-2 rounded-lg bg-[#16241a]/92 border border-[#f5e6c8]/20 text-xs text-[#f5e6c8]">
          <button
            type="button"
            onClick={flipBackward}
            aria-label="上一页"
            className="p-1.5 hover:text-[#fde68a] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="font-typewriter tabular-nums text-[#d7e2d5]">
            {spreadIdx + 1} / {totalSpreads}
          </span>

          <button
            type="button"
            onClick={() => setAutoFlip((v) => !v)}
            className="flex items-center gap-1.5 px-2 py-1 hover:text-[#fde68a] transition-colors cursor-pointer whitespace-nowrap"
          >
            {autoFlip ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{autoFlip ? '自动翻书中' : '已暂停'}</span>
          </button>

          <button
            type="button"
            onClick={flipForward}
            aria-label="下一页"
            className="p-1.5 hover:text-[#fde68a] transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <span className="text-[#f5e6c8]/25" aria-hidden="true">
            |
          </span>

          <button
            type="button"
            onClick={onClose}
            className="text-[#d7e2d5] hover:text-[#f5e6c8] underline underline-offset-4 cursor-pointer whitespace-nowrap"
          >
            合上相册
          </button>
        </div>
      </div>
    </div>
  );
};
