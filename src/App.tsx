import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_AMBIENT_AUDIO_URL,
  DEFAULT_CHRISTMAS_AUDIO_URL,
  giftSoundscape,
} from './audio/soundscape';
import { AsciiSnowScene } from './components/AsciiSnowScene';
import { BirthdayCakeWishScene } from './components/BirthdayCakeWishScene';
import { BunnyBirthdayNote } from './components/BunnyBirthdayNote';
import { GestureCameraOverlay } from './components/GestureCameraOverlay';
import { GiftDock } from './components/GiftDock';
import { HeartBubbleItem, HeartBubblesOverlay } from './components/HeartBubblesOverlay';
import { IntroGramophoneScene } from './components/IntroGramophoneScene';
import { PolaroidAlbumModal } from './components/PolaroidAlbumModal';
import { RoomDioramaCanvas, RoomGestureBridge } from './components/RoomDioramaCanvas';
import { StickyNoteModal } from './components/StickyNoteModal';
import {
  CustomRoomArtKey,
  DEFAULT_ALBUM_PHOTOS,
  GiftCustomAssets,
  MAX_ALBUM_PHOTOS,
  ModalTarget,
  NOTE_CONFIGS,
  NoteKey,
  OrnamentId,
  ScenePhase,
} from './types/gift';

const STORAGE_NOTES_KEY = 'wenxin_gift_notes_v3';
const STORAGE_PHOTOS_KEY = 'wenxin_gift_photos_v4';
const STORAGE_CUSTOM_ART_KEY = 'wenxin_gift_custom_art_v1';

