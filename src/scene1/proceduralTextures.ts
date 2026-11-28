import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeColorTexture(canvas: HTMLCanvasElement, anisotropy = 4): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTexture(canvas: HTMLCanvasElement, anisotropy = 4): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Soft radial contact shadow texture for grounded 3D furniture & props */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 122);
  grad.addColorStop(0, 'rgba(8, 18, 12, 0.65)');
  grad.addColorStop(0.55, 'rgba(8, 18, 12, 0.28)');
  grad.addColorStop(1, 'rgba(8, 18, 12, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return finalizeColorTexture(canvas);
}

/** Soft glowing star / particle sprite texture */
export function createStarSpriteTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 58);
  grad.addColorStop(0, 'rgba(255, 250, 224, 1)');
  grad.addColorStop(0.25, 'rgba(255, 228, 152, 0.85)');
  grad.addColorStop(0.6, 'rgba(244, 198, 102, 0.22)');
  grad.addColorStop(1, 'rgba(244, 198, 102, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle 4-point star flare in the center
  ctx.fillStyle = 'rgba(255, 253, 240, 0.95)';
  ctx.beginPath();
  ctx.ellipse(64, 64, 28, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(64, 64, 3.5, 28, 0, 0, Math.PI * 2);
  ctx.fill();

  return finalizeColorTexture(canvas);
}

/** Watercolor snow-frosted evergreen pine needle texture for Christmas tree tiers */
export function createWatercolorTreeTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);

  // Base pine moss gradient
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#4f7455');
  bg.addColorStop(0.45, '#3b5d42');
  bg.addColorStop(1, '#263e2c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  // Painterly vertical pine needle strokes
  for (let i = 0; i < 620; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 18 + Math.random() * 44;
    const angle = (Math.random() - 0.5) * 0.4;
    const shade = Math.random();
    ctx.strokeStyle =
      shade < 0.35
        ? 'rgba(34, 58, 40, 0.65)'
        : shade < 0.7
          ? 'rgba(72, 108, 76, 0.55)'
          : 'rgba(112, 146, 110, 0.45)';
    ctx.lineWidth = 2 + Math.random() * 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(angle) * len, y + Math.cos(angle) * len);
    ctx.stroke();
  }

  // Snow frosting painterly splashes along upper & outer edges (UV v near top & scattered)
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 512;
    const y = Math.pow(Math.random(), 0.75) * 420;
    const r = 6 + Math.random() * 20;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
    grad.addColorStop(0, 'rgba(248, 250, 245, 0.88)');
    grad.addColorStop(0.55, 'rgba(232, 240, 232, 0.42)');
    grad.addColorStop(1, 'rgba(232, 240, 232, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas, anisotropy);
}

/** Cozy sage-green watercolor floral/quilted duvet texture */
export function createSageDuvetTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#c0cfb0');
  grad.addColorStop(0.5, '#aebf9d');
  grad.addColorStop(1, '#98ab87');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Soft watercolor blotches
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 24 + Math.random() * 58;
    const blotch = ctx.createRadialGradient(x, y, 4, x, y, r);
    blotch.addColorStop(0, i % 2 === 0 ? 'rgba(218, 228, 200, 0.25)' : 'rgba(130, 152, 114, 0.2)');
    blotch.addColorStop(1, 'rgba(170, 190, 154, 0)');
    ctx.fillStyle = blotch;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle cream daisy dots inspired by cozy bedroom aesthetic
  for (let i = 0; i < 36; i++) {
    const cx = 36 + (i % 6) * 86 + (Math.random() - 0.5) * 28;
    const cy = 36 + Math.floor(i / 6) * 86 + (Math.random() - 0.5) * 28;
    ctx.fillStyle = 'rgba(250, 246, 232, 0.55)';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, 3.8, 2.3, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(232, 194, 108, 0.65)';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas, anisotropy);
}

