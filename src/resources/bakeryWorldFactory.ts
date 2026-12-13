import * as THREE from 'three';
import {
  BACKGROUND_THEME_BY_ID,
  type AnimationIntensity,
  type BackgroundThemeId,
} from '../data';

export interface CloudActor {
  readonly group: THREE.Group;
  readonly speed: number;
  readonly baseY: number;
  readonly bobPhase: number;
  readonly wrapLimitX: number;
}

export interface BalloonActor {
  readonly group: THREE.Group;
  readonly baseX: number;
  readonly baseY: number;
  readonly baseZ: number;
  readonly bobAmp: number;
  readonly bobSpeed: number;
  readonly driftSpeed: number;
  readonly phase: number;
}

export interface GremlinActor {
  readonly group: THREE.Group;
  readonly leftFoot: THREE.Object3D;
  readonly rightFoot: THREE.Object3D;
  readonly centerX: number;
  readonly centerZ: number;
  readonly radiusX: number;
  readonly radiusZ: number;
  readonly speed: number;
  readonly phase: number;
  readonly hopOffset: number;
}

export interface SpinnerActor {
  readonly object: THREE.Object3D;
  readonly speed: number;
}

export interface BakeryWorldRig {
  readonly root: THREE.Group;
  readonly clouds: CloudActor[];
  readonly balloons: BalloonActor[];
  readonly gremlins: GremlinActor[];
  readonly spinners: SpinnerActor[];
}

export function groundHeightAt(x: number, z: number): number {
  const baseDrop = -2.35;
  const foregroundSlope = THREE.MathUtils.clamp((-z - 2) * 0.075, -0.35, 1.45);
  const hills =
    Math.sin(x * 0.24 + 0.6) * Math.cos(z * 0.18) * 0.85 +
    Math.sin(x * 0.11 - z * 0.14) * 0.55 +
    Math.cos(x * 0.42 + z * 0.26) * 0.18;
  return baseDrop + foregroundSlope + hills;
}