function loadInitialNotes(): Record<NoteKey, string> {
  const defaults: Record<NoteKey, string> = {
    bed: NOTE_CONFIGS.bed.defaultMessage,
    star: NOTE_CONFIGS.star.defaultMessage,
    calendar: NOTE_CONFIGS.calendar.defaultMessage,
  };
  try {
    const raw = localStorage.getItem(STORAGE_NOTES_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<Record<NoteKey, string>>;
    return {
      bed: typeof parsed.bed === 'string' ? parsed.bed : defaults.bed,
      star: typeof parsed.star === 'string' ? parsed.star : defaults.star,
      calendar: typeof parsed.calendar === 'string' ? parsed.calendar : defaults.calendar,
    };
  } catch {
    return defaults;
  }
}

function loadInitialPhotos(): (string | null)[] {
  const defaults = [...DEFAULT_ALBUM_PHOTOS];
  try {
    const raw = localStorage.getItem(STORAGE_PHOTOS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as (string | null)[];
    if (Array.isArray(parsed)) {
      const len = Math.max(MAX_ALBUM_PHOTOS, parsed.length);
      return Array.from({ length: len }, (_, i) => parsed[i] ?? defaults[i] ?? null);
    }
    return defaults;
  } catch {
    return defaults;
  }
}

function loadInitialCustomArt(): Partial<Record<CustomRoomArtKey, string>> {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_ART_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<Record<CustomRoomArtKey, string>>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export default function App() {
  const [scenePhase, setScenePhase] = useState<ScenePhase>('intro');
  const [activeModal, setActiveModal] = useState<ModalTarget>(null);
  const [lampOn, setLampOn] = useState(false);
  const [crystalOn, setCrystalOn] = useState(false);
  const [bunnyTucked, setBunnyTucked] = useState(false);
  const [gestureEnabled, setGestureEnabled] = useState(true);
  const [placedOrnaments, setPlacedOrnaments] = useState<OrnamentId[]>([]);
  const [resetToken, setResetToken] = useState(0);
  const [muted, setMuted] = useState(false);
  const [whiteVeilOpacity, setWhiteVeilOpacity] = useState(0);
  const [heartBubbles, setHeartBubbles] = useState<HeartBubbleItem[]>([]);
  const [showBunnyBirthdayNote, setShowBunnyBirthdayNote] = useState(false);
  const [birthdayNoteKey, setBirthdayNoteKey] = useState(0);

  const gestureBridgeRef = useRef<RoomGestureBridge | null>(null);
  const bubbleIdRef = useRef(1);
  const birthdayNoteTimerRef = useRef<number | null>(null);
  const scenePhaseRef = useRef<ScenePhase>('intro');
  const introVoiceEndedRef = useRef(false);
  const prewarmedMicStreamRef = useRef<MediaStream | null>(null);
  const prewarmedMicPromiseRef = useRef<Promise<MediaStream | null> | null>(null);
  const prewarmedMicCtxRef = useRef<AudioContext | null>(null);
  scenePhaseRef.current = scenePhase;

  const [assets, setAssets] = useState<GiftCustomAssets>(() => ({
    ambientAudioUrl: DEFAULT_AMBIENT_AUDIO_URL,
    ambientFileName: '默认主房间背景曲',
    christmasAudioUrl: DEFAULT_CHRISTMAS_AUDIO_URL,
    christmasFileName: 'Christmas List — Anson Seabra',
    photoUrls: loadInitialPhotos(),
    notes: loadInitialNotes(),
    customArt: loadInitialCustomArt(),
  }));

  const transitionTimersRef = useRef<number[]>([]);
  const clearTransitionTimers = useCallback(() => {
    transitionTimersRef.current.forEach((id) => clearTimeout(id));
    transitionTimersRef.current = [];
  }, []);

  useEffect(() => {
    let unmounted = false;

    const audioConstraints: MediaTrackConstraints = {
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    };

    const storeAudioStream = (audioTracks: MediaStreamTrack[]) => {
      if (audioTracks.length === 0) return;
      audioTracks.forEach((t) => {
        t.enabled = false;
      });
      prewarmedMicStreamRef.current = new MediaStream(audioTracks);
    };

    const prewarmMediaPermissions = async (): Promise<MediaStream | null> => {
      if (!navigator.mediaDevices?.getUserMedia) return null;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } },
          audio: audioConstraints,
        });
        if (unmounted) {
          stream.getTracks().forEach((t) => t.stop());
          return null;
        }
        stream.getVideoTracks().forEach((t) => t.stop());
        storeAudioStream(stream.getAudioTracks());
        return prewarmedMicStreamRef.current;
      } catch {
        // Retry audio & video independently so camera failure never blocks microphone permission
        try {
          const audioStream = await navigator.mediaDevices.getUserMedia({
            audio: audioConstraints,
          });
          if (unmounted) {
            audioStream.getTracks().forEach((t) => t.stop());
            return null;
          }
          storeAudioStream(audioStream.getAudioTracks());
        } catch {
          try {
            const basicAudio = await navigator.mediaDevices.getUserMedia({ audio: true });
            if (unmounted) {
              basicAudio.getTracks().forEach((t) => t.stop());
              return null;
            }
            storeAudioStream(basicAudio.getAudioTracks());
          } catch {
            // Mic still requested on user gesture if browser blocks pre-gesture prompt
          }
        }
        try {
          const videoStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 480 }, height: { ideal: 360 } },
          });
          videoStream.getTracks().forEach((t) => t.stop());
        } catch {
          // Camera will prompt later in room gesture overlay
        }
        return prewarmedMicStreamRef.current;
      }
    };

    prewarmedMicPromiseRef.current = prewarmMediaPermissions();

    const unlockMicCtx = () => {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!prewarmedMicCtxRef.current || prewarmedMicCtxRef.current.state === 'closed') {
        prewarmedMicCtxRef.current = new AudioCtx();
      }
      if (prewarmedMicCtxRef.current.state === 'suspended') {
        void prewarmedMicCtxRef.current.resume().catch(() => {});
      }
    };

    const onFirstGesture = () => {
      unlockMicCtx();
      if (scenePhaseRef.current === 'intro' && !introVoiceEndedRef.current) {
        giftSoundscape.unlockAudioContextOnly();
      } else {
        giftSoundscape.unlockAndStartRoom();
      }
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('touchstart', onFirstGesture, { passive: true });
    window.addEventListener('click', onFirstGesture, { passive: true });
    return () => {
      unmounted = true;
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('touchstart', onFirstGesture);
      window.removeEventListener('click', onFirstGesture);
      if (prewarmedMicStreamRef.current) {
        prewarmedMicStreamRef.current.getTracks().forEach((t) => t.stop());
        prewarmedMicStreamRef.current = null;
      }
      if (prewarmedMicCtxRef.current && prewarmedMicCtxRef.current.state !== 'closed') {
        void prewarmedMicCtxRef.current.close().catch(() => {});
        prewarmedMicCtxRef.current = null;
      }
      if (birthdayNoteTimerRef.current !== null) {
        clearTimeout(birthdayNoteTimerRef.current);
      }
      clearTransitionTimers();
      giftSoundscape.dispose();
    };
  }, [clearTransitionTimers]);

  const handleIntroAudioGesture = useCallback(() => {
    giftSoundscape.unlockAudioContextOnly();
  }, []);

  const handleIntroVoiceEnded = useCallback(() => {
    introVoiceEndedRef.current = true;
    giftSoundscape.playRoomAmbient(2600);
  }, []);

  const handleIntroVoiceReplay = useCallback(() => {
    introVoiceEndedRef.current = false;
    giftSoundscape.fadeOutRoomAmbient();
  }, []);

  const handleEnterRoomFromIntro = useCallback(() => {
    clearTransitionTimers();
    introVoiceEndedRef.current = true;
    giftSoundscape.unlockAndStartRoom();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      if (!prewarmedMicCtxRef.current || prewarmedMicCtxRef.current.state === 'closed') {
        prewarmedMicCtxRef.current = new AudioCtx();
      }
      if (prewarmedMicCtxRef.current.state === 'suspended') {
        void prewarmedMicCtxRef.current.resume().catch(() => {});
      }
    }
    if (!prewarmedMicStreamRef.current && navigator.mediaDevices?.getUserMedia) {
      prewarmedMicPromiseRef.current = navigator.mediaDevices
        .getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
          },
        })
        .catch(() => navigator.mediaDevices.getUserMedia({ audio: true }))
        .then((s) => {
          s.getAudioTracks().forEach((t) => {
            t.enabled = false;
          });
          prewarmedMicStreamRef.current = s;
          return s;
        })
        .catch(() => null);
    }
    setWhiteVeilOpacity(1);

    const t1 = window.setTimeout(() => {
      setScenePhase('cakeWish');
    }, 480);

    const t2 = window.setTimeout(() => {
      setWhiteVeilOpacity(0);
    }, 620);

    transitionTimersRef.current.push(t1, t2);
  }, [clearTransitionTimers]);

  const handleCakeLightsDimmed = useCallback(() => {
    setLampOn(false);
    setCrystalOn(false);
  }, []);

  const handleCakeWishComplete = useCallback(() => {
    setScenePhase('room');
  }, []);

  const enterAsciiScene = useCallback(() => {
    clearTransitionTimers();
    if (birthdayNoteTimerRef.current !== null) {
      clearTimeout(birthdayNoteTimerRef.current);
      birthdayNoteTimerRef.current = null;
    }
    setShowBunnyBirthdayNote(false);
    setActiveModal(null);
    setGestureEnabled(false);
    setScenePhase('celebrating');
    giftSoundscape.playCelebrationGlissando();
    giftSoundscape.startChristmasTrack();

    const t1 = window.setTimeout(() => {
      setScenePhase('transitionToAscii');
      setWhiteVeilOpacity(1);
    }, 2200);

    const t2 = window.setTimeout(() => {
      setScenePhase('ascii');
      setWhiteVeilOpacity(0);
    }, 3100);

    transitionTimersRef.current.push(t1, t2);
  }, [clearTransitionTimers]);

  const handlePlaceOrnament = useCallback(
    (id: OrnamentId) => {
      setPlacedOrnaments((prev) => {
        if (prev.includes(id)) return prev;
        const next = [...prev, id];
        if (next.length === 5) {
          enterAsciiScene();
        }
        return next;
      });
    },
    [enterAsciiScene],
  );

  const handleReturnToRoom = useCallback(() => {
    clearTransitionTimers();
    setScenePhase('transitionToRoom');
    setWhiteVeilOpacity(1);

    const t1 = window.setTimeout(() => {
      setPlacedOrnaments([]);
      setResetToken((n) => n + 1);
      giftSoundscape.playRoomAmbient();
      setScenePhase('room');
      setGestureEnabled(true);
      setWhiteVeilOpacity(0);
    }, 700);

    transitionTimersRef.current.push(t1);
  }, [clearTransitionTimers]);

  const handleToggleLamp = useCallback(() => {
    setLampOn((prev) => {
      const next = !prev;
      giftSoundscape.playLampToggleSound(next);
      return next;
    });
  }, []);

  const handleToggleCrystal = useCallback(() => {
    setCrystalOn((prev) => {
      const next = !prev;
      giftSoundscape.playCrystalToggleSound(next);
      return next;
    });
  }, []);

  const handleTuckBunny = useCallback(() => {
    setBunnyTucked(true);
    giftSoundscape.playNoteOpenChime();
    if (birthdayNoteTimerRef.current !== null) {
      clearTimeout(birthdayNoteTimerRef.current);
    }
    setBirthdayNoteKey((k) => k + 1);
    setShowBunnyBirthdayNote(true);
    birthdayNoteTimerRef.current = window.setTimeout(() => {
      setShowBunnyBirthdayNote(false);
      birthdayNoteTimerRef.current = null;
    }, 3000);
  }, []);

  const handleTriggerHearts = useCallback(() => {
    giftSoundscape.playNoteOpenChime();
    const createdIds: number[] = [];
    const nextBatch: HeartBubbleItem[] = Array.from({ length: 14 }, (_, idx) => {
      const id = bubbleIdRef.current++;
      createdIds.push(id);
      return {
        id,
        leftPercent: 8 + Math.random() * 84,
        size: 32 + Math.random() * 30,
        swayPx: (Math.random() - 0.5) * 95,
        durationSec: 4.6 + Math.random() * 2.1,
        delayMs: idx * 240 + Math.random() * 280,
      };
    });

    setHeartBubbles((prev) => [...prev.slice(-28), ...nextBatch]);

    const cleanupTimer = window.setTimeout(() => {
      const removeSet = new Set(createdIds);
      setHeartBubbles((prev) => prev.filter((item) => !removeSet.has(item.id)));
    }, 10500);
    transitionTimersRef.current.push(cleanupTimer);
  }, []);

  const handleToggleMute = useCallback(() => {
    giftSoundscape.unlockAndStartRoom();
    setMuted((prev) => {
      const next = !prev;
      giftSoundscape.setMuted(next);
      return next;
    });
  }, []);

  const persistPhotos = (nextPhotos: (string | null)[]) => {
    try {
      localStorage.setItem(STORAGE_PHOTOS_KEY, JSON.stringify(nextPhotos));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleUploadPhoto = useCallback((index: number, file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) return;
      setAssets((prev) => {
        const nextPhotos = [...prev.photoUrls];
        nextPhotos[index] = dataUrl;
        persistPhotos(nextPhotos);
        return { ...prev, photoUrls: nextPhotos };
      });
    };
    reader.readAsDataURL(file);
  }, []);

  /** Called when ✌ gesture captures a live snapshot from the webcam */
  const handleCaptureGesturePhoto = useCallback((dataUrl: string) => {
    giftSoundscape.playShutterSound();
    setAssets((prev) => {
      const nextPhotos = [...prev.photoUrls, dataUrl];
      persistPhotos(nextPhotos);
      return { ...prev, photoUrls: nextPhotos };
    });
  }, []);

  const handleDeletePhoto = useCallback((index: number) => {
    if (index < MAX_ALBUM_PHOTOS) return;
    setAssets((prev) => {
      if (index < 0 || index >= prev.photoUrls.length) return prev;
      const nextPhotos = [...prev.photoUrls];
      nextPhotos.splice(index, 1);
      persistPhotos(nextPhotos);
      return { ...prev, photoUrls: nextPhotos };
    });
  }, []);

  const showIntro = scenePhase === 'intro';
  const showRoom = scenePhase !== 'ascii' && scenePhase !== 'intro';
  const showAscii = scenePhase === 'ascii' || scenePhase === 'transitionToRoom';
  const activeNoteKey: NoteKey | null =
    activeModal === 'bed' || activeModal === 'star' || activeModal === 'calendar' ? activeModal : null;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#314334]">
      {showIntro && (
        <IntroGramophoneScene
          onFirstAudioGesture={handleIntroAudioGesture}
          onVoiceEnded={handleIntroVoiceEnded}
          onReplayVoice={handleIntroVoiceReplay}
          onEnterRoom={handleEnterRoomFromIntro}
        />
      )}

      {showRoom && (
        <>
          <RoomDioramaCanvas
            blurred={activeModal !== null || scenePhase === 'cakeWish'}
            lampOn={lampOn}
            crystalOn={crystalOn}
            bunnyTucked={bunnyTucked}
            placedOrnaments={placedOrnaments}
            resetToken={resetToken}
            photoUrls={assets.photoUrls}
            customArt={assets.customArt}
            onOpenModal={(target) => setActiveModal(target)}
            onToggleLamp={handleToggleLamp}
            onToggleCrystal={handleToggleCrystal}
            onTuckBunny={handleTuckBunny}
            onPlaceOrnament={handlePlaceOrnament}
            onGestureBridgeReady={(bridge) => {
              gestureBridgeRef.current = bridge;
            }}
          />

          <HeartBubblesOverlay bubbles={heartBubbles} />

          <BunnyBirthdayNote visible={showBunnyBirthdayNote} toastKey={birthdayNoteKey} />

          <StickyNoteModal
            noteKey={activeNoteKey}
            message={activeNoteKey ? assets.notes[activeNoteKey] : ''}
            onClose={() => setActiveModal(null)}
          />

          <PolaroidAlbumModal
            open={activeModal === 'album'}
            photoUrls={assets.photoUrls}
            onUploadPhoto={handleUploadPhoto}
            onDeletePhoto={handleDeletePhoto}
            onClose={() => setActiveModal(null)}
          />

          <GestureCameraOverlay
            enabled={gestureEnabled && activeModal === null && scenePhase === 'room'}
            gestureBridgeRef={gestureBridgeRef}
            onCapturePhoto={handleCaptureGesturePhoto}
            onTriggerHearts={handleTriggerHearts}
          />

          {activeModal === null && scenePhase === 'room' && (
            <GiftDock
              placedCount={placedOrnaments.length}
              muted={muted}
              onToggleMute={handleToggleMute}
            />
          )}
        </>
      )}

      {scenePhase === 'cakeWish' && (
        <BirthdayCakeWishScene
          prewarmedMicStreamRef={prewarmedMicStreamRef}
          prewarmedMicPromiseRef={prewarmedMicPromiseRef}
          prewarmedMicCtxRef={prewarmedMicCtxRef}
          onLightsDimmed={handleCakeLightsDimmed}
          onComplete={handleCakeWishComplete}
        />
      )}

      <AsciiSnowScene
        active={showAscii}
        gestureActive={scenePhase === 'ascii'}
        onReturnToRoom={handleReturnToRoom}
      />

      <div
        className="pointer-events-none fixed inset-0 z-40 bg-[#f8faf6] transition-opacity duration-800 ease-in-out"
        style={{ opacity: whiteVeilOpacity }}
        aria-hidden="true"
      />
    </main>
  );
}