/** Subtle linen weave bump texture (linear color space) */
export function createFabricBumpTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(210, 210, 210, 0.25)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  const tex = finalizeDataTexture(canvas, anisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

/** Warm honey-oak wood grain texture */
export function createWoodGrainTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#d7c3a3';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 48; i++) {
    const y = (i / 48) * 256;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(164, 134, 96, 0.25)' : 'rgba(229, 214, 188, 0.32)';
    ctx.lineWidth = 2 + Math.random() * 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + (Math.random() - 0.5) * 10, 170, y + (Math.random() - 0.5) * 10, 256, y);
    ctx.stroke();
  }
  return finalizeColorTexture(canvas, anisotropy);
}

/** Concentric dusty-rose, blush-pink & cream woven round rug texture */
export function createRugTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  // Outer plum-rose ring
  ctx.fillStyle = '#7e5563';
  ctx.beginPath();
  ctx.arc(cx, cy, 252, 0, Math.PI * 2);
  ctx.fill();

  // Middle soft dusty pink ring
  ctx.fillStyle = '#d89fb0';
  ctx.beginPath();
  ctx.arc(cx, cy, 188, 0, Math.PI * 2);
  ctx.fill();

  // Inner warm cream circle
  ctx.fillStyle = '#f5efe0';
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, Math.PI * 2);
  ctx.fill();

  // Woven watercolor speckle texture
  for (let i = 0; i < 900; i++) {
    const angle = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * 246;
    const x = cx + Math.cos(angle) * rad;
    const y = cy + Math.sin(angle) * rad;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 250, 240, 0.14)' : 'rgba(65, 38, 48, 0.12)';
    ctx.fillRect(x, y, 2.5, 2.5);
  }

  return finalizeColorTexture(canvas, anisotropy);
}

