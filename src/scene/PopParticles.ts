import * as THREE from 'three';
import {GAME_CONFIG} from '../config/gameConfig';

interface CrumbSlot {
  active: boolean;
  age: number;
  lifetime: number;
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  spin: number;
  baseScale: number;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export class PopParticles {
  readonly mesh: THREE.InstancedMesh;
  private readonly slots: CrumbSlot[] = [];
  private cursor = 0;

  constructor() {
    const count = GAME_CONFIG.particles.poolSize;
    const geometry = new THREE.DodecahedronGeometry(0.075, 0);
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.04,
    });

    this.mesh = new THREE.InstancedMesh(geometry, material, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    for (let i = 0; i < count; i++) {
      this.slots.push({
        active: false,
        age: 0,
        lifetime: 0.55,
        px: 0,
        py: -12,
        pz: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        spin: 0,
        baseScale: 1,
      });
      _dummy.position.set(0, -12, 0);
      _dummy.scale.setScalar(0);
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
      _color.set('#D99347');
      this.mesh.setColorAt(i, _color);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  burst(
    originX: number,
    originY: number,
    originZ: number,
    colors: readonly string[],
  ): void {
    const count = GAME_CONFIG.particles.burstCount;
    for (let i = 0; i < count; i++) {
      const idx = this.cursor;
      this.cursor = (this.cursor + 1) % this.slots.length;
      const slot = this.slots[idx];

      const angle = Math.random() * Math.PI * 2;
      const speed = 1.4 + Math.random() * 2.5;
      slot.active = true;
      slot.age = 0;
      slot.lifetime = 0.45 + Math.random() * 0.28;
      slot.px = originX;
      slot.py = originY;
      slot.pz = originZ + 0.16;
      slot.vx = Math.cos(angle) * speed;
      slot.vy = 1.9 + Math.random() * 2.6;
      slot.vz = 0.8 + Math.random() * 1.4;
      slot.rx = Math.random() * Math.PI;
      slot.ry = Math.random() * Math.PI;
      slot.spin = (Math.random() - 0.5) * 10;
      slot.baseScale = 0.55 + Math.random() * 0.8;

      _color.set(colors[i % colors.length]);
      this.mesh.setColorAt(idx, _color);
    }
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  update(dt: number): void {
    let dirty = false;
    const gravity = GAME_CONFIG.particles.gravity;

    for (let i = 0; i < this.slots.length; i++) {
      const slot = this.slots[i];
      if (!slot.active) continue;

      dirty = true;
      slot.age += dt;
      if (slot.age >= slot.lifetime) {
        slot.active = false;
        _dummy.position.set(0, -12, 0);
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        this.mesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      slot.vy += gravity * dt;
      slot.px += slot.vx * dt;
      slot.py += slot.vy * dt;
      slot.pz += slot.vz * dt;
      slot.rx += slot.spin * dt;
      slot.ry += slot.spin * 0.7 * dt;

      const t = slot.age / slot.lifetime;
      const scale = slot.baseScale * (1 - t * t);
      _dummy.position.set(slot.px, slot.py, slot.pz);
      _dummy.rotation.set(slot.rx, slot.ry, 0);
      _dummy.scale.setScalar(Math.max(0.001, scale));
      _dummy.updateMatrix();
      this.mesh.setMatrixAt(i, _dummy.matrix);
    }

    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
