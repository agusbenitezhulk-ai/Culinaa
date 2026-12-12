import * as THREE from 'three';
import { getCulinaThemeById } from '../../data/themesData';
import {
  KitchenCatalogItem,
  KitchenItemVariant,
  KitchenLevel,
  KitchenStyleDefinition,
} from '../../types/kitchen';
import { CulinaThemeId } from '../../types/theme';

export interface KitchenPaletteMaterials {
  wallMat: THREE.MeshStandardMaterial;
  wainscotMat: THREE.MeshStandardMaterial;
  floorMat: THREE.MeshStandardMaterial;
  counterMat: THREE.MeshStandardMaterial;
  cabinetMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  steelMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  woodMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshPhysicalMaterial;
}

function createProceduralWoodTexture(
  baseHex: string,
  grainHex: string,
  isCyber = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = grainHex;
    ctx.globalAlpha = isCyber ? 0.2 : 0.16;
    for (let y = 0; y < 256; y += isCyber ? 8 : 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 256; x += 32) {
        const wave = isCyber ? 0 : Math.sin(x * 0.04 + y * 0.15) * 2.5;
        ctx.lineTo(x, y + wave);
      }
      ctx.lineWidth = y % 18 === 0 ? 1.8 : 0.9;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createProceduralTileTexture(
  baseHex: string,
  groutHex: string,
  isCyber = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = groutHex;
    ctx.globalAlpha = isCyber ? 0.42 : 0.22;
    ctx.lineWidth = isCyber ? 2.2 : 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    if (isCyber) {
      ctx.fillStyle = groutHex;
      ctx.globalAlpha = 0.65;
      for (let x = 64; x < 256; x += 64) {
        for (let y = 64; y < 256; y += 64) {
          ctx.fillRect(x - 3, y - 3, 6, 6);
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCulinaryChartTexture(
  accentHex: string,
  themeId: CulinaThemeId = 'cristo'
): THREE.CanvasTexture {
  const kt = getCulinaThemeById(themeId).kitchen3d;
  const isCyber = themeId === 'cyberpunk';
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = kt.chartBgHex;
    ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = isCyber ? kt.chartInkHex : accentHex;
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, 236, 172);
    ctx.fillStyle = kt.chartInkHex;
    ctx.font = isCyber ? 'bold 14px monospace' : 'bold 16px Georgia, serif';
    ctx.fillText(isCyber ? 'CULINA // HUD-01' : 'CULINA · TÉCNICA', 34, 38);
    ctx.strokeStyle = kt.chartAccentHex;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(72, 105, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(72, 73);
    ctx.lineTo(72, 137);
    ctx.moveTo(40, 105);
    ctx.lineTo(104, 105);
    ctx.stroke();
    ctx.fillStyle = isCyber ? '#EC4899' : '#C85A32';
    ctx.fillRect(132, 76, 84, 10);
    ctx.fillStyle = isCyber ? '#C084FC' : '#D4A646';
    ctx.fillRect(132, 98, 66, 10);
    ctx.fillStyle = isCyber ? '#22D3EE' : '#3F5234';
    ctx.fillRect(132, 120, 48, 10);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCyberHoloPanelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#09142B';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, 244, 116);
    ctx.fillStyle = '#22D3EE';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('NEO-KITCHEN TELEMETRY', 18, 28);
    ctx.fillStyle = '#C084FC';
    ctx.fillRect(18, 46, 150, 7);
    ctx.fillStyle = '#EC4899';
    ctx.fillRect(18, 62, 115, 7);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(18, 78, 185, 7);
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(212, 68, 22, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeMaterialFromVariant(
  hex: string,
  finish: KitchenItemVariant['finish']
): THREE.MeshStandardMaterial {
  switch (finish) {
    case 'metallic':
      return new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.24,
        metalness: 0.85,
      });
    case 'satin':
      return new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.34,
        metalness: 0.12,
      });
    case 'wood':
      return new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.62,
        metalness: 0.04,
      });
    case 'stone':
      return new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.45,
        metalness: 0.05,
      });
    case 'glass':
      return new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.12,
        metalness: 0.15,
      });
    case 'matte':
    default:
      return new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.78,
        metalness: 0.02,
      });
  }
}

