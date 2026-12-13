import * as THREE from 'three';
import {CRUMB_CHARM_BY_ID, type CharmMeshKind} from '../data';

function makeMat(
  color: string,
  roughness = 0.45,
  metalness = 0.2,
  emissive?: string,
  emissiveIntensity = 0,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive ? new THREE.Color(emissive) : new THREE.Color(0x000000),
    emissiveIntensity,
  });
}

function buildMeshByKind(
  kind: CharmMeshKind,
  primary: string,
  accent: string,
): THREE.Group {
  const g = new THREE.Group();

  switch (kind) {
    case 'whisk': {
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.038, 0.2, 12),
        makeMat('#5C3118', 0.6, 0.08),
      );
      handle.position.y = -0.1;
      g.add(handle);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.038, 0.04, 12),
        makeMat(primary, 0.22, 0.82),
      );
      collar.position.y = 0.01;
      g.add(collar);

      const wireMat = makeMat(primary, 0.2, 0.88, accent, 0.12);
      for (let i = 0; i < 4; i++) {
        const hoop = new THREE.Mesh(
          new THREE.TorusGeometry(0.075, 0.01, 8, 18),
          wireMat,
        );
        hoop.position.y = 0.1;
        hoop.scale.set(0.65, 1.25, 0.65);
        hoop.rotation.y = (i * Math.PI) / 4;
        g.add(hoop);
      }
      break;
    }

    case 'coffee_bean': {
      const beanMat = makeMat(primary, 0.42, 0.08);
      const leftHalf = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 16, 12),
        beanMat,
      );
      leftHalf.scale.set(0.62, 1.15, 0.72);
      leftHalf.position.x = -0.025;
      g.add(leftHalf);

      const rightHalf = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 16, 12),
        beanMat,
      );
      rightHalf.scale.set(0.62, 1.15, 0.72);
      rightHalf.position.x = 0.025;
      g.add(rightHalf);

      const seam = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.014, 0.14, 6, 8),
        makeMat(accent, 0.35, 0.3, accent, 0.25),
      );
      seam.position.z = 0.065;
      seam.rotation.z = 0.12;
      g.add(seam);
      break;
    }

    case 'mug': {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.085, 0.18, 16),
        makeMat(primary, 0.3, 0.06),
      );
      g.add(body);

      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.097, 0.092, 0.045, 16),
        makeMat(accent, 0.38, 0.1),
      );
      stripe.position.y = 0.01;
      g.add(stripe);

      const coffee = new THREE.Mesh(
        new THREE.CylinderGeometry(0.082, 0.082, 0.02, 16),
        makeMat('#451A03', 0.18, 0.12),
      );
      coffee.position.y = 0.082;
      g.add(coffee);

      const handle = new THREE.Mesh(
        new THREE.TorusGeometry(0.055, 0.016, 8, 16, Math.PI * 1.15),
        makeMat(primary, 0.3, 0.06),
      );
      handle.position.set(0.095, 0.0, 0);
      handle.rotation.z = -Math.PI * 0.55;
      g.add(handle);
      break;
    }

    case 'holo_chip': {
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.115, 0),
        makeMat(primary, 0.15, 0.65, primary, 0.45),
      );
      g.add(core);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.014, 8, 22),
        makeMat(accent, 0.2, 0.75, accent, 0.35),
      );
      ring.rotation.x = Math.PI * 0.38;
      g.add(ring);

      const ring2 = new THREE.Mesh(
        new THREE.TorusGeometry(0.135, 0.01, 8, 22),
        makeMat('#FFFFFF', 0.1, 0.9, primary, 0.2),
      );
      ring2.rotation.y = Math.PI * 0.42;
      ring2.rotation.x = -Math.PI * 0.25;
      g.add(ring2);
      break;
    }

    case 'pickle': {
      const slice = new THREE.Mesh(
        new THREE.CylinderGeometry(0.125, 0.125, 0.048, 18),
        makeMat(primary, 0.55, 0.04),
      );
      slice.rotation.x = Math.PI * 0.5;
      g.add(slice);

      const center = new THREE.Mesh(
        new THREE.CylinderGeometry(0.092, 0.092, 0.052, 16),
        makeMat(accent, 0.62, 0.02),
      );
      center.rotation.x = Math.PI * 0.5;
      g.add(center);

      const seedMat = makeMat('#FEF9C3', 0.45, 0.04);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const seed = new THREE.Mesh(
          new THREE.SphereGeometry(0.016, 8, 8),
          seedMat,
        );
        seed.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.026);
        seed.scale.set(0.7, 1.3, 0.5);
        seed.rotation.z = a;
        g.add(seed);
      }
      break;
    }

    case 'butter_bar': {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.11, 0.12),
        makeMat(primary, 0.25, 0.65, accent, 0.12),
      );
      g.add(bar);

      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.075, 0.116, 0.126),
        makeMat('#FFF8EB', 0.5, 0.05),
      );
      g.add(band);

      const seal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 0.132, 12),
        makeMat('#D93855', 0.35, 0.25),
      );
      seal.rotation.x = Math.PI * 0.5;
      g.add(seal);
      break;
    }

    case 'safe_dial': {
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.14, 0.055, 20),
        makeMat('#1E293B', 0.3, 0.85),
      );
      plate.rotation.x = Math.PI * 0.5;
      g.add(plate);

      const bezel = new THREE.Mesh(
        new THREE.TorusGeometry(0.115, 0.018, 8, 22),
        makeMat(primary, 0.22, 0.82, primary, 0.25),
      );
      bezel.position.z = 0.025;
      g.add(bezel);

      const knob = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.052, 0.055, 14),
        makeMat(accent, 0.2, 0.9),
      );
      knob.rotation.x = Math.PI * 0.5;
      knob.position.z = 0.045;
      g.add(knob);

      for (let i = 0; i < 3; i++) {
        const spoke = new THREE.Mesh(
          new THREE.BoxGeometry(0.018, 0.13, 0.018),
          makeMat('#F8FAFC', 0.2, 0.85),
        );
        spoke.position.z = 0.068;
        spoke.rotation.z = (i * Math.PI) / 3;
        g.add(spoke);
      }
      break;
    }

    case 'crown': {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.1, 0.075, 16),
        makeMat(primary, 0.2, 0.88, primary, 0.16),
      );
      band.position.y = -0.03;
      g.add(band);

      const spikeMat = makeMat(primary, 0.2, 0.9);
      const gemMat = makeMat(accent, 0.15, 0.35, accent, 0.35);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.036, 0.095, 6),
          spikeMat,
        );
        spike.position.set(Math.cos(a) * 0.095, 0.045, Math.sin(a) * 0.095);
        g.add(spike);

        const gem = new THREE.Mesh(
          new THREE.SphereGeometry(0.02, 8, 8),
          gemMat,
        );
        gem.position.set(Math.cos(a) * 0.108, -0.025, Math.sin(a) * 0.108);
        g.add(gem);
      }
      break;
    }

    case 'gravity_orb': {
      const sphere = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.105, 1),
        makeMat(primary, 0.2, 0.55, primary, 0.42),
      );
      g.add(sphere);

      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.155, 0.015, 8, 24),
        makeMat(accent, 0.18, 0.72, accent, 0.45),
      );
      halo.rotation.x = Math.PI * 0.42;
      halo.rotation.y = 0.25;
      g.add(halo);

      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 10, 10),
        makeMat('#FEF08A', 0.3, 0.3, '#FEF08A', 0.3),
      );
      moon.position.set(0.15, 0.04, 0.03);
      g.add(moon);
      break;
    }

    case 'stopwatch': {
      const casing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.125, 0.125, 0.055, 20),
        makeMat(primary, 0.22, 0.82),
      );
      casing.rotation.x = Math.PI * 0.5;
      g.add(casing);

      const face = new THREE.Mesh(
        new THREE.CylinderGeometry(0.102, 0.102, 0.06, 20),
        makeMat('#FFF8EB', 0.4, 0.05),
      );
      face.rotation.x = Math.PI * 0.5;
      g.add(face);

      const hand = new THREE.Mesh(
        new THREE.BoxGeometry(0.016, 0.075, 0.012),
        makeMat('#D93855', 0.35, 0.2),
      );
      hand.position.set(0.015, 0.02, 0.034);
      hand.rotation.z = -0.45;
      g.add(hand);

      const topBtn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.045, 10),
        makeMat(accent, 0.2, 0.9),
      );
      topBtn.position.y = 0.145;
      g.add(topBtn);
      break;
    }

    case 'arcade_token': {
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.038, 22),
        makeMat(primary, 0.22, 0.85, primary, 0.28),
      );
      coin.rotation.x = Math.PI * 0.5;
      g.add(coin);

      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.122, 0.014, 8, 24),
        makeMat(accent, 0.18, 0.8, accent, 0.35),
      );
      rim.position.z = 0.016;
      g.add(rim);

      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.055, 0),
        makeMat('#FEF08A', 0.15, 0.9, '#FEF08A', 0.35),
      );
      star.scale.set(1, 1, 0.45);
      star.position.z = 0.02;
      g.add(star);
      break;
    }

    case 'trophy':
    default: {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.095, 0.045, 14),
        makeMat('#3B2114', 0.45, 0.18),
      );
      base.position.y = -0.12;
      g.add(base);

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.04, 0.08, 12),
        makeMat(primary, 0.2, 0.9),
      );
      stem.position.y = -0.06;
      g.add(stem);

      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.105, 0.062, 0.13, 16),
        makeMat(primary, 0.18, 0.9, accent, 0.22),
      );
      cup.position.y = 0.04;
      g.add(cup);

      const handleMat = makeMat(accent, 0.22, 0.88);
      for (const side of [-1, 1]) {
        const ear = new THREE.Mesh(
          new THREE.TorusGeometry(0.048, 0.012, 8, 14, Math.PI),
          handleMat,
        );
        ear.position.set(side * 0.095, 0.045, 0);
        ear.rotation.z = side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
        g.add(ear);
      }
      break;
    }
  }

  g.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = false;
      obj.receiveShadow = false;
    }
  });
  return g;
}

export function buildOrbitingCharmMesh(charmId: string): THREE.Group {
  const def = CRUMB_CHARM_BY_ID[charmId];
  if (!def) {
    return buildMeshByKind('trophy', '#F59E0B', '#FEF3C7');
  }
  const mesh = buildMeshByKind(def.meshKind, def.primaryColor, def.accentColor);
  mesh.name = `charm_${charmId}`;
  return mesh;
}
