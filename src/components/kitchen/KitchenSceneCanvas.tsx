import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  getKitchenItemById,
  getKitchenStyleById,
  getKitchenZoneById,
  getZonesUnlockedForLevel,
} from '../../data/kitchenCatalogData';
import { getCulinaThemeById } from '../../data/themesData';
import {
  KitchenCatalogItem,
  KitchenLevel,
  KitchenState,
  KitchenStyleId,
  KitchenZoneId,
} from '../../types/kitchen';
import { CulinaThemeId } from '../../types/theme';
import {
  buildKitchenEnvironmentGroup,
  buildKitchenItemMesh,
  disposeThreeObjectTree,
} from '../../utils/three/kitchenModels';

export type KitchenCameraPreset = 'general' | 'mesada' | 'isla' | 'estante';

interface KitchenSceneCanvasProps {
  kitchenState: KitchenState;
  cameraPreset: KitchenCameraPreset;
  selectedInstanceId: string | null;
  activePlacementItem: KitchenCatalogItem | null;
  activeThemeId?: CulinaThemeId;
  previewStyleId?: KitchenStyleId | null;
  previewLevel?: KitchenLevel | null;
  previewTryOnItem?: {
    item: KitchenCatalogItem;
    zoneId: KitchenZoneId;
    variantId: string;
  } | null;
  onSelectInstance: (instanceId: string | null) => void;
  onSelectZone: (zoneId: KitchenZoneId) => void;
}

const CAMERA_PRESET_POSES: Record<
  KitchenCameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  general: { pos: [3.4, 2.75, 4.45], target: [0, 1.05, -0.6] },
  mesada: { pos: [0.35, 1.95, 1.65], target: [0, 1.15, -1.75] },
  isla: { pos: [2.35, 2.05, 2.55], target: [0, 0.92, 0.35] },
  estante: { pos: [-1.45, 2.3, 1.25], target: [0, 1.9, -2.1] },
};

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (!debugInfo) return false;
    const raw = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe/i.test(raw);
  } catch {
    return false;
  }
}