export function buildKitchenEnvironmentGroup(
  style: KitchenStyleDefinition,
  level: KitchenLevel,
  themeId: CulinaThemeId = 'cristo'
): THREE.Group {
  const kt = getCulinaThemeById(themeId).kitchen3d;
  const isCyber = themeId === 'cyberpunk';
  const group = new THREE.Group();
  group.name = `kitchen-env-${style.id}-lvl-${level}-${themeId}`;

  const floorTex = createProceduralTileTexture(
    isCyber ? kt.floorColorHex : style.palette.floorHex,
    kt.floorGroutHex,
    isCyber
  );
  const woodTex = createProceduralWoodTexture(
    isCyber ? kt.counterColorHex : style.palette.counterHex,
    kt.counterWoodGrainHex,
    isCyber
  );

  const isMetalStyle = isCyber || style.id === 'profesional';
  const isStoneStyle = !isCyber && (style.id === 'moderna' || style.id === 'comercial');

  const wallMat = new THREE.MeshStandardMaterial({
    color: isCyber ? kt.wallColorHex : style.palette.wallHex,
    roughness: isCyber ? 0.55 : 0.86,
    metalness: isCyber ? 0.35 : 0.02,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: isCyber ? kt.floorRoughness : style.id === 'profesional' ? 0.45 : 0.72,
    metalness: isCyber ? kt.floorMetalness : style.id === 'profesional' ? 0.15 : 0.03,
  });
  const counterMat = new THREE.MeshStandardMaterial({
    color: isCyber ? kt.counterColorHex : isMetalStyle || isStoneStyle ? style.palette.counterHex : '#ffffff',
    map: isCyber || (!isMetalStyle && !isStoneStyle) ? woodTex : null,
    roughness: isCyber ? kt.counterRoughness : isMetalStyle ? 0.28 : isStoneStyle ? 0.32 : 0.52,
    metalness: isCyber ? kt.counterMetalness : isMetalStyle ? 0.78 : 0.05,
  });
  const cabinetMat = new THREE.MeshStandardMaterial({
    color: isCyber
      ? kt.cabinetColorHex
      : style.id === 'profesional'
      ? '#9CA3A5'
      : style.id === 'moderna'
      ? '#2C322A'
      : style.id === 'rustica'
      ? '#734B2E'
      : style.id === 'comercial'
      ? '#332E29'
      : kt.cabinetColorHex,
    roughness: isCyber ? kt.cabinetRoughness : style.id === 'profesional' ? 0.32 : 0.62,
    metalness: isCyber ? kt.cabinetMetalness : style.id === 'profesional' ? 0.75 : 0.04,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isCyber ? kt.trimAccentHex : style.id === 'hogarena' || style.id === 'educativa' ? kt.trimAccentHex : style.palette.accentHex,
    emissive: isCyber ? kt.trimAccentHex : '#000000',
    emissiveIntensity: isCyber ? 0.35 : 0,
    roughness: isCyber ? 0.24 : 0.4,
    metalness: isCyber ? 0.72 : style.id === 'moderna' || style.id === 'comercial' ? 0.55 : 0.25,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: kt.steelHex,
    roughness: 0.22,
    metalness: 0.88,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: kt.darkMetalHex,
    roughness: 0.4,
    metalness: 0.65,
  });
  const ledCyanMat = new THREE.MeshStandardMaterial({
    color: kt.emissiveLedHex,
    emissive: kt.emissiveLedHex,
    emissiveIntensity: kt.emissiveLedIntensity,
    roughness: 0.2,
  });
  const ledHoloMat = new THREE.MeshStandardMaterial({
    color: kt.holoHex,
    emissive: kt.holoHex,
    emissiveIntensity: kt.holoIntensity,
    roughness: 0.2,
  });

  // Floor slab
  const floorWidth = level === 1 ? 6.2 : level === 2 ? 6.8 : 7.4;
  const floorDepth = level === 1 ? 5.2 : level === 2 ? 5.8 : 6.4;
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(floorWidth, 0.12, floorDepth),
    floorMat
  );
  floor.position.set(0, -0.06, 0.25);
  floor.receiveShadow = true;
  group.add(floor);

  // Back wall + subtle architectural baseboard & backsplash
  const wallHeight = 3.45;
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(floorWidth, wallHeight, 0.18),
    wallMat
  );
  backWall.position.set(0, wallHeight / 2, -2.42);
  backWall.receiveShadow = true;
  group.add(backWall);

  const backsplash = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.68, 0.04),
    new THREE.MeshStandardMaterial({
      color: isCyber
        ? kt.backsplashHex
        : style.id === 'rustica'
        ? '#C87854'
        : style.id === 'profesional'
        ? '#C7CDD0'
        : kt.backsplashHex,
      roughness: isCyber ? 0.22 : style.id === 'profesional' ? 0.28 : 0.55,
      metalness: isCyber ? 0.78 : style.id === 'profesional' ? 0.7 : 0.05,
    })
  );
  backsplash.position.set(0, 1.28, -2.31);
  backsplash.receiveShadow = true;
  group.add(backsplash);

  // Left & Right side wing walls (Level 2+ deepens right wall for wall_side zone)
  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, wallHeight, floorDepth),
    wallMat
  );
  leftWall.position.set(-floorWidth / 2, wallHeight / 2, 0.25);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  // Decorative window frame on left wall
  const windowFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 1.35, 1.5),
    accentMat
  );
  windowFrame.position.set(-floorWidth / 2 + 0.1, 1.95, -0.35);
  group.add(windowFrame);

  const windowPane = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 1.18, 1.32),
    new THREE.MeshStandardMaterial({
      color: isCyber ? kt.windowGlowHex : style.palette.lightHex,
      emissive: isCyber ? kt.windowGlowHex : kt.windowGlowHex,
      emissiveIntensity: isCyber ? 0.85 : 0.45,
      roughness: 0.2,
    })
  );
  windowPane.position.set(-floorWidth / 2 + 0.12, 1.95, -0.35);
  group.add(windowPane);

  if (level >= 2) {
    const rightWall = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, wallHeight, floorDepth * 0.72),
      wallMat
    );
    rightWall.position.set(floorWidth / 2 - 0.5, wallHeight / 2, -0.55);
    rightWall.receiveShadow = true;
    group.add(rightWall);
  }

  // Main Back Counter Run (left + center + right)
  const baseCab = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.88, 0.92),
    cabinetMat
  );
  baseCab.position.set(0, 0.44, -1.85);
  baseCab.castShadow = true;
  baseCab.receiveShadow = true;
  group.add(baseCab);

  // Cabinet door trims & brass/steel handles
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue; // Center reserved for stove/range recess
    const xPos = i * 0.95;
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.72, 0.04),
      cabinetMat
    );
    door.position.set(xPos, 0.43, -1.38);
    group.add(door);

    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.03, 0.04),
      accentMat
    );
    handle.position.set(xPos, 0.7, -1.35);
    group.add(handle);
  }

  const counterTop = new THREE.Mesh(
    new THREE.BoxGeometry(4.92, 0.06, 0.98),
    counterMat
  );
  counterTop.position.set(0, 0.91, -1.85);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  group.add(counterTop);

  // Integrated Sink & Faucet on right counter edge
  const sinkBasin = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.04, 0.46),
    steelMat
  );
  sinkBasin.position.set(1.98, 0.935, -1.92);
  group.add(sinkBasin);

  const sinkInner = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.03, 0.38),
    darkMetalMat
  );
  sinkInner.position.set(1.98, 0.945, -1.92);
  group.add(sinkInner);

  const faucetPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.02, 0.024, 0.28, 12),
    steelMat
  );
  faucetPost.position.set(1.98, 1.08, -2.18);
  group.add(faucetPost);

  const faucetSpout = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.03, 0.16),
    steelMat
  );
  faucetSpout.position.set(1.98, 1.21, -2.1);
  group.add(faucetSpout);

  // Range hood centered above stove
  const hoodChimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.95, 0.32),
    steelMat
  );
  hoodChimney.position.set(0, 2.92, -2.12);
  group.add(hoodChimney);

  const hoodCanopy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.56, 0.38, 4),
    style.id === 'rustica' ? accentMat : steelMat
  );
  hoodCanopy.rotation.y = Math.PI / 4;
  hoodCanopy.position.set(0, 2.35, -1.96);
  hoodCanopy.castShadow = true;
  group.add(hoodCanopy);

  // Style-specific architectural signature details
  if (style.id === 'educativa') {
    const chalkboard = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.78, 0.04),
      new THREE.MeshStandardMaterial({ color: '#25361C', roughness: 0.85 })
    );
    chalkboard.position.set(1.55, 1.92, -2.31);
    group.add(chalkboard);
  } else if (style.id === 'rustica') {
    for (const beamX of [-2.0, 0, 2.0]) {
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.2, floorDepth),
        new THREE.MeshStandardMaterial({ color: '#694429', roughness: 0.78 })
      );
      beam.position.set(beamX, 3.3, 0.25);
      group.add(beam);
    }
  } else if (style.id === 'estudio') {
    // Warm acoustic wood slats behind main wall section
    for (let s = -2.2; s <= 2.2; s += 0.22) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 1.4, 0.03),
        new THREE.MeshStandardMaterial({ color: '#7D5B3B', roughness: 0.65 })
      );
      slat.position.set(s, 2.55, -2.31);
      group.add(slat);
    }
  }

  // LEVEL 2: Expanded Central Kitchen Island
  if (level >= 2) {
    const islandBase = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.88, 1.05),
      cabinetMat
    );
    islandBase.position.set(0, 0.44, 0.35);
    islandBase.castShadow = true;
    islandBase.receiveShadow = true;
    group.add(islandBase);

    const islandTop = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 0.06, 1.24),
      counterMat
    );
    islandTop.position.set(0, 0.91, 0.42);
    islandTop.castShadow = true;
    islandTop.receiveShadow = true;
    group.add(islandTop);

    const islandKick = new THREE.Mesh(
      new THREE.BoxGeometry(2.26, 0.1, 0.96),
      accentMat
    );
    islandKick.position.set(0, 0.05, 0.35);
    group.add(islandKick);
  }

  // LEVEL 3: Studio stage rug, pantry alcove framing, & trophy showcase ledge
  if (level >= 3) {
    const studioRug = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.02, 1.65),
      new THREE.MeshStandardMaterial({
        color: kt.rugHex,
        roughness: isCyber ? 0.35 : 0.95,
        metalness: isCyber ? 0.55 : 0.02,
      })
    );
    studioRug.position.set(-2.25, 0.01, 1.05);
    studioRug.receiveShadow = true;
    group.add(studioRug);

    const trophyPedestal = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.07, 0.34),
      accentMat
    );
    trophyPedestal.position.set(0, 2.11, -2.18);
    trophyPedestal.castShadow = true;
    group.add(trophyPedestal);

    const pantryPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.04, 1.05),
      accentMat
    );
    pantryPlinth.position.set(2.35, 0.02, 0.75);
    pantryPlinth.receiveShadow = true;
    group.add(pantryPlinth);
  }

  // Theme-specific signature details: LED strips & Holographic Panels (Cyberpunk) vs Brass & Olive Accent (Cristo)
  if (kt.hasLedStrips) {
    const backsplashLed = new THREE.Mesh(
      new THREE.BoxGeometry(4.95, 0.025, 0.03),
      ledCyanMat
    );
    backsplashLed.position.set(0, 1.63, -2.29);
    group.add(backsplashLed);

    const baseKickLed = new THREE.Mesh(
      new THREE.BoxGeometry(4.82, 0.035, 0.025),
      ledHoloMat
    );
    baseKickLed.position.set(0, 0.04, -1.38);
    group.add(baseKickLed);

    if (level >= 2) {
      const islandLed = new THREE.Mesh(
        new THREE.BoxGeometry(2.57, 0.022, 1.26),
        ledCyanMat
      );
      islandLed.position.set(0, 0.875, 0.42);
      group.add(islandLed);
    }
  }

  if (kt.hasHoloPanels) {
    const holoTex = createCyberHoloPanelTexture();
    const holoScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.22, 0.62),
      new THREE.MeshBasicMaterial({
        map: holoTex,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
      })
    );
    holoScreen.position.set(1.68, 2.02, -2.24);
    group.add(holoScreen);

    if (level >= 2) {
      const holoRing = new THREE.Mesh(
        new THREE.RingGeometry(0.42, 0.46, 36),
        new THREE.MeshBasicMaterial({
          color: kt.holoHex,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        })
      );
      holoRing.rotation.x = -Math.PI / 2;
      holoRing.position.set(0, 0.955, 0.42);
      group.add(holoRing);
    }
  } else if (kt.hasNaturalWoodAndGold) {
    const goldBacksplashTrim = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.028, 0.05),
      accentMat
    );
    goldBacksplashTrim.position.set(0, 1.63, -2.31);
    group.add(goldBacksplashTrim);
  }

  return group;
}

