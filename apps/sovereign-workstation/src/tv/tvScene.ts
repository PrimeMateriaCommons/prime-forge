import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { createCrtShaderMaterial } from './crtShader';
import { MainStageRenderer, type IntroPlaybackState } from './mainStageRenderer';
import { MiniTwinRenderer } from './miniTwinRenderer';
import {
  computeFallbackLayout,
  renderFallbackTvFrame,
  type FallbackLayout,
} from './tvFallbackRenderer';
import { createTvAssembly, type HardwareControlId, type TvAssembly } from './tvGeometry';
import { createTvMaterials, type TvMaterialLibrary } from './tvMaterials';
import {
  computeDegaussWave,
  computeDetentKnobAngle,
  computeDimmerY,
  computeMainStudioKnobAngle,
  computePowerEnvelope,
  computeTransitionGlitch,
  computeTvFrameLayout,
  getActiveGlitchLevel,
  getActiveModePalette,
  getActiveTool,
  getActiveToolCount,
  getActiveToolIndex,
  getActiveToolParams,
  getBezelColorProfile,
  getMainDialPosition,
  isToolButtonActive,
  lerpShortestAngle,
  type TvState,
} from './tvState';

export interface ControlRect {
  id: HardwareControlId;
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ScreenRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TvSceneCallbacks {
  onControlRectsChange: (rects: ControlRect[]) => void;
  onScreenRectsChange?: (rects: { mainScreen: ScreenRect; miniScreen: ScreenRect }) => void;
  onScreenInteract: (studioIndex: number) => void;
  onContextError?: (message: string) => void;
}

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _targetColor = new THREE.Color();
const _secondaryColor = new THREE.Color();
const _bezelShellColor = new THREE.Color();
const _bezelInnerColor = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();

/**
 * Inspects an EXISTING WebGL context for software rendering without EVER creating
 * a throwaway context or calling WEBGL_lose_context (which trips Chrome's per-origin
 * WebGL context-loss block).
 */
function isSoftwareGlContext(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class TvSceneEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: TvSceneCallbacks;
  private readonly reducedMotion: boolean;
  private isSoftwareGl = false;

  // WebGL mode resources (null when running in seamless Canvas2D fallback mode)
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private materials: TvMaterialLibrary | null = null;
  private assembly: TvAssembly | null = null;
  private mainScreenTexture: THREE.CanvasTexture | null = null;
  private miniScreenTexture: THREE.CanvasTexture | null = null;
  private mainCrtMaterial: THREE.ShaderMaterial | null = null;
  private miniCrtMaterial: THREE.ShaderMaterial | null = null;
  private spillLight: THREE.PointLight | null = null;
  private envTexture: THREE.Texture | null = null;

  // Seamless Canvas2D fallback resources (active only if WebGL is unavailable/blocked)
  private fallbackCanvas: HTMLCanvasElement | null = null;
  private fallbackCtx: CanvasRenderingContext2D | null = null;
  private fallbackLayout: FallbackLayout | null = null;

  // Shared procedural CRT renderers
  private mainStageRenderer: MainStageRenderer;
  private miniTwinRenderer: MiniTwinRenderer;

  private state: TvState;
  private introPlayback: IntroPlaybackState = {
    active: false,
    playing: false,
    hasStarted: false,
    timeSec: 0,
  };
  private lastTransitionId = 0;
  private transitionStartSec = -10;
  private lastToolTransitionId = 0;
  private toolTransitionStartSec = -10;
  private lastDegaussId = 0;
  private degaussStartSec = -10;
  private activePowerProgress = 1;

  // Smoothed physical hardware animation state
  private currentStudioAngle = 0;
  private currentToolAngle = 0;
  private currentDimmerAY = 0;
  private currentDimmerBY = 0;
  private buttonPressDepths: Record<string, number> = {};
  private actionLedFlash = 0;
  private pointerTargetX = 0;
  private pointerTargetY = 0;
  private pointerDownOnScreen = false;
  private cameraBaseZ = 10.5;
  private cameraOffsetX = 0;
  private cameraOffsetY = 0;
  private lastBuiltAspect = 0;

  private startTimeMs = performance.now();
  private lastFrameMs = performance.now();
  private frameId = 0;
  private softwareFrameCounter = 0;
  private disposed = false;

  private readonly handleResizeBound: () => void;
  private readonly handlePointerMoveBound: (e: PointerEvent) => void;
  private readonly handlePointerDownBound: (e: PointerEvent) => void;
  private readonly handlePointerUpBound: () => void;
  private readonly handleContextLostBound: (e: Event) => void;
  private readonly handleContextRestoredBound: () => void;
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    initialState: TvState,
    callbacks: TvSceneCallbacks,
  ) {
    this.container = container;
    this.state = initialState;
    this.callbacks = callbacks;
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    // Initialize shared Main & Mini CRT procedural canvas renderers first
    this.mainStageRenderer = new MainStageRenderer();
    this.mainStageRenderer.render(0, initialState.studioIndex, initialState);

    this.miniTwinRenderer = new MiniTwinRenderer();
    this.miniTwinRenderer.render(0, initialState.studioIndex, initialState);

    this.handleResizeBound = this.onResize.bind(this);
    this.handlePointerMoveBound = this.onPointerMove.bind(this);
    this.handlePointerDownBound = this.onPointerDown.bind(this);
    this.handlePointerUpBound = this.onPointerUp.bind(this);
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      // Gracefully switch to zero-crash Canvas2D fallback instead of blocking the app
      this.activateFallbackMode();
    };
    this.handleContextRestoredBound = () => {
      this.callbacks.onContextError?.('');
    };

