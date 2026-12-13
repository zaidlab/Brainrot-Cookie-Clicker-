import * as THREE from 'three';
import {
  COOKIE_STYLE_BY_ID,
  type CookieStyleDefinition,
  type CookieStyleId,
} from '../data';

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashSeed(text: string): number {
  let h = 4207;
  for (let i = 0; i < text.length; i++) {
    h = (h * 33 + text.charCodeAt(i)) % 2147483647;
  }
  return Math.max(17, h);
}

export function createCookieDoughColorTexture(
  maxAnisotropy: number,
  style: CookieStyleDefinition = COOKIE_STYLE_BY_ID.classic_choc_chip,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const rand = seededRand(hashSeed(style.id));
    const [stop0, stop1, stop2, stop3] = style.doughStops;

    const baseGrad = ctx.createRadialGradient(
      size * 0.46,
      size * 0.44,
      size * 0.08,
      size * 0.5,
      size * 0.5,
      size * 0.52,
    );
    baseGrad.addColorStop(0, stop0);
    baseGrad.addColorStop(0.58, stop1);
    baseGrad.addColorStop(0.86, stop2);
    baseGrad.addColorStop(1, stop3);
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    if (style.id === 'brainrot_rizz') {
      ctx.save();
      ctx.translate(size * 0.5, size * 0.5);
      const swirlColors = [
        'rgba(244, 114, 182, 0.36)',
        'rgba(167, 139, 250, 0.36)',
        'rgba(56, 189, 248, 0.34)',
        'rgba(52, 211, 153, 0.34)',
      ];
      for (let arm = 0; arm < 4; arm++) {
        ctx.beginPath();
        const offset = (arm * Math.PI) / 2;
        for (let step = 0; step <= 80; step++) {
          const t = step / 80;
          const angle = offset + t * Math.PI * 2.4;
          const r = t * size * 0.48;
          const x = Math.cos(angle) * r;
          const y = Math.sin(angle) * r;
          if (step === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = swirlColors[arm % swirlColors.length];
        ctx.lineWidth = 36;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();
    } else if (style.id === 'golden_cookie') {
      ctx.save();
      ctx.translate(size * 0.5, size * 0.5);
      for (let i = 0; i < 42; i++) {
        const angle = (i / 42) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(
          Math.cos(angle) * size * 0.52,
          Math.sin(angle) * size * 0.52,
        );
        ctx.strokeStyle =
          i % 2 === 0
            ? 'rgba(255, 250, 215, 0.16)'
            : 'rgba(180, 108, 12, 0.12)';
        ctx.lineWidth = 8;
        ctx.stroke();
      }
      ctx.restore();
    } else if (style.id === 'oreo_inspired') {
      ctx.save();
      ctx.translate(size * 0.5, size * 0.5);
      ctx.strokeStyle = 'rgba(92, 68, 60, 0.48)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.39, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, size * 0.25, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2;
        const r1 = size * 0.41;
        const r2 = size * 0.46;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * r1, Math.sin(angle) * r1);
        ctx.lineTo(Math.cos(angle) * r2, Math.sin(angle) * r2);
        ctx.lineWidth = 4;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Organic baked blotches
    for (let i = 0; i < 210; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 4 + rand() * 22;
      ctx.fillStyle = rand() > 0.48 ? style.speckleDark : style.speckleLight;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine bakery crumb speckles
    const speckleCount = style.id === 'vanilla_sugar' ? 850 : 620;
    for (let i = 0; i < speckleCount; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1 + rand() * 2.2;
      ctx.fillStyle =
        style.id === 'vanilla_sugar' && rand() > 0.4
          ? 'rgba(255, 255, 255, 0.55)'
          : rand() > 0.5
            ? style.speckleDark
            : style.speckleLight;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createCookieDoughBumpTexture(
  styleId: CookieStyleId = 'classic_choc_chip',
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const rand = seededRand(9913 + hashSeed(styleId));
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 280; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 5 + rand() * 20;
      const light = rand() > 0.48;
      ctx.fillStyle = light
        ? `rgba(225, 225, 225, ${0.08 + rand() * 0.11})`
        : `rgba(45, 45, 45, ${0.08 + rand() * 0.13})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < 380; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1.2 + rand() * 2.8;
      ctx.fillStyle = 'rgba(30, 30, 30, 0.2)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (styleId === 'oreo_inspired') {
      ctx.save();
      ctx.translate(size * 0.5, size * 0.5);
      ctx.strokeStyle = 'rgba(245, 245, 245, 0.65)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.39, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, size * 0.25, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(
          Math.cos(angle) * size * 0.41,
          Math.sin(angle) * size * 0.41,
        );
        ctx.lineTo(
          Math.cos(angle) * size * 0.46,
          Math.sin(angle) * size * 0.46,
        );
        ctx.lineWidth = 5;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 118);
    grad.addColorStop(0, 'rgba(34, 18, 8, 0.56)');
    grad.addColorStop(0.52, 'rgba(34, 18, 8, 0.24)');
    grad.addColorStop(0.82, 'rgba(34, 18, 8, 0.06)');
    grad.addColorStop(1, 'rgba(34, 18, 8, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function disposeObject3D(object: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  object.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.geometry) {
      geometries.add(mesh.geometry);
    }
    if (mesh.material) {
      const matList = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      for (const mat of matList) {
        materials.add(mat);
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map) textures.add(std.map);
        if (std.bumpMap) textures.add(std.bumpMap);
        if (std.roughnessMap) textures.add(std.roughnessMap);
        if (std.metalnessMap) textures.add(std.metalnessMap);
        if (std.emissiveMap) textures.add(std.emissiveMap);
        if (std.alphaMap) textures.add(std.alphaMap);
      }
    }
  });

  for (const tex of textures) tex.dispose();
  for (const mat of materials) mat.dispose();
  for (const geo of geometries) geo.dispose();
}
