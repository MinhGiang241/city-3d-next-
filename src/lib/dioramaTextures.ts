import * as THREE from "three";

export interface DioramaTextureSet {
  brickMap: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  roofTileMap: THREE.CanvasTexture;
  roofTileBump: THREE.CanvasTexture;
  earthStrataMap: THREE.CanvasTexture;
  earthStrataBump: THREE.CanvasTexture;
  stonePaveMap: THREE.CanvasTexture;
  stonePaveBump: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  waterNormalMap: THREE.CanvasTexture;
  vietnamFlagMap: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  return { canvas, ctx };
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  {
    srgb = true,
    repeatX = 1,
    repeatY = 1,
    wrap = THREE.RepeatWrapping,
  }: {
    srgb?: boolean;
    repeatX?: number;
    repeatY?: number;
    wrap?: THREE.Wrapping;
  } = {},
) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildBrickTextures() {
  const size = 512;
  const { canvas: cCol, ctx: ctxCol } = makeCanvas(size, size);
  const { canvas: cBmp, ctx: ctxBmp } = makeCanvas(size, size);
  const rand = seededRandom(101);

  // Mortar background (warm weathered sandstone mortar)
  ctxCol.fillStyle = "#b0967e";
  ctxCol.fillRect(0, 0, size, size);
  ctxBmp.fillStyle = "#282828";
  ctxBmp.fillRect(0, 0, size, size);

  const rows = 16;
  const cols = 8;
  const rowH = size / rows;
  const colW = size / cols;
  const mortar = 3;

  const palette = [
    "#b87654",
    "#ad6a4a",
    "#c4825f",
    "#9f5f42",
    "#b57453",
    "#a86849",
    "#c98a67",
  ];

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW / 2);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const baseColor = palette[Math.floor(rand() * palette.length)];

      ctxCol.fillStyle = baseColor;
      ctxCol.fillRect(
        x + mortar / 2,
        y + mortar / 2,
        colW - mortar,
        rowH - mortar,
      );

      // Subtle weathering speckles on each brick
      for (let s = 0; s < 10; s++) {
        const sx = x + mortar + rand() * (colW - mortar * 2);
        const sy = y + mortar + rand() * (rowH - mortar * 2);
        ctxCol.fillStyle =
          rand() > 0.5 ? "rgba(255,235,210,0.09)" : "rgba(40,18,10,0.12)";
        ctxCol.fillRect(sx, sy, 4 + rand() * 8, 2 + rand() * 4);
      }

      const bumpVal = 175 + Math.floor(rand() * 55);
      ctxBmp.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
      ctxBmp.fillRect(
        x + mortar / 2,
        y + mortar / 2,
        colW - mortar,
        rowH - mortar,
      );
    }
  }

  // Soft vertical moss/aging wash
  for (let i = 0; i < 60; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const grad = ctxCol.createRadialGradient(gx, gy, 2, gx, gy, 32 + rand() * 35);
    grad.addColorStop(0, "rgba(62,32,20,0.11)");
    grad.addColorStop(1, "rgba(62,32,20,0)");
    ctxCol.fillStyle = grad;
    ctxCol.fillRect(gx - 70, gy - 70, 140, 140);
  }

  return {
    brickMap: finalizeTexture(cCol, { srgb: true, repeatX: 2.5, repeatY: 1.5 }),
    brickBump: finalizeTexture(cBmp, { srgb: false, repeatX: 2.5, repeatY: 1.5 }),
  };
}

function buildRoofTileTextures() {
  const size = 512;
  const { canvas: cCol, ctx: ctxCol } = makeCanvas(size, size);
  const { canvas: cBmp, ctx: ctxBmp } = makeCanvas(size, size);
  const rand = seededRandom(202);

  ctxCol.fillStyle = "#8a3622";
  ctxCol.fillRect(0, 0, size, size);
  ctxBmp.fillStyle = "#303030";
  ctxBmp.fillRect(0, 0, size, size);

  const rows = 16;
  const cols = 16;
  const rowH = size / rows;
  const colW = size / cols;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * colW;
      const y = r * rowH;

      // Warm sunlit terracotta tile variation
      const tone = Math.floor(rand() * 24) - 12;
      const red = Math.min(255, Math.max(0, 206 + tone));
      const green = Math.min(255, Math.max(0, 108 + Math.floor(tone * 0.6)));
      const blue = Math.min(255, Math.max(0, 74 + Math.floor(tone * 0.4)));

      const grad = ctxCol.createLinearGradient(x, y, x + colW, y);
      grad.addColorStop(0, `rgb(${red - 26},${green - 16},${blue - 10})`);
      grad.addColorStop(0.5, `rgb(${red + 12},${green + 8},${blue + 6})`);
      grad.addColorStop(1, `rgb(${red - 30},${green - 18},${blue - 12})`);
      ctxCol.fillStyle = grad;
      ctxCol.fillRect(x, y, colW, rowH - 2);

      // Subtle overlap shadow line at bottom of each course
      ctxCol.fillStyle = "rgba(45,14,8,0.34)";
      ctxCol.fillRect(x, y + rowH - 3, colW, 3);

      // Rounded ribbed bump height
      const bGrad = ctxBmp.createLinearGradient(x, y, x + colW, y);
      bGrad.addColorStop(0, "#505050");
      bGrad.addColorStop(0.5, "#e8e8e8");
      bGrad.addColorStop(1, "#484848");
      ctxBmp.fillStyle = bGrad;
      ctxBmp.fillRect(x, y, colW, rowH - 2);
      ctxBmp.fillStyle = "#202020";
      ctxBmp.fillRect(x, y + rowH - 3, colW, 3);
    }
  }

  return {
    roofTileMap: finalizeTexture(cCol, { srgb: true, repeatX: 2, repeatY: 2 }),
    roofTileBump: finalizeTexture(cBmp, { srgb: false, repeatX: 2, repeatY: 2 }),
  };
}

