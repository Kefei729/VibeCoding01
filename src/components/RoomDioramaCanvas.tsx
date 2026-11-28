import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  drawCalendar2D,
  drawKawaiiStar2D,
  drawPolaroidCluster2D,
  drawRug2D,
  loadCutoutTextureFromUrl,
  SCENE1_ASSET_URLS,
} from '../scene1/illustrations2d';
import { createStarSpriteTexture } from '../scene1/proceduralTextures';
import { CustomRoomArtKey, HintProjection, ModalTarget, OrnamentId } from '../types/gift';
import { giftSoundscape } from '../audio/soundscape';

export interface RoomGestureBridge {
  onHandMove: (screenX: number, screenY: number) => void;
  onPinchDown: (screenX: number, screenY: number) => void;
  onPinchUp: (screenX: number, screenY: number) => void;
}

interface RoomDioramaCanvasProps {
  blurred: boolean;
  lampOn: boolean;
  crystalOn: boolean;
  bunnyTucked: boolean;
  placedOrnaments: OrnamentId[];
  resetToken: number;
  photoUrls: (string | null)[];
  customArt: Partial<Record<CustomRoomArtKey, string>>;
  onOpenModal: (target: ModalTarget) => void;
  onToggleLamp: () => void;
  onToggleCrystal: () => void;
  onTuckBunny: () => void;
  onPlaceOrnament: (id: OrnamentId) => void;
  onGestureBridgeReady?: (bridge: RoomGestureBridge | null) => void;
}

interface OrnamentState2D {
  id: OrnamentId;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  stringLine: THREE.Line;
  homePos: THREE.Vector3;
  treePos: THREE.Vector3;
  placed: boolean;
  dragging: boolean;
  snapBounce: number;
  homeScale: number;
  treeScale: number;
  currentScale: number;
}

interface SparkleParticle {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  color: THREE.Color;
}

const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _v3C = new THREE.Vector3();
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.6);
const _pointerNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

const ORNAMENT_IDS: OrnamentId[] = [
  'pinkStar',
  'redCreamBall',
  'greenBotanicalBall',
  'pinkFloralBall',
  'robinWreath',
];

const ORNAMENT_SPECS: Record<
  OrnamentId,
  {
    home: [number, number, number];
    tree: [number, number, number];
    homeScale: number;
    treeScale: number;
    width: number;
    height: number;
    lineColor: number;
    assetUrl: string;
  }
> = {
  pinkStar: {
    home: [-0.68, 2.18, 0.6],
    tree: [3.22, -0.78, 0.55],
    homeScale: 0.96,
    treeScale: 0.46,
    width: 1.05,
    height: 1.22,
    lineColor: 0xe6a8b8,
    assetUrl: SCENE1_ASSET_URLS.pinkStar,
  },
  redCreamBall: {
    home: [0.06, 2.58, 0.6],
    tree: [4.25, -0.45, 0.55],
    homeScale: 0.92,
    treeScale: 0.44,
    width: 1.0,
    height: 1.18,
    lineColor: 0xc24a4c,
    assetUrl: SCENE1_ASSET_URLS.redCreamBall,
  },
  greenBotanicalBall: {
    home: [0.78, 2.08, 0.6],
    tree: [3.55, 0.25, 0.55],
    homeScale: 0.9,
    treeScale: 0.44,
    width: 0.96,
    height: 1.22,
    lineColor: 0x9ab07f,
    assetUrl: SCENE1_ASSET_URLS.greenBotanicalBall,
  },
  pinkFloralBall: {
    home: [1.5, 2.52, 0.6],
    tree: [4.08, 0.72, 0.55],
    homeScale: 0.9,
    treeScale: 0.44,
    width: 0.96,
    height: 1.16,
    lineColor: 0xe4c67a,
    assetUrl: SCENE1_ASSET_URLS.pinkFloralBall,
  },
  robinWreath: {
    home: [2.22, 2.12, 0.6],
    tree: [3.62, 1.28, 0.55],
    homeScale: 0.98,
    treeScale: 0.48,
    width: 1.12,
    height: 1.18,
    lineColor: 0x8ea87c,
    assetUrl: SCENE1_ASSET_URLS.robinWreath,
  },
};

function createEmptyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 4;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSpritePlane(
  texture: THREE.Texture,
  width: number,
  height: number,
): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const geo = new THREE.PlaneGeometry(width, height);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}

function createWarmGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  g.addColorStop(0, 'rgba(255, 224, 140, 0.45)');
  g.addColorStop(0.5, 'rgba(255, 200, 110, 0.16)');
  g.addColorStop(1, 'rgba(255, 200, 110, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getDaysUntilChristmas(): number {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let xmas = new Date(now.getFullYear(), 11, 25);
  if (today > xmas) {
    xmas = new Date(now.getFullYear() + 1, 11, 25);
  }
  return Math.max(0, Math.round((xmas.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
}

export const RoomDioramaCanvas: React.FC<RoomDioramaCanvasProps> = ({
  blurred,
  lampOn,
  crystalOn,
  bunnyTucked,
  placedOrnaments,
  resetToken,
  photoUrls,
  customArt,
  onOpenModal,
  onToggleLamp,
  onToggleCrystal,
  onTuckBunny,
  onPlaceOrnament,
  onGestureBridgeReady,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hints, setHints] = useState<HintProjection[]>([]);
  const [contextLost, setContextLost] = useState(false);
  const [daysLeft, setDaysLeft] = useState<number>(() => getDaysUntilChristmas());

  useEffect(() => {
    const id = window.setInterval(() => {
      setDaysLeft(getDaysUntilChristmas());
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  const onOpenModalRef = useRef(onOpenModal);
  onOpenModalRef.current = onOpenModal;
  const onToggleLampRef = useRef(onToggleLamp);
  onToggleLampRef.current = onToggleLamp;
  const onToggleCrystalRef = useRef(onToggleCrystal);
  onToggleCrystalRef.current = onToggleCrystal;
  const onTuckBunnyRef = useRef(onTuckBunny);
  onTuckBunnyRef.current = onTuckBunny;
  const onPlaceOrnamentRef = useRef(onPlaceOrnament);
  onPlaceOrnamentRef.current = onPlaceOrnament;
  const onGestureBridgeReadyRef = useRef(onGestureBridgeReady);
  onGestureBridgeReadyRef.current = onGestureBridgeReady;

  const blurredRef = useRef(blurred);
  blurredRef.current = blurred;
  const lampOnRef = useRef(lampOn);
  lampOnRef.current = lampOn;
  const crystalOnRef = useRef(crystalOn);
  crystalOnRef.current = crystalOn;
  const bunnyTuckedRef = useRef(bunnyTucked);
  bunnyTuckedRef.current = bunnyTucked;
  const placedRef = useRef(placedOrnaments);
  placedRef.current = placedOrnaments;
  const customArtRef = useRef(customArt);
  customArtRef.current = customArt;

  const sceneApiRef = useRef<{
    updatePhotos: (urls: (string | null)[]) => void;
    updateLamp: (lit: boolean) => void;
    updateCrystal: (lit: boolean) => void;
    updateCustomArt: (art: Partial<Record<CustomRoomArtKey, string>>) => void;
    resetOrnaments: () => void;
    triggerCelebration: () => void;
  } | null>(null);

  useEffect(() => {
    const mountEl = containerRef.current;
    if (!mountEl) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = mountEl.clientWidth || window.innerWidth;
    const height = mountEl.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    mountEl.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x314334);

    const worldHeight = 7.6;
    const updateCamBounds = (w: number, h: number, cam: THREE.OrthographicCamera) => {
      const aspect = w / Math.max(1, h);
      const halfH = worldHeight / 2;
      const halfW = halfH * aspect;
      cam.left = -halfW;
      cam.right = halfW;
      cam.top = halfH;
      cam.bottom = -halfH;
      cam.updateProjectionMatrix();
    };

    const camera = new THREE.OrthographicCamera(-6, 6, 3.8, -3.8, 0.1, 30);
    updateCamBounds(width, height, camera);
    camera.position.set(0, 0, 10);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Smaller, softer background twinkling stars
    const starCount = 340;
    const starPositions = new Float32Array(starCount * 3);
    const starPhases = new Float32Array(starCount);
    const starSizes = new Float32Array(starCount);
    const starColors = new Float32Array(starCount * 3);
    const palette = [
      new THREE.Color(0xfbf0cc),
      new THREE.Color(0xf7df94),
      new THREE.Color(0xefe4c8),
      new THREE.Color(0xffffff),
    ];

    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 18;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 8.5;
      starPositions[i * 3 + 2] = -2.0 + Math.random() * 1.2;
      starPhases[i] = Math.random() * Math.PI * 2;
      starSizes[i] = 3.5 + Math.random() * 5.2;
      const c = palette[i % palette.length];
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));

    const starSpriteTex = createStarSpriteTexture();
    const starShaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uMap: { value: starSpriteTex },
        uPixelRatio: { value: renderer.getPixelRatio() },
      },
      vertexShader: `
        attribute float aPhase;
        attribute float aSize;
        attribute vec3 aColor;
        varying float vAlpha;
        varying vec3 vColor;
        uniform float uTime;
        uniform float uPixelRatio;
        void main() {
          vColor = aColor;
          vAlpha = 0.1 + 0.36 * (0.5 + 0.5 * sin(uTime * 1.3 + aPhase));
          vec3 p = position;
          p.y += sin(uTime * 0.14 + aPhase) * 0.04;
          p.x += cos(uTime * 0.11 + aPhase) * 0.03;
          gl_PointSize = aSize * uPixelRatio;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying float vAlpha;
        varying vec3 vColor;
        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          if (tex.a < 0.04) discard;
          gl_FragColor = vec4(vColor * tex.rgb, tex.a * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const starPoints = new THREE.Points(starGeo, starShaderMat);
    scene.add(starPoints);

    // Golden Star Garland Lights (upper wall)
    const garlandMesh = makeSpritePlane(createEmptyTexture(), 4.8, 2.08);
    garlandMesh.position.set(-3.0, 2.75, -0.15);
    scene.add(garlandMesh);

    const warmGlowTex = createWarmGlowTexture();
    const garlandGlowMesh = makeSpritePlane(warmGlowTex, 4.5, 1.85);
    garlandGlowMesh.position.set(-3.0, 2.65, -0.18);
    garlandGlowMesh.material.blending = THREE.AdditiveBlending;
    garlandGlowMesh.material.opacity = 0.35;
    scene.add(garlandGlowMesh);

    const calendarTex = drawCalendar2D(maxAniso);
    const calendarMesh = makeSpritePlane(calendarTex, 1.15, 1.3);
    calendarMesh.position.set(-2.65, 0.92, 0.14);
    calendarMesh.userData = { interactiveType: 'modal', modalTarget: 'calendar' as ModalTarget };
    scene.add(calendarMesh);

    const rugTex = drawRug2D(maxAniso);
    const rugMesh = makeSpritePlane(rugTex, 5.1, 2.7);
    rugMesh.position.set(-2.05, -2.08, 0.0);
    scene.add(rugMesh);

    // Warm room glow overlay when Desk Lamp is ON
    const lampRoomGlow = makeSpritePlane(warmGlowTex, 7.6, 7.6);
    lampRoomGlow.position.set(-0.35, -0.45, 0.06);
    lampRoomGlow.material.blending = THREE.AdditiveBlending;
    lampRoomGlow.material.opacity = lampOnRef.current ? 0.92 : 0;
    scene.add(lampRoomGlow);

    // Local warm glow around the nightstand lampshade
    const lampShadeGlowMesh = makeSpritePlane(warmGlowTex, 2.55, 2.55);
    lampShadeGlowMesh.position.set(-0.27, -0.08, 0.24);
    lampShadeGlowMesh.material.blending = THREE.AdditiveBlending;
    lampShadeGlowMesh.material.opacity = lampOnRef.current ? 0.95 : 0;
    scene.add(lampShadeGlowMesh);

    // Star of Bethlehem additive halo + star flare at tree apex (lights up with the desk lamp!)
    const treeStarGlowMesh = makeSpritePlane(warmGlowTex, 2.55, 2.55);
    treeStarGlowMesh.position.set(3.55, 1.72, 0.22);
    treeStarGlowMesh.material.blending = THREE.AdditiveBlending;
    treeStarGlowMesh.material.opacity = lampOnRef.current ? 1.0 : 0;
    scene.add(treeStarGlowMesh);

    const treeStarCoreMesh = makeSpritePlane(starSpriteTex, 1.15, 1.15);
    treeStarCoreMesh.position.set(3.55, 1.72, 0.24);
    treeStarCoreMesh.material.blending = THREE.AdditiveBlending;
    treeStarCoreMesh.material.color.setHex(0xfff1b8);
    treeStarCoreMesh.material.opacity = lampOnRef.current ? 0.92 : 0;
    scene.add(treeStarCoreMesh);

    // Left-side Crystal Snow Globe positioned down near the rug's Y level (clickable/pinchable to light up!)
    const crystalPos = new THREE.Vector3(-4.95, -2.05, 0.28);
    const crystalMesh = makeSpritePlane(createEmptyTexture(), 1.32, 1.52);
    crystalMesh.position.copy(crystalPos);
    crystalMesh.userData = { interactiveType: 'crystal' };
    scene.add(crystalMesh);

    const crystalGlowMesh = makeSpritePlane(warmGlowTex, 2.65, 2.65);
    crystalGlowMesh.position.set(crystalPos.x, crystalPos.y + 0.14, 0.24);
    crystalGlowMesh.material.blending = THREE.AdditiveBlending;
    crystalGlowMesh.material.opacity = crystalOnRef.current ? 1.0 : 0;
    scene.add(crystalGlowMesh);

    // Tiny twinkling snow-sparkles inside the lit crystal snow globe
    const crystalFlakeGeo = new THREE.PlaneGeometry(0.1, 0.1);
    const crystalFlakeMat = new THREE.MeshBasicMaterial({
      map: starSpriteTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: new THREE.Color(0xfff5cc),
    });
    const crystalFlakes = Array.from({ length: 10 }, () => {
      const m = new THREE.Mesh(crystalFlakeGeo, crystalFlakeMat.clone());
      m.position.set(crystalPos.x, crystalPos.y + 0.14, 0.34);
      m.visible = crystalOnRef.current;
      scene.add(m);
      return m;
    });

    // Vintage Sage-Green Iron Bed with Patchwork Quilt (in front of the bedside desk in Z)
    const bedMesh = makeSpritePlane(createEmptyTexture(), 3.55, 3.65);
    bedMesh.position.set(-2.15, -1.15, 0.20);
    bedMesh.userData = { interactiveType: 'modal', modalTarget: 'bed' as ModalTarget };
    scene.add(bedMesh);

    // Wooden Guitar leaning beside the bed (clickable / strum-interactive!)
    const guitarBasePos = new THREE.Vector3(-3.92, -1.72, 0.34);
    const guitarBaseRot = -0.14;
    const guitarMesh = makeSpritePlane(createEmptyTexture(), 0.94, 1.56);
    guitarMesh.position.copy(guitarBasePos);
    guitarMesh.rotation.z = guitarBaseRot;
    guitarMesh.userData = { interactiveType: 'guitar' };
    scene.add(guitarMesh);

    // Vibrating guitar string shimmer overlay
    const guitarStringLines: THREE.Line[] = [-0.045, -0.015, 0.015, 0.045].map((dx) => {
      const pts = [new THREE.Vector3(dx, -0.36, 0.02), new THREE.Vector3(dx, 0.44, 0.02)];
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: 0xfef3c7,
        transparent: true,
        opacity: 0,
      });
      const line = new THREE.Line(geo, mat);
      guitarMesh.add(line);
      return line;
    });

    // Vintage Nightstand / Desk & Floral Table Lamp (aligned back near headboard rail, mostly visible right of bed)
    const lampMesh = makeSpritePlane(createEmptyTexture(), 1.56, 2.46);
    lampMesh.position.set(-0.35, -0.72, 0.12);
    lampMesh.material.color.setHex(lampOnRef.current ? 0xffffff : 0xd8d6ce);
    lampMesh.userData = { interactiveType: 'lamp' };
    scene.add(lampMesh);

    // Kawaii Star (opens sticky note modal!)
    const kawaiiStarTex = drawKawaiiStar2D(maxAniso);
    const kawaiiStarMesh = makeSpritePlane(kawaiiStarTex, 1.15, 1.15);
    const kawaiiStarBaseY = 0.85;
    kawaiiStarMesh.position.set(-4.12, kawaiiStarBaseY, 0.2);
    kawaiiStarMesh.userData = { interactiveType: 'modal', modalTarget: 'star' as ModalTarget };
    scene.add(kawaiiStarMesh);

    // Fluffy Crowned Lop-Eared Plush Bunny (on the right side of the rug, further from the bed)
    const bunnyMesh = makeSpritePlane(createEmptyTexture(), 1.16, 1.16);
    const bunnyHomePos = new THREE.Vector3(0.12, -2.32, 0.38);
    const bunnyBedPos = new THREE.Vector3(-2.15, -1.05, 0.28);
    let bunnyDragging = false;
    let bunnyScale = bunnyTuckedRef.current ? 0.72 : 1.0;
    bunnyMesh.position.copy(bunnyTuckedRef.current ? bunnyBedPos : bunnyHomePos);
    bunnyMesh.scale.setScalar(bunnyScale);
    bunnyMesh.rotation.z = bunnyTuckedRef.current ? -0.22 : 0;
    bunnyMesh.userData = { interactiveType: 'bunny' };
    scene.add(bunnyMesh);

    // Polaroids
    const polaroidTex = drawPolaroidCluster2D(null, null, maxAniso);
    const polaroidsMesh = makeSpritePlane(polaroidTex, 2.05, 2.16);
    polaroidsMesh.position.set(1.32, -0.58, 0.28);
    polaroidsMesh.userData = { interactiveType: 'modal', modalTarget: 'album' as ModalTarget };
    scene.add(polaroidsMesh);

    // Christmas Tree (uploaded hand-drawn watercolor illustration)
    const treeMesh = makeSpritePlane(createEmptyTexture(), 4.75, 5.42);
    treeMesh.position.set(3.72, -0.52, 0.18);
    scene.add(treeMesh);

    // 5 Hanging Ornaments
    const ornamentStates: OrnamentState2D[] = ORNAMENT_IDS.map((id) => {
      const spec = ORNAMENT_SPECS[id];
      const mesh = makeSpritePlane(createEmptyTexture(), spec.width, spec.height);
      mesh.position.set(...spec.home);
      mesh.scale.setScalar(spec.homeScale);
      mesh.userData = { interactiveType: 'ornament', ornamentId: id };
      scene.add(mesh);

      const linePoints = [
        new THREE.Vector3(spec.home[0], 4.2, spec.home[2] - 0.02),
        new THREE.Vector3(spec.home[0], spec.home[1] + 0.36, spec.home[2] - 0.02),
      ];
      const lineGeo = new THREE.BufferGeometry().setFromPoints(linePoints);
      const lineMat = new THREE.LineBasicMaterial({
        color: spec.lineColor,
        transparent: true,
        opacity: 0.85,
      });
      const stringLine = new THREE.Line(lineGeo, lineMat);
      scene.add(stringLine);

      return {
        id,
        mesh,
        stringLine,
        homePos: new THREE.Vector3(...spec.home),
        treePos: new THREE.Vector3(...spec.tree),
        placed: placedRef.current.includes(id),
        dragging: false,
        snapBounce: 0,
        homeScale: spec.homeScale,
        treeScale: spec.treeScale,
        currentScale: spec.homeScale,
      };
    });

    for (const st of ornamentStates) {
      if (st.placed) {
        st.mesh.position.copy(st.treePos);
        st.currentScale = st.treeScale;
        st.mesh.scale.setScalar(st.treeScale);
        st.stringLine.visible = false;
      }
    }

    // Sparkle burst pool
    const sparklePoolSize = 42;
    const sparkleGeo = new THREE.PlaneGeometry(0.18, 0.18);
    const sparkleMat = new THREE.MeshBasicMaterial({
      map: starSpriteTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sparkleMesh = new THREE.InstancedMesh(sparkleGeo, sparkleMat, sparklePoolSize);
    sparkleMesh.frustumCulled = false;
    scene.add(sparkleMesh);

    const sparkles: SparkleParticle[] = Array.from({ length: sparklePoolSize }, () => ({
      active: false,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      life: 0,
      maxLife: 1,
      color: new THREE.Color(0xffe194),
    }));
    const _sparkDummy = new THREE.Object3D();
    for (let i = 0; i < sparklePoolSize; i++) {
      _sparkDummy.scale.setScalar(0);
      _sparkDummy.updateMatrix();
      sparkleMesh.setMatrixAt(i, _sparkDummy.matrix);
    }
    sparkleMesh.instanceMatrix.needsUpdate = true;

    function spawnBurst(origin: THREE.Vector3, count: number, spread = 2.0): void {
      let spawned = 0;
      const burstColors = [0xffe599, 0xfda4af, 0xfff8e1, 0x9ae6b4];
      for (let i = 0; i < sparkles.length && spawned < count; i++) {
        const sp = sparkles[i];
        if (!sp.active) {
          sp.active = true;
          sp.pos.set(origin.x, origin.y, 0.8);
          const theta = Math.random() * Math.PI * 2;
          const speed = (0.45 + Math.random() * 0.95) * spread;
          sp.vel.set(Math.cos(theta) * speed, Math.sin(theta) * speed + 0.7, 0);
          sp.life = 0;
          sp.maxLife = 0.7 + Math.random() * 0.5;
          sp.color.setHex(burstColors[spawned % burstColors.length]);
          sparkleMesh.setColorAt(i, sp.color);
          spawned++;
        }
      }
      if (sparkleMesh.instanceColor) sparkleMesh.instanceColor.needsUpdate = true;
    }

    const loadImageEl = (url: string | null): Promise<HTMLImageElement | null> => {
      if (!url) return Promise.resolve(null);
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = url;
      });
    };

    const artMeshMap: Record<
      CustomRoomArtKey,
      { mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; aspect: number }
    > = {
      tree: { mesh: treeMesh, aspect: 4.75 / 5.42 },
      bed: { mesh: bedMesh, aspect: 3.55 / 3.65 },
      rug: { mesh: rugMesh, aspect: 5.1 / 2.7 },
      star: { mesh: kawaiiStarMesh, aspect: 1 },
      lamp: { mesh: lampMesh, aspect: 1.56 / 2.46 },
      bunny: { mesh: bunnyMesh, aspect: 1 },
      calendar: { mesh: calendarMesh, aspect: 1.15 / 1.3 },
      crystal: { mesh: crystalMesh, aspect: 1.32 / 1.52 },
      guitar: { mesh: guitarMesh, aspect: 0.94 / 1.56 },
      garland: { mesh: garlandMesh, aspect: 4.8 / 2.08 },
      pinkStar: { mesh: ornamentStates[0].mesh, aspect: ORNAMENT_SPECS.pinkStar.width / ORNAMENT_SPECS.pinkStar.height },
      redCreamBall: { mesh: ornamentStates[1].mesh, aspect: ORNAMENT_SPECS.redCreamBall.width / ORNAMENT_SPECS.redCreamBall.height },
      greenBotanicalBall: { mesh: ornamentStates[2].mesh, aspect: ORNAMENT_SPECS.greenBotanicalBall.width / ORNAMENT_SPECS.greenBotanicalBall.height },
      pinkFloralBall: { mesh: ornamentStates[3].mesh, aspect: ORNAMENT_SPECS.pinkFloralBall.width / ORNAMENT_SPECS.pinkFloralBall.height },
      robinWreath: { mesh: ornamentStates[4].mesh, aspect: ORNAMENT_SPECS.robinWreath.width / ORNAMENT_SPECS.robinWreath.height },
    };

    const applyTextureToMesh = (
      mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>,
      tex: THREE.Texture,
    ) => {
      mesh.material.map?.dispose();
      mesh.material.map = tex;
      mesh.material.needsUpdate = true;
    };

    // Load default cutout illustrations for all uploaded watercolor assets
    const defaultAssetEntries: [CustomRoomArtKey, string][] = [
      ['tree', SCENE1_ASSET_URLS.tree],
      ['garland', SCENE1_ASSET_URLS.garland],
      ['crystal', SCENE1_ASSET_URLS.crystal],
      ['guitar', SCENE1_ASSET_URLS.guitar],
      ['bed', SCENE1_ASSET_URLS.bed],
      ['bunny', SCENE1_ASSET_URLS.bunny],
      ['lamp', SCENE1_ASSET_URLS.lamp],
      ...ORNAMENT_IDS.map((id) => [id, ORNAMENT_SPECS[id].assetUrl] as [CustomRoomArtKey, string]),
    ];

    defaultAssetEntries.forEach(([key, url]) => {
      if (!customArtRef.current[key]) {
        const entry = artMeshMap[key];
        loadCutoutTextureFromUrl(url, entry.aspect, maxAniso, (tex) => {
          if (!customArtRef.current[key] && !disposed) {
            applyTextureToMesh(entry.mesh, tex);
          } else {
            tex.dispose();
          }
        });
      }
    });

    sceneApiRef.current = {
      updatePhotos: (urls) => {
        const valid = urls.filter((u): u is string => Boolean(u));
        const frontUrl = valid.length > 0 ? valid[valid.length - 1] : null;
        const backUrl = valid.length > 1 ? valid[valid.length - 2] : frontUrl;
        void Promise.all([loadImageEl(frontUrl), loadImageEl(backUrl)]).then(([frontImg, backImg]) => {
          if (!disposed) {
            applyTextureToMesh(polaroidsMesh, drawPolaroidCluster2D(frontImg, backImg, maxAniso));
          }
        });
      },
      updateLamp: (lit) => {
        if (lit) {
          spawnBurst(new THREE.Vector3(-0.27, -0.08, 0.8), 12, 1.3);
          spawnBurst(new THREE.Vector3(3.55, 1.72, 0.8), 18, 1.4);
        }
      },
      updateCrystal: (lit) => {
        if (lit) {
          spawnBurst(new THREE.Vector3(crystalPos.x, crystalPos.y + 0.2, 0.8), 20, 1.45);
        }
      },
      updateCustomArt: (art) => {
        (Object.keys(artMeshMap) as CustomRoomArtKey[]).forEach((k) => {
          const url = art[k];
          if (url) {
            const entry = artMeshMap[k];
            loadCutoutTextureFromUrl(url, entry.aspect, maxAniso, (tex) => {
              if (!disposed) {
                applyTextureToMesh(entry.mesh, tex);
              } else {
                tex.dispose();
              }
            });
          }
        });
      },
      resetOrnaments: () => {
        for (const st of ornamentStates) {
          st.placed = false;
          st.dragging = false;
          st.snapBounce = 0;
          st.stringLine.visible = true;
        }
      },
      triggerCelebration: () => {
        spawnBurst(new THREE.Vector3(3.72, 0.2, 0.8), 34, 2.5);
        spawnBurst(new THREE.Vector3(3.72, 1.85, 0.8), 16, 1.9);
      },
    };

    if (photoUrls.some(Boolean)) {
      sceneApiRef.current.updatePhotos(photoUrls);
    }
    if (Object.keys(customArt).length > 0) {
      sceneApiRef.current.updateCustomArt(customArt);
    }

    const hoverables: { key: string; mesh: THREE.Mesh; baseScale: number }[] = [
      { key: 'bed', mesh: bedMesh, baseScale: 1 },
      { key: 'star', mesh: kawaiiStarMesh, baseScale: 1 },
      { key: 'calendar', mesh: calendarMesh, baseScale: 1 },
      { key: 'album', mesh: polaroidsMesh, baseScale: 1 },
      { key: 'lamp', mesh: lampMesh, baseScale: 1 },
      { key: 'crystal', mesh: crystalMesh, baseScale: 1 },
      { key: 'guitar', mesh: guitarMesh, baseScale: 1 },
    ];
    const pickTargets: THREE.Object3D[] = [
      bedMesh,
      kawaiiStarMesh,
      calendarMesh,
      polaroidsMesh,
      lampMesh,
      crystalMesh,
      guitarMesh,
      bunnyMesh,
      ...ornamentStates.map((o) => o.mesh),
    ];

    let guitarPluckStrength = 0;
    let guitarStringIndex = 0;
    let lastGuitarStrumAt = 0;
    const pluckGuitar = () => {
      const now = performance.now();
      if (now - lastGuitarStrumAt < 130) return;
      lastGuitarStrumAt = now;
      guitarPluckStrength = 1.0;
      giftSoundscape.playGuitarPluck(guitarStringIndex++);
      spawnBurst(new THREE.Vector3(guitarBasePos.x, guitarBasePos.y - 0.12, 0.72), 9, 1.15);
    };

    let hoveredKey: string | null = null;
    let hoveredOrnamentId: OrnamentId | null = null;
    let activeDrag: OrnamentState2D | null = null;
    let pointerDownPos = { x: 0, y: 0 };
    let parallaxTarget = { x: 0, y: 0 };
    let parallaxCurrent = { x: 0, y: 0 };
    let lastRaycastTime = 0;

    function pickVisibleHit(hits: THREE.Intersection[]): THREE.Intersection | null {
      if (hits.length === 0) return null;
      if (hits.length === 1) return hits[0];
      for (const hit of hits) {
        const mesh = hit.object as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
        const img = mesh.material?.map?.image;
        if (img instanceof HTMLCanvasElement && hit.uv) {
          const ctx = img.getContext('2d');
          if (ctx) {
            const px = Math.min(img.width - 1, Math.max(0, Math.floor(hit.uv.x * img.width)));
            const py = Math.min(img.height - 1, Math.max(0, Math.floor((1 - hit.uv.y) * img.height)));
            const alpha = ctx.getImageData(px, py, 1, 1).data[3];
            if (alpha > 18) return hit;
            continue;
          }
        }
        return hit;
      }
      return hits[0];
    }

    function screenToNdc(clientX: number, clientY: number): { nx: number; ny: number } {
      const rect = renderer.domElement.getBoundingClientRect();
      return {
        nx: ((clientX - rect.left) / rect.width) * 2 - 1,
        ny: -((clientY - rect.top) / rect.height) * 2 + 1,
      };
    }

    function beginDragAt(clientX: number, clientY: number, pointerId?: number): boolean {
      const { nx, ny } = screenToNdc(clientX, clientY);
      _pointerNdc.set(nx, ny);
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(pickTargets, false);
      const hit = pickVisibleHit(hits);
      if (!hit) return false;

      const obj = hit.object;
      if (obj.userData.interactiveType === 'bunny' && !bunnyTuckedRef.current) {
        bunnyDragging = true;
        if (pointerId !== undefined) renderer.domElement.setPointerCapture(pointerId);
        renderer.domElement.style.cursor = 'grabbing';
        return true;
      }
      if (obj.userData.interactiveType === 'ornament') {
        const id = obj.userData.ornamentId as OrnamentId;
        const st = ornamentStates.find((o) => o.id === id);
        if (st && !st.placed) {
          activeDrag = st;
          st.dragging = true;
          st.stringLine.visible = false;
          if (pointerId !== undefined) renderer.domElement.setPointerCapture(pointerId);
          renderer.domElement.style.cursor = 'grabbing';
          return true;
        }
      }
      return false;
    }

    function moveDragAt(clientX: number, clientY: number): void {
      const { nx, ny } = screenToNdc(clientX, clientY);
      parallaxTarget.x = nx * 0.16;
      parallaxTarget.y = ny * 0.09;

      if (bunnyDragging) {
        _pointerNdc.set(nx, ny);
        _raycaster.setFromCamera(_pointerNdc, camera);
        if (_raycaster.ray.intersectPlane(_dragPlane, _v3A)) {
          bunnyMesh.position.x = THREE.MathUtils.clamp(_v3A.x, -5.8, 5.8);
          bunnyMesh.position.y = THREE.MathUtils.clamp(_v3A.y, -3.2, 3.2);
          bunnyMesh.position.z = 0.65;
        }
        return;
      }

      if (activeDrag) {
        _pointerNdc.set(nx, ny);
        _raycaster.setFromCamera(_pointerNdc, camera);
        if (_raycaster.ray.intersectPlane(_dragPlane, _v3A)) {
          activeDrag.mesh.position.x = THREE.MathUtils.clamp(_v3A.x, -5.8, 5.8);
          activeDrag.mesh.position.y = THREE.MathUtils.clamp(_v3A.y, -3.2, 3.2);
        }
      }
    }

    function endDragAt(clientX: number, clientY: number, pointerId?: number, allowClick = true): void {
      if (bunnyDragging) {
        bunnyDragging = false;
        if (pointerId !== undefined) {
          try {
            renderer.domElement.releasePointerCapture(pointerId);
          } catch {
            // ignore
          }
        }
        renderer.domElement.style.cursor = 'default';

        // Check if bunny was dropped over the bed duvet
        const bx = bunnyMesh.position.x;
        const by = bunnyMesh.position.y;
        const inBedZone = bx >= -3.8 && bx <= -0.4 && by >= -2.55 && by <= 0.45;
        if (inBedZone) {
          spawnBurst(bunnyBedPos, 16, 1.5);
          giftSoundscape.playOrnamentSnapChime();
          onTuckBunnyRef.current();
        }
        return;
      }

      if (activeDrag) {
        const st = activeDrag;
        activeDrag = null;
        st.dragging = false;
        if (pointerId !== undefined) {
          try {
            renderer.domElement.releasePointerCapture(pointerId);
          } catch {
            // ignore
          }
        }
        renderer.domElement.style.cursor = 'default';

        const px = st.mesh.position.x;
        const py = st.mesh.position.y;
        const inTreeZone = px >= 1.65 && px <= 5.85 && py >= -2.9 && py <= 2.4;
        if (inTreeZone) {
          st.placed = true;
          st.snapBounce = 1.0;
          st.stringLine.visible = false;
          spawnBurst(st.treePos, 18, 1.8);
          giftSoundscape.playOrnamentSnapChime();
          onPlaceOrnamentRef.current(st.id);
        } else {
          st.stringLine.visible = true;
        }
        return;
      }

      if (!allowClick || blurredRef.current) return;

      const { nx, ny } = screenToNdc(clientX, clientY);
      _pointerNdc.set(nx, ny);
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(pickTargets, false);
      const hit = pickVisibleHit(hits);
      if (hit) {
        const obj = hit.object;
        if (obj.userData.interactiveType === 'modal') {
          const target = obj.userData.modalTarget as ModalTarget;
          giftSoundscape.playNoteOpenChime();
          onOpenModalRef.current(target);
        } else if (obj.userData.interactiveType === 'lamp') {
          onToggleLampRef.current();
        } else if (obj.userData.interactiveType === 'crystal') {
          onToggleCrystalRef.current();
        } else if (obj.userData.interactiveType === 'guitar') {
          pluckGuitar();
        }
      }
    }

    // Register webcam hand gesture bridge
    onGestureBridgeReadyRef.current?.({
      onHandMove: (sx, sy) => {
        if (blurredRef.current) return;
        moveDragAt(sx, sy);
        if (!activeDrag && !bunnyDragging) {
          const { nx, ny } = screenToNdc(sx, sy);
          _pointerNdc.set(nx, ny);
          _raycaster.setFromCamera(_pointerNdc, camera);
          if (_raycaster.ray.intersectPlane(_dragPlane, _v3A)) {
            if (Math.hypot(_v3A.x - guitarBasePos.x, _v3A.y - guitarBasePos.y) < 0.72) {
              pluckGuitar();
            }
          }
        }
      },
      onPinchDown: (sx, sy) => {
        if (blurredRef.current) return;
        const startedDrag = beginDragAt(sx, sy);
        if (!startedDrag) {
          // If pinching over the desk lamp, crystal snow globe, or guitar, trigger its interaction!
          const { nx, ny } = screenToNdc(sx, sy);
          _pointerNdc.set(nx, ny);
          _raycaster.setFromCamera(_pointerNdc, camera);
          const hits = _raycaster.intersectObjects([lampMesh, crystalMesh, guitarMesh], false);
          if (hits.length > 0) {
            const kind = hits[0].object.userData.interactiveType;
            if (kind === 'lamp') onToggleLampRef.current();
            else if (kind === 'crystal') onToggleCrystalRef.current();
            else if (kind === 'guitar') pluckGuitar();
          }
        }
      },
      onPinchUp: (sx, sy) => {
        endDragAt(sx, sy, undefined, false);
      },
    });

    const onPointerDown = (e: PointerEvent) => {
      giftSoundscape.unlockAndStartRoom();
      if (blurredRef.current) return;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      beginDragAt(e.clientX, e.clientY, e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (blurredRef.current) {
        hoveredKey = null;
        hoveredOrnamentId = null;
        renderer.domElement.style.cursor = 'default';
        return;
      }

      moveDragAt(e.clientX, e.clientY);
      if (activeDrag || bunnyDragging) return;

      const now = performance.now();
      if (now - lastRaycastTime < 35) return;
      lastRaycastTime = now;

      const { nx, ny } = screenToNdc(e.clientX, e.clientY);
      _pointerNdc.set(nx, ny);
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(pickTargets, false);
      const hit = pickVisibleHit(hits);
      hoveredKey = null;
      hoveredOrnamentId = null;

      if (hit) {
        const obj = hit.object;
        if (obj.userData.interactiveType === 'modal') {
          hoveredKey = obj.userData.modalTarget as string;
          renderer.domElement.style.cursor = 'pointer';
        } else if (obj.userData.interactiveType === 'lamp') {
          hoveredKey = 'lamp';
          renderer.domElement.style.cursor = 'pointer';
        } else if (obj.userData.interactiveType === 'crystal') {
          hoveredKey = 'crystal';
          renderer.domElement.style.cursor = 'pointer';
        } else if (obj.userData.interactiveType === 'guitar') {
          if (hoveredKey !== 'guitar') {
            pluckGuitar();
          }
          hoveredKey = 'guitar';
          renderer.domElement.style.cursor = 'pointer';
        } else if (obj.userData.interactiveType === 'bunny' && !bunnyTuckedRef.current) {
          hoveredKey = 'bunny';
          renderer.domElement.style.cursor = 'grab';
        } else if (obj.userData.interactiveType === 'ornament') {
          const id = obj.userData.ornamentId as OrnamentId;
          const st = ornamentStates.find((o) => o.id === id);
          if (st && !st.placed) {
            hoveredOrnamentId = id;
            renderer.domElement.style.cursor = 'grab';
          } else {
            renderer.domElement.style.cursor = 'default';
          }
        }
      } else {
        renderer.domElement.style.cursor = 'default';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      endDragAt(e.clientX, e.clientY, e.pointerId, dist <= 8);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!mountEl) return;
      const w = mountEl.clientWidth || window.innerWidth;
      const h = mountEl.clientHeight || window.innerHeight;
      updateCamBounds(w, h, camera);
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let lastHintSync = 0;
    const clock = new THREE.Clock();

    function projectHint(
      id: string,
      label: string,
      worldX: number,
      worldY: number,
      worldZ: number,
      highlighted: boolean,
      kind: 'click' | 'drag',
      viewW: number,
      viewH: number,
    ): HintProjection {
      _v3B.set(worldX, worldY, worldZ).project(camera);
      return {
        id,
        label,
        x: ((_v3B.x + 1) / 2) * viewW,
        y: (-(_v3B.y - 1) / 2) * viewH,
        visible: !blurredRef.current,
        highlighted,
        kind,
      };
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      starShaderMat.uniforms.uTime.value = elapsed;

      parallaxCurrent.x = THREE.MathUtils.damp(parallaxCurrent.x, parallaxTarget.x, 4.5, dt);
      parallaxCurrent.y = THREE.MathUtils.damp(parallaxCurrent.y, parallaxTarget.y, 4.5, dt);
      camera.position.set(parallaxCurrent.x, parallaxCurrent.y, 10);

      kawaiiStarMesh.position.y = kawaiiStarBaseY + Math.abs(Math.sin(elapsed * 2.0)) * 0.09;
      kawaiiStarMesh.rotation.z = Math.sin(elapsed * 1.5) * 0.07;

      const targetGlow = lampOnRef.current ? 0.9 + Math.sin(elapsed * 2.5) * 0.05 : 0;
      lampRoomGlow.material.opacity = THREE.MathUtils.damp(lampRoomGlow.material.opacity, targetGlow, 6, dt);
      lampShadeGlowMesh.material.opacity = THREE.MathUtils.damp(
        lampShadeGlowMesh.material.opacity,
        lampOnRef.current ? 0.96 + Math.sin(elapsed * 2.8) * 0.06 : 0,
        7,
        dt,
      );
      const starTargetGlow = lampOnRef.current ? 1.0 + Math.sin(elapsed * 3.4) * 0.08 : 0;
      treeStarGlowMesh.material.opacity = THREE.MathUtils.damp(
        treeStarGlowMesh.material.opacity,
        starTargetGlow,
        7,
        dt,
      );
      treeStarGlowMesh.scale.setScalar(1 + Math.sin(elapsed * 2.9) * 0.09);
      treeStarCoreMesh.material.opacity = THREE.MathUtils.damp(
        treeStarCoreMesh.material.opacity,
        lampOnRef.current ? 0.92 + Math.sin(elapsed * 4.1) * 0.08 : 0,
        7,
        dt,
      );
      treeStarCoreMesh.scale.setScalar(1 + Math.sin(elapsed * 3.5) * 0.12);
      const targetLampTint = lampOnRef.current ? 1.0 : 0.84;
      const curTint = THREE.MathUtils.damp(lampMesh.material.color.r, targetLampTint, 7, dt);
      lampMesh.material.color.setRGB(curTint, curTint * (lampOnRef.current ? 0.99 : 0.985), curTint * (lampOnRef.current ? 0.96 : 0.95));
      const treeTint = THREE.MathUtils.damp(treeMesh.material.color.r, lampOnRef.current ? 1.0 : 0.91, 6, dt);
      treeMesh.material.color.setRGB(treeTint, treeTint, treeTint * (lampOnRef.current ? 0.98 : 0.97));

      garlandGlowMesh.material.opacity = 0.24 + 0.14 * (0.5 + 0.5 * Math.sin(elapsed * 2.2));

      // Crystal Snow Globe glow + gently swirling inner snow crystals when lit
      const targetCrystalGlow = crystalOnRef.current ? 0.96 + Math.sin(elapsed * 3.1) * 0.08 : 0;
      crystalGlowMesh.material.opacity = THREE.MathUtils.damp(
        crystalGlowMesh.material.opacity,
        targetCrystalGlow,
        6,
        dt,
      );
      crystalFlakes.forEach((fl, idx) => {
        fl.visible = crystalGlowMesh.material.opacity > 0.04;
        if (fl.visible) {
          const a = elapsed * (0.8 + (idx % 3) * 0.35) + idx * 0.9;
          const rX = 0.12 + (idx % 4) * 0.075;
          const rY = 0.1 + ((idx + 1) % 3) * 0.09;
          fl.position.x = crystalPos.x + Math.cos(a) * rX;
          fl.position.y = crystalPos.y + 0.14 + Math.sin(a * 1.15) * rY;
          (fl.material as THREE.MeshBasicMaterial).opacity =
            crystalGlowMesh.material.opacity * (0.45 + 0.45 * Math.sin(elapsed * 4 + idx));
        }
      });

      // Guitar pluck vibration + shimmering string ripples
      if (guitarPluckStrength > 0.002) {
        guitarPluckStrength = THREE.MathUtils.damp(guitarPluckStrength, 0, 5.2, dt);
        guitarMesh.rotation.z = guitarBaseRot + Math.sin(elapsed * 44) * 0.1 * guitarPluckStrength;
        guitarMesh.position.x = guitarBasePos.x + Math.sin(elapsed * 52) * 0.03 * guitarPluckStrength;
        guitarMesh.position.y = guitarBasePos.y + Math.abs(Math.sin(elapsed * 22)) * 0.04 * guitarPluckStrength;
      } else {
        guitarPluckStrength = 0;
        guitarMesh.rotation.z = THREE.MathUtils.damp(guitarMesh.rotation.z, guitarBaseRot, 10, dt);
        guitarMesh.position.x = THREE.MathUtils.damp(guitarMesh.position.x, guitarBasePos.x, 10, dt);
        guitarMesh.position.y = THREE.MathUtils.damp(guitarMesh.position.y, guitarBasePos.y, 10, dt);
      }
      guitarStringLines.forEach((line, idx) => {
        const mat = line.material as THREE.LineBasicMaterial;
        mat.opacity = guitarPluckStrength * 0.92;
        line.position.x = Math.sin(elapsed * 65 + idx * 1.4) * 0.018 * guitarPluckStrength;
      });

      // Plush bunny animation (either dragged, tucked snugly in bed, or waiting near rug)
      if (bunnyDragging) {
        bunnyScale = THREE.MathUtils.damp(bunnyScale, 1.12, 12, dt);
        bunnyMesh.scale.setScalar(bunnyScale);
        bunnyMesh.rotation.z = Math.sin(elapsed * 7) * 0.05;
      } else if (bunnyTuckedRef.current) {
        bunnyMesh.position.x = THREE.MathUtils.damp(bunnyMesh.position.x, bunnyBedPos.x, 10, dt);
        bunnyMesh.position.y = THREE.MathUtils.damp(bunnyMesh.position.y, bunnyBedPos.y, 10, dt);
        bunnyMesh.position.z = THREE.MathUtils.damp(bunnyMesh.position.z, bunnyBedPos.z, 10, dt);
        bunnyScale = THREE.MathUtils.damp(bunnyScale, 0.72, 10, dt);
        bunnyMesh.scale.setScalar(bunnyScale);
        bunnyMesh.rotation.z = THREE.MathUtils.damp(bunnyMesh.rotation.z, -0.22, 10, dt);
      } else {
        bunnyMesh.position.x = THREE.MathUtils.damp(bunnyMesh.position.x, bunnyHomePos.x, 8, dt);
        bunnyMesh.position.y = THREE.MathUtils.damp(
          bunnyMesh.position.y,
          bunnyHomePos.y + Math.sin(elapsed * 2.2) * 0.03,
          8,
          dt,
        );
        bunnyMesh.position.z = THREE.MathUtils.damp(bunnyMesh.position.z, bunnyHomePos.z, 8, dt);
        const targetS = hoveredKey === 'bunny' ? 1.07 : 1.0;
        bunnyScale = THREE.MathUtils.damp(bunnyScale, targetS, 10, dt);
        bunnyMesh.scale.setScalar(bunnyScale);
        bunnyMesh.rotation.z = THREE.MathUtils.damp(bunnyMesh.rotation.z, 0, 10, dt);
      }

      for (const item of hoverables) {
        const isHovered = hoveredKey === item.key && !blurredRef.current;
        const targetS = isHovered ? item.baseScale * 1.055 : item.baseScale;
        const nextS = THREE.MathUtils.damp(item.mesh.scale.x, targetS, 10, dt);
        const pluckBoost = item.key === 'guitar' ? 1 + guitarPluckStrength * 0.07 : 1;
        item.mesh.scale.setScalar(nextS * pluckBoost);
      }

      ornamentStates.forEach((st, idx) => {
        if (st.dragging) {
          const nextS = THREE.MathUtils.damp(st.currentScale, st.homeScale * 1.1, 12, dt);
          st.currentScale = nextS;
          st.mesh.scale.setScalar(nextS);
          st.mesh.rotation.z = Math.sin(elapsed * 6) * 0.04;
        } else if (st.placed) {
          st.mesh.position.x = THREE.MathUtils.damp(st.mesh.position.x, st.treePos.x, 12, dt);
          st.mesh.position.y = THREE.MathUtils.damp(st.mesh.position.y, st.treePos.y, 12, dt);
          st.mesh.position.z = THREE.MathUtils.damp(st.mesh.position.z, st.treePos.z, 12, dt);
          if (st.snapBounce > 0.001) {
            st.snapBounce = THREE.MathUtils.damp(st.snapBounce, 0, 7, dt);
          }
          const bounceS = st.treeScale * (1 + Math.sin(st.snapBounce * Math.PI * 3) * 0.22 * st.snapBounce);
          st.currentScale = THREE.MathUtils.damp(st.currentScale, bounceS, 14, dt);
          st.mesh.scale.setScalar(st.currentScale);
          st.mesh.rotation.z = Math.sin(elapsed * 1.7 + idx) * 0.04;
        } else {
          const swayX = Math.sin(elapsed * 1.2 + idx * 1.5) * 0.04;
          _v3C.set(st.homePos.x + swayX, st.homePos.y, st.homePos.z);
          st.mesh.position.x = THREE.MathUtils.damp(st.mesh.position.x, _v3C.x, 8, dt);
          st.mesh.position.y = THREE.MathUtils.damp(st.mesh.position.y, _v3C.y, 8, dt);
          st.mesh.position.z = THREE.MathUtils.damp(st.mesh.position.z, _v3C.z, 8, dt);
          const targetS = hoveredOrnamentId === st.id ? st.homeScale * 1.07 : st.homeScale;
          st.currentScale = THREE.MathUtils.damp(st.currentScale, targetS, 10, dt);
          st.mesh.scale.setScalar(st.currentScale);
          st.mesh.rotation.z = Math.sin(elapsed * 1.2 + idx * 1.5) * 0.045;

          const posArr = st.stringLine.geometry.attributes.position as THREE.BufferAttribute;
          posArr.setXYZ(1, st.mesh.position.x, st.mesh.position.y + 0.34 * st.currentScale, st.mesh.position.z - 0.02);
          posArr.needsUpdate = true;
        }
      });

      let anySparkleUpdated = false;
      for (let i = 0; i < sparkles.length; i++) {
        const sp = sparkles[i];
        if (!sp.active) continue;
        anySparkleUpdated = true;
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sp.active = false;
          _sparkDummy.scale.setScalar(0);
        } else {
          sp.vel.y -= 2.2 * dt;
          sp.pos.addScaledVector(sp.vel, dt);
          const p = sp.life / sp.maxLife;
          _sparkDummy.position.copy(sp.pos);
          _sparkDummy.rotation.z = elapsed * 3 + i;
          _sparkDummy.scale.setScalar((1 - p) * 1.3);
        }
        _sparkDummy.updateMatrix();
        sparkleMesh.setMatrixAt(i, _sparkDummy.matrix);
      }
      if (anySparkleUpdated) {
        sparkleMesh.instanceMatrix.needsUpdate = true;
      }

      renderer.render(scene, camera);

      const nowMs = performance.now();
      if (nowMs - lastHintSync > 50) {
        lastHintSync = nowMs;
        const vw = mountEl?.clientWidth || window.innerWidth;
        const vh = mountEl?.clientHeight || window.innerHeight;

        const nextHints: HintProjection[] = [
          projectHint('bed', 'click me', -2.15, 0.58, 0.3, hoveredKey === 'bed', 'click', vw, vh),
          projectHint('star', 'click me', -4.12, kawaiiStarBaseY + 0.66, 0.35, hoveredKey === 'star', 'click', vw, vh),
          projectHint('calendar', 'click me', -2.65, 1.66, 0.32, hoveredKey === 'calendar', 'click', vw, vh),
          projectHint('album', 'click me', 1.32, 0.42, 0.35, hoveredKey === 'album', 'click', vw, vh),
          projectHint('lamp', 'light me', -0.35, 0.62, 0.32, hoveredKey === 'lamp', 'click', vw, vh),
          projectHint('crystal', 'light me', crystalPos.x, crystalPos.y + 0.88, 0.35, hoveredKey === 'crystal', 'click', vw, vh),
          projectHint('guitar', 'strum me', -3.92, -0.78, 0.35, hoveredKey === 'guitar', 'click', vw, vh),
        ];

        if (!bunnyTuckedRef.current && !bunnyDragging) {
          nextHints.push(
            projectHint('bunny', 'tuck me in', bunnyHomePos.x, bunnyHomePos.y + 0.76, 0.4, hoveredKey === 'bunny', 'drag', vw, vh),
          );
        }

        const hasUnplaced = ornamentStates.some((o) => !o.placed && !o.dragging);
        if (hasUnplaced) {
          // Positioned cleanly above the Christmas tree crown
          nextHints.push(
            projectHint(
              'ornament-drag',
              'drag the decos to the tree.',
              3.45,
              2.55,
              0.6,
              hoveredOrnamentId !== null,
              'drag',
              vw,
              vh,
            ),
          );
        }
        setHints(nextHints);
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      onGestureBridgeReadyRef.current?.(null);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints || (obj as THREE.Line).isLine) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) {
            m.material.forEach((mat) => mat.dispose());
          } else {
            m.material?.dispose();
          }
        }
      });

      [
        garlandGlowMesh.material.map,
        calendarTex,
        rugTex,
        warmGlowTex,
        kawaiiStarTex,
        polaroidTex,
        treeMesh.material.map,
        starSpriteTex,
      ].forEach((t) => t?.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    sceneApiRef.current?.updatePhotos(photoUrls);
  }, [photoUrls]);

  useEffect(() => {
    sceneApiRef.current?.updateLamp(lampOn);
  }, [lampOn]);

  useEffect(() => {
    sceneApiRef.current?.updateCrystal(crystalOn);
  }, [crystalOn]);

  useEffect(() => {
    if (Object.keys(customArt).length > 0) {
      sceneApiRef.current?.updateCustomArt(customArt);
    }
  }, [customArt]);

  useEffect(() => {
    if (placedOrnaments.length === ORNAMENT_IDS.length) {
      sceneApiRef.current?.triggerCelebration();
    }
  }, [placedOrnaments]);

  useEffect(() => {
    if (resetToken > 0) {
      sceneApiRef.current?.resetOrnaments();
    }
  }, [resetToken]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div
        ref={containerRef}
        className="w-full h-full transition-[filter] duration-300 ease-out"
        style={{
          filter: blurred ? 'blur(10px) brightness(0.72)' : 'none',
        }}
      />

      {/* Top-Left Title: borderless Dear WenXin in Moontime */}
      <div
        className={`pointer-events-none fixed top-6 left-8 z-10 transition-opacity duration-300 ${
          blurred ? 'opacity-20' : 'opacity-100'
        }`}
      >
        <h1
          className="font-moontime text-4xl sm:text-5xl text-[#f7ebd4] tracking-wide"
          style={{
            textShadow: '0 2px 18px rgba(255, 226, 158, 0.45)',
            transform: 'rotate(-1.5deg)',
          }}
        >
          Dear WenXin
        </h1>
      </div>

      {/* Subtle Corner Christmas Countdown in Moontime */}
      <div
        className={`pointer-events-none fixed bottom-5 left-7 z-10 transition-opacity duration-300 ${
          blurred ? 'opacity-15' : 'opacity-85'
        }`}
      >
        <p
          className="font-moontime text-xl sm:text-2xl text-[#f5e6c8]/85 tracking-wide"
          style={{
            textShadow: '0 1px 10px rgba(255, 226, 158, 0.32)',
          }}
        >
          {daysLeft === 0
            ? 'Christmas is today'
            : daysLeft === 1
              ? '1 day until Christmas'
              : `${daysLeft} days until Christmas`}
        </p>
      </div>

      {/* Smaller English Moontime interactive hint labels */}
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {hints.map((hint) =>
          hint.visible ? (
            <div
              key={hint.id}
              className="hint-float absolute font-moontime text-base sm:text-lg text-[#f5e6c8] whitespace-nowrap transition-opacity duration-200"
              style={{
                left: `${hint.x}px`,
                top: `${hint.y}px`,
                opacity: hint.highlighted ? 1 : 0.78,
                textShadow: hint.highlighted
                  ? '0 0 12px rgba(255, 224, 145, 0.9), 0 1px 4px rgba(10, 20, 14, 0.85)'
                  : '0 1px 4px rgba(10, 20, 14, 0.85)',
              }}
            >
              {hint.label}
            </div>
          ) : null,
        )}
      </div>

      {contextLost && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#314334]/95 text-[#f5e6c8] font-typewriter">
          <p className="text-base">画面恢复中…</p>
        </div>
      )}
    </div>
  );
};
