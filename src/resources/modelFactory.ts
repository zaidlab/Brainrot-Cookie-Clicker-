import * as THREE from 'three';
import {GAME_CONFIG} from '../config/gameConfig';
import {
  BACKGROUND_THEME_BY_ID,
  COOKIE_STYLE_BY_ID,
  type BackgroundThemeId,
  type CookieStyleId,
  type VisualLuminance,
} from '../data';
import {
  createContactShadowTexture,
  createCookieDoughBumpTexture,
  createCookieDoughColorTexture,
  disposeObject3D,
} from './textureFactory';

export interface GiantCookieRig {
  readonly root: THREE.Group;
  readonly tiltPivot: THREE.Group;
  readonly squashPivot: THREE.Group;
  readonly visualGroup: THREE.Group;
  readonly ambientShadowMat: THREE.MeshBasicMaterial;
  doughMaterial: THREE.MeshStandardMaterial;
  readonly cursorMesh: THREE.InstancedMesh;
  readonly hitProxy: THREE.Mesh;
}

const COOKIE_RADIUS = 0.77;

function createScallopedCookieShape(radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const segments = 64;
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    const wave =
      1 +
      Math.sin(t * 7) * 0.028 +
      Math.cos(t * 11 + 0.8) * 0.02 +
      Math.sin(t * 3 - 0.5) * 0.014;
    const x = Math.cos(t) * radius * wave;
    const y = Math.sin(t) * radius * wave;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createWavyIcingShape(radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const segments = 64;
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    const drip =
      1 +
      Math.sin(t * 6 + 0.3) * 0.065 +
      Math.cos(t * 9 - 0.5) * 0.032 +
      Math.sin(t * 3 + 1.1) * 0.02;
    const x = Math.cos(t) * radius * drip;
    const y = Math.sin(t) * radius * drip;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createStarShape(outerRadius: number, innerRadius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i <= points * 2; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function normalizePlanarUVs(geo: THREE.BufferGeometry): void {
  geo.computeBoundingBox();
  const bbox = geo.boundingBox!;
  const spanX = bbox.max.x - bbox.min.x || 1;
  const spanY = bbox.max.y - bbox.min.y || 1;
  const posAttr = geo.attributes.position;
  const uvAttr = geo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const u = (posAttr.getX(i) - bbox.min.x) / spanX;
    const v = (posAttr.getY(i) - bbox.min.y) / spanY;
    uvAttr.setXY(i, u, v);
  }
  uvAttr.needsUpdate = true;
}

function createScallopedDoughGeo(radius = COOKIE_RADIUS): THREE.ExtrudeGeometry {
  const shape = createScallopedCookieShape(radius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.15,
    bevelEnabled: true,
    bevelThickness: 0.095,
    bevelSize: 0.075,
    bevelSegments: 6,
    curveSegments: 24,
  });
  geo.center();
  normalizePlanarUVs(geo);
  return geo;
}

export function getAdaptiveRimStyle(
  cookieLuminance: VisualLuminance,
  bgLuminance: VisualLuminance,
): {color: number; opacity: number} {
  if (cookieLuminance === 'light' && bgLuminance === 'light') {
    return {color: 0x5a331c, opacity: 0.5};
  }
  if (cookieLuminance === 'dark' && bgLuminance === 'dark') {
    return {color: 0xffebc2, opacity: 0.56};
  }
  if (cookieLuminance === 'medium' && bgLuminance === 'medium') {
    return {color: 0x472613, opacity: 0.42};
  }
  if (cookieLuminance === 'light' && bgLuminance === 'medium') {
    return {color: 0x5a331c, opacity: 0.36};
  }
  if (cookieLuminance === 'medium' && bgLuminance === 'light') {
    return {color: 0x4d2a15, opacity: 0.38};
  }
  if (cookieLuminance === 'dark' && bgLuminance === 'medium') {
    return {color: 0xfff3d8, opacity: 0.38};
  }
  if (cookieLuminance === 'medium' && bgLuminance === 'dark') {
    return {color: 0xffeac4, opacity: 0.42};
  }
  if (cookieLuminance === 'light' && bgLuminance === 'dark') {
    return {color: 0xfff4d6, opacity: 0.24};
  }
  return {color: 0x472613, opacity: 0.24};
}

const CHIP_LAYOUT: ReadonlyArray<{
  x: number;
  y: number;
  scale: number;
  kind: 'primary' | 'secondary';
  rot: number;
}> = [
  {x: -0.37, y: 0.33, scale: 0.145, kind: 'primary', rot: 0.4},
  {x: 0.11, y: 0.43, scale: 0.135, kind: 'primary', rot: 1.1},
  {x: 0.46, y: 0.2, scale: 0.15, kind: 'primary', rot: 2.1},
  {x: -0.55, y: -0.04, scale: 0.13, kind: 'primary', rot: 0.7},
  {x: -0.11, y: 0.08, scale: 0.165, kind: 'primary', rot: 1.8},
  {x: 0.26, y: -0.1, scale: 0.14, kind: 'primary', rot: 0.3},
  {x: -0.35, y: -0.34, scale: 0.145, kind: 'primary', rot: 2.5},
  {x: 0.08, y: -0.46, scale: 0.135, kind: 'primary', rot: 1.4},
  {x: 0.46, y: -0.29, scale: 0.125, kind: 'primary', rot: 0.9},
  {x: -0.14, y: 0.52, scale: 0.11, kind: 'secondary', rot: 2.0},
  {x: 0.56, y: -0.05, scale: 0.1, kind: 'secondary', rot: 1.2},
  {x: -0.1, y: -0.22, scale: 0.115, kind: 'secondary', rot: 0.5},
  {x: 0.34, y: 0.37, scale: 0.105, kind: 'secondary', rot: 2.2},
  {x: -0.43, y: 0.12, scale: 0.1, kind: 'secondary', rot: 1.6},
];

const RAINBOW_SPRINKLES: ReadonlyArray<{
  x: number;
  y: number;
  rot: number;
  color: string;
}> = [
  {x: -0.48, y: 0.26, rot: 0.5, color: '#FF5D8F'},
  {x: -0.24, y: 0.48, rot: -0.7, color: '#38BDF8'},
  {x: 0.06, y: 0.52, rot: 1.1, color: '#FACC15'},
  {x: 0.35, y: 0.41, rot: -0.3, color: '#34D399'},
  {x: 0.54, y: 0.16, rot: 0.9, color: '#FF6B35'},
  {x: 0.52, y: -0.14, rot: -1.2, color: '#A78BFA'},
  {x: 0.38, y: -0.42, rot: 0.4, color: '#FF5D8F'},
  {x: 0.09, y: -0.52, rot: -0.8, color: '#34D399'},
  {x: -0.22, y: -0.49, rot: 1.3, color: '#38BDF8'},
  {x: -0.48, y: -0.28, rot: -0.4, color: '#FACC15'},
  {x: -0.56, y: -0.02, rot: 0.8, color: '#A78BFA'},
  {x: -0.28, y: 0.22, rot: -1.1, color: '#34D399'},
  {x: -0.04, y: 0.26, rot: 0.3, color: '#FF6B35'},
  {x: 0.24, y: 0.22, rot: -0.6, color: '#FF5D8F'},
  {x: 0.32, y: -0.02, rot: 1.0, color: '#38BDF8'},
  {x: 0.18, y: -0.26, rot: -0.5, color: '#FACC15'},
  {x: -0.08, y: -0.28, rot: 0.7, color: '#A78BFA'},
  {x: -0.3, y: -0.16, rot: -0.9, color: '#FF5D8F'},
  {x: -0.1, y: 0.02, rot: 0.4, color: '#34D399'},
  {x: 0.12, y: 0.04, rot: -0.8, color: '#FF6B35'},
  {x: -0.36, y: 0.06, rot: 1.2, color: '#FACC15'},
  {x: 0.02, y: -0.09, rot: -0.3, color: '#38BDF8'},
  {x: 0.41, y: 0.24, rot: 0.6, color: '#A78BFA'},
  {x: -0.14, y: 0.36, rot: -0.2, color: '#FF5D8F'},
];

const SUGAR_CRYSTALS: ReadonlyArray<{x: number; y: number; s: number; r: number}> = [
  {x: -0.45, y: 0.28, s: 0.04, r: 0.4},
  {x: -0.18, y: 0.5, s: 0.036, r: 1.1},
  {x: 0.16, y: 0.46, s: 0.042, r: 2.0},
  {x: 0.44, y: 0.26, s: 0.038, r: 0.8},
  {x: 0.54, y: -0.04, s: 0.035, r: 1.7},
  {x: 0.38, y: -0.35, s: 0.042, r: 2.4},
  {x: 0.08, y: -0.48, s: 0.038, r: 0.6},
  {x: -0.26, y: -0.42, s: 0.04, r: 1.5},
  {x: -0.5, y: -0.18, s: 0.036, r: 2.2},
  {x: -0.48, y: 0.08, s: 0.035, r: 0.3},
  {x: -0.24, y: 0.2, s: 0.044, r: 1.3},
  {x: 0.04, y: 0.24, s: 0.038, r: 2.1},
  {x: 0.26, y: 0.14, s: 0.042, r: 0.9},
  {x: 0.24, y: -0.16, s: 0.038, r: 1.8},
  {x: -0.02, y: -0.22, s: 0.044, r: 2.6},
  {x: -0.28, y: -0.12, s: 0.038, r: 0.5},
  {x: 0.0, y: 0.02, s: 0.046, r: 1.2},
  {x: -0.14, y: -0.04, s: 0.034, r: 2.3},
  {x: 0.14, y: -0.02, s: 0.034, r: 0.7},
  {x: -0.04, y: 0.38, s: 0.034, r: 1.6},
];

function populateVisualGroup(
  visualGroup: THREE.Group,
  maxAnisotropy: number,
  cookieStyleId: CookieStyleId,
  backgroundThemeId: BackgroundThemeId,
): THREE.MeshStandardMaterial {
  const style =
    COOKIE_STYLE_BY_ID[cookieStyleId] ?? COOKIE_STYLE_BY_ID.classic_choc_chip;
  const bg =
    BACKGROUND_THEME_BY_ID[backgroundThemeId] ??
    BACKGROUND_THEME_BY_ID.cozy_bakery;

  const doughColorMap = createCookieDoughColorTexture(maxAnisotropy, style);
  const doughBumpMap = createCookieDoughBumpTexture(style.id);

  const doughMaterial = new THREE.MeshStandardMaterial({
    map: doughColorMap,
    bumpMap: doughBumpMap,
    bumpScale: style.bumpScale,
    roughness: style.roughness,
    metalness: style.metalness,
    emissive: new THREE.Color(
      style.id === 'brainrot_rizz' ? 0xa78bfa : 0xf59e0b,
    ),
    emissiveIntensity: 0,
  });

  const rimStyle = getAdaptiveRimStyle(style.luminance, bg.luminance);
  const rimMaterial = new THREE.MeshBasicMaterial({
    color: rimStyle.color,
    side: THREE.BackSide,
    transparent: true,
    opacity: rimStyle.opacity,
    depthWrite: false,
  });

  if (style.id === 'oreo_inspired') {
    const waferShape = new THREE.Shape();
    waferShape.absarc(0, 0, 0.8, 0, Math.PI * 2, false);
    const waferGeo = new THREE.ExtrudeGeometry(waferShape, {
      depth: 0.068,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.032,
      bevelSegments: 5,
      curveSegments: 48,
    });
    waferGeo.center();
    normalizePlanarUVs(waferGeo);

    const frontWafer = new THREE.Mesh(waferGeo, doughMaterial);
    frontWafer.position.z = 0.088;
    frontWafer.castShadow = true;
    frontWafer.receiveShadow = true;
    visualGroup.add(frontWafer);

    const backWafer = new THREE.Mesh(waferGeo, doughMaterial);
    backWafer.position.z = -0.088;
    backWafer.castShadow = true;
    backWafer.receiveShadow = true;
    visualGroup.add(backWafer);

    // Thick vanilla creme filling peeking warmly between the dark cocoa wafers
    const cremeGeo = new THREE.CylinderGeometry(0.79, 0.79, 0.115, 48);
    cremeGeo.rotateX(Math.PI * 0.5);
    const cremeMat = new THREE.MeshStandardMaterial({
      color: 0xfffdf5,
      roughness: 0.42,
      metalness: 0.0,
    });
    const cremeMesh = new THREE.Mesh(cremeGeo, cremeMat);
    cremeMesh.castShadow = true;
    cremeMesh.receiveShadow = true;
    visualGroup.add(cremeMesh);

    // Embossed decorative center badge & floral dots on front wafer
    const embossMat = new THREE.MeshStandardMaterial({
      color: 0x3f2d28,
      roughness: 0.78,
      metalness: 0.02,
    });
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.022, 8, 40),
      embossMat,
    );
    outerRing.position.z = 0.148;
    visualGroup.add(outerRing);

    const innerOval = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.022, 8, 32),
      embossMat,
    );
    innerOval.scale.set(1.22, 0.78, 1);
    innerOval.position.z = 0.15;
    visualGroup.add(innerOval);

    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.048, 0.02),
      embossMat,
    );
    bar.position.z = 0.152;
    visualGroup.add(bar);

    const floretGeo = new THREE.OctahedronGeometry(0.042, 0);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const floret = new THREE.Mesh(floretGeo, embossMat);
      floret.position.set(
        Math.cos(angle) * 0.47,
        Math.sin(angle) * 0.47,
        0.148,
      );
      floret.scale.set(1, 1, 0.35);
      floret.rotation.z = angle;
      visualGroup.add(floret);
    }

    // Adaptive hairline silhouette shell around the sandwich cookie
    const shellGeo = new THREE.CylinderGeometry(0.845, 0.845, 0.3, 48);
    shellGeo.rotateX(Math.PI * 0.5);
    const rimMesh = new THREE.Mesh(shellGeo, rimMaterial);
    rimMesh.scale.set(1.036, 1.036, 1.03);
    visualGroup.add(rimMesh);

    return doughMaterial;
  }

  // Standard scalloped base shared by the remaining 7 cookie styles
  const doughGeo = createScallopedDoughGeo(COOKIE_RADIUS);
  const doughMesh = new THREE.Mesh(doughGeo, doughMaterial);
  doughMesh.castShadow = true;
  doughMesh.receiveShadow = true;
  visualGroup.add(doughMesh);

  // Subtle adaptive inverted-hull hairline rim around the exact scalloped outline
  const rimMesh = new THREE.Mesh(doughGeo, rimMaterial);
  rimMesh.scale.set(1.036, 1.036, 1.024);
  visualGroup.add(rimMesh);

  if (style.id === 'classic_choc_chip' || style.id === 'double_chocolate') {
    const primaryMat = new THREE.MeshPhysicalMaterial({
      color: style.id === 'double_chocolate' ? 0x26120a : 0x381d11,
      roughness: 0.15,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const secondaryMat = new THREE.MeshPhysicalMaterial({
      color: style.id === 'double_chocolate' ? 0xfff6e5 : 0xc2610c,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });

    const chunkGeo = new THREE.DodecahedronGeometry(1, 1);
    for (const chip of CHIP_LAYOUT) {
      const mat = chip.kind === 'primary' ? primaryMat : secondaryMat;
      const mesh = new THREE.Mesh(chunkGeo, mat);
      mesh.position.set(chip.x, chip.y, 0.14);
      mesh.scale.set(chip.scale, chip.scale * 0.88, chip.scale * 0.56);
      mesh.rotation.set(chip.rot * 0.4, chip.rot * 0.3, chip.rot);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      visualGroup.add(mesh);
    }

    for (const chip of CHIP_LAYOUT.slice(0, 6)) {
      const mesh = new THREE.Mesh(chunkGeo, primaryMat);
      mesh.position.set(-chip.x * 0.9, chip.y * 0.9, -0.14);
      mesh.scale.set(chip.scale * 0.9, chip.scale * 0.8, chip.scale * 0.5);
      mesh.rotation.set(chip.rot, chip.rot * 0.5, chip.rot);
      visualGroup.add(mesh);
    }
  } else if (style.id === 'rainbow_sprinkle') {
    const sprinkleGeo = new THREE.CapsuleGeometry(0.025, 0.078, 6, 10);
    const matCache = new Map<string, THREE.MeshPhysicalMaterial>();

    for (const item of RAINBOW_SPRINKLES) {
      let mat = matCache.get(item.color);
      if (!mat) {
        mat = new THREE.MeshPhysicalMaterial({
          color: item.color,
          roughness: 0.16,
          metalness: 0.02,
          clearcoat: 1.0,
          clearcoatRoughness: 0.1,
        });
        matCache.set(item.color, mat);
      }
      const mesh = new THREE.Mesh(sprinkleGeo, mat);
      mesh.position.set(item.x, item.y, 0.165);
      mesh.rotation.set(0.12, 0.08, item.rot);
      mesh.castShadow = true;
      visualGroup.add(mesh);
    }

    for (const item of RAINBOW_SPRINKLES.slice(0, 8)) {
      const mat = matCache.get(item.color)!;
      const mesh = new THREE.Mesh(sprinkleGeo, mat);
      mesh.position.set(-item.x * 0.85, item.y * 0.85, -0.165);
      mesh.rotation.set(0.1, 0.1, item.rot);
      visualGroup.add(mesh);
    }
  } else if (style.id === 'strawberry_frosted') {
    const icingShape = createWavyIcingShape(0.66);
    const icingGeo = new THREE.ExtrudeGeometry(icingShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.032,
      bevelSegments: 5,
      curveSegments: 24,
    });
    icingGeo.center();

    const icingMat = new THREE.MeshPhysicalMaterial({
      color: 0xff82ad,
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });
    const icingMesh = new THREE.Mesh(icingGeo, icingMat);
    icingMesh.position.z = 0.16;
    icingMesh.castShadow = true;
    icingMesh.receiveShadow = true;
    visualGroup.add(icingMesh);

    const sprinkleGeo = new THREE.CapsuleGeometry(0.02, 0.065, 5, 8);
    const palette = [0xfff8eb, 0xf43f5e, 0xfde047, 0xffd1e6];
    const mats = palette.map(
      (c) =>
        new THREE.MeshPhysicalMaterial({
          color: c,
          roughness: 0.18,
          clearcoat: 0.9,
        }),
    );

    RAINBOW_SPRINKLES.slice(0, 14).forEach((item, idx) => {
      const mesh = new THREE.Mesh(sprinkleGeo, mats[idx % mats.length]);
      mesh.position.set(item.x * 0.78, item.y * 0.78, 0.212);
      mesh.rotation.set(0.08, 0.08, item.rot);
      visualGroup.add(mesh);
    });

    const pearlGeo = new THREE.SphereGeometry(0.032, 12, 10);
    const pearlMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff9f0,
      roughness: 0.1,
      metalness: 0.05,
      clearcoat: 1.0,
    });
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.3;
      const pearl = new THREE.Mesh(pearlGeo, pearlMat);
      pearl.position.set(
        Math.cos(angle) * 0.42,
        Math.sin(angle) * 0.42,
        0.205,
      );
      visualGroup.add(pearl);
    }
  } else if (style.id === 'vanilla_sugar') {
    const glazeRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.65, 0.028, 40),
      new THREE.MeshPhysicalMaterial({
        color: 0xfffaf0,
        roughness: 0.22,
        metalness: 0.02,
        clearcoat: 0.8,
        transparent: true,
        opacity: 0.72,
      }),
    );
    glazeRing.rotation.x = Math.PI * 0.5;
    glazeRing.position.z = 0.155;
    visualGroup.add(glazeRing);

    const crystalGeo = new THREE.OctahedronGeometry(1, 0);
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
    for (const c of SUGAR_CRYSTALS) {
      const mesh = new THREE.Mesh(crystalGeo, crystalMat);
      mesh.position.set(c.x, c.y, 0.175);
      mesh.scale.set(c.s, c.s, c.s * 0.62);
      mesh.rotation.set(c.r, c.r * 0.6, c.r * 1.2);
      visualGroup.add(mesh);
    }
  } else if (style.id === 'golden_cookie') {
    const jewelGeo = new THREE.OctahedronGeometry(1, 0);
    const champagneMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff7c2,
      roughness: 0.12,
      metalness: 0.88,
      clearcoat: 1.0,
    });
    const amberGoldMat = new THREE.MeshPhysicalMaterial({
      color: 0xd97706,
      roughness: 0.16,
      metalness: 0.85,
      clearcoat: 1.0,
    });

    for (const chip of CHIP_LAYOUT) {
      const mesh = new THREE.Mesh(
        jewelGeo,
        chip.kind === 'primary' ? champagneMat : amberGoldMat,
      );
      mesh.position.set(chip.x, chip.y, 0.15);
      mesh.scale.set(chip.scale * 0.82, chip.scale * 0.82, chip.scale * 0.45);
      mesh.rotation.set(chip.rot * 0.4, chip.rot * 0.3, chip.rot);
      visualGroup.add(mesh);
    }

    const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.22, 0.1), {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    starGeo.center();
    const starMesh = new THREE.Mesh(starGeo, champagneMat);
    starMesh.position.z = 0.172;
    visualGroup.add(starMesh);
  } else if (style.id === 'brainrot_rizz') {
    const starGeo = new THREE.ExtrudeGeometry(createStarShape(0.115, 0.052), {
      depth: 0.025,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    starGeo.center();

    const starLayout = [
      {x: -0.34, y: 0.3, rot: 0.2, color: 0xfde047},
      {x: 0.32, y: 0.28, rot: -0.4, color: 0x34d399},
      {x: -0.28, y: -0.3, rot: 0.6, color: 0x38bdf8},
      {x: 0.34, y: -0.24, rot: -0.3, color: 0xf472b6},
      {x: 0.0, y: 0.03, rot: 0.1, color: 0xfff8eb},
    ];
    for (const st of starLayout) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: st.color,
        roughness: 0.16,
        metalness: 0.08,
        clearcoat: 1.0,
      });
      const mesh = new THREE.Mesh(starGeo, mat);
      mesh.position.set(st.x, st.y, 0.168);
      mesh.rotation.z = st.rot;
      visualGroup.add(mesh);
    }

    const pearlGeo = new THREE.SphereGeometry(0.044, 14, 12);
    const pearlColors = [0xa78bfa, 0x67e8f9, 0xf9a8d4, 0xfef08a];
    const pearlMats = pearlColors.map(
      (c) =>
        new THREE.MeshPhysicalMaterial({
          color: c,
          roughness: 0.12,
          metalness: 0.06,
          clearcoat: 1.0,
        }),
    );
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.15;
      const pearl = new THREE.Mesh(pearlGeo, pearlMats[i % pearlMats.length]);
      pearl.position.set(
        Math.cos(angle) * 0.5,
        Math.sin(angle) * 0.5,
        0.165,
      );
      visualGroup.add(pearl);
    }
  }

  return doughMaterial;
}

