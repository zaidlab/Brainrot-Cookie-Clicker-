import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {GAME_CONFIG} from '../config/gameConfig';
import {getActiveBuffMultiplier, type GameKernel} from '../core';
import {
  BACKGROUND_THEME_BY_ID,
  COOKIE_STYLE_BY_ID,
  type AnimationIntensity,
  type AppearancePreviewState,
  type BackgroundThemeId,
  type CookieStyleId,
} from '../data';
import {
  SpringScalar,
  buildBackgroundThemeWorld,
  buildGiantCookie,
  disposeObject3D,
  rebuildGiantCookieVisuals,
  updateBakeryWorld,
  type BakeryWorldRig,
  type GiantCookieRig,
} from '../resources';
import {PopParticles} from './PopParticles';

const _ndc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _cursorDummy = new THREE.Object3D();
_raycaster.layers.set(1);

const GOLDEN_COLORS = ['#F59E0B', '#FDE047', '#FFFFFF', '#FF6B9D'] as const;

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class BrainrotSceneController {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftwareGl: boolean;
  private readonly maxAniso: number;
  private readonly rig: GiantCookieRig;
  private world: BakeryWorldRig;
  private readonly particles: PopParticles;
  private readonly envTexture: THREE.Texture;

  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;

  private activeCookieStyleId: CookieStyleId;
  private activeBackgroundThemeId: BackgroundThemeId;
  private activePreview: AppearancePreviewState | null = null;
  private activeCrumbColors: readonly string[];
  private animationIntensity: AnimationIntensity;

  private readonly squashSpring = new SpringScalar(
    0,
    GAME_CONFIG.animation.tapSpringStiffness,
    GAME_CONFIG.animation.tapSpringDamping,
  );
  private targetTiltX = 0;
  private targetTiltY = 0;
  private currentTiltX = 0;
  private currentTiltY = 0;
  private parallaxTargetX = 0;
  private parallaxTargetY = 0;
  private parallaxX = 0;
  private parallaxY = 0;

  private frameId = 0;
  private lastFrameMs = 0;
  private elapsedSeconds = 0;
  private disposed = false;
  private contextLost = false;

  private readonly resizeObserver: ResizeObserver;
  private readonly unsubscribers: Array<() => void> = [];

  constructor(
    private readonly container: HTMLElement,
    private readonly kernel: GameKernel,
    private readonly onContextStatus?: (lost: boolean) => void,
  ) {
    this.isSoftwareGl = detectSoftwareWebGL();
    const initialState = this.kernel.store.getState();
    this.animationIntensity = initialState.settings.animationIntensity;
    this.activeCookieStyleId = initialState.customization.equippedCookieStyleId;
    this.activeBackgroundThemeId =
      initialState.customization.equippedBackgroundThemeId;
    this.activeCrumbColors =
      COOKIE_STYLE_BY_ID[this.activeCookieStyleId].crumbColors;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.setPixelRatio(
      this.isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio, GAME_CONFIG.viewport.maxPixelRatio),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.container.appendChild(this.renderer.domElement);

    const bgDef = BACKGROUND_THEME_BY_ID[this.activeBackgroundThemeId];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(bgDef.baseHex);
    this.scene.fog = new THREE.Fog(bgDef.fogHex, bgDef.fogNear, bgDef.fogFar);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTexture;
    pmrem.dispose();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(
      GAME_CONFIG.viewport.portraitFov,
      width / height,
      0.1,
      80,
    );
    const [cx, cy, cz] = GAME_CONFIG.viewport.cameraPosition;
    const [tx, ty, tz] = GAME_CONFIG.viewport.cameraTarget;
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(tx, ty, tz);
    this.renderer.setSize(width, height, false);

    this.hemiLight = new THREE.HemisphereLight(
      bgDef.hemiSkyHex,
      bgDef.hemiGroundHex,
      bgDef.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(
      bgDef.keyHex,
      bgDef.keyIntensity,
    );
    this.sunLight.position.set(5.2, 8.4, 6.6);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 28;
    this.sunLight.shadow.camera.left = -9;
    this.sunLight.shadow.camera.right = 9;
    this.sunLight.shadow.camera.top = 9;
    this.sunLight.shadow.camera.bottom = -9;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(
      bgDef.rimHex,
      bgDef.rimIntensity,
    );
    this.rimLight.position.set(-5.0, 3.8, -4.5);
    this.scene.add(this.rimLight);

    this.maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.world = buildBackgroundThemeWorld(this.activeBackgroundThemeId);
    this.scene.add(this.world.root);

    this.rig = buildGiantCookie(
      this.maxAniso,
      this.activeCookieStyleId,
      this.activeBackgroundThemeId,
    );
    this.rig.root.position.set(0, 0.56, 0);
    this.scene.add(this.rig.root);

    this.particles = new PopParticles();
    this.scene.add(this.particles.mesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.handleResize();
    this.bindEvents();

    this.lastFrameMs = performance.now();
    this.renderer.render(this.scene, this.camera);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.scheduleNextFrame();
  }

  private getEffectiveAppearance(): {
    cookieStyleId: CookieStyleId;
    backgroundThemeId: BackgroundThemeId;
  } {
    const custom = this.kernel.store.getState().customization;
    return {
      cookieStyleId:
        this.activePreview?.cookieStyleId ?? custom.equippedCookieStyleId,
      backgroundThemeId:
        this.activePreview?.backgroundThemeId ??
        custom.equippedBackgroundThemeId,
    };
  }

  private syncAppearance(): void {
    const {cookieStyleId, backgroundThemeId} = this.getEffectiveAppearance();
    const bgChanged = backgroundThemeId !== this.activeBackgroundThemeId;
    const cookieChanged = cookieStyleId !== this.activeCookieStyleId;

    if (!bgChanged && !cookieChanged) return;

    if (bgChanged) {
      this.scene.remove(this.world.root);
      disposeObject3D(this.world.root);

      this.activeBackgroundThemeId = backgroundThemeId;
      const bgDef = BACKGROUND_THEME_BY_ID[backgroundThemeId];

      this.scene.background = new THREE.Color(bgDef.baseHex);
      this.scene.fog = new THREE.Fog(bgDef.fogHex, bgDef.fogNear, bgDef.fogFar);

      this.hemiLight.color.set(bgDef.hemiSkyHex);
      this.hemiLight.groundColor.set(bgDef.hemiGroundHex);
      this.hemiLight.intensity = bgDef.hemiIntensity;

      this.sunLight.color.set(bgDef.keyHex);
      this.sunLight.intensity = bgDef.keyIntensity;

      this.rimLight.color.set(bgDef.rimHex);
      this.rimLight.intensity = bgDef.rimIntensity;

      this.world = buildBackgroundThemeWorld(backgroundThemeId);
      this.scene.add(this.world.root);
    }

    if (cookieChanged || bgChanged) {
      this.activeCookieStyleId = cookieStyleId;
      this.activeCrumbColors = COOKIE_STYLE_BY_ID[cookieStyleId].crumbColors;
      rebuildGiantCookieVisuals(
        this.rig,
        this.maxAniso,
        cookieStyleId,
        backgroundThemeId,
      );
    }
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;

      const rect = canvas.getBoundingClientRect();
      _ndc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      _raycaster.setFromCamera(_ndc, this.camera);
      const hits = _raycaster.intersectObject(this.rig.hitProxy, false);

      if (hits.length > 0) {
        const pt = hits[0].point;
        const localX = THREE.MathUtils.clamp(pt.x / 0.85, -1, 1);
        const localY = THREE.MathUtils.clamp((pt.y - 0.56) / 0.85, -1, 1);
        this.kernel.triggerTap(event.clientX, event.clientY, localX, localY, {
          x: pt.x,
          y: pt.y,
          z: pt.z,
        });
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      // Gentle pointer parallax only when player selects Lively animation mode
      if (this.animationIntensity !== 'lively') return;
      const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      this.parallaxTargetX = THREE.MathUtils.clamp(nx * 0.16, -0.18, 0.18);
      this.parallaxTargetY = THREE.MathUtils.clamp(-ny * 0.08, -0.09, 0.09);
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      this.contextLost = true;
      this.onContextStatus?.(true);
    };

    const onContextRestored = () => {
      this.contextLost = false;
      this.onContextStatus?.(false);
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, {passive: true});
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    this.unsubscribers.push(() => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
    });

    this.unsubscribers.push(
      this.kernel.events.on('input:cookie_tapped', (payload) => {
        if (this.animationIntensity !== 'reduced') {
          this.squashSpring.impulse(GAME_CONFIG.animation.tapSquashImpulse);
          const lx = payload.localX ?? (Math.random() - 0.5) * 0.45;
          const ly = payload.localY ?? (Math.random() - 0.5) * 0.45;
          this.targetTiltY = THREE.MathUtils.clamp(lx * 0.26, -0.28, 0.28);
          this.targetTiltX = THREE.MathUtils.clamp(-ly * 0.26, -0.28, 0.28);

          const px = payload.worldPoint?.x ?? 0;
          const py = payload.worldPoint?.y ?? 0.56;
          const pz = payload.worldPoint?.z ?? 0.18;
          this.particles.burst(px, py, pz, this.activeCrumbColors);
        } else {
          this.squashSpring.impulse(-1.4);
        }
      }),
    );

    this.unsubscribers.push(
      this.kernel.events.on('golden:claimed', () => {
        if (this.animationIntensity !== 'reduced') {
          this.squashSpring.impulse(-5.0);
          this.particles.burst(0, 0.56, 0.28, GOLDEN_COLORS);
        }
      }),
    );

    this.unsubscribers.push(
      this.kernel.events.on('economy:building_purchased', () => {
        if (this.animationIntensity !== 'reduced') {
          this.squashSpring.impulse(-2.4);
          this.particles.burst(0, 0.56, 0.22, this.activeCrumbColors);
        }
      }),
    );

    this.unsubscribers.push(
      this.kernel.events.on('appearance:changed', () => {
        this.syncAppearance();
      }),
    );

    this.unsubscribers.push(
      this.kernel.events.on('appearance:preview', ({preview}) => {
        this.activePreview = preview;
        this.syncAppearance();
      }),
    );

    this.unsubscribers.push(
      this.kernel.events.on('settings:changed', ({animationIntensity}) => {
        this.animationIntensity = animationIntensity;
        if (animationIntensity !== 'lively') {
          this.parallaxTargetX = 0;
          this.parallaxTargetY = 0;
        }
      }),
    );

    this.unsubscribers.push(
      this.kernel.events.on('state:reset', () => {
        this.activePreview = null;
        this.animationIntensity =
          this.kernel.store.getState().settings.animationIntensity;
        this.parallaxTargetX = 0;
        this.parallaxTargetY = 0;
        this.syncAppearance();
      }),
    );
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;

    // Keep hero cookie reliably at ~52-58% width on portrait phones and well-framed on desktop
    if (aspect < 0.72) {
      this.camera.fov = GAME_CONFIG.viewport.portraitFov;
      this.camera.position.z = 7.45;
    } else {
      this.camera.fov = GAME_CONFIG.viewport.baseFov;
      this.camera.position.z = 6.2;
    }
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = window.requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = Math.max(0.001, (now - this.lastFrameMs) / 1000);
    this.lastFrameMs = now;
    const dt = Math.min(rawDt, GAME_CONFIG.loop.maxDeltaSeconds);
    this.elapsedSeconds += dt;

    this.kernel.update(dt);

    if (!this.contextLost) {
      this.updateCameraParallax(dt);
      this.updateCookieMotion(dt);
      this.updateOrbitingCursors();
      updateBakeryWorld(
        this.world,
        this.elapsedSeconds,
        dt,
        this.animationIntensity,
      );
      this.particles.update(dt);
      this.renderer.render(this.scene, this.camera);
    }

    this.scheduleNextFrame();
  };

  private updateCameraParallax(dt: number): void {
    const [cx, cy] = GAME_CONFIG.viewport.cameraPosition;
    const [tx, ty, tz] = GAME_CONFIG.viewport.cameraTarget;

    if (this.animationIntensity === 'lively') {
      const idleX = Math.sin(this.elapsedSeconds * 0.28) * 0.08;
      const idleY = Math.cos(this.elapsedSeconds * 0.22) * 0.03;
      this.parallaxX = THREE.MathUtils.damp(
        this.parallaxX,
        this.parallaxTargetX + idleX,
        3.2,
        dt,
      );
      this.parallaxY = THREE.MathUtils.damp(
        this.parallaxY,
        this.parallaxTargetY + idleY,
        3.2,
        dt,
      );
    } else {
      // Steady, calm camera in Calm (default) and Reduced Motion modes
      this.parallaxX = THREE.MathUtils.damp(this.parallaxX, 0, 5.5, dt);
      this.parallaxY = THREE.MathUtils.damp(this.parallaxY, 0, 5.5, dt);
    }

    this.camera.position.x = cx + this.parallaxX;
    this.camera.position.y = cy + this.parallaxY;
    this.camera.lookAt(tx, ty, tz);
  }

  private updateCookieMotion(dt: number): void {
    const squash = this.squashSpring.step(0, dt);
    const scaleXY = THREE.MathUtils.clamp(1 - squash * 0.42, 0.86, 1.14);
    const scaleZ = THREE.MathUtils.clamp(1 + squash * 0.58, 0.74, 1.24);
    this.rig.squashPivot.scale.set(scaleXY, scaleXY, scaleZ);

    const decay = Math.exp(-GAME_CONFIG.animation.tiltReturnSpeed * dt);
    this.targetTiltX *= decay;
    this.targetTiltY *= decay;

    this.currentTiltX = THREE.MathUtils.damp(
      this.currentTiltX,
      this.targetTiltX,
      14,
      dt,
    );
    this.currentTiltY = THREE.MathUtils.damp(
      this.currentTiltY,
      this.targetTiltY,
      14,
      dt,
    );

    if (this.animationIntensity === 'lively') {
      const bob = Math.sin(this.elapsedSeconds * 1.8) * 0.045;
      this.rig.root.position.y = 0.56 + bob;
      const idleYaw = Math.sin(this.elapsedSeconds * 0.7) * 0.07;
      this.rig.tiltPivot.rotation.set(
        this.currentTiltX,
        idleYaw + this.currentTiltY,
        0,
      );
    } else if (this.animationIntensity === 'calm') {
      const bob = Math.sin(this.elapsedSeconds * 1.15) * 0.018;
      this.rig.root.position.y = 0.56 + bob;
      const idleYaw = Math.sin(this.elapsedSeconds * 0.45) * 0.032;
      this.rig.tiltPivot.rotation.set(
        this.currentTiltX,
        idleYaw + this.currentTiltY,
        0,
      );
    } else {
      this.rig.root.position.y = 0.56;
      this.rig.tiltPivot.rotation.set(this.currentTiltX, this.currentTiltY, 0);
    }

    const state = this.kernel.store.getState();
    const hasBuff =
      getActiveBuffMultiplier(state, 'frenzy') > 1 ||
      getActiveBuffMultiplier(state, 'click_frenzy') > 1;
    const targetEmissive = hasBuff ? 0.24 : 0;
    this.rig.doughMaterial.emissiveIntensity = THREE.MathUtils.damp(
      this.rig.doughMaterial.emissiveIntensity,
      targetEmissive,
      6,
      dt,
    );
  }

  private updateOrbitingCursors(): void {
    const state = this.kernel.store.getState();
    const ownedCursors = state.buildings.doomscroll_cursor ?? 0;
    const visibleCount = Math.min(
      GAME_CONFIG.animation.maxVisualCursors,
      ownedCursors,
    );

    this.rig.cursorMesh.count = visibleCount;
    if (visibleCount <= 0) return;

    const baseOrbitRadius = 1.14;
    const spinOffset =
      this.animationIntensity === 'lively'
        ? this.elapsedSeconds * 0.25
        : this.animationIntensity === 'calm'
          ? this.elapsedSeconds * 0.1
          : 0;

    for (let i = 0; i < visibleCount; i++) {
      const angle = (i / visibleCount) * Math.PI * 2 + spinOffset;
      const tapWave =
        this.animationIntensity === 'lively'
          ? Math.max(0, Math.sin(this.elapsedSeconds * 4.2 - i * 0.9)) * 0.08
          : 0;
      const r = baseOrbitRadius - tapWave;

      _cursorDummy.position.set(Math.cos(angle) * r, Math.sin(angle) * r, 0.14);
      _cursorDummy.rotation.set(0, 0, angle - Math.PI * 0.5);
      _cursorDummy.scale.setScalar(1);
      _cursorDummy.updateMatrix();
      this.rig.cursorMesh.setMatrixAt(i, _cursorDummy.matrix);
    }

    this.rig.cursorMesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.disposed = true;
    window.cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.particles.dispose();
    disposeObject3D(this.scene);
    this.envTexture.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