export function buildKitchenItemMesh(
  item: KitchenCatalogItem,
  variant: KitchenItemVariant,
  themeId: CulinaThemeId = 'cristo'
): THREE.Group {
  const kt = getCulinaThemeById(themeId).kitchen3d;
  const isCyber = themeId === 'cyberpunk';
  const group = new THREE.Group();
  group.name = `item-${item.id}-${variant.id}-${themeId}`;

  const primaryMat = makeMaterialFromVariant(variant.colorHex, variant.finish);
  if (isCyber && variant.finish !== 'wood') {
    primaryMat.metalness = Math.max(primaryMat.metalness, 0.42);
    primaryMat.roughness = Math.min(primaryMat.roughness, 0.38);
  }
  const accentMat = isCyber
    ? new THREE.MeshStandardMaterial({
        color: kt.trimAccentHex,
        emissive: kt.trimAccentHex,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.8,
      })
    : makeMaterialFromVariant(variant.accentHex, 'satin');
  const steelMat = new THREE.MeshStandardMaterial({
    color: kt.steelHex,
    roughness: 0.22,
    metalness: 0.86,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: kt.darkMetalHex,
    roughness: isCyber ? 0.35 : 0.55,
    metalness: isCyber ? 0.65 : 0.25,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: kt.glassTintHex,
    emissive: isCyber ? kt.trimAccentHex : '#000000',
    emissiveIntensity: isCyber ? 0.16 : 0,
    roughness: 0.08,
    metalness: 0,
    transmission: 0.55,
    transparent: true,
    opacity: 0.78,
    ior: 1.45,
  });

  switch (item.modelKey) {
    case 'stove_vintage_range': {
      // Sits slightly recessed above counter base (y=0 anchor at counter surface, drops front face)
      const cooktop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.76), primaryMat);
      cooktop.position.set(0, 0.03, 0);
      cooktop.castShadow = true;
      group.add(cooktop);

      // 4 Cast-iron burner grates
      const burnerOffsets: [number, number][] = [
        [-0.22, -0.16],
        [0.22, -0.16],
        [-0.22, 0.16],
        [0.22, 0.16],
      ];
      burnerOffsets.forEach(([bx, bz]) => {
        const ring = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.12, 0.025, 18),
          darkMat
        );
        ring.position.set(bx, 0.072, bz);
        group.add(ring);
      });

      // Control panel lip & knobs
      const controlPanel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.12, 0.06), primaryMat);
      controlPanel.position.set(0, 0.12, -0.35);
      group.add(controlPanel);

      for (let k = -1.5; k <= 1.5; k += 1) {
        const knob = new THREE.Mesh(
          new THREE.CylinderGeometry(0.025, 0.025, 0.03, 12),
          accentMat
        );
        knob.rotation.x = Math.PI / 2;
        knob.position.set(k * 0.18, 0.12, -0.31);
        group.add(knob);
      }

      // Oven door panel on front face below counter top
      const ovenDoor = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.56, 0.05), primaryMat);
      ovenDoor.position.set(0, -0.42, 0.45);
      group.add(ovenDoor);

      const ovenWindow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.28, 0.02), glassMat);
      ovenWindow.position.set(0, -0.38, 0.48);
      group.add(ovenWindow);

      const ovenHandle = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.03, 0.04), accentMat);
      ovenHandle.position.set(0, -0.18, 0.5);
      group.add(ovenHandle);
      break;
    }

    case 'stand_mixer': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.24), primaryMat);
      base.position.set(0, 0.025, 0);
      base.castShadow = true;
      group.add(base);

      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.28, 16), primaryMat);
      column.position.set(-0.09, 0.16, 0);
      column.castShadow = true;
      group.add(column);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.11, 0.14), primaryMat);
      head.position.set(0.02, 0.31, 0);
      head.castShadow = true;
      group.add(head);

      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.15, 20), steelMat);
      bowl.position.set(0.07, 0.125, 0);
      bowl.castShadow = true;
      group.add(bowl);

      const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), accentMat);
      hubCap.rotation.z = Math.PI / 2;
      hubCap.position.set(0.18, 0.31, 0);
      group.add(hubCap);
      break;
    }

    case 'espresso_station': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.3), primaryMat);
      body.position.set(0, 0.17, 0);
      body.castShadow = true;
      group.add(body);

      const dripTray = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.12), steelMat);
      dripTray.position.set(0, 0.02, 0.19);
      group.add(dripTray);

      const grouphead = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 16), steelMat);
      grouphead.position.set(-0.05, 0.24, 0.16);
      group.add(grouphead);

      const portafilterHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.14, 10), accentMat);
      portafilterHandle.rotation.x = Math.PI / 2;
      portafilterHandle.position.set(-0.05, 0.22, 0.24);
      group.add(portafilterHandle);

      const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.045, 0.14, 16), glassMat);
      hopper.position.set(0.1, 0.41, -0.02);
      group.add(hopper);

      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.055, 14), new THREE.MeshStandardMaterial({ color: '#FAF7F1', roughness: 0.25 }));
      cup.position.set(-0.05, 0.07, 0.18);
      group.add(cup);
      break;
    }

    case 'induction_pro': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.38), steelMat);
      frame.position.set(0, 0.022, 0);
      frame.castShadow = true;
      group.add(frame);

      const glassDeck = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.012, 0.34), primaryMat);
      glassDeck.position.set(0, 0.048, 0);
      group.add(glassDeck);

      const coilRing = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.11, 24), accentMat);
      coilRing.rotation.x = -Math.PI / 2;
      coilRing.position.set(0, 0.056, -0.02);
      group.add(coilRing);
      break;
    }

    case 'oven_brick_dome': {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.82, 0.85), primaryMat);
      stand.position.set(0, 0.41, 0);
      stand.castShadow = true;
      group.add(stand);

      const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 0.94), accentMat);
      hearth.position.set(0, 0.86, 0);
      hearth.castShadow = true;
      group.add(hearth);

      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2),
        primaryMat
      );
      dome.position.set(0, 0.9, -0.04);
      dome.castShadow = true;
      group.add(dome);

      const arch = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.14), accentMat);
      arch.position.set(0, 1.04, 0.34);
      group.add(arch);

      const fireCore = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.18, 0.06),
        new THREE.MeshStandardMaterial({
          color: '#E87332',
          emissive: '#D85A18',
          emissiveIntensity: 0.75,
        })
      );
      fireCore.position.set(0, 1.0, 0.32);
      group.add(fireCore);

      const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.55, 14), darkMat);
      chimney.position.set(0, 1.5, -0.08);
      group.add(chimney);
      break;
    }

    case 'knife_block_olive': {
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.18), primaryMat);
      block.rotation.x = -0.28;
      block.position.set(0, 0.12, 0);
      block.castShadow = true;
      group.add(block);

      for (let i = -1; i <= 1; i++) {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.11, 0.032), darkMat);
        handle.rotation.x = -0.28;
        handle.position.set(i * 0.04, 0.26, 0.045);
        group.add(handle);

        const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.015, 0.034), accentMat);
        bolster.rotation.x = -0.28;
        bolster.position.set(i * 0.04, 0.21, 0.03);
        group.add(bolster);
      }
      break;
    }

    case 'knife_forged_damascus': {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.12), accentMat);
      stand.position.set(0, 0.02, 0);
      stand.castShadow = true;
      group.add(stand);

      for (const px of [-0.11, 0.11]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.04), accentMat);
        post.position.set(px, 0.07, 0);
        group.add(post);
      }

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.008), primaryMat);
      blade.position.set(0.06, 0.12, 0);
      blade.castShadow = true;
      group.add(blade);

      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.032, 0.022), accentMat);
      handle.position.set(-0.14, 0.125, 0);
      group.add(handle);
      break;
    }

    case 'cutting_board_engraved': {
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.038, 0.3), primaryMat);
      board.position.set(0, 0.019, 0);
      board.castShadow = true;
      board.receiveShadow = true;
      group.add(board);

      const inlay = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.006, 0.02), accentMat);
      inlay.position.set(0, 0.04, 0.1);
      group.add(inlay);

      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 12), accentMat);
      grip.position.set(-0.17, 0.02, -0.11);
      group.add(grip);
      break;
    }

    case 'copper_pot_set': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.13, 0.15, 22), primaryMat);
      pot.position.set(-0.08, 0.075, 0);
      pot.castShadow = true;
      group.add(pot);

      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.02, 22), primaryMat);
      lid.position.set(-0.08, 0.16, 0);
      group.add(lid);

      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.03, 12), accentMat);
      knob.position.set(-0.08, 0.185, 0);
      group.add(knob);

      const skillet = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.05, 20), primaryMat);
      skillet.position.set(0.16, 0.025, 0.04);
      skillet.castShadow = true;
      group.add(skillet);

      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.016, 0.026), accentMat);
      handle.position.set(0.32, 0.045, 0.04);
      group.add(handle);
      break;
    }

    case 'mortar_marble': {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.075, 0.13, 20), primaryMat);
      bowl.position.set(0, 0.065, 0);
      bowl.castShadow = true;
      group.add(bowl);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 10, 22), accentMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(0, 0.13, 0);
      group.add(rim);

      const pestle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.18, 12), primaryMat);
      pestle.rotation.z = -0.55;
      pestle.position.set(0.03, 0.14, 0);
      pestle.castShadow = true;
      group.add(pestle);
      break;
    }

    case 'herb_planter_terracotta': {
      const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.022, 16), primaryMat);
      saucer.position.set(0, 0.011, 0);
      group.add(saucer);

      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.14, 18), primaryMat);
      pot.position.set(0, 0.09, 0);
      pot.castShadow = true;
      group.add(pot);

      const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 16), darkMat);
      soil.position.set(0, 0.155, 0);
      group.add(soil);

      const leafAngles = [0, 1.05, 2.1, 3.14, 4.2, 5.25];
      leafAngles.forEach((ang, idx) => {
        const sprig = new THREE.Mesh(
          new THREE.ConeGeometry(0.032, 0.13 + (idx % 2) * 0.04, 7),
          accentMat
        );
        sprig.position.set(Math.cos(ang) * 0.042, 0.21, Math.sin(ang) * 0.042);
        sprig.rotation.z = -Math.cos(ang) * 0.28;
        sprig.rotation.x = Math.sin(ang) * 0.28;
        sprig.castShadow = true;
        group.add(sprig);
      });
      break;
    }

    case 'cookbook_stand_culina': {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.024), primaryMat);
      stand.rotation.x = -0.45;
      stand.position.set(0, 0.12, -0.02);
      stand.castShadow = true;
      group.add(stand);

      const lip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.028, 0.07), primaryMat);
      lip.position.set(0, 0.025, 0.04);
      group.add(lip);

      const pageMat = new THREE.MeshStandardMaterial({ color: '#FAF7F1', roughness: 0.78 });
      const leftPage = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.17, 0.018), pageMat);
      leftPage.rotation.x = -0.45;
      leftPage.rotation.y = 0.12;
      leftPage.position.set(-0.065, 0.125, 0.005);
      group.add(leftPage);

      const rightPage = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.17, 0.018), pageMat);
      rightPage.rotation.x = -0.45;
      rightPage.rotation.y = -0.12;
      rightPage.position.set(0.065, 0.125, 0.005);
      group.add(rightPage);
      break;
    }

    case 'ceramic_pitcher': {
      const pitcher = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.22, 18), primaryMat);
      pitcher.position.set(-0.05, 0.11, 0);
      pitcher.castShadow = true;
      group.add(pitcher);

      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 8, 16, Math.PI), primaryMat);
      handle.rotation.z = -Math.PI / 2;
      handle.position.set(-0.12, 0.12, 0);
      group.add(handle);

      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.19, 14), accentMat);
      bottle.position.set(0.08, 0.095, 0.02);
      bottle.castShadow = true;
      group.add(bottle);

      const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.03, 10), new THREE.MeshStandardMaterial({ color: '#B58958', roughness: 0.85 }));
      cork.position.set(0.08, 0.2, 0.02);
      group.add(cork);
      break;
    }

    case 'framed_culinary_chart': {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.68, 0.045), primaryMat);
      frame.position.set(0, 0, 0);
      frame.castShadow = true;
      group.add(frame);

      const chartTex = createCulinaryChartTexture(variant.accentHex, themeId);
      const canvasMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.8, 0.56),
        new THREE.MeshStandardMaterial({
          map: chartTex,
          emissive: isCyber ? kt.trimAccentHex : '#000000',
          emissiveIntensity: isCyber ? 0.22 : 0,
          roughness: isCyber ? 0.3 : 0.65,
        })
      );
      canvasMesh.position.set(0, 0, 0.025);
      group.add(canvasMesh);
      break;
    }

    case 'pendant_brass_lamp': {
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 16), primaryMat);
      canopy.position.set(0, 0.25, 0);
      group.add(canopy);

      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.56, 8), darkMat);
      cord.position.set(0, -0.02, 0);
      group.add(cord);

      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 24, 1, true), primaryMat);
      shade.material.side = THREE.DoubleSide;
      shade.position.set(0, -0.34, 0);
      shade.castShadow = true;
      group.add(shade);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 14, 12),
        new THREE.MeshStandardMaterial({
          color: isCyber ? kt.emissiveLedHex : variant.accentHex,
          emissive: isCyber ? kt.emissiveLedHex : variant.accentHex,
          emissiveIntensity: isCyber ? 1.5 : 1.2,
          roughness: 0.2,
        })
      );
      bulb.position.set(0, -0.38, 0);
      group.add(bulb);
      break;
    }

    case 'warm_track_lights': {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.06), primaryMat);
      rail.position.set(0, 0.16, 0);
      group.add(rail);

      for (const sx of [-0.46, 0, 0.46]) {
        const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.16, 14), primaryMat);
        spot.rotation.x = 0.45;
        spot.position.set(sx, 0.04, 0.04);
        group.add(spot);

        const lens = new THREE.Mesh(
          new THREE.CircleGeometry(0.05, 14),
          new THREE.MeshStandardMaterial({
            color: isCyber ? kt.emissiveLedHex : variant.accentHex,
            emissive: isCyber ? kt.emissiveLedHex : variant.accentHex,
            emissiveIntensity: isCyber ? 1.4 : 1.1,
          })
        );
        lens.rotation.x = Math.PI / 2 + 0.45;
        lens.position.set(sx, -0.03, 0.08);
        group.add(lens);
      }
      break;
    }

    case 'studio_ring_light': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.04, 16), primaryMat);
      base.position.set(0, 0.02, 0);
      group.add(base);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.55, 12), primaryMat);
      pole.position.set(0, 0.8, 0);
      pole.castShadow = true;
      group.add(pole);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.028, 14, 32),
        new THREE.MeshStandardMaterial({
          color: isCyber ? kt.emissiveLedHex : variant.accentHex,
          emissive: isCyber ? kt.emissiveLedHex : variant.accentHex,
          emissiveIntensity: isCyber ? 1.45 : 1.0,
        })
      );
      ring.position.set(0, 1.78, 0);
      group.add(ring);
      break;
    }

    case 'stool_bistro': {
      for (const [lx, lz] of [
        [-0.14, -0.14],
        [0.14, -0.14],
        [-0.14, 0.14],
        [0.14, 0.14],
      ]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.66, 10), accentMat);
        leg.position.set(lx, 0.33, lz);
        leg.castShadow = true;
        group.add(leg);
      }

      const footrest = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.012, 8, 20), accentMat);
      footrest.rotation.x = Math.PI / 2;
      footrest.position.set(0, 0.24, 0);
      group.add(footrest);

      const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.19, 0.07, 20), primaryMat);
      cushion.position.set(0, 0.68, 0);
      cushion.castShadow = true;
      group.add(cushion);
      break;
    }

    case 'counter_steel_prep': {
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.62), primaryMat);
      top.position.set(0, 0.88, 0);
      top.castShadow = true;
      top.receiveShadow = true;
      group.add(top);

      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.03, 0.56), primaryMat);
      shelf.position.set(0, 0.24, 0);
      group.add(shelf);

      for (const [lx, lz] of [
        [-0.42, -0.26],
        [0.42, -0.26],
        [-0.42, 0.26],
        [0.42, 0.26],
      ]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.86, 10), primaryMat);
        leg.position.set(lx, 0.43, lz);
        leg.castShadow = true;
        group.add(leg);
      }
      break;
    }

    case 'pantry_cabinet': {
      const carcass = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.46), primaryMat);
      carcass.position.set(0, 0.925, 0);
      carcass.castShadow = true;
      carcass.receiveShadow = true;
      group.add(carcass);

      const lowerDoor = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.68, 0.04), primaryMat);
      lowerDoor.position.set(0, 0.42, 0.24);
      group.add(lowerDoor);

      const upperGlass = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.92, 0.03), glassMat);
      upperGlass.position.set(0, 1.32, 0.23);
      group.add(upperGlass);

      const trimKnobL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), accentMat);
      trimKnobL.position.set(-0.08, 0.92, 0.27);
      group.add(trimKnobL);

      const trimKnobR = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), accentMat);
      trimKnobR.position.set(0.08, 0.92, 0.27);
      group.add(trimKnobR);
      break;
    }

    case 'shelf_floating_herbs': {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.26), primaryMat);
      plank.position.set(0, 0, 0);
      plank.castShadow = true;
      plank.receiveShadow = true;
      group.add(plank);

      for (const bx of [-0.42, 0.42]) {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.2), accentMat);
        bracket.position.set(bx, -0.09, -0.02);
        group.add(bracket);
      }

      // Companion small spice jars
      for (const [jx, col] of [
        [-0.36, '#C85A32'],
        [-0.22, '#D4A646'],
        [0.34, '#3F5234'],
      ] as [number, string][]) {
        const jar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.036, 0.1, 12),
          new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 })
        );
        jar.position.set(jx, 0.075, 0.02);
        group.add(jar);
      }
      break;
    }

    case 'trophy_golden_whisk': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.18), accentMat);
      base.position.set(0, 0.025, 0);
      base.castShadow = true;
      group.add(base);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.14, 12), primaryMat);
      stem.position.set(0, 0.11, 0);
      group.add(stem);

      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), primaryMat);
      crown.scale.set(0.85, 1.3, 0.85);
      crown.position.set(0, 0.23, 0);
      crown.castShadow = true;
      group.add(crown);
      break;
    }

    case 'trophy_book_master': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.18), accentMat);
      base.position.set(0, 0.03, 0);
      base.castShadow = true;
      group.add(base);

      const bookLeft = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.022), primaryMat);
      bookLeft.rotation.y = 0.28;
      bookLeft.position.set(-0.05, 0.14, 0);
      bookLeft.castShadow = true;
      group.add(bookLeft);

      const bookRight = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.022), primaryMat);
      bookRight.rotation.y = -0.28;
      bookRight.position.set(0.05, 0.14, 0);
      bookRight.castShadow = true;
      group.add(bookRight);
      break;
    }

    case 'trophy_professor_laurel': {
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 18), accentMat);
      plinth.position.set(0, 0.025, 0);
      plinth.castShadow = true;
      group.add(plinth);

      const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.016, 10, 24), primaryMat);
      wreath.position.set(0, 0.15, 0);
      wreath.castShadow = true;
      group.add(wreath);

      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), primaryMat);
      star.position.set(0, 0.15, 0);
      group.add(star);
      break;
    }

    case 'trophy_guide_compendium': {
      const brassBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.17), accentMat);
      brassBase.position.set(0, 0.018, 0);
      brassBase.castShadow = true;
      group.add(brassBase);

      const codexCover = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.025, 0.145), primaryMat);
      codexCover.position.set(0, 0.048, 0);
      codexCover.rotation.x = -0.18;
      codexCover.castShadow = true;
      group.add(codexCover);

      const bookmark = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.01, 0.09), accentMat);
      bookmark.position.set(0.055, 0.064, 0.03);
      bookmark.rotation.x = -0.18;
      group.add(bookmark);
      break;
    }

    case 'trophy_game_champion': {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.16), accentMat);
      plinth.position.set(0, 0.025, 0);
      group.add(plinth);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.035, 0.09, 12), primaryMat);
      stem.position.set(0, 0.09, 0);
      group.add(stem);

      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.045, 0.12, 18), primaryMat);
      cup.position.set(0, 0.19, 0);
      cup.castShadow = true;
      group.add(cup);
      break;
    }

    case 'studio_camera_rig': {
      const legOffsets: [number, number][] = [
        [0, -0.26],
        [-0.22, 0.2],
        [0.22, 0.2],
      ];
      legOffsets.forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 1.35, 10), primaryMat);
        leg.position.set(lx * 0.5, 0.65, lz * 0.5);
        leg.lookAt(0, 1.3, 0);
        leg.rotateX(Math.PI / 2);
        group.add(leg);
      });

      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.48, 12), primaryMat);
      column.position.set(0, 0.74, 0);
      group.add(column);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.035, 0.035), accentMat);
      arm.position.set(0.2, 1.48, 0);
      group.add(arm);

      const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.1), darkMat);
      camBody.position.set(0.45, 1.44, 0);
      camBody.castShadow = true;
      group.add(camBody);

      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.1, 16), steelMat);
      lens.position.set(0.45, 1.34, 0);
      group.add(lens);
      break;
    }

    case 'commercial_display_case': {
      const counterBase = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.78, 0.62), new THREE.MeshStandardMaterial({ color: '#332E29', roughness: 0.5 }));
      counterBase.position.set(0, 0.39, 0);
      counterBase.castShadow = true;
      group.add(counterBase);

      const brassTrim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.04, 0.66), primaryMat);
      brassTrim.position.set(0, 0.8, 0);
      group.add(brassTrim);

      const vitrine = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.52, 0.56), glassMat);
      vitrine.position.set(0, 1.08, 0);
      group.add(vitrine);

      // Decorative pastry domes inside
      for (const px of [-0.26, 0, 0.26]) {
        const pastry = new THREE.Mesh(
          new THREE.CylinderGeometry(0.075, 0.085, 0.06, 14),
          new THREE.MeshStandardMaterial({ color: '#D4A646', roughness: 0.45 })
        );
        pastry.position.set(px, 0.86, 0);
        group.add(pastry);
      }
      break;
    }

    default: {
      const fallbackPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.18, 16), primaryMat);
      fallbackPedestal.position.set(0, 0.09, 0);
      fallbackPedestal.castShadow = true;
      group.add(fallbackPedestal);
      const fallbackAccent = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.14), accentMat);
      fallbackAccent.position.set(0, 0.22, 0);
      group.add(fallbackAccent);
      break;
    }
  }

  return group;
}

export function disposeThreeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        if (std.roughnessMap) std.roughnessMap.dispose();
        if (std.normalMap) std.normalMap.dispose();
        mat.dispose();
      });
    }
  });
}