function createSkyDomeTexture(
  stops: readonly [string, string, string, string],
  withStars = false,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = withStars ? 512 : 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, stops[0]);
    grad.addColorStop(0.36, stops[1]);
    grad.addColorStop(0.68, stops[2]);
    grad.addColorStop(1.0, stops[3]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, 512);

    if (withStars) {
      let seed = 1337;
      const rand = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 160; i++) {
        const x = rand() * canvas.width;
        const y = rand() * 270;
        const r = 0.7 + rand() * 1.4;
        ctx.fillStyle = `rgba(255, 250, 232, ${0.35 + rand() * 0.55})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSkyDome(
  themeId: BackgroundThemeId,
  withStars = false,
): THREE.Mesh {
  const def =
    BACKGROUND_THEME_BY_ID[themeId] ?? BACKGROUND_THEME_BY_ID.cozy_bakery;
  return new THREE.Mesh(
    new THREE.SphereGeometry(46, 24, 18),
    new THREE.MeshBasicMaterial({
      map: createSkyDomeTexture(def.skyStops, withStars),
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
}

function createCandyStripeTexture(
  stripeA: string,
  stripeB: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = stripeA;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = stripeB;
    for (let i = -128; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 16, 0);
      ctx.lineTo(i + 144, 128);
      ctx.lineTo(i + 128, 128);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.needsUpdate = true;
  return tex;
}

function createCheckerTileTexture(
  colorA: string,
  colorB: string,
  repeatX: number,
  repeatY: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = colorA;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = colorB;
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillRect(64, 64, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

function createSynthGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1C1438';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.52)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 252);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(128, 0);
    ctx.lineTo(128, 256);
    ctx.moveTo(0, 128);
    ctx.lineTo(256, 128);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 14);
  tex.needsUpdate = true;
  return tex;
}

function buildRollingTerrain(
  nearHex: string,
  midHex: string,
  farHex: string,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(68, 48, 52, 36);
  geo.rotateX(-Math.PI * 0.5);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cNear = new THREE.Color(nearHex);
  const cMid = new THREE.Color(midHex);
  const cFar = new THREE.Color(farHex);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i) - 10;
    const y = groundHeightAt(x, z);
    pos.setXYZ(i, x, y, z);

    const tMid = THREE.MathUtils.smoothstep(-z, 3, 14);
    const tFar = THREE.MathUtils.smoothstep(-z, 15, 28);
    tmp.copy(cNear).lerp(cMid, tMid).lerp(cFar, tFar);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.0,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function buildMarshmallowCloud(scale: number, colorHex = 0xfffdf9): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.92,
    metalness: 0.0,
  });
  const puffGeo = new THREE.SphereGeometry(0.6, 12, 10);

  const offsets: ReadonlyArray<[number, number, number, number]> = [
    [0, 0.12, 0, 1.12],
    [-0.62, -0.05, 0.06, 0.82],
    [0.65, -0.04, -0.04, 0.88],
    [-0.24, 0.32, -0.08, 0.76],
    [0.3, 0.26, 0.08, 0.72],
  ];

  for (const [x, y, z, s] of offsets) {
    const puff = new THREE.Mesh(puffGeo, mat);
    puff.position.set(x, y, z);
    puff.scale.set(s * 1.15, s * 0.84, s * 0.84);
    group.add(puff);
  }

  group.scale.setScalar(scale);
  return group;
}

function buildLollipopTree(
  candyColor: string,
  stripeTex: THREE.CanvasTexture,
  scale: number,
): THREE.Group {
  const group = new THREE.Group();
  const stickMat = new THREE.MeshStandardMaterial({
    map: stripeTex,
    roughness: 0.45,
  });
  const icingMat = new THREE.MeshStandardMaterial({
    color: 0xfff8eb,
    roughness: 0.6,
  });
  const candyMat = new THREE.MeshPhysicalMaterial({
    color: candyColor,
    roughness: 0.18,
    clearcoat: 0.9,
  });

  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.34, 0.16, 14),
    icingMat,
  );
  baseRing.position.y = 0.08;
  group.add(baseRing);

  const stick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 1.55, 12),
    stickMat,
  );
  stick.position.y = 0.85;
  group.add(stick);

  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.24, 24),
    candyMat,
  );
  head.rotation.x = Math.PI * 0.5;
  head.position.y = 1.85;
  group.add(head);

  const swirl = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.07, 10, 22),
    icingMat,
  );
  swirl.position.set(0, 1.85, 0.12);
  group.add(swirl);

  group.scale.setScalar(scale);
  return group;
}

function buildGiantCupcake(frostingHex: string, scale: number): THREE.Group {
  const group = new THREE.Group();
  const linerMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    roughness: 0.78,
  });
  const frostingMat = new THREE.MeshPhysicalMaterial({
    color: frostingHex,
    roughness: 0.36,
    clearcoat: 0.4,
  });
  const cherryMat = new THREE.MeshPhysicalMaterial({
    color: 0xe11d48,
    roughness: 0.14,
    clearcoat: 1.0,
  });

  const liner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.74, 0.54, 0.72, 16),
    linerMat,
  );
  liner.position.y = 0.36;
  group.add(liner);

  const swirl1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 16, 12),
    frostingMat,
  );
  swirl1.scale.set(1.05, 0.58, 1.05);
  swirl1.position.y = 0.78;
  group.add(swirl1);

  const swirl2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 14, 12),
    frostingMat,
  );
  swirl2.scale.set(1, 0.68, 1);
  swirl2.position.y = 1.14;
  group.add(swirl2);

  const cherry = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 12, 10),
    cherryMat,
  );
  cherry.position.y = 1.48;
  group.add(cherry);

  group.scale.setScalar(scale);
  return group;
}

function buildDonutBalloon(
  glazeColor: string,
  scale: number,
): THREE.Group {
  const group = new THREE.Group();
  const doughMat = new THREE.MeshStandardMaterial({
    color: 0xe6aa68,
    roughness: 0.75,
  });
  const glazeMat = new THREE.MeshPhysicalMaterial({
    color: glazeColor,
    roughness: 0.18,
    clearcoat: 0.9,
  });
  const stringMat = new THREE.MeshStandardMaterial({color: 0xfef3c7});
  const basketMat = new THREE.MeshStandardMaterial({
    color: 0x9a5425,
    roughness: 0.8,
  });

  const donut = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.23, 12, 22),
    doughMat,
  );
  donut.position.y = 0.6;
  group.add(donut);

  const glaze = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.2, 10, 22),
    glazeMat,
  );
  glaze.position.set(0, 0.62, 0.06);
  group.add(glaze);

  const tether = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.62, 6),
    stringMat,
  );
  tether.position.y = -0.16;
  group.add(tether);

  const basket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.12, 0.21, 10),
    basketMat,
  );
  basket.position.y = -0.56;
  group.add(basket);

  group.scale.setScalar(scale);
  return group;
}

function buildWaferArch(scale: number): THREE.Group {
  const group = new THREE.Group();
  const waferMat = new THREE.MeshStandardMaterial({
    color: 0xe6ad67,
    roughness: 0.74,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xfff6e5,
    roughness: 0.55,
  });

  const pillarGeo = new THREE.BoxGeometry(0.42, 2.2, 0.42);
  [-1.05, 1.05].forEach((x) => {
    const pillar = new THREE.Mesh(pillarGeo, waferMat);
    pillar.position.set(x, 1.1, 0);
    group.add(pillar);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.16, 0.45),
      creamMat,
    );
    stripe.position.set(x, 1.1, 0);
    group.add(stripe);
  });

  const topBar = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.42, 0.52),
    waferMat,
  );
  topBar.position.set(0, 2.25, 0);
  group.add(topBar);

  const icingCap = new THREE.Mesh(
    new THREE.BoxGeometry(2.78, 0.16, 0.58),
    creamMat,
  );
  icingCap.position.set(0, 2.5, 0);
  group.add(icingCap);

  group.scale.setScalar(scale);
  return group;
}

function buildCrumbGremlin(hatColor: string): {
  group: THREE.Group;
  leftFoot: THREE.Object3D;
  rightFoot: THREE.Object3D;
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xdc984e,
    roughness: 0.72,
  });
  const footMat = new THREE.MeshStandardMaterial({
    color: 0x4a2511,
    roughness: 0.4,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({color: 0xffffff});
  const pupilMat = new THREE.MeshStandardMaterial({color: 0x1c1917});
  const hatMat = new THREE.MeshStandardMaterial({
    color: hatColor,
    roughness: 0.35,
  });

  const footGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const leftFoot = new THREE.Mesh(footGeo, footMat);
  leftFoot.scale.set(1, 0.7, 1.35);
  leftFoot.position.set(-0.14, 0.08, 0.02);
  group.add(leftFoot);

  const rightFoot = new THREE.Mesh(footGeo, footMat);
  rightFoot.scale.set(1, 0.7, 1.35);
  rightFoot.position.set(0.14, 0.08, 0.02);
  group.add(rightFoot);

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 14, 12),
    bodyMat,
  );
  body.scale.set(1.05, 0.95, 0.88);
  body.position.y = 0.36;
  group.add(body);

  const eyeGeo = new THREE.SphereGeometry(0.08, 10, 8);
  const pupilGeo = new THREE.SphereGeometry(0.042, 8, 8);
  [-0.11, 0.11].forEach((x) => {
    const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
    eye.position.set(x, 0.42, 0.25);
    group.add(eye);
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(x, 0.43, 0.31);
    group.add(pupil);
  });

  const hat = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), hatMat);
  hat.position.y = 0.76;
  group.add(hat);

  return {group, leftFoot, rightFoot};
}

function buildCozyBakeryWorld(): BakeryWorldRig {
  const root = new THREE.Group();
  root.name = 'bg_cozy_bakery';
  root.add(createSkyDome('cozy_bakery'));

  const woodDarkMat = new THREE.MeshStandardMaterial({
    color: 0x9c663a,
    roughness: 0.78,
  });
  const woodWarmMat = new THREE.MeshStandardMaterial({
    color: 0xc28a56,
    roughness: 0.72,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xf7e7cf,
    roughness: 0.92,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9a043,
    roughness: 0.32,
    metalness: 0.65,
  });
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xfff8ec,
    roughness: 0.35,
  });
  const breadMat = new THREE.MeshStandardMaterial({
    color: 0xd48a42,
    roughness: 0.82,
  });

  // Warm sunlit wooden bakery counter & gentle backdrop wall
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(28, 1.2, 14),
    woodWarmMat,
  );
  counter.position.set(0, -2.55, -5);
  counter.receiveShadow = true;
  root.add(counter);

  const counterTrim = new THREE.Mesh(
    new THREE.BoxGeometry(28, 0.18, 0.4),
    woodDarkMat,
  );
  counterTrim.position.set(0, -1.92, 1.8);
  root.add(counterTrim);

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 18),
    wallMat,
  );
  backWall.position.set(0, 3.5, -11.5);
  root.add(backWall);

  // Lower wainscoting panel on back wall
  const wainscot = new THREE.Mesh(
    new THREE.BoxGeometry(34, 4.2, 0.3),
    woodDarkMat,
  );
  wainscot.position.set(0, -0.4, -11.3);
  root.add(wainscot);

  // Warm side shelves framing left & right (keeping center calm and clear behind the cookie)
  [-4.4, 4.4].forEach((sideX) => {
    for (const shelfY of [0.8, 2.5]) {
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.18, 1.1),
        woodDarkMat,
      );
      shelf.position.set(sideX, shelfY, -8.8);
      root.add(shelf);

      // Ceramic flour jars & warm loaves resting calmly on shelves
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.3, 0.68, 16),
        ceramicMat,
      );
      jar.position.set(sideX - 0.7, shelfY + 0.42, -8.7);
      root.add(jar);

      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.31, 0.31, 0.1, 16),
        woodWarmMat,
      );
      lid.position.set(sideX - 0.7, shelfY + 0.8, -8.7);
      root.add(lid);

      const loaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 14, 10),
        breadMat,
      );
      loaf.scale.set(1.4, 0.72, 0.85);
      loaf.position.set(sideX + 0.55, shelfY + 0.35, -8.7);
      root.add(loaf);
    }
  });

  // Soft glowing brass pendant lamps in upper outer corners
  const glowMat = new THREE.MeshBasicMaterial({color: 0xfff5d6});
  [-3.3, 3.3].forEach((x) => {
    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 2.6, 8),
      woodDarkMat,
    );
    cord.position.set(x, 5.4, -6.2);
    root.add(cord);

    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.65, 0.55, 20, 1, true),
      brassMat,
    );
    shade.position.set(x, 4.0, -6.2);
    root.add(shade);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), glowMat);
    bulb.position.set(x, 3.76, -6.2);
    root.add(bulb);
  });

  return {root, clouds: [], balloons: [], gremlins: [], spinners: []};
}

function buildCandylandWorld(): BakeryWorldRig {
  const root = new THREE.Group();
  root.name = 'bg_candyland';
  root.add(createSkyDome('candyland'));
  root.add(buildRollingTerrain('#94E5B3', '#FFA6CC', '#FFE4AD'));

  const pinkStripe = createCandyStripeTexture('#FFFFFF', '#FF6B9D');
  const mintStripe = createCandyStripeTexture('#FFFFFF', '#34D399');

  const treeSpecs: ReadonlyArray<[number, number, string, boolean, number]> = [
    [-3.5, -5.8, '#FF5D8F', true, 1.05],
    [3.6, -6.2, '#38BDF8', false, 1.12],
    [-6.0, -10.2, '#F59E0B', true, 1.3],
    [5.8, -10.6, '#A855F7', false, 1.25],
  ];
  for (const [x, z, color, isPink, scale] of treeSpecs) {
    const tree = buildLollipopTree(color, isPink ? pinkStripe : mintStripe, scale);
    tree.position.set(x, groundHeightAt(x, z) - 0.04, z);
    tree.rotation.y = x * 0.2;
    root.add(tree);
  }

  const cupcakes: ReadonlyArray<[number, number, string, number]> = [
    [-4.6, -7.8, '#FF85B3', 0.95],
    [4.7, -8.2, '#6EE7B7', 1.0],
  ];
  for (const [x, z, frosting, scale] of cupcakes) {
    const cup = buildGiantCupcake(frosting, scale);
    cup.position.set(x, groundHeightAt(x, z) - 0.05, z);
    root.add(cup);
  }

  const clouds: CloudActor[] = [];
  const cloudSpecs: ReadonlyArray<[number, number, number, number, number]> = [
    [-4.8, 4.3, -10.0, 1.05, 0.16],
    [4.2, 4.7, -11.5, 1.15, 0.14],
    [0.4, 5.4, -15.5, 1.35, 0.12],
  ];
  cloudSpecs.forEach(([x, y, z, scale, speed], i) => {
    const group = buildMarshmallowCloud(scale);
    group.position.set(x, y, z);
    root.add(group);
    clouds.push({group, speed, baseY: y, bobPhase: i * 1.4, wrapLimitX: 13});
  });

  const balloons: BalloonActor[] = [];
  const balloonSpecs: ReadonlyArray<[number, number, number, string, number]> = [
    [-3.1, 2.7, -6.4, '#FF6B9D', 0.56],
    [3.2, 2.9, -7.0, '#34D399', 0.52],
  ];
  balloonSpecs.forEach(([x, y, z, glaze, scale], i) => {
    const group = buildDonutBalloon(glaze, scale);
    group.position.set(x, y, z);
    root.add(group);
    balloons.push({
      group,
      baseX: x,
      baseY: y,
      baseZ: z,
      bobAmp: 0.16,
      bobSpeed: 0.75 + i * 0.15,
      driftSpeed: 0.26,
      phase: i * 1.9,
    });
  });

  return {root, clouds, balloons, gremlins: [], spinners: []};
}

function buildPastelKitchenWorld(): BakeryWorldRig {
  const root = new THREE.Group();
  root.name = 'bg_pastel_kitchen';
  root.add(createSkyDome('pastel_kitchen'));

  const floorTex = createCheckerTileTexture('#FFFDF7', '#CFEFE0', 10, 8);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 24),
    new THREE.MeshStandardMaterial({map: floorTex, roughness: 0.65}),
  );
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, -2.15, -6);
  floor.receiveShadow = true;
  root.add(floor);

  const mintCabMat = new THREE.MeshStandardMaterial({
    color: 0xa7e3c6,
    roughness: 0.52,
  });
  const creamTopMat = new THREE.MeshStandardMaterial({
    color: 0xfff8ea,
    roughness: 0.4,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xfef8ec,
    roughness: 0.88,
  });
  const peachAccentMat = new THREE.MeshStandardMaterial({
    color: 0xffb8a1,
    roughness: 0.45,
  });

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(34, 18), wallMat);
  backWall.position.set(0, 3.6, -11.5);
  root.add(backWall);

  // Soft arched morning window centered softly in the background
  const windowGlass = new THREE.Mesh(
    new THREE.CircleGeometry(2.1, 32),
    new THREE.MeshBasicMaterial({color: 0xe6f9ff}),
  );
  windowGlass.position.set(0, 2.4, -11.35);
  root.add(windowGlass);

  const windowFrame = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.12, 10, 32),
    creamTopMat,
  );
  windowFrame.position.set(0, 2.4, -11.25);
  root.add(windowFrame);

  // Side pastel kitchen cabinets & ceramic bowls
  [-4.5, 4.5].forEach((sideX) => {
    const baseCab = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.2, 2.0),
      mintCabMat,
    );
    baseCab.position.set(sideX, -1.05, -8.4);
    root.add(baseCab);

    const counterTop = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.2, 2.2),
      creamTopMat,
    );
    counterTop.position.set(sideX, 0.12, -8.4);
    root.add(counterTop);

    const upperCab = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.1, 1.2),
      mintCabMat,
    );
    upperCab.position.set(sideX, 3.5, -9.2);
    root.add(upperCab);

    const bowl = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
      peachAccentMat,
    );
    bowl.position.set(sideX * 0.85, 0.58, -8.0);
    root.add(bowl);
  });

  return {root, clouds: [], balloons: [], gremlins: [], spinners: []};
}

function buildChocolateFactoryWorld(): BakeryWorldRig {
  const root = new THREE.Group();
  root.name = 'bg_chocolate_factory';
  root.add(createSkyDome('chocolate_factory'));

  const cocoaStoneMat = new THREE.MeshStandardMaterial({
    color: 0x45281c,
    roughness: 0.85,
  });
  const chocoRiverMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b1b0e,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4953a,
    roughness: 0.3,
    metalness: 0.78,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xb05f32,
    roughness: 0.38,
    metalness: 0.7,
  });

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 26),
    cocoaStoneMat,
  );
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, -2.2, -7);
  root.add(floor);

  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 7.5),
    chocoRiverMat,
  );
  river.rotation.x = -Math.PI * 0.5;
  river.position.set(0, -2.14, -4.8);
  root.add(river);

  // Brass pipe arches & tall chocolate vats framing outer left/right
  [-4.4, 4.4].forEach((sideX) => {
    const vat = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.25, 4.4, 20),
      copperMat,
    );
    vat.position.set(sideX, 0.0, -9.2);
    root.add(vat);

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.09, 10, 24),
      brassMat,
    );
    band.rotation.x = Math.PI * 0.5;
    band.position.set(sideX, 1.2, -9.2);
    root.add(band);

    const pipe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 7.5, 14),
      brassMat,
    );
    pipe.position.set(sideX * 0.76, 1.6, -7.2);
    root.add(pipe);

    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      new THREE.MeshBasicMaterial({color: 0xffd584}),
    );
    lantern.position.set(sideX * 0.76, 3.2, -6.8);
    root.add(lantern);
  });

  return {root, clouds: [], balloons: [], gremlins: [], spinners: []};
}

function buildCountrysideWorld(): BakeryWorldRig {
  const root = new THREE.Group();
  root.name = 'bg_countryside';
  root.add(createSkyDome('countryside'));
  root.add(buildRollingTerrain('#87C26B', '#A8CF70', '#E5CE82'));

  // Warm golden-hour sun disc in upper-right distance
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(1.65, 28),
    new THREE.MeshBasicMaterial({color: 0xfff3c4, fog: false}),
  );
  sun.position.set(4.5, 5.2, -22);
  root.add(sun);

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x8f5b34,
    roughness: 0.85,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    color: 0xf7edd6,
    roughness: 0.78,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x4f9149,
    roughness: 0.82,
  });

  // Calm meadow trees on left hillside
  [
    [-4.1, -7.2, 1.0],
    [-6.2, -10.5, 1.3],
    [6.1, -11.4, 1.15],
  ].forEach(([x, z, s]) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 1.4, 10),
      woodMat,
    );
    trunk.position.y = 0.7;
    tree.add(trunk);

    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 12), leafMat);
    crown.position.y = 1.85;
    tree.add(crown);

    tree.scale.setScalar(s);
    tree.position.set(x, groundHeightAt(x, z) - 0.05, z);
    root.add(tree);
  });

  // Charming wooden windmill on right hillside
  const spinners: SpinnerActor[] = [];
  const mill = new THREE.Group();
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.95, 2.8, 12),
    creamMat,
  );
  tower.position.y = 1.4;
  mill.add(tower);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.85, 12), woodMat);
  roof.position.y = 3.2;
  mill.add(roof);

  const hub = new THREE.Group();
  hub.position.set(0, 2.45, 0.65);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 1.45, 0.06),
      woodMat,
    );
    blade.position.y = 0.72;
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2 + 0.35;
    arm.add(blade);
    hub.add(arm);
  }
  mill.add(hub);
  spinners.push({object: hub, speed: 0.45});

  mill.position.set(4.1, groundHeightAt(4.1, -9.6) - 0.08, -9.6);
  mill.rotation.y = -0.35;
  root.add(mill);

  // Soft wooden fence posts along foreground flanks
  [-4.4, -3.2, 3.2, 4.4].forEach((x) => {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.78, 0.16),
      woodMat,
    );
    post.position.set(x, groundHeightAt(x, -4.6) + 0.35, -4.6);
    root.add(post);
  });

  const clouds: CloudActor[] = [];
  [
    [-4.6, 4.6, -12.5, 1.05, 0.12],
    [1.8, 5.2, -15.0, 1.25, 0.1],
  ].forEach(([x, y, z, s, speed], i) => {
    const group = buildMarshmallowCloud(s, 0xfff8eb);
    group.position.set(x, y, z);
    root.add(group);
    clouds.push({group, speed, baseY: y, bobPhase: i * 1.7, wrapLimitX: 14});
  });

  return {root, clouds, balloons: [], gremlins: [], spinners};
}

function buildNightBakeryWorld(): BakeryWorldRig {
  const root = new THREE.Group();
  root.name = 'bg_night_bakery';
  root.add(createSkyDome('night_bakery', true));

  // Warm cream moon in upper-left sky
  const moon = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 28),
    new THREE.MeshBasicMaterial({color: 0xfff3cc, fog: false}),
  );
  moon.position.set(-3.4, 4.8, -20);
  root.add(moon);

  const cobbleMat = new THREE.MeshStandardMaterial({
    color: 0x262e4f,
    roughness: 0.88,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x3b446e,
    roughness: 0.84,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x252c4a,
    roughness: 0.78,
  });
  const warmWindowMat = new THREE.MeshBasicMaterial({color: 0xffd67a});
  const awningMat = new THREE.MeshStandardMaterial({
    color: 0xc25468,
    roughness: 0.65,
  });

  const terrace = new THREE.Mesh(new THREE.PlaneGeometry(36, 26), cobbleMat);
  terrace.rotation.x = -Math.PI * 0.5;
  terrace.position.set(0, -2.25, -7);
  root.add(terrace);

  // Two cozy twilight bakery storefronts framing left & right
  [-4.4, 4.4].forEach((sideX) => {
    const house = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 2.6), wallMat);
    body.position.y = 1.8;
    house.add(body);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.5, 4), roofMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.position.y = 4.35;
    house.add(roof);

    const win = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 1.1),
      warmWindowMat,
    );
    win.position.set(0, 1.4, 1.32);
    house.add(win);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.22, 0.65),
      awningMat,
    );
    awning.position.set(0, 2.15, 1.55);
    awning.rotation.x = 0.28;
    house.add(awning);

    house.position.set(sideX, -2.25, -9.2);
    house.rotation.y = sideX < 0 ? 0.22 : -0.22;
    root.add(house);

    // Warm streetlamp post
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 2.8, 10),
      roofMat,
    );
    pole.position.set(sideX * 0.64, -0.85, -6.5);
    root.add(pole);

    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      warmWindowMat,
    );
    lamp.position.set(sideX * 0.64, 0.68, -6.5);
    root.add(lamp);
  });

  return {root, clouds: [], balloons: [], gremlins: [], spinners: []};
}

function buildRetroArcadeWorld(): BakeryWorldRig {
  const root = new THREE.Group();
  root.name = 'bg_retro_arcade';
  root.add(createSkyDome('retro_arcade', true));

  const gridTex = createSynthGridTexture();
  const gridFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 30),
    new THREE.MeshBasicMaterial({map: gridTex}),
  );
  gridFloor.rotation.x = -Math.PI * 0.5;
  gridFloor.position.set(0, -2.25, -9);
  root.add(gridFloor);

  // Clean nostalgic synth sunset disc low on the distant horizon
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(3.1, 32),
    new THREE.MeshBasicMaterial({color: 0xfb7185, fog: false}),
  );
  sun.position.set(0, 1.2, -23);
  root.add(sun);

  const mtnMat = new THREE.MeshStandardMaterial({
    color: 0x24194a,
    roughness: 0.72,
    metalness: 0.15,
  });
  [
    [-5.8, -13.5, 2.6, 3.6],
    [5.8, -13.5, 2.8, 3.8],
    [-8.5, -16.0, 3.2, 4.2],
    [8.6, -16.0, 3.0, 4.0],
  ].forEach(([x, z, r, h]) => {
    const peak = new THREE.Mesh(new THREE.ConeGeometry(r, h, 4), mtnMat);
    peak.position.set(x, -2.25 + h * 0.5, z);
    peak.rotation.y = 0.4;
    root.add(peak);
  });

  // Subtle pastel-neon arcade pillars framing the outer edges
  const cyanNeon = new THREE.MeshBasicMaterial({color: 0x67e8f9});
  const pinkNeon = new THREE.MeshBasicMaterial({color: 0xf472b6});
  [-4.2, 4.2].forEach((sideX, idx) => {
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 4.4, 0.32),
      mtnMat,
    );
    pillar.position.set(sideX, -0.05, -7.8);
    root.add(pillar);

    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 4.1, 0.36),
      idx === 0 ? cyanNeon : pinkNeon,
    );
    strip.position.set(sideX, -0.05, -7.76);
    root.add(strip);
  });

  return {root, clouds: [], balloons: [], gremlins: [], spinners: []};
}

function buildBrainrotWorld(): BakeryWorldRig {
  const root = new THREE.Group();
  root.name = 'bg_brainrot_world';
  root.add(createSkyDome('brainrot_world'));
  root.add(buildRollingTerrain('#C4B5FD', '#F9A8D4', '#FDE68A'));

  const arch = buildWaferArch(1.05);
  arch.position.set(0, groundHeightAt(0, -12.6) - 0.06, -12.6);
  root.add(arch);

  const clouds: CloudActor[] = [];
  [
    [-4.6, 4.5, -10.5, 1.05, 0.16],
    [4.4, 4.9, -12.0, 1.15, 0.14],
  ].forEach(([x, y, z, s, speed], i) => {
    const group = buildMarshmallowCloud(s, 0xfef9ff);
    group.position.set(x, y, z);
    root.add(group);
    clouds.push({group, speed, baseY: y, bobPhase: i * 1.5, wrapLimitX: 13});
  });

  const balloons: BalloonActor[] = [];
  const balloonSpecs: ReadonlyArray<[number, number, number, string, number]> = [
    [-3.3, 2.75, -6.5, '#A78BFA', 0.54],
    [3.3, 2.85, -7.2, '#F472B6', 0.52],
  ];
  balloonSpecs.forEach(([x, y, z, glaze, s], i) => {
    const group = buildDonutBalloon(glaze, s);
    group.position.set(x, y, z);
    root.add(group);
    balloons.push({
      group,
      baseX: x,
      baseY: y,
      baseZ: z,
      bobAmp: 0.16,
      bobSpeed: 0.75 + i * 0.15,
      driftSpeed: 0.25,
      phase: i * 2.1,
    });
  });

  const gremlins: GremlinActor[] = [];
  const gremlinSpecs: ReadonlyArray<
    [number, number, number, number, number, string]
  > = [
    [-2.4, -6.0, 0.9, 0.5, 0.45, '#FFFFFF'],
    [2.5, -6.6, 0.95, 0.55, -0.42, '#FDE047'],
  ];
  gremlinSpecs.forEach(([cx, cz, rx, rz, speed, hat], i) => {
    const built = buildCrumbGremlin(hat);
    built.group.position.set(cx, groundHeightAt(cx, cz), cz);
    built.group.rotation.y = cx < 0 ? 0.35 : -0.35;
    root.add(built.group);
    gremlins.push({
      ...built,
      centerX: cx,
      centerZ: cz,
      radiusX: rx,
      radiusZ: rz,
      speed,
      phase: i * 2.0,
      hopOffset: i * 1.6,
    });
  });

  return {root, clouds, balloons, gremlins, spinners: []};
}

export function buildBackgroundThemeWorld(
  themeId: BackgroundThemeId = 'cozy_bakery',
): BakeryWorldRig {
  switch (themeId) {
    case 'cozy_bakery':
      return buildCozyBakeryWorld();
    case 'candyland':
      return buildCandylandWorld();
    case 'pastel_kitchen':
      return buildPastelKitchenWorld();
    case 'chocolate_factory':
      return buildChocolateFactoryWorld();
    case 'countryside':
      return buildCountrysideWorld();
    case 'night_bakery':
      return buildNightBakeryWorld();
    case 'retro_arcade':
      return buildRetroArcadeWorld();
    case 'brainrot_world':
      return buildBrainrotWorld();
    default:
      return buildCozyBakeryWorld();
  }
}

export function buildBakeryWorld(): BakeryWorldRig {
  return buildBackgroundThemeWorld('candyland');
}

export function updateBakeryWorld(
  world: BakeryWorldRig,
  elapsed: number,
  dt: number,
  intensity: AnimationIntensity,
): void {
  // Keep backgrounds serene and static in Calm (default) and Reduced Motion modes
  if (intensity !== 'lively') return;

  for (const cloud of world.clouds) {
    cloud.group.position.x += cloud.speed * dt;
    if (cloud.group.position.x > cloud.wrapLimitX) {
      cloud.group.position.x = -cloud.wrapLimitX;
    }
    cloud.group.position.y =
      cloud.baseY + Math.sin(elapsed * 0.4 + cloud.bobPhase) * 0.08;
  }

  for (const balloon of world.balloons) {
    balloon.group.position.x =
      balloon.baseX +
      Math.sin(elapsed * balloon.driftSpeed + balloon.phase) * 0.22;
    balloon.group.position.y =
      balloon.baseY +
      Math.sin(elapsed * balloon.bobSpeed + balloon.phase) * balloon.bobAmp;
    balloon.group.rotation.y = Math.sin(elapsed * 0.5 + balloon.phase) * 0.3;
  }

  for (const gremlin of world.gremlins) {
    const angle = elapsed * gremlin.speed + gremlin.phase;
    const x = gremlin.centerX + Math.cos(angle) * gremlin.radiusX;
    const z = gremlin.centerZ + Math.sin(angle) * gremlin.radiusZ;
    const nextAngle = angle + Math.sign(gremlin.speed) * 0.05;
    const nx = gremlin.centerX + Math.cos(nextAngle) * gremlin.radiusX;
    const nz = gremlin.centerZ + Math.sin(nextAngle) * gremlin.radiusZ;

    const hopCycle = (elapsed * 0.48 + gremlin.hopOffset) % 3.6;
    const hopHeight =
      hopCycle < 0.45 ? Math.sin((hopCycle / 0.45) * Math.PI) * 0.26 : 0;

    gremlin.group.position.set(x, groundHeightAt(x, z) + hopHeight, z);
    gremlin.group.rotation.y = Math.atan2(nx - x, nz - z);
    gremlin.group.rotation.z = Math.sin(elapsed * 7.5 + gremlin.phase) * 0.07;

    const stride = Math.sin(elapsed * 7.5 + gremlin.phase) * 0.05;
    gremlin.leftFoot.position.z = 0.02 + stride;
    gremlin.rightFoot.position.z = 0.02 - stride;
  }

  for (const spinner of world.spinners) {
    spinner.object.rotation.z -= spinner.speed * dt;
  }
}
