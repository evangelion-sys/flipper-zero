import * as THREE from 'three';

export function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

export function createCenteredBevelGeometry(
  width: number,
  height: number,
  depth: number,
  cornerRadius: number,
  bevelSize = 0.04,
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(
    Math.max(0.05, width - bevelSize * 2),
    Math.max(0.05, height - bevelSize * 2),
    Math.max(0.01, cornerRadius - bevelSize),
  );

  const innerDepth = Math.max(0.02, depth - bevelSize * 2);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 3,
    curveSegments: 16,
  });

  geometry.center();
  geometry.computeVertexNormals();
  return geometry;
}

export function createZeroScreenTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#E27A14';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle pixel matrix grid
  ctx.fillStyle = 'rgba(20, 10, 0, 0.07)';
  for (let x = 0; x < 512; x += 4) {
    ctx.fillRect(x, 0, 1, 256);
  }
  for (let y = 0; y < 256; y += 4) {
    ctx.fillRect(0, y, 512, 1);
  }

  // Pixel UI frame
  ctx.strokeStyle = '#1E0E02';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, 488, 232);

  // Top bar
  ctx.fillStyle = '#1E0E02';
  ctx.fillRect(12, 12, 488, 36);
  ctx.fillStyle = '#F59E0B';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('FLIPPER ZERO · 128x64', 24, 37);
  ctx.fillText('84%', 442, 37);

  // Menu preview rows
  ctx.fillStyle = '#1E0E02';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('> Sub-GHz', 32, 92);
  ctx.fillText('  125 kHz RFID', 32, 130);
  ctx.fillText('  NFC / ISO14443', 32, 168);
  ctx.fillText('  Infrared / GPIO', 32, 206);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createOneScreenTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0F161B';
  ctx.fillRect(0, 0, 512, 288);

  // Header bar
  ctx.fillStyle = '#18242B';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillStyle = '#86EFAC';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('FLIPPER ONE · 256x144 GRAYSCALE', 16, 22);
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('RP2350B', 428, 22);

  // Tile boxes representing Linux workspace panels
  const cards = [
    ['RK3576 SoC', 'ARM64 · 8 GB', 20, 54],
    ['M.2 KEY-B', 'PCIe / USB / SIM', 266, 54],
    ['2x RJ45 GbE', 'LINK STANDBY', 20, 154],
    ['802.11 / BT', 'ISOLATED LAB', 266, 154],
  ] as const;

  for (const [title, sub, x, y] of cards) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 226, 80);
    ctx.fillStyle = '#131D24';
    ctx.fillRect(x + 2, y + 2, 222, 76);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 17px monospace';
    ctx.fillText(title, x + 14, y + 34);
    ctx.fillStyle = '#6EE7B7';
    ctx.font = '14px monospace';
    ctx.fillText(sub, x + 14, y + 60);
  }

  ctx.fillStyle = '#64748B';
  ctx.font = '13px monospace';
  ctx.fillText('CONCEPTUAL DISPLAY PREVIEW · PROVISIONAL PROFILE', 20, 266);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createConceptualPcbTexture(label: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0D3B2A';
  ctx.fillRect(0, 0, 512, 256);

  // Copper trace aesthetics
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 16; i < 512; i += 28) {
    ctx.beginPath();
    ctx.moveTo(i, 12);
    ctx.lineTo(i + 18, 86);
    ctx.lineTo(i + 18, 244);
    ctx.stroke();
  }

  // IC package silhouette
  ctx.fillStyle = '#14181E';
  ctx.fillRect(190, 74, 132, 108);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  ctx.strokeRect(190, 74, 132, 108);

  // Label
  ctx.fillStyle = '#A7F3D0';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(label, 24, 34);
  ctx.fillStyle = '#FCD34D';
  ctx.font = '13px monospace';
  ctx.fillText('CONCEPTUAL INTERNAL BLOCK ONLY', 24, 232);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
