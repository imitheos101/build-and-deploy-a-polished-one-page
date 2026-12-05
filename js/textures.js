import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

/**
 * Generates procedural canvas textures with crisp tactile detail and zero extra network requests.
 */

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext('2d') };
}

export function createWoodFloorTexture(baseHex = '#A97C53', grainHex = '#7D5433') {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle plank grid & staggered seams
  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    // Slight tonal variation per plank row
    ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(0, y, 512, rowH);

    // Organic wood grain strokes
    ctx.strokeStyle = grainHex;
    for (let i = 0; i < 24; i++) {
      const gy = y + 3 + (i / 24) * (rowH - 6);
      ctx.globalAlpha = 0.08 + ((i * 17) % 10) * 0.015;
      ctx.lineWidth = 1 + ((i * 7) % 2);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 0; x <= 512; x += 64) {
        const wave = Math.sin((x + r * 90 + i * 23) * 0.02) * 2.2;
        ctx.lineTo(x, gy + wave);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Horizontal plank bevel seam
    ctx.fillStyle = 'rgba(30, 15, 8, 0.34)';
    ctx.fillRect(0, y, 512, 2);

    // Staggered vertical plank joint
    const jointX = ((r * 173 + 96) % 420) + 46;
    ctx.fillRect(jointX, y, 2, rowH);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createWallpaperTexture(tintHex = '#E5DDD1') {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = tintHex;
  ctx.fillRect(0, 0, 512, 512);

  // Grasscloth vertical & horizontal fine linen slubs
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 512;
    const y = (i * 139) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(90,62,48,0.06)';
    ctx.fillRect(x, y, (i % 9) + 4, 1);
  }

  // Subtle architectural botanical & fluted vertical motif honoring ALBOE line-art
  ctx.strokeStyle = 'rgba(130, 96, 80, 0.14)';
  ctx.lineWidth = 1.25;
  for (let x = 32; x < 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // Delicate minimal arch motifs
  ctx.strokeStyle = 'rgba(122, 82, 68, 0.15)';
  ctx.lineWidth = 1.5;
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      const cx = col * 128 + 64;
      const cy = row * 128 + 72;
      ctx.beginPath();
      ctx.arc(cx, cy, 28, Math.PI, 0);
      ctx.lineTo(cx + 28, cy + 32);
      ctx.moveTo(cx - 28, cy);
      ctx.lineTo(cx - 28, cy + 32);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFabricWeaveBumpTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 4) {
    for (let x = 0; x < 256; x += 4) {
      const alt = ((x + y) / 4) % 2 === 0;
      ctx.fillStyle = alt ? '#9c9c9c' : '#666666';
      ctx.fillRect(x, y, 3, 2);
      ctx.fillStyle = alt ? '#6d6d6d' : '#969696';
      ctx.fillRect(x + 1, y + 2, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

export function createRugTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#EFE8DC';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle woven stripes & geometric border
  for (let y = 0; y < 512; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(130, 102, 82, 0.08)' : 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, y, 512, 2);
  }

  // Architectural border frame
  ctx.strokeStyle = 'rgba(155, 42, 34, 0.25)';
  ctx.lineWidth = 8;
  ctx.strokeRect(28, 28, 456, 456);

  ctx.strokeStyle = 'rgba(61, 24, 22, 0.2)';
  ctx.lineWidth = 2;
  ctx.strokeRect(46, 46, 420, 420);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMattressQuiltTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#F6F2EA';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(150, 130, 114, 0.22)';
  ctx.lineWidth = 1.5;
  const step = 32;
  for (let i = -256; i < 512; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i + 256, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.8, 1.8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