    // Attempt WebGL initialization ONCE without any throwaway probe canvas or loseContext()
    const webglOk = this.initWebGl(width, height, initialState);
    if (!webglOk) {
      this.activateFallbackMode();
    }

    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('pointermove', this.handlePointerMoveBound);
    window.addEventListener('pointerup', this.handlePointerUpBound);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.onResize();
      });
      this.resizeObserver.observe(this.container);
    }

    this.emitControlRects();
    this.tick();
  }

  private initWebGl(width: number, height: number, initialState: TvState): boolean {
    const canvas = document.createElement('canvas');
    const contextAttrs: WebGLContextAttributes = {
      alpha: false,
      antialias: true,
      depth: true,
      powerPreference: 'high-performance',
    };

    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
    try {
      gl =
        (canvas.getContext('webgl2', contextAttrs) as WebGL2RenderingContext | null) ||
        (canvas.getContext('webgl', contextAttrs) as WebGLRenderingContext | null);
    } catch {
      gl = null;
    }

    // If WebGL is blocked or unavailable, skip THREE.WebGLRenderer entirely so zero console errors fire
    if (!gl || gl.isContextLost()) {
      return false;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        context: gl,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return false;
    }

    try {
      this.isSoftwareGl = isSoftwareGlContext(gl);
      this.renderer = renderer;

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.setPixelRatio(
        this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
      );
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = !this.isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.setAttribute('data-testid', 'tv-webgl-canvas');
      this.container.appendChild(renderer.domElement);

      // Scene & dark-slate studio atmosphere
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x05070c);
      scene.fog = new THREE.FogExp2(0x05070c, 0.025);
      this.scene = scene;

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      this.envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = this.envTexture;
      pmremGenerator.dispose();

      this.camera = new THREE.PerspectiveCamera(32, width / height, 0.2, 60);

      // Balanced three-point studio lighting for symmetric dark-slate chassis
      const hemiFill = new THREE.HemisphereLight(0x9ec5f8, 0x090d16, 0.88);
      scene.add(hemiFill);

      const keyLight = new THREE.DirectionalLight(0xfff1df, 2.45);
      keyLight.position.set(-4.5, 6.8, 10.6);
      keyLight.castShadow = !this.isSoftwareGl;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -8.5;
      keyLight.shadow.camera.right = 8.5;
      keyLight.shadow.camera.top = 5.5;
      keyLight.shadow.camera.bottom = -5.5;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 26;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.9);
      rimLight.position.set(6.8, -3.8, 5.6);
      scene.add(rimLight);

      if (!this.isSoftwareGl) {
        RectAreaLightUniformsLib.init();
        const topSoftbox = new THREE.RectAreaLight(0xe2eeff, 1.9, 11, 1.3);
        topSoftbox.position.set(-0.6, 5.0, 3.6);
        topSoftbox.lookAt(0, 0.1, 0);
        scene.add(topSoftbox);
      }

      this.spillLight = new THREE.PointLight(0x0ea5e9, 1.35, 11, 1.6);
      this.spillLight.position.set(-1.1, 0.1, 2.4);
      scene.add(this.spillLight);

      this.mainScreenTexture = new THREE.CanvasTexture(this.mainStageRenderer.canvas);
      this.mainScreenTexture.colorSpace = THREE.SRGBColorSpace;
      this.mainScreenTexture.minFilter = THREE.LinearFilter;
      this.mainScreenTexture.magFilter = THREE.LinearFilter;
      this.mainScreenTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

      this.miniScreenTexture = new THREE.CanvasTexture(this.miniTwinRenderer.canvas);
      this.miniScreenTexture.colorSpace = THREE.SRGBColorSpace;
      this.miniScreenTexture.minFilter = THREE.LinearFilter;
      this.miniScreenTexture.magFilter = THREE.LinearFilter;
      this.miniScreenTexture.anisotropy = renderer.capabilities.getMaxAnisotropy();

      this.mainCrtMaterial = createCrtShaderMaterial(this.mainScreenTexture, false);
      this.miniCrtMaterial = createCrtShaderMaterial(this.miniScreenTexture, true);
      this.materials = createTvMaterials(renderer, this.isSoftwareGl);

      const layout = computeTvFrameLayout(width, height);
      this.lastBuiltAspect = width / height;
      this.assembly = createTvAssembly(
        this.materials,
        this.mainCrtMaterial,
        this.miniCrtMaterial,
        layout,
      );
      scene.add(this.assembly.root);
      this.syncRendererDisplayAspects();

      const initialParams = getActiveToolParams(initialState);
      this.currentStudioAngle = computeMainStudioKnobAngle(
        initialState.studioIndex,
        initialState.demoMode,
      );
      this.currentToolAngle = computeDetentKnobAngle(
        getActiveToolIndex(initialState),
        getActiveToolCount(initialState),
      );
      this.currentDimmerAY = computeDimmerY(
        initialParams.dimmerA,
        this.assembly.dimmerTrackHeight,
      );
      this.currentDimmerBY = computeDimmerY(
        initialParams.dimmerB,
        this.assembly.dimmerTrackHeight,
      );
      this.activePowerProgress = initialState.power ? 1 : 0;
      this.syncPhysicalHardware(1, 0, 0);

      this.fitCameraToViewport(width, height);

      if (!this.isSoftwareGl) {
        renderer.compile(scene, this.camera);
      }

      renderer.domElement.addEventListener('pointerdown', this.handlePointerDownBound);
      renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound);
      renderer.domElement.addEventListener(
        'webglcontextrestored',
        this.handleContextRestoredBound,
      );

      return true;
    } catch {
      this.disposeWebGlOnly();
      return false;
    }
  }

  private disposeWebGlOnly(): void {
    if (this.renderer) {
      this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDownBound);
      this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);
      this.renderer.domElement.removeEventListener(
        'webglcontextrestored',
        this.handleContextRestoredBound,
      );
      if (this.renderer.domElement.parentNode === this.container) {
        this.container.removeChild(this.renderer.domElement);
      }
    }
    this.assembly?.dispose();
    this.materials?.dispose();
    this.mainCrtMaterial?.dispose();
    this.miniCrtMaterial?.dispose();
    this.mainScreenTexture?.dispose();
    this.miniScreenTexture?.dispose();
    this.envTexture?.dispose();
    this.renderer?.dispose();

    this.assembly = null;
    this.materials = null;
    this.mainCrtMaterial = null;
    this.miniCrtMaterial = null;
    this.mainScreenTexture = null;
    this.miniScreenTexture = null;
    this.envTexture = null;
    this.spillLight = null;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
  }

  private activateFallbackMode(): void {
    if (this.fallbackCanvas) return;
    this.disposeWebGlOnly();

    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('data-testid', 'tv-webgl-canvas');
    canvas.setAttribute('data-render-mode', 'canvas2d-fallback');
    canvas.addEventListener('pointerdown', this.handlePointerDownBound);
    this.container.appendChild(canvas);

    this.fallbackCanvas = canvas;
    this.fallbackCtx = canvas.getContext('2d');
    this.fallbackLayout = computeFallbackLayout(width, height);
    this.syncRendererDisplayAspects();
    this.callbacks.onContextError?.('');
    this.emitControlRects();
  }

  private syncRendererDisplayAspects(): void {
    if (this.fallbackLayout) {
      const ms = this.fallbackLayout.mainScreen;
      const mn = this.fallbackLayout.miniScreen;
      this.mainStageRenderer.setDisplayAspect(ms.width / Math.max(1, ms.height));
      this.miniTwinRenderer.setDisplayAspect(mn.width / Math.max(1, mn.height));
      return;
    }
    if (this.assembly) {
      this.mainStageRenderer.setDisplayAspect(
        this.assembly.screenSize.width / Math.max(0.01, this.assembly.screenSize.height),
      );
      this.miniTwinRenderer.setDisplayAspect(
        this.assembly.miniScreenSize.width / Math.max(0.01, this.assembly.miniScreenSize.height),
      );
    }
  }

  public updateState(next: TvState): void {
    const nowSec = (performance.now() - this.startTimeMs) / 1000;
    if (next.transitionId !== this.lastTransitionId) {
      this.lastTransitionId = next.transitionId;
      this.transitionStartSec = nowSec;
      this.miniTwinRenderer.triggerImpulse(1.1);
    }
    if (next.toolTransitionId !== this.lastToolTransitionId) {
      this.lastToolTransitionId = next.toolTransitionId;
      this.toolTransitionStartSec = nowSec;
      this.miniTwinRenderer.triggerImpulse(0.75);
    }
    if (next.degaussId !== this.lastDegaussId) {
      this.lastDegaussId = next.degaussId;
      this.degaussStartSec = nowSec;
      this.miniTwinRenderer.triggerImpulse(1.2);
    }
    this.state = next;
  }

  public triggerButtonPress(buttonId: HardwareControlId): void {
    this.buttonPressDepths[buttonId] = 1.0;
    if (buttonId === 'btn-5') {
      this.actionLedFlash = 1.0;
    }
  }

  public setUploadedImage(img: HTMLImageElement | null): void {
    this.mainStageRenderer.setUploadedImage(img);
  }

  public setLiveAudioWaveform(samples: Float32Array | null): void {
    this.mainStageRenderer.setLiveWaveform(samples);
  }

  public setIntroPlayback(next: IntroPlaybackState, forceRender = false): void {
    this.introPlayback = next;
    this.mainStageRenderer.setIntroPlayback(next);
    if (forceRender && !this.disposed) {
      this.renderFrameNow();
    }
  }

  private renderFrameNow(): void {
    if (this.disposed) return;
    const elapsedSec = (performance.now() - this.startTimeMs) / 1000;
    if (this.fallbackCtx && this.fallbackLayout) {
      if (this.state.power) {
        this.mainStageRenderer.render(elapsedSec, this.state.studioIndex, this.state);
        this.miniTwinRenderer.render(elapsedSec, this.state.studioIndex, this.state);
      }
      renderFallbackTvFrame(
        this.fallbackCtx,
        this.fallbackLayout,
        this.mainStageRenderer.canvas,
        this.miniTwinRenderer.canvas,
        this.state,
        this.buttonPressDepths,
      );
      return;
    }
    if (
      !this.renderer ||
      !this.scene ||
      !this.camera ||
      !this.mainScreenTexture ||
      !this.mainCrtMaterial
    ) {
      return;
    }
    this.syncPhysicalHardware(1, 0.016, elapsedSec);
    if (this.state.power) {
      this.mainStageRenderer.render(elapsedSec, this.state.studioIndex, this.state);
      this.miniTwinRenderer.render(elapsedSec, this.state.studioIndex, this.state);
      this.mainScreenTexture.needsUpdate = true;
      if (this.miniScreenTexture) {
        this.miniScreenTexture.needsUpdate = true;
      }
    }
    this.renderer.render(this.scene, this.camera);
    if (this.isSoftwareGl) {
      clearTimeout(this.frameId);
      this.afterDraw(this.tick);
    }
  }

  private fitCameraToViewport(width: number, height: number): void {
    if (!this.camera || !this.assembly) return;
    const aspect = width / Math.max(height, 1);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();

    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const distForHeight = this.assembly.tvHeight / (2 * Math.tan(vFovRad / 2));
    const distForWidth = this.assembly.tvWidth / (2 * Math.tan(vFovRad / 2) * aspect);

    this.cameraBaseZ = Math.max(distForHeight, distForWidth) + 0.12;
    this.camera.position.set(0, 0, this.cameraBaseZ);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateMatrixWorld(true);
  }

  private emitControlRects(): void {
    if (this.fallbackLayout) {
      this.callbacks.onControlRectsChange(this.fallbackLayout.controls);
      this.callbacks.onScreenRectsChange?.({
        mainScreen: this.fallbackLayout.mainScreen,
        miniScreen: this.fallbackLayout.miniScreen,
      });
      return;
    }
    if (!this.camera || !this.assembly) return;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;

    const prevX = this.camera.position.x;
    const prevY = this.camera.position.y;
    this.camera.position.set(0, 0, this.cameraBaseZ);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateMatrixWorld(true);

    const rects: ControlRect[] = this.assembly.interactables.map((node) => {
      node.hitMesh.getWorldPosition(_vA);
      _vB.set(_vA.x - node.halfWidth, _vA.y + node.halfHeight, _vA.z);
      _vB.project(this.camera!);
      const left = ((_vB.x + 1) * 0.5) * width;
      const top = ((1 - _vB.y) * 0.5) * height;

      _vB.set(_vA.x + node.halfWidth, _vA.y - node.halfHeight, _vA.z);
      _vB.project(this.camera!);
      const right = ((_vB.x + 1) * 0.5) * width;
      const bottom = ((1 - _vB.y) * 0.5) * height;

      return {
        id: node.id,
        left: Math.round(left),
        top: Math.round(top),
        width: Math.max(36, Math.round(right - left)),
        height: Math.max(36, Math.round(bottom - top)),
      };
    });

    const projectBox = (mesh: THREE.Object3D, halfW: number, halfH: number): ScreenRect => {
      mesh.getWorldPosition(_vA);
      _vB.set(_vA.x - halfW, _vA.y + halfH, _vA.z);
      _vB.project(this.camera!);
      const left = ((_vB.x + 1) * 0.5) * width;
      const top = ((1 - _vB.y) * 0.5) * height;

      _vB.set(_vA.x + halfW, _vA.y - halfH, _vA.z);
      _vB.project(this.camera!);
      const right = ((_vB.x + 1) * 0.5) * width;
      const bottom = ((1 - _vB.y) * 0.5) * height;

      return {
        left: Math.round(left),
        top: Math.round(top),
        width: Math.max(40, Math.round(right - left)),
        height: Math.max(40, Math.round(bottom - top)),
      };
    };

    const mainScreen = projectBox(
      this.assembly.screenMesh,
      this.assembly.screenSize.width * 0.5,
      this.assembly.screenSize.height * 0.5,
    );
    const miniScreen = projectBox(
      this.assembly.miniScreenMesh,
      this.assembly.miniScreenSize.width * 0.5,
      this.assembly.miniScreenSize.height * 0.5,
    );

    this.camera.position.set(prevX, prevY, this.cameraBaseZ);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateMatrixWorld(true);

    this.callbacks.onControlRectsChange(rects);
    this.callbacks.onScreenRectsChange?.({ mainScreen, miniScreen });
  }

  private onResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);

    if (this.fallbackCanvas) {
      this.fallbackCanvas.width = width;
      this.fallbackCanvas.height = height;
      this.fallbackLayout = computeFallbackLayout(width, height);
      this.syncRendererDisplayAspects();
      this.emitControlRects();
      this.renderFrameNow();
      return;
    }

    if (!this.renderer || !this.scene || !this.assembly || !this.materials || !this.mainCrtMaterial || !this.miniCrtMaterial) {
      return;
    }

    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );

    const aspect = width / height;
    if (Math.abs(aspect - this.lastBuiltAspect) > 0.025) {
      this.lastBuiltAspect = aspect;
      this.scene.remove(this.assembly.root);
      this.assembly.dispose();
      const layout = computeTvFrameLayout(width, height);
      this.assembly = createTvAssembly(
        this.materials,
        this.mainCrtMaterial,
        this.miniCrtMaterial,
        layout,
      );
      this.scene.add(this.assembly.root);
      this.syncPhysicalHardware(1, 0, (performance.now() - this.startTimeMs) / 1000);
    }

    this.syncRendererDisplayAspects();
    this.fitCameraToViewport(width, height);
    this.emitControlRects();
    this.renderFrameNow();
  }

  private raycastScreen(e: PointerEvent, isClick: boolean): boolean {
    if (!this.state.power) return false;
    const nowSec = (performance.now() - this.startTimeMs) / 1000;

    if (this.fallbackCanvas && this.fallbackLayout) {
      const rect = this.fallbackCanvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const ms = this.fallbackLayout.mainScreen;
      const mn = this.fallbackLayout.miniScreen;

      if (x >= ms.left && x <= ms.left + ms.width && y >= ms.top && y <= ms.top + ms.height) {
        const u = (x - ms.left) / ms.width;
        const v = 1 - (y - ms.top) / ms.height;
        this.mainStageRenderer.handlePointer(u, v, nowSec, this.state.studioIndex, isClick);
        if (isClick) {
          this.miniTwinRenderer.addInvertedEcho(u, v, nowSec);
          this.callbacks.onScreenInteract(this.state.studioIndex);
        }
        return true;
      }
      if (isClick && x >= mn.left && x <= mn.left + mn.width && y >= mn.top && y <= mn.top + mn.height) {
        const u = (x - mn.left) / mn.width;
        const v = 1 - (y - mn.top) / mn.height;
        this.miniTwinRenderer.addInvertedEcho(1 - u, 1 - v, nowSec);
        this.mainStageRenderer.handlePointer(1 - u, 1 - v, nowSec, this.state.studioIndex, true);
        this.callbacks.onScreenInteract(this.state.studioIndex);
        return true;
      }
      return false;
    }

    if (!this.renderer || !this.camera || !this.assembly) return false;

    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    _ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    _raycaster.setFromCamera(_ndc, this.camera);

    const hits = _raycaster.intersectObjects(
      [this.assembly.screenMesh, this.assembly.miniScreenMesh],
      false,
    );
    if (hits.length > 0 && hits[0].uv) {
      const u = hits[0].uv.x;
      const v = hits[0].uv.y;
      if (hits[0].object === this.assembly.screenMesh) {
        this.mainStageRenderer.handlePointer(u, v, nowSec, this.state.studioIndex, isClick);
        if (isClick) {
          this.miniTwinRenderer.addInvertedEcho(u, v, nowSec);
          this.callbacks.onScreenInteract(this.state.studioIndex);
        }
      } else if (isClick) {
        this.miniTwinRenderer.addInvertedEcho(1 - u, 1 - v, nowSec);
        this.mainStageRenderer.handlePointer(1 - u, 1 - v, nowSec, this.state.studioIndex, true);
        this.callbacks.onScreenInteract(this.state.studioIndex);
      }
      return true;
    }
    return false;
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.pointerDownOnScreen) {
      this.raycastScreen(e, false);
    }
    if (!this.renderer || this.isSoftwareGl || this.reducedMotion) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    this.pointerTargetX = THREE.MathUtils.clamp(nx, -1, 1) * 0.045;
    this.pointerTargetY = THREE.MathUtils.clamp(ny, -1, 1) * 0.035;
  }

  private onPointerDown(e: PointerEvent): void {
    this.pointerDownOnScreen = this.raycastScreen(e, true);
  }

  private onPointerUp(): void {
    if (this.pointerDownOnScreen) {
      this.pointerDownOnScreen = false;
      this.mainStageRenderer.releasePointer();
    }
  }

  private syncPhysicalHardware(alpha: number, dt: number, elapsedSec: number): void {
    if (!this.assembly || !this.materials) return;

    const params = getActiveToolParams(this.state);
    const toolIndex = getActiveToolIndex(this.state);
    const dialPos = getMainDialPosition(this.state);

    const targetStudioAngle = this.state.cryptSetupOpen
      ? computeDetentKnobAngle(this.state.cryptSetupMode === 'import' ? 1 : 0, 2)
      : computeMainStudioKnobAngle(
          this.state.demoMode ? 0 : dialPos,
          this.state.demoMode,
        );
    const targetToolAngle = computeDetentKnobAngle(
      toolIndex,
      getActiveToolCount(this.state),
    );

    const baseDimA =
      this.state.workstationMode === 'low-sensory'
        ? this.state.lowSensorySpeed
        : this.state.workstationMode === 'agent-studio'
          ? this.state.agentDimmerA
          : params.dimmerA;
    const baseDimB =
      this.state.workstationMode === 'low-sensory'
        ? this.state.lowSensoryGlow
        : this.state.workstationMode === 'agent-studio'
          ? this.state.agentDimmerB
          : params.dimmerB;
    const demoDimA =
      this.state.demoMode && this.state.workstationMode !== 'agent-studio'
        ? 0.5 + 0.34 * Math.sin(elapsedSec * 0.85 + dialPos * 1.1)
        : baseDimA;
    const demoDimB =
      this.state.demoMode && this.state.workstationMode !== 'agent-studio' && this.state.workstationMode !== 'low-sensory'
        ? 0.08 + 0.04 * Math.cos(elapsedSec * 0.65 + toolIndex * 0.9)
        : baseDimB;

    const targetDimAY = computeDimmerY(demoDimA, this.assembly.dimmerTrackHeight);
    const targetDimBY = computeDimmerY(demoDimB, this.assembly.dimmerTrackHeight);

    this.currentStudioAngle = lerpShortestAngle(
      this.currentStudioAngle,
      targetStudioAngle,
      alpha,
    );
    this.currentToolAngle = THREE.MathUtils.lerp(
      this.currentToolAngle,
      targetToolAngle,
      alpha,
    );
    this.currentDimmerAY = THREE.MathUtils.lerp(this.currentDimmerAY, targetDimAY, alpha);
    this.currentDimmerBY = THREE.MathUtils.lerp(this.currentDimmerBY, targetDimBY, alpha);

    this.assembly.studioKnobPivot.rotation.z = this.currentStudioAngle;
    this.assembly.toolKnobPivot.rotation.z = this.currentToolAngle;
    this.assembly.dimmerACap.position.y = this.currentDimmerAY;
    this.assembly.dimmerBCap.position.y = this.currentDimmerBY;

    const aNorm = this.currentDimmerAY / this.assembly.dimmerTrackHeight + 0.5;
    const bNorm = this.currentDimmerBY / this.assembly.dimmerTrackHeight + 0.5;
    this.assembly.dimmerAFill.scale.y = Math.max(0.02, aNorm);
    this.assembly.dimmerBFill.scale.y = Math.max(0.02, bNorm);

    const palette = getActiveModePalette(this.state);
    _targetColor.set(palette.primaryHex);
    _secondaryColor.set(palette.secondaryHex);
    this.materials.ledStudio.color.lerp(_targetColor, alpha);
    this.materials.ledStudio.emissive.lerp(_targetColor, alpha);
    this.materials.ledSecondary.color.lerp(_secondaryColor, alpha);
    this.materials.ledSecondary.emissive.lerp(_secondaryColor, alpha);

    // Bezel edges (outer perimeter + screen bezel edges) controlled by the left dimmer (dimmer-a) in default view
    const bezelProfile = getBezelColorProfile(this.state);
    _bezelInnerColor.setHex(bezelProfile.edgeHex);
    this.materials.chassisInner.color.lerp(_bezelInnerColor, alpha);
    this.materials.chassisInner.emissive.lerp(_bezelInnerColor, alpha);
    this.materials.chassisInner.emissiveIntensity = THREE.MathUtils.lerp(
      this.materials.chassisInner.emissiveIntensity,
      0.16 + bezelProfile.luminance * 0.54,
      alpha,
    );

    for (const [id, cap] of Object.entries(this.assembly.buttonCaps)) {
      const press = this.buttonPressDepths[id] ?? 0;
      const nextPress = Math.max(0, press - alpha * 1.8);
      this.buttonPressDepths[id] = nextPress;
      cap.position.z = 0.05 - nextPress * 0.055;
    }

    this.actionLedFlash = Math.max(0, this.actionLedFlash - dt * 2.8);

    const setLed = (id: string, mat: THREE.Material) => {
      const mesh = this.assembly?.buttonLeds[id];
      if (mesh && this.materials) {
        mesh.material = this.state.power ? mat : this.materials.ledOff;
      }
    };

    const isAgent = this.state.workstationMode === 'agent-studio';
    const isGlobal = this.state.workstationMode === 'global-studio';
    const isAgentUnlocked = Boolean(this.state.authUser);
    setLed(
      'btn-global',
      isGlobal ||
        (isAgent &&
          (this.state.voiceListening ||
            this.state.vaultChatStatus === 'transcribing' ||
            this.state.vaultChatStatus === 'thinking' ||
            this.state.vaultChatStatus === 'speaking'))
        ? this.materials.ledStudio
        : this.materials.ledOff,
    );
    setLed(
      'btn-signatures',
      this.state.cryptSetupOpen || this.state.settingsOpen
        ? this.materials.ledPulse
        : !isAgentUnlocked
          ? this.materials.ledAmber
          : this.materials.ledEmerald,
    );

    if (this.state.cryptSetupOpen) {
      setLed(
        'btn-0',
        (this.buttonPressDepths['btn-0'] ?? 0) > 0.05
          ? this.materials.ledSecondary
          : this.materials.ledOff,
      );
      setLed('btn-1', this.materials.ledEmerald);
      setLed(
        'btn-2',
        (this.buttonPressDepths['btn-2'] ?? 0) > 0.05
          ? this.materials.ledSecondary
          : this.materials.ledOff,
      );
      setLed(
        'btn-3',
        (this.buttonPressDepths['btn-3'] ?? 0) > 0.05
          ? this.materials.ledAmber
          : this.materials.ledOff,
      );
      setLed(
        'btn-4',
        this.state.agentSecretRevealed ? this.materials.ledSecondary : this.materials.ledOff,
      );
      setLed(
        'btn-5',
        this.state.settingsOpen ? this.materials.ledStudio : this.materials.ledOff,
      );
      return;
    }

    if (!this.introPlayback.active && isGlobal) {
      const activeTool = getActiveTool(this.state);
      setLed(
        'btn-0',
        isToolButtonActive(params, 0, this.state.audioEnabled, activeTool)
          ? this.materials.ledStudio
          : this.materials.ledOff,
      );
      setLed(
        'btn-1',
        isToolButtonActive(params, 1, this.state.audioEnabled, activeTool)
          ? this.materials.ledStudio
          : this.materials.ledOff,
      );
      setLed(
        'btn-2',
        isToolButtonActive(params, 2, this.state.audioEnabled, activeTool)
          ? this.materials.ledStudio
          : this.materials.ledOff,
      );
      setLed(
        'btn-3',
        (this.buttonPressDepths['btn-3'] ?? 0) > 0.05
          ? this.materials.ledPulse
          : this.materials.ledAmber,
      );
      setLed(
        'btn-4',
        isToolButtonActive(params, 4, this.state.audioEnabled, activeTool)
          ? this.materials.ledSecondary
          : this.materials.ledOff,
      );
      setLed(
        'btn-5',
        isToolButtonActive(params, 5, this.state.audioEnabled, activeTool)
          ? this.materials.ledEmerald
          : this.materials.ledOff,
      );
      return;
    }

    if (!this.introPlayback.active && isAgent) {
      setLed(
        'btn-0',
        (this.buttonPressDepths['btn-0'] ?? 0) > 0.05
          ? this.materials.ledStudio
          : this.state.vaultStepIndex > 0
            ? this.materials.ledSecondary
            : this.materials.ledOff,
      );
      setLed(
        'btn-1',
        (this.buttonPressDepths['btn-1'] ?? 0) > 0.05
          ? this.materials.ledStudio
          : this.state.vaultStepIndex < 3
            ? this.materials.ledSecondary
            : this.materials.ledOff,
      );
      setLed(
        'btn-2',
        this.state.uploadedFileName ? this.materials.ledSecondary : this.materials.ledOff,
      );
      setLed(
        'btn-3',
        !this.state.vaultAudioMuted ? this.materials.ledSecondary : this.materials.ledOff,
      );
      setLed(
        'btn-4',
        this.state.talkBackEnabled ? this.materials.ledSecondary : this.materials.ledOff,
      );
      setLed(
        'btn-5',
        this.state.settingsOpen ? this.materials.ledStudio : this.materials.ledOff,
      );
      return;
    }

    // Default View (low-sensory / Intro Video):
    // Top row: Previous Chapter (btn-0), Play (btn-1), Next Chapter (btn-2)
    const playLit = this.introPlayback.active
      ? this.introPlayback.playing
      : this.state.transportState === 'play';
    const pauseLit = this.introPlayback.active
      ? !this.introPlayback.playing
      : this.state.transportState === 'pause';
    setLed(
      'btn-0',
      !this.introPlayback.active && this.state.transportState === 'rewind'
        ? this.materials.ledAmber
        : this.materials.ledOff,
    );
    setLed('btn-1', playLit ? this.materials.ledEmerald : this.materials.ledOff);
    setLed(
      'btn-2',
      !this.introPlayback.active && this.state.transportState === 'forward'
        ? this.materials.ledAmber
        : this.materials.ledOff,
    );
    // Bottom row: Audio Toggle (btn-3), Pause (btn-4), Replay (btn-5)
    setLed(
      'btn-3',
      this.state.audioEnabled ? this.materials.ledSecondary : this.materials.ledOff,
    );
    setLed('btn-4', pauseLit ? this.materials.ledAmber : this.materials.ledOff);
    setLed(
      'btn-5',
      this.actionLedFlash > 0.1
        ? this.materials.ledPulse
        : this.introPlayback.active && this.introPlayback.playing
          ? this.materials.ledSecondary
          : this.materials.ledOff,
    );
  }

  private afterDraw(cb: () => void): void {
    if (!this.renderer) {
      this.frameId = requestAnimationFrame(cb);
      return;
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 90);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 95);
    }
  }

  private readonly tick = (): void => {
    if (this.disposed) return;

    const nowMs = performance.now();
    const dt = Math.min(0.1, Math.max(0.001, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;
    const elapsedSec = (nowMs - this.startTimeMs) / 1000;

    // Seamless Canvas2D fallback loop if WebGL is unavailable/blocked
    if (this.fallbackCtx && this.fallbackLayout) {
      for (const id of Object.keys(this.buttonPressDepths)) {
        this.buttonPressDepths[id] = Math.max(0, (this.buttonPressDepths[id] ?? 0) - dt * 5);
      }
      if (this.state.power) {
        this.mainStageRenderer.render(elapsedSec, this.state.studioIndex, this.state);
        this.miniTwinRenderer.render(elapsedSec, this.state.studioIndex, this.state);
      }
      renderFallbackTvFrame(
        this.fallbackCtx,
        this.fallbackLayout,
        this.mainStageRenderer.canvas,
        this.miniTwinRenderer.canvas,
        this.state,
        this.buttonPressDepths,
      );
      this.frameId = window.setTimeout(this.tick, 40);
      return;
    }

    if (
      !this.renderer ||
      !this.scene ||
      !this.camera ||
      !this.mainCrtMaterial ||
      !this.miniCrtMaterial ||
      !this.mainScreenTexture ||
      !this.miniScreenTexture ||
      !this.spillLight
    ) {
      return;
    }

    const hwAlpha = 1 - Math.exp(-14 * dt);
    this.syncPhysicalHardware(hwAlpha, dt, elapsedSec);

    if (!this.isSoftwareGl && !this.reducedMotion) {
      const camAlpha = 1 - Math.exp(-5.5 * dt);
      this.cameraOffsetX = THREE.MathUtils.lerp(
        this.cameraOffsetX,
        this.pointerTargetX,
        camAlpha,
      );
      this.cameraOffsetY = THREE.MathUtils.lerp(
        this.cameraOffsetY,
        this.pointerTargetY,
        camAlpha,
      );
      this.camera.position.set(this.cameraOffsetX, this.cameraOffsetY, this.cameraBaseZ);
      this.camera.lookAt(0, 0, 0);
    }

    const targetPower = this.state.power ? 1 : 0;
    const powerRate = this.state.power ? 3.2 : 3.8;
    if (this.activePowerProgress < targetPower) {
      this.activePowerProgress = Math.min(1, this.activePowerProgress + dt * powerRate);
    } else if (this.activePowerProgress > targetPower) {
      this.activePowerProgress = Math.max(0, this.activePowerProgress - dt * powerRate);
    }
    const powerEnv = computePowerEnvelope(this.activePowerProgress);

    const studioGlitch = computeTransitionGlitch(
      elapsedSec - this.transitionStartSec,
      0.68,
    );
    const toolGlitch = computeTransitionGlitch(
      elapsedSec - this.toolTransitionStartSec,
      0.24,
    );
    const degaussWave = computeDegaussWave(elapsedSec - this.degaussStartSec, 1.25);

    const displayedStudio = studioGlitch.showIncoming
      ? this.state.studioIndex
      : this.state.prevStudioIndex;

    if (powerEnv.luminance > 0.01) {
      this.mainStageRenderer.render(elapsedSec, displayedStudio, this.state);
      this.mainScreenTexture.needsUpdate = true;
      const skipMiniThisFrame =
        this.isSoftwareGl && this.introPlayback.active && this.softwareFrameCounter % 4 !== 0;
      if (!skipMiniThisFrame) {
        this.miniTwinRenderer.render(elapsedSec, displayedStudio, this.state);
        this.miniScreenTexture.needsUpdate = true;
      }
      this.softwareFrameCounter++;
    }

    const isIntro = this.introPlayback.active;
    const isLowSensory = this.state.workstationMode === 'low-sensory';
    const isAgentStudio = this.state.workstationMode === 'agent-studio';
    const dimmerGlitch =
      this.state.demoMode && !isAgentStudio && !isLowSensory && !isIntro
        ? 0.08 + 0.04 * Math.cos(elapsedSec * 0.65)
        : getActiveGlitchLevel(this.state);
    const transitionGlitch =
      isIntro || isLowSensory || isAgentStudio
        ? 0
        : Math.max(studioGlitch.glitchIntensity, toolGlitch.glitchIntensity * 0.58);
    const transitionStatic =
      isIntro || isLowSensory || isAgentStudio
        ? 0
        : Math.max(studioGlitch.staticAmount, toolGlitch.staticAmount * 0.42);
    const transitionChroma =
      isIntro || isLowSensory || isAgentStudio
        ? 0
        : Math.max(studioGlitch.chromaSplit, toolGlitch.chromaSplit * 0.52);

    const shaderTuning = 0.04 + dimmerGlitch * 0.92;
    const combinedGlitch = Math.min(1.35, dimmerGlitch * 0.88 + transitionGlitch);
    const combinedStatic = Math.min(0.85, dimmerGlitch * 0.48 + transitionStatic);
    const combinedChroma = Math.min(1.0, dimmerGlitch * 0.76 + transitionChroma);

    const syncCrtUniforms = (mat: THREE.ShaderMaterial, isMini: boolean) => {
      const u = mat.uniforms;
      u.uTime.value = elapsedSec;
      u.uBrightness.value = isIntro
        ? isMini
          ? 0.72
          : 0.88
        : isLowSensory
          ? isMini
            ? 0.72
            : 0.74
          : 0.84;
      u.uContrast.value = isIntro ? 0.8 : isLowSensory ? (isMini ? 0.78 : 0.68) : 0.76;
      u.uTuning.value = isMini ? shaderTuning * 0.55 : shaderTuning;
      u.uGlitchBurst.value = isMini ? combinedGlitch * 0.48 : combinedGlitch;
      u.uStaticBurst.value = isMini ? combinedStatic * 0.38 : combinedStatic;
      u.uChromaSplit.value = isMini ? combinedChroma * 0.52 : combinedChroma;
      u.uDegauss.value = isIntro || isLowSensory || isAgentStudio ? 0 : degaussWave;
      (u.uPowerScale.value as THREE.Vector2).set(powerEnv.scaleX, powerEnv.scaleY);
      u.uPowerFlash.value = powerEnv.flash;
      u.uPowerLum.value = powerEnv.luminance;
    };
    syncCrtUniforms(this.mainCrtMaterial, false);
    syncCrtUniforms(this.miniCrtMaterial, true);

    const activePalette = getActiveModePalette(this.state);
    _targetColor.setHex(activePalette.spillHex);
    this.spillLight.color.lerp(_targetColor, 1 - Math.exp(-8 * dt));
    const flicker = isLowSensory || isAgentStudio
      ? 0.68
      : 1 +
        combinedGlitch * 0.42 * Math.sin(elapsedSec * 65) +
        Math.abs(degaussWave) * 0.24;
    this.spillLight.intensity = powerEnv.luminance * 1.48 * flicker;

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('pointermove', this.handlePointerMoveBound);
    window.removeEventListener('pointerup', this.handlePointerUpBound);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    if (this.fallbackCanvas) {
      this.fallbackCanvas.removeEventListener('pointerdown', this.handlePointerDownBound);
      if (this.fallbackCanvas.parentNode === this.container) {
        this.container.removeChild(this.fallbackCanvas);
      }
      this.fallbackCanvas = null;
      this.fallbackCtx = null;
      this.fallbackLayout = null;
    }

    this.disposeWebGlOnly();
  }
}
