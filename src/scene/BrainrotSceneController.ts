import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {GAME_CONFIG} from '../config/gameConfig';
import {
  getActiveAlchemyMutation,
  getActiveBuffMultiplier,
  getActiveDimensionDefinition,
  type GameKernel,
} from '../core';
import {
  BACKGROUND_THEME_BY_ID,
  COOKIE_STYLE_BY_ID,
  type AnimationIntensity,
  type AppearancePreviewState,
  type BackgroundThemeId,
  type CookieStyleId,
  type MultiverseDimensionId,
} from '../data';
import {
  SpringScalar,
  buildBackgroundThemeWorld,
  buildGiantCookie,
  buildOrbitingCharmMesh,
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
const _whiteColor = new THREE.Color('#FFFFFF');
const _targetTintColor = new THREE.Color('#FFFFFF');
const _targetEmissiveColor = new THREE.Color('#000000');
const _goldenEmissiveColor = new THREE.Color('#F59E0B');
_raycaster.layers.set(1);

const GOLDEN_COLORS = ['#F59E0B', '#FDE047', '#FFFFFF', '#FF6B9D'] as const;
const HEIST_COLORS = ['#3B82F6', '#60A5FA', '#FACC15', '#FFFFFF'] as const;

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
  private readonly charmOrbitGroup: THREE.Group;
  private charmMeshes: THREE.Group[] = [];
  private activeCharmKey = '';
  private world: BakeryWorldRig;
  private readonly particles: PopParticles;
  private readonly envTexture: THREE.Texture;

  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;

  private activeCookieStyleId: CookieStyleId;
  private activeBackgroundThemeId: BackgroundThemeId;
  private activeDimensionId: MultiverseDimensionId;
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
  private showcaseMode = false;
  private showcaseOffsetX = 0;
  private showcaseOffsetY = 0;
  private showcaseOffsetZ = 0;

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
    this.activeDimensionId = initialState.multiverse.activeDimensionId;
    const effectiveInitial = this.getEffectiveAppearance();
    this.activeCookieStyleId = effectiveInitial.cookieStyleId;
    this.activeBackgroundThemeId = effectiveInitial.backgroundThemeId;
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
    const dimDef = getActiveDimensionDefinition(initialState);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(bgDef.baseHex);
    this.scene.fog = new THREE.Fog(
      this.activeDimensionId === 'prime_bakery'
        ? bgDef.fogHex
        : dimDef.fogTintHex,
      bgDef.fogNear,
      bgDef.fogFar,
    );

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
      this.activeDimensionId === 'prime_bakery'
        ? bgDef.rimHex
        : dimDef.rimTintHex,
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

    this.charmOrbitGroup = new THREE.Group();
    this.charmOrbitGroup.name = 'orbiting_charms';
    this.rig.root.add(this.charmOrbitGroup);
    this.syncEquippedCharms();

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

  public setShowcaseMode(enabled: boolean): void {
    this.showcaseMode = enabled;
  }

  private getEffectiveAppearance(): {
    cookieStyleId: CookieStyleId;
    backgroundThemeId: BackgroundThemeId;
    dimensionId: MultiverseDimensionId;
  } {
    const state = this.kernel.store.getState();
    const custom = state.customization;
    const dim = getActiveDimensionDefinition(state);
    const dimensionBg =
      dim.id !== 'prime_bakery' &&
      custom.equippedBackgroundThemeId === 'cozy_bakery'
        ? dim.skyboxThemeId
        : custom.equippedBackgroundThemeId;

    return {
      cookieStyleId:
        this.activePreview?.cookieStyleId ?? custom.equippedCookieStyleId,
      backgroundThemeId:
        this.activePreview?.backgroundThemeId ?? dimensionBg,
      dimensionId: dim.id,
    };
  }

  private syncAppearance(): void {
    const {cookieStyleId, backgroundThemeId, dimensionId} =
      this.getEffectiveAppearance();
    const bgChanged = backgroundThemeId !== this.activeBackgroundThemeId;
    const cookieChanged = cookieStyleId !== this.activeCookieStyleId;
    const dimChanged = dimensionId !== this.activeDimensionId;

    if (!bgChanged && !cookieChanged && !dimChanged) return;

    this.activeDimensionId = dimensionId;
    const dimDef = getActiveDimensionDefinition(this.kernel.store.getState());
    const bgDef = BACKGROUND_THEME_BY_ID[backgroundThemeId];

    if (bgChanged || dimChanged) {
      if (bgChanged) {
        this.scene.remove(this.world.root);
        disposeObject3D(this.world.root);
        this.activeBackgroundThemeId = backgroundThemeId;
        this.world = buildBackgroundThemeWorld(backgroundThemeId);
        this.scene.add(this.world.root);
      }

      this.scene.background = new THREE.Color(bgDef.baseHex);
      this.scene.fog = new THREE.Fog(
        dimensionId === 'prime_bakery' ? bgDef.fogHex : dimDef.fogTintHex,
        bgDef.fogNear,
        bgDef.fogFar,
      );

      this.hemiLight.color.set(bgDef.hemiSkyHex);
      this.hemiLight.groundColor.set(bgDef.hemiGroundHex);
      this.hemiLight.intensity = bgDef.hemiIntensity;

      this.sunLight.color.set(bgDef.keyHex);
      this.sunLight.intensity = bgDef.keyIntensity;

      this.rimLight.color.set(
        dimensionId === 'prime_bakery' ? bgDef.rimHex : dimDef.rimTintHex,
      );
      this.rimLight.intensity =
        dimensionId === 'prime_bakery'
          ? bgDef.rimIntensity
          : Math.max(bgDef.rimIntensity, 1.35);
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

  private syncEquippedCharms(): void {
    const equipped = this.kernel.store.getState().collection.equippedCharmIds;
    const key = equipped.join('|');
    if (key === this.activeCharmKey) return;
    this.activeCharmKey = key;

    while (this.charmOrbitGroup.children.length > 0) {
      const child = this.charmOrbitGroup.children[0];
      this.charmOrbitGroup.remove(child);
      disposeObject3D(child);
    }
    this.charmMeshes = [];

    for (const charmId of equipped) {
      const mesh = buildOrbitingCharmMesh(charmId);
      mesh.scale.setScalar(1.08);
      this.charmOrbitGroup.add(mesh);
      this.charmMeshes.push(mesh);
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
        if (this.showcaseMode) {
          if (this.animationIntensity !== 'reduced') {
            this.squashSpring.impulse(GAME_CONFIG.animation.tapSquashImpulse * 0.85);
            this.targetTiltY = THREE.MathUtils.clamp(localX * 0.24, -0.26, 0.26);
            this.targetTiltX = THREE.MathUtils.clamp(-localY * 0.24, -0.26, 0.26);
            this.particles.burst(pt.x, pt.y, pt.z, this.activeCrumbColors);
          }
          return;
        }
        this.kernel.triggerTap(event.clientX, event.clientY, localX, localY, {
          x: pt.x,
          y: pt.y,
          z: pt.z,
        });
      }
    };

    const onPointerMove = (event: PointerEvent) => {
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
      this.kernel.events.on('heist:lock_cracked', () => {
        if (this.animationIntensity !== 'reduced') {
          this.squashSpring.impulse(-4.4);
          this.particles.burst(0, 0.56, 0.34, HEIST_COLORS);
        }
      }),
    );

    this.unsubscribers.push(
      this.kernel.events.on('alchemy:mutation_started', () => {
        if (this.animationIntensity !== 'reduced') {
          this.squashSpring.impulse(-4.2);
          const mut = getActiveAlchemyMutation(this.kernel.store.getState());
          const colors = mut
            ? [mut.tintHex, mut.emissiveHex, '#FFFFFF', '#FDE047']
            : GOLDEN_COLORS;
          this.particles.burst(0, 0.56, 0.32, colors);
        }
      }),
    );

    this.unsubscribers.push(
      this.kernel.events.on('collection:charms_equipped', () => {
        this.syncEquippedCharms();
      }),
    );

    this.unsubscribers.push(
      this.kernel.events.on('multiverse:dimension_changed', () => {
        this.syncAppearance();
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
        this.syncEquippedCharms();
      }),
    );
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const aspect = width / height;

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

    if (!this.showcaseMode) {
      this.kernel.update(dt);
    }

    if (!this.contextLost) {
      this.updateCameraParallax(dt);
      this.updateCookieMotion(dt);
      this.updateOrbitingCursors();
      this.updateOrbitingCharms();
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
    const [cx, cy, cz] = GAME_CONFIG.viewport.cameraPosition;
    const [tx, ty, tz] = GAME_CONFIG.viewport.cameraTarget;

    const isWide = this.camera.aspect >= 1.15;
    const desiredOffsetX = this.showcaseMode ? (isWide ? -0.95 : 0) : 0;
    const desiredOffsetY = this.showcaseMode ? (isWide ? 0.08 : -0.42) : 0;
    const desiredOffsetZ = this.showcaseMode ? (isWide ? -0.35 : 0.28) : 0;

    this.showcaseOffsetX = THREE.MathUtils.damp(
      this.showcaseOffsetX,
      desiredOffsetX,
      5.5,
      dt,
    );
    this.showcaseOffsetY = THREE.MathUtils.damp(
      this.showcaseOffsetY,
      desiredOffsetY,
      5.5,
      dt,
    );
    this.showcaseOffsetZ = THREE.MathUtils.damp(
      this.showcaseOffsetZ,
      desiredOffsetZ,
      5.5,
      dt,
    );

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
      this.parallaxX = THREE.MathUtils.damp(this.parallaxX, 0, 5.5, dt);
      this.parallaxY = THREE.MathUtils.damp(this.parallaxY, 0, 5.5, dt);
    }

    this.camera.position.x = cx + this.parallaxX + this.showcaseOffsetX;
    this.camera.position.y = cy + this.parallaxY + this.showcaseOffsetY;
    this.camera.position.z = cz + this.showcaseOffsetZ;
    this.camera.lookAt(
      tx + this.showcaseOffsetX,
      ty + this.showcaseOffsetY,
      tz,
    );
  }

  private updateCookieMotion(dt: number): void {
    const state = this.kernel.store.getState();
    const dim = getActiveDimensionDefinition(state);
    const activeMutation = getActiveAlchemyMutation(state);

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

    const lowGravBoost = dim.lowGravitySpin ? 1.8 : 1.0;
    const glitchJitter =
      activeMutation?.visualStyle === 'glitch_neon' &&
      this.animationIntensity !== 'reduced'
        ? Math.sin(this.elapsedSeconds * 28) * 0.015
        : 0;

    if (this.animationIntensity === 'lively') {
      const bob = Math.sin(this.elapsedSeconds * 1.8) * 0.045 * lowGravBoost;
      this.rig.root.position.y = 0.56 + bob;
      const idleYaw =
        Math.sin(this.elapsedSeconds * 0.7) * 0.07 * lowGravBoost;
      const idleRoll = dim.lowGravitySpin
        ? Math.sin(this.elapsedSeconds * 0.55) * 0.09
        : 0;
      this.rig.tiltPivot.rotation.set(
        this.currentTiltX + glitchJitter,
        idleYaw + this.currentTiltY,
        idleRoll,
      );
    } else if (this.animationIntensity === 'calm') {
      const bob = Math.sin(this.elapsedSeconds * 1.15) * 0.018 * lowGravBoost;
      this.rig.root.position.y = 0.56 + bob;
      const idleYaw =
        Math.sin(this.elapsedSeconds * 0.45) * 0.032 * lowGravBoost;
      const idleRoll = dim.lowGravitySpin
        ? Math.sin(this.elapsedSeconds * 0.4) * 0.045
        : 0;
      this.rig.tiltPivot.rotation.set(
        this.currentTiltX + glitchJitter * 0.5,
        idleYaw + this.currentTiltY,
        idleRoll,
      );
    } else {
      this.rig.root.position.y = 0.56;
      this.rig.tiltPivot.rotation.set(this.currentTiltX, this.currentTiltY, 0);
    }

    const hasBuff =
      getActiveBuffMultiplier(state, 'frenzy') > 1 ||
      getActiveBuffMultiplier(state, 'click_frenzy') > 1;
    const hasHeist = Boolean(state.activeVaultHeist);

    if (activeMutation) {
      _targetTintColor.set(activeMutation.tintHex).lerp(_whiteColor, 0.42);
      _targetEmissiveColor.set(activeMutation.emissiveHex);
      this.rig.doughMaterial.color.lerp(_targetTintColor, Math.min(1, dt * 5));
      this.rig.doughMaterial.emissive.lerp(
        _targetEmissiveColor,
        Math.min(1, dt * 5),
      );
      const pulse =
        this.animationIntensity === 'reduced'
          ? 0.26
          : 0.24 + Math.sin(this.elapsedSeconds * 3.4) * 0.06;
      this.rig.doughMaterial.emissiveIntensity = THREE.MathUtils.damp(
        this.rig.doughMaterial.emissiveIntensity,
        pulse,
        6,
        dt,
      );
    } else {
      this.rig.doughMaterial.color.lerp(_whiteColor, Math.min(1, dt * 5));
      _targetEmissiveColor.copy(
        hasHeist
          ? _targetEmissiveColor.set('#2563EB')
          : _goldenEmissiveColor,
      );
      this.rig.doughMaterial.emissive.lerp(
        _targetEmissiveColor,
        Math.min(1, dt * 6),
      );
      const targetEmissive = hasHeist ? 0.28 : hasBuff ? 0.24 : 0;
      this.rig.doughMaterial.emissiveIntensity = THREE.MathUtils.damp(
        this.rig.doughMaterial.emissiveIntensity,
        targetEmissive,
        6,
        dt,
      );
    }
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

  private updateOrbitingCharms(): void {
    this.syncEquippedCharms();
    const count = this.charmMeshes.length;
    if (count === 0) return;

    const speed =
      this.animationIntensity === 'lively'
        ? 0.62
        : this.animationIntensity === 'calm'
          ? 0.28
          : 0;
    const radiusX = 1.38;
    const radiusY = 1.16;

    for (let i = 0; i < count; i++) {
      const mesh = this.charmMeshes[i];
      const angle = (i / count) * Math.PI * 2 + this.elapsedSeconds * speed + 0.5;
      const bob =
        this.animationIntensity === 'reduced'
          ? 0
          : Math.sin(this.elapsedSeconds * 1.9 + i * 2.1) * 0.06;
      mesh.position.set(
        Math.cos(angle) * radiusX,
        Math.sin(angle) * radiusY + bob,
        0.34 + Math.sin(angle * 2) * 0.14,
      );
      if (this.animationIntensity === 'reduced') {
        mesh.rotation.set(0.15, 0.35 + i * 0.7, 0);
      } else {
        mesh.rotation.y = this.elapsedSeconds * 0.95 + i * 1.4;
        mesh.rotation.x = Math.sin(this.elapsedSeconds * 1.1 + i) * 0.22;
      }
    }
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