function buildEarthStrataTextures() {
  const width = 1024;
  const height = 256;
  const { canvas: cCol, ctx: ctxCol } = makeCanvas(width, height);
  const { canvas: cBmp, ctx: ctxBmp } = makeCanvas(width, height);
  const rand = seededRandom(303);

  // Layered soil strata matching the warm cutaway cross-section
  const bands = [
    { y0: 0.0, y1: 0.14, color: "#68553b", bump: 170 }, // upper humus & roots
    { y0: 0.14, y1: 0.34, color: "#9c744f", bump: 195 }, // warm sandy clay
    { y0: 0.34, y1: 0.54, color: "#b68c63", bump: 215 }, // bright sandstone silt
    { y0: 0.54, y1: 0.74, color: "#7f5b3f", bump: 155 }, // gravel clay mix
    { y0: 0.74, y1: 1.0, color: "#4e3625", bump: 130 }, // dark bedrock base
  ];

  // Fill base bands with wavy natural boundaries
  for (let b = 0; b < bands.length; b++) {
    const band = bands[b];
    ctxCol.fillStyle = band.color;
    ctxBmp.fillStyle = `rgb(${band.bump},${band.bump},${band.bump})`;

    ctxCol.beginPath();
    ctxBmp.beginPath();
    const startY = band.y0 * height;
    ctxCol.moveTo(0, startY);
    ctxBmp.moveTo(0, startY);

    for (let x = 0; x <= width; x += 16) {
      const wave =
        b === 0
          ? 0
          : Math.sin((x / width) * Math.PI * 6 + b * 1.7) * 7 +
            Math.cos((x / width) * Math.PI * 14 + b * 2.9) * 3.5;
      ctxCol.lineTo(x, startY + wave);
      ctxBmp.lineTo(x, startY + wave);
    }

    ctxCol.lineTo(width, height);
    ctxCol.lineTo(0, height);
    ctxCol.closePath();
    ctxCol.fill();

    ctxBmp.lineTo(width, height);
    ctxBmp.lineTo(0, height);
    ctxBmp.closePath();
    ctxBmp.fill();
  }

  // Sedimentary streaks
  for (let i = 0; i < 160; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const w = 30 + rand() * 140;
    const h = 2 + rand() * 8;
    ctxCol.fillStyle =
      rand() > 0.45 ? "rgba(232,196,154,0.14)" : "rgba(42,24,14,0.18)";
    ctxCol.fillRect(x, y, w, h);

    ctxBmp.fillStyle =
      rand() > 0.5 ? "rgba(245,245,245,0.18)" : "rgba(25,25,25,0.22)";
    ctxBmp.fillRect(x, y, w, h);
  }

  // Embedded pebbles & stones
  for (let i = 0; i < 320; i++) {
    const px = rand() * width;
    const py = 18 + rand() * (height - 26);
    const rx = 2 + rand() * 7;
    const ry = 1.5 + rand() * 4.5;
    const shade = 70 + Math.floor(rand() * 95);

    ctxCol.fillStyle = `rgba(${shade + 35},${shade + 18},${shade},0.65)`;
    ctxCol.beginPath();
    ctxCol.ellipse(px, py, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctxCol.fill();

    const bShade = 120 + Math.floor(rand() * 120);
    ctxBmp.fillStyle = `rgb(${bShade},${bShade},${bShade})`;
    ctxBmp.beginPath();
    ctxBmp.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    ctxBmp.fill();
  }

  return {
    earthStrataMap: finalizeTexture(cCol, { srgb: true, repeatX: 1, repeatY: 1 }),
    earthStrataBump: finalizeTexture(cBmp, { srgb: false, repeatX: 1, repeatY: 1 }),
  };
}

function buildStonePaveTextures() {
  const size = 512;
  const { canvas: cCol, ctx: ctxCol } = makeCanvas(size, size);
  const { canvas: cBmp, ctx: ctxBmp } = makeCanvas(size, size);
  const rand = seededRandom(404);

  ctxCol.fillStyle = "#b7a690";
  ctxCol.fillRect(0, 0, size, size);
  ctxBmp.fillStyle = "#505050";
  ctxBmp.fillRect(0, 0, size, size);

  const grid = 12;
  const step = size / grid;
  const gap = 3;

  for (let r = 0; r < grid; r++) {
    const offset = (r % 2) * (step * 0.5);
    for (let c = -1; c <= grid; c++) {
      const x = c * step + offset;
      const y = r * step;
      const delta = Math.floor(rand() * 20) - 10;
      ctxCol.fillStyle = `rgb(${214 + delta},${198 + delta},${176 + delta})`;
      ctxCol.fillRect(x + gap / 2, y + gap / 2, step - gap, step - gap);

      const bv = 190 + Math.floor(rand() * 40);
      ctxBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
      ctxBmp.fillRect(x + gap / 2, y + gap / 2, step - gap, step - gap);
    }
  }

  return {
    stonePaveMap: finalizeTexture(cCol, { srgb: true, repeatX: 4, repeatY: 4 }),
    stonePaveBump: finalizeTexture(cBmp, { srgb: false, repeatX: 4, repeatY: 4 }),
  };
}

function buildAsphaltTexture() {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);
  const rand = seededRandom(505);

  ctx.fillStyle = "#7a7d84";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 95 + Math.floor(rand() * 55);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.35)`;
    ctx.fillRect(x, y, 2, 2);
  }

  return finalizeTexture(canvas, { srgb: true, repeatX: 5, repeatY: 5 });
}

function buildGrassTexture() {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);
  const rand = seededRandom(606);

  ctx.fillStyle = "#7aa04b";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 220; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 18 + rand() * 45;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(
      0,
      rand() > 0.5 ? "rgba(154,186,86,0.18)" : "rgba(86,122,52,0.18)",
    );
    g.addColorStop(1, "rgba(120,160,75,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  for (let i = 0; i < 4500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle =
      rand() > 0.5 ? "rgba(176,204,104,0.22)" : "rgba(70,104,42,0.22)";
    ctx.fillRect(x, y, 2, 3);
  }

  return finalizeTexture(canvas, { srgb: true, repeatX: 5, repeatY: 5 });
}

function buildWaterNormalMap() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Seamless multi-wave normal map for realistic shimmering ripples
  const heightAt = (u: number, v: number) => {
    const a = u * Math.PI * 2;
    const b = v * Math.PI * 2;
    return (
      Math.sin(a * 4 + b * 2) * 0.35 +
      Math.cos(a * 3 - b * 5) * 0.3 +
      Math.sin(a * 7 + b * 6) * 0.2 +
      Math.cos(a * 11 - b * 9) * 0.15
    );
  };

  const eps = 1 / size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const dx = (heightAt(u + eps, v) - heightAt(u - eps, v)) * 1.4;
      const dy = (heightAt(u, v + eps) - heightAt(u, v - eps)) * 1.4;

      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz);

      const idx = (y * size + x) * 4;
      data[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  return finalizeTexture(canvas, { srgb: false, repeatX: 3.5, repeatY: 3.5 });
}

function buildVietnamFlagTexture() {
  const width = 512;
  const height = 342;
  const { canvas, ctx } = makeCanvas(width, height);

  // Rich crimson red cloth gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, "#d9251d");
  grad.addColorStop(0.5, "#cc1e17");
  grad.addColorStop(1, "#b81a14");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle woven fabric texture
  ctx.fillStyle = "rgba(255,255,255,0.03)";
  for (let y = 0; y < height; y += 4) {
    ctx.fillRect(0, y, width, 1);
  }

  // Exact 5-pointed golden star
  const cx = width * 0.5;
  const cy = height * 0.5;
  const outerR = height * 0.3;
  const innerR = outerR * 0.382;

  ctx.fillStyle = "#facc15";
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(canvas, {
    srgb: true,
    repeatX: 1,
    repeatY: 1,
    wrap: THREE.ClampToEdgeWrapping,
  });
}

export function createDioramaTextures(): DioramaTextureSet {
  const { brickMap, brickBump } = buildBrickTextures();
  const { roofTileMap, roofTileBump } = buildRoofTileTextures();
  const { earthStrataMap, earthStrataBump } = buildEarthStrataTextures();
  const { stonePaveMap, stonePaveBump } = buildStonePaveTextures();
  const asphaltMap = buildAsphaltTexture();
  const grassMap = buildGrassTexture();
  const waterNormalMap = buildWaterNormalMap();
  const vietnamFlagMap = buildVietnamFlagTexture();

  return {
    brickMap,
    brickBump,
    roofTileMap,
    roofTileBump,
    earthStrataMap,
    earthStrataBump,
    stonePaveMap,
    stonePaveBump,
    asphaltMap,
    grassMap,
    waterNormalMap,
    vietnamFlagMap,
    dispose: () => {
      brickMap.dispose();
      brickBump.dispose();
      roofTileMap.dispose();
      roofTileBump.dispose();
      earthStrataMap.dispose();
      earthStrataBump.dispose();
      stonePaveMap.dispose();
      stonePaveBump.dispose();
      asphaltMap.dispose();
      grassMap.dispose();
      waterNormalMap.dispose();
      vietnamFlagMap.dispose();
    },
  };
}