export const KitchenSceneCanvas: React.FC<KitchenSceneCanvasProps> = ({
  kitchenState,
  cameraPreset,
  selectedInstanceId,
  activePlacementItem,
  activeThemeId = 'cristo',
  previewStyleId = null,
  previewLevel = null,
  previewTryOnItem = null,
  onSelectInstance,
  onSelectZone,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Latest callback refs so Three.js handlers never go stale
  const onSelectInstanceRef = useRef(onSelectInstance);
  const onSelectZoneRef = useRef(onSelectZone);
  onSelectInstanceRef.current = onSelectInstance;
  onSelectZoneRef.current = onSelectZone;

  const sceneRefs = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    envGroup: THREE.Group;
    itemsGroup: THREE.Group;
    zonesGroup: THREE.Group;
    hemiLight: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    fillLight: THREE.PointLight;
    rimLight: THREE.DirectionalLight;
    requestRender: () => void;
    transitionCamera: (preset: KitchenCameraPreset) => void;
  } | null>(null);

  const effectiveStyleId = previewStyleId || kitchenState.activeStyleId;
  const effectiveLevel = previewLevel || kitchenState.level;
  const effectiveStyle = getKitchenStyleById(effectiveStyleId);

  // Initialize Three.js renderer, scene, environment, lights & controls once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('Tu navegador no pudo inicializar WebGL en este dispositivo.');
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL(renderer);
    const dpr = window.devicePixelRatio || 1;
    renderer.setPixelRatio(Math.min(dpr, isSoftwareGl ? 1.25 : 2));
    renderer.setSize(
      Math.max(1, container.clientWidth),
      Math.max(1, container.clientHeight)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const initTheme3d = getCulinaThemeById(activeThemeId).kitchen3d;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initTheme3d.sceneBgHex);
    scene.fog = new THREE.FogExp2(initTheme3d.fogHex, initTheme3d.fogDensity);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = initTheme3d.environmentIntensity;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const aspect =
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(42, aspect, 0.1, 45);
    const initPose = CAMERA_PRESET_POSES.general;
    camera.position.set(...initPose.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initPose.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.2;
    controls.maxDistance = 8.4;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.update();

    // Calibrated 3-point + rim interior lighting
    const hemiLight = new THREE.HemisphereLight(
      initTheme3d.hemiSkyHex,
      initTheme3d.hemiGroundHex,
      initTheme3d.hemiIntensity
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(
      initTheme3d.keyLightHex,
      initTheme3d.keyLightIntensity
    );
    keyLight.position.set(-4.2, 5.4, 3.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.camera.left = -4.5;
      keyLight.shadow.camera.right = 4.5;
      keyLight.shadow.camera.top = 4.5;
      keyLight.shadow.camera.bottom = -4.5;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(
      initTheme3d.fillLightHex,
      initTheme3d.fillLightIntensity,
      11,
      1.5
    );
    fillLight.position.set(0.2, 2.65, -0.45);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(
      initTheme3d.rimLightHex,
      initTheme3d.rimLightIntensity
    );
    rimLight.position.set(3.8, 3.2, -4.0);
    scene.add(rimLight);

    const envGroup = new THREE.Group();
    const itemsGroup = new THREE.Group();
    const zonesGroup = new THREE.Group();
    scene.add(envGroup);
    scene.add(itemsGroup);
    scene.add(zonesGroup);

    let rafId = 0;
    let renderRequested = false;
    let disposed = false;
    let cameraAnim: {
      active: boolean;
      goalPos: THREE.Vector3;
      goalTarget: THREE.Vector3;
    } = {
      active: false,
      goalPos: new THREE.Vector3(...initPose.pos),
      goalTarget: new THREE.Vector3(...initPose.target),
    };

    const drawFrame = () => {
      if (disposed || !renderer) return;
      renderRequested = false;

      let keepAnimating = false;

      if (cameraAnim.active) {
        camera.position.lerp(cameraAnim.goalPos, 0.14);
        controls.target.lerp(cameraAnim.goalTarget, 0.14);
        if (
          camera.position.distanceTo(cameraAnim.goalPos) < 0.015 &&
          controls.target.distanceTo(cameraAnim.goalTarget) < 0.015
        ) {
          camera.position.copy(cameraAnim.goalPos);
          controls.target.copy(cameraAnim.goalTarget);
          cameraAnim.active = false;
        } else {
          keepAnimating = true;
        }
      }

      const moved = controls.update();
      if (moved) {
        keepAnimating = true;
      }

      renderer.render(scene, camera);

      if (keepAnimating) {
        requestRender();
      }
    };

    const requestRender = () => {
      if (disposed || renderRequested) return;
      renderRequested = true;
      rafId = window.requestAnimationFrame(drawFrame);
    };

    const transitionCamera = (preset: KitchenCameraPreset) => {
      const pose = CAMERA_PRESET_POSES[preset];
      cameraAnim = {
        active: true,
        goalPos: new THREE.Vector3(...pose.pos),
        goalTarget: new THREE.Vector3(...pose.target),
      };
      requestRender();
    };

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      cameraAnim.active = false;
    });

    // Raycast tap/click interaction (6px drag threshold)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (ev: PointerEvent) => {
      downX = ev.clientX;
      downY = ev.clientY;
    };

    const handlePointerUp = (ev: PointerEvent) => {
      if (!renderer) return;
      const dx = ev.clientX - downX;
      const dy = ev.clientY - downY;
      if (Math.hypot(dx, dy) > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      // Priority 1: interactive placement zones when active
      if (zonesGroup.children.length > 0) {
        const zoneHits = raycaster.intersectObjects(zonesGroup.children, true);
        if (zoneHits.length > 0) {
          let curr: THREE.Object3D | null = zoneHits[0].object;
          while (curr && !curr.userData.zoneId) {
            curr = curr.parent;
          }
          if (curr?.userData.zoneId) {
            onSelectZoneRef.current(curr.userData.zoneId as KitchenZoneId);
            return;
          }
        }
      }

      // Priority 2: placed 3D objects
      const itemHits = raycaster.intersectObjects(itemsGroup.children, true);
      if (itemHits.length > 0) {
        let curr: THREE.Object3D | null = itemHits[0].object;
        while (curr && !curr.userData.instanceId) {
          curr = curr.parent;
        }
        if (curr?.userData.instanceId) {
          onSelectInstanceRef.current(curr.userData.instanceId as string);
          return;
        }
      }

      onSelectInstanceRef.current(null);
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Se pausó el contexto gráfico 3D. Podés reintentar o recargar.');
    };
    const handleContextRestored = () => {
      setWebglError(null);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !renderer || !container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    sceneRefs.current = {
      renderer,
      scene,
      camera,
      controls,
      envGroup,
      itemsGroup,
      zonesGroup,
      hemiLight,
      keyLight,
      fillLight,
      rimLight,
      requestRender,
      transitionCamera,
    };

    requestRender();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer?.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer?.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer?.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer?.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      disposeThreeObjectTree(envGroup);
      disposeThreeObjectTree(itemsGroup);
      disposeThreeObjectTree(zonesGroup);
      envRT.dispose();
      renderer?.dispose();
      sceneRefs.current = null;
    };
  }, []);

  // Update environment when style, level, or theme changes
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    disposeThreeObjectTree(refs.envGroup);
    refs.envGroup.clear();

    const styleDef = getKitchenStyleById(effectiveStyleId);
    const kt = getCulinaThemeById(activeThemeId).kitchen3d;
    const builtEnv = buildKitchenEnvironmentGroup(
      styleDef,
      effectiveLevel,
      activeThemeId
    );
    refs.envGroup.add(builtEnv);

    refs.scene.background = new THREE.Color(
      activeThemeId === 'cyberpunk'
        ? kt.sceneBgHex
        : effectiveStyleId === 'estudio'
        ? '#DFD9CE'
        : effectiveStyleId === 'profesional'
        ? '#E4E7E4'
        : kt.sceneBgHex
    );
    refs.scene.fog = new THREE.FogExp2(kt.fogHex, kt.fogDensity);
    refs.scene.environmentIntensity = kt.environmentIntensity;
    refs.renderer.toneMappingExposure = kt.exposure;

    refs.hemiLight.color.set(kt.hemiSkyHex);
    refs.hemiLight.groundColor.set(kt.hemiGroundHex);
    refs.hemiLight.intensity = kt.hemiIntensity;

    refs.keyLight.color.set(kt.keyLightHex);
    refs.keyLight.intensity = kt.keyLightIntensity;

    refs.fillLight.color.set(
      activeThemeId === 'cyberpunk' ? kt.fillLightHex : styleDef.palette.lightHex
    );
    refs.fillLight.intensity = kt.fillLightIntensity;

    refs.rimLight.color.set(kt.rimLightHex);
    refs.rimLight.intensity = kt.rimLightIntensity;

    refs.requestRender();
  }, [effectiveStyleId, effectiveLevel, activeThemeId]);

  // Update placed objects + selection ring + live try-on preview item
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    disposeThreeObjectTree(refs.itemsGroup);
    refs.itemsGroup.clear();
    const kt = getCulinaThemeById(activeThemeId).kitchen3d;

    kitchenState.placedObjects.forEach((placed) => {
      const itemDef = getKitchenItemById(placed.itemId);
      const zoneDef = getKitchenZoneById(placed.zoneId);
      if (!itemDef || !zoneDef || zoneDef.minLevel > effectiveLevel) return;

      const variant =
        itemDef.variants.find((v) => v.id === placed.variantId) ||
        itemDef.variants[0];
      const meshGroup = buildKitchenItemMesh(itemDef, variant, activeThemeId);

      meshGroup.position.set(
        zoneDef.anchorPosition[0] + placed.offsetX,
        zoneDef.anchorPosition[1],
        zoneDef.anchorPosition[2] + placed.offsetZ
      );
      meshGroup.rotation.y = THREE.MathUtils.degToRad(placed.rotationDeg);
      meshGroup.userData.instanceId = placed.instanceId;

      if (selectedInstanceId === placed.instanceId) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.24, 0.29, 28),
          new THREE.MeshBasicMaterial({
            color: kt.selectionRingHex,
            side: THREE.DoubleSide,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.015;
        meshGroup.add(ring);
      }

      refs.itemsGroup.add(meshGroup);
    });

    // Live Try-On item preview inside user's actual kitchen
    if (previewTryOnItem) {
      const zoneDef = getKitchenZoneById(previewTryOnItem.zoneId);
      if (zoneDef) {
        const variant =
          previewTryOnItem.item.variants.find(
            (v) => v.id === previewTryOnItem.variantId
          ) || previewTryOnItem.item.variants[0];
        const previewMesh = buildKitchenItemMesh(
          previewTryOnItem.item,
          variant,
          activeThemeId
        );
        previewMesh.position.set(
          zoneDef.anchorPosition[0],
          zoneDef.anchorPosition[1] + 0.01,
          zoneDef.anchorPosition[2]
        );
        previewMesh.rotation.y = THREE.MathUtils.degToRad(
          zoneDef.defaultRotationDeg
        );

        const halo = new THREE.Mesh(
          new THREE.RingGeometry(0.27, 0.34, 32),
          new THREE.MeshBasicMaterial({
            color: kt.zoneRingHex,
            side: THREE.DoubleSide,
          })
        );
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = 0.015;
        previewMesh.add(halo);
        refs.itemsGroup.add(previewMesh);
      }
    }

    refs.requestRender();
  }, [
    kitchenState.placedObjects,
    effectiveLevel,
    selectedInstanceId,
    previewTryOnItem,
    activeThemeId,
  ]);

  // Show interactive placement zone markers when placing or moving an item
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    disposeThreeObjectTree(refs.zonesGroup);
    refs.zonesGroup.clear();
    const kt = getCulinaThemeById(activeThemeId).kitchen3d;

    if (activePlacementItem) {
      const unlockedZones = getZonesUnlockedForLevel(effectiveLevel);
      unlockedZones.forEach((zone) => {
        if (!activePlacementItem.allowedZones.includes(zone.id)) return;
        const markerGroup = new THREE.Group();
        markerGroup.position.set(...zone.anchorPosition);
        markerGroup.userData.zoneId = zone.id;

        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 0.025, 24),
          new THREE.MeshBasicMaterial({
            color: kt.zoneMarkerHex,
            transparent: true,
            opacity: 0.48,
          })
        );
        disc.position.y = 0.02;
        markerGroup.add(disc);

        const outerRing = new THREE.Mesh(
          new THREE.RingGeometry(0.22, 0.27, 24),
          new THREE.MeshBasicMaterial({
            color: kt.zoneRingHex,
            side: THREE.DoubleSide,
          })
        );
        outerRing.rotation.x = -Math.PI / 2;
        outerRing.position.y = 0.036;
        markerGroup.add(outerRing);

        refs.zonesGroup.add(markerGroup);
      });
    }

    refs.requestRender();
  }, [activePlacementItem, effectiveLevel, activeThemeId]);

  // Smoothly animate camera when preset changes
  useEffect(() => {
    sceneRefs.current?.transitionCamera(cameraPreset);
  }, [cameraPreset]);

  if (webglError) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-[var(--culina-bg-surface)] p-6 text-center">
        <div className="max-w-md space-y-3 rounded-3xl border border-[var(--culina-border)] bg-[var(--culina-bg-elevated)] p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--culina-accent-gold-text)]">
            Vista arquitectónica alternativa
          </p>
          <h3 className="font-display text-2xl font-semibold text-[var(--culina-text-primary)]">
            {effectiveStyle.name} · Nivel {effectiveLevel}
          </h3>
          <p className="text-xs leading-relaxed text-[var(--culina-text-secondary)]">
            {webglError}
          </p>
          <p className="text-xs font-medium text-[var(--culina-accent-primary)]">
            Tenés {kitchenState.placedObjects.length} objetos colocados en tu cocina.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="h-full w-full select-none bg-[var(--culina-bg-surface)]"
      aria-label="Escena 3D interactiva de tu cocina en Culina"
    />
  );
};