export function rebuildGiantCookieVisuals(
  rig: GiantCookieRig,
  maxAnisotropy: number,
  cookieStyleId: CookieStyleId,
  backgroundThemeId: BackgroundThemeId,
): void {
  while (rig.visualGroup.children.length > 0) {
    const child = rig.visualGroup.children[0];
    rig.visualGroup.remove(child);
    disposeObject3D(child);
  }

  rig.doughMaterial = populateVisualGroup(
    rig.visualGroup,
    maxAnisotropy,
    cookieStyleId,
    backgroundThemeId,
  );

  const bg =
    BACKGROUND_THEME_BY_ID[backgroundThemeId] ??
    BACKGROUND_THEME_BY_ID.cozy_bakery;
  rig.ambientShadowMat.opacity = bg.shadowOpacity;
}

export function buildGiantCookie(
  maxAnisotropy: number,
  cookieStyleId: CookieStyleId = 'classic_choc_chip',
  backgroundThemeId: BackgroundThemeId = 'cozy_bakery',
): GiantCookieRig {
  const root = new THREE.Group();
  root.name = 'giant_cookie_root';

  // Soft elevated ambient shadow grounded directly behind the cookie for crisp depth separation
  const shadowTex = createContactShadowTexture();
  const bg =
    BACKGROUND_THEME_BY_ID[backgroundThemeId] ??
    BACKGROUND_THEME_BY_ID.cozy_bakery;
  const ambientShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: bg.shadowOpacity,
    depthWrite: false,
  });
  const ambientShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.42, 2.42),
    ambientShadowMat,
  );
  ambientShadow.position.set(0, -0.14, -0.36);
  ambientShadow.name = 'cookie_ambient_shadow';
  root.add(ambientShadow);

  const tiltPivot = new THREE.Group();
  tiltPivot.name = 'cookie_tilt_pivot';
  root.add(tiltPivot);

  const squashPivot = new THREE.Group();
  squashPivot.name = 'cookie_squash_pivot';
  tiltPivot.add(squashPivot);

  const visualGroup = new THREE.Group();
  visualGroup.name = 'cookie_visual_group';
  squashPivot.add(visualGroup);

  const doughMaterial = populateVisualGroup(
    visualGroup,
    maxAnisotropy,
    cookieStyleId,
    backgroundThemeId,
  );

  // Orbiting 3D Doomscroll Cursor pointers scaled cleanly around the hero cookie
  const cursorGeo = new THREE.ConeGeometry(0.06, 0.18, 6);
  cursorGeo.rotateZ(Math.PI);
  const cursorMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8eb,
    roughness: 0.22,
    metalness: 0.05,
    clearcoat: 0.85,
  });
  const cursorMesh = new THREE.InstancedMesh(
    cursorGeo,
    cursorMat,
    GAME_CONFIG.animation.maxVisualCursors,
  );
  cursorMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cursorMesh.frustumCulled = false;
  cursorMesh.count = 0;
  root.add(cursorMesh);

  // Consistent generous invisible touch hit-proxy on layer 1 across ALL 8 cookie styles
  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(1.06, 1.06, 0.52, 24),
    new THREE.MeshBasicMaterial({visible: false}),
  );
  hitProxy.rotation.x = Math.PI * 0.5;
  hitProxy.layers.set(1);
  hitProxy.name = 'giant_cookie_hit_proxy';
  root.add(hitProxy);

  return {
    root,
    tiltPivot,
    squashPivot,
    visualGroup,
    ambientShadowMat,
    doughMaterial,
    cursorMesh,
    hitProxy,
  };
}