/** Dusty-pink swirled watercolor Christmas bauble texture */
export function createPinkSwirlOrnamentTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#e8a8ad');
  bg.addColorStop(0.5, '#d98a92');
  bg.addColorStop(1, '#c4717a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  // Soft painterly horizontal brush swirls
  for (let row = 22; row < 240; row += 28) {
    ctx.strokeStyle = row % 56 === 22 ? 'rgba(252, 232, 228, 0.48)' : 'rgba(182, 86, 98, 0.36)';
    ctx.lineWidth = 8 + Math.random() * 6;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 32) {
      const y = row + Math.sin(x * 0.025 + row) * 7;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Subtle gold dust speckles
  for (let i = 0; i < 45; i++) {
    ctx.fillStyle = 'rgba(255, 240, 198, 0.65)';
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 256, 1.5 + Math.random() * 2, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas, anisotropy);
}

/** Cranberry red glass ornament with delicate golden starlight flecks */
export function createRedStarOrnamentTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#cf5153');
  bg.addColorStop(0.55, '#b6393c');
  bg.addColorStop(1, '#8c2428');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  // Watercolor warmth patches
  for (let i = 0; i < 35; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 256;
    const r = 18 + Math.random() * 35;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(244, 146, 138, 0.25)');
    g.addColorStop(1, 'rgba(244, 146, 138, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny gold stars
  ctx.fillStyle = 'rgba(255, 236, 178, 0.85)';
  for (let i = 0; i < 24; i++) {
    const x = Math.random() * 512;
    const y = 30 + Math.random() * 196;
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeColorTexture(canvas, anisotropy);
}

/** Kawaii painted face texture for the sleepy cloud and star character */
export function createKawaiiFaceTexture(variant: 'cloud' | 'star', anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);

  if (variant === 'cloud') {
    const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
    g.addColorStop(0, '#c6daf0');
    g.addColorStop(1, '#a9c4e2');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  } else {
    const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
    g.addColorStop(0, '#fce69c');
    g.addColorStop(1, '#f3cb6b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }

  // Rosy cheeks
  ctx.fillStyle = 'rgba(238, 138, 152, 0.65)';
  ctx.beginPath();
  ctx.ellipse(76, 145, 22, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(180, 145, 22, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Happy closed curved eyes
  ctx.strokeStyle = '#3f3b3a';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(88, 118, 16, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(168, 118, 16, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();

  // Tiny sweet smile
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.arc(128, 134, 12, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  return finalizeColorTexture(canvas, anisotropy);
}

/** Default vintage illustrated polaroid artwork (warm cozy Christmas scenes) */
export function createDefaultPolaroidTexture(index: number, anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);

  if (index === 0) {
    // Warm sepia floral silhouette matching Canva draft's vintage rose polaroid
    const g = ctx.createRadialGradient(128, 128, 16, 128, 128, 165);
    g.addColorStop(0, '#5c3c34');
    g.addColorStop(0.65, '#3b2420');
    g.addColorStop(1, '#201311');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Vintage bouquet silhouette
    ctx.strokeStyle = '#1b0f0d';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(128, 250);
    ctx.lineTo(122, 128);
    ctx.stroke();

    const petals = [
      [110, 112, 22],
      [142, 108, 20],
      [126, 92, 24],
      [96, 130, 18],
      [152, 134, 18],
    ];
    for (const [px, py, pr] of petals) {
      ctx.fillStyle = '#e592a5';
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 224, 232, 0.45)';
      ctx.beginPath();
      ctx.arc(px - 4, py - 4, pr * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (index === 1) {
    // Snowy winter window & warm candlelight
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#16253b');
    g.addColorStop(0.7, '#273a4d');
    g.addColorStop(1, '#3d2c22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Crescent moon & stars
    ctx.fillStyle = '#fde69a';
    ctx.beginPath();
    ctx.arc(178, 66, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18283e';
    ctx.beginPath();
    ctx.arc(187, 60, 19, 0, Math.PI * 2);
    ctx.fill();

    // Soft snow dots
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    for (let i = 0; i < 30; i++) {
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 190, 1.5 + Math.random() * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Warm candle glow on sill
    const glow = ctx.createRadialGradient(84, 188, 4, 84, 188, 70);
    glow.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
    glow.addColorStop(1, 'rgba(255, 180, 90, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(10, 110, 150, 146);

    ctx.fillStyle = '#f5ead3';
    ctx.fillRect(72, 186, 24, 54);
    ctx.fillStyle = '#ffcf6b';
    ctx.beginPath();
    ctx.ellipse(84, 174, 6, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Warm cocoa mug & fairy lights
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#2c221e');
    g.addColorStop(1, '#4c342a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Bokeh fairy lights
    for (let i = 0; i < 16; i++) {
      const x = 20 + Math.random() * 216;
      const y = 20 + Math.random() * 120;
      const r = 8 + Math.random() * 14;
      const lg = ctx.createRadialGradient(x, y, 1, x, y, r);
      lg.addColorStop(0, 'rgba(255, 232, 168, 0.9)');
      lg.addColorStop(1, 'rgba(255, 200, 110, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Mug
    ctx.fillStyle = '#f2e8d9';
    ctx.fillRect(88, 138, 80, 74);
    ctx.strokeStyle = '#f2e8d9';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(168, 174, 18, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    // Cocoa & marshmallows
    ctx.fillStyle = '#5a3626';
    ctx.beginPath();
    ctx.ellipse(128, 138, 40, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff9f2';
    ctx.fillRect(108, 128, 12, 10);
    ctx.fillRect(126, 126, 12, 10);
    ctx.fillRect(142, 130, 10, 9);
  }

  return finalizeColorTexture(canvas, anisotropy);
}

/** Loads a user-uploaded photo URL into a centered square-cropped CanvasTexture */
export function loadUserPolaroidTexture(
  url: string,
  anisotropy = 4,
  onReady: (tex: THREE.CanvasTexture) => void,
): void {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const [canvas, ctx] = makeCanvas(512, 512);
    const size = Math.min(img.width, img.height);
    const sx = (img.width - size) / 2;
    const sy = (img.height - size) / 2;
    ctx.drawImage(img, sx, sy, size, size, 0, 0, 512, 512);
    // Warm subtle nostalgic vignette
    const vignette = ctx.createRadialGradient(256, 256, 150, 256, 256, 360);
    vignette.addColorStop(0, 'rgba(255, 240, 215, 0)');
    vignette.addColorStop(1, 'rgba(38, 24, 18, 0.25)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, 512, 512);
    onReady(finalizeColorTexture(canvas, anisotropy));
  };
  img.src = url;
}
