import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {
  createWoodFloorTexture,
  createWallpaperTexture,
  createFabricWeaveBumpTexture,
  createRugTexture,
  createMattressQuiltTexture,
} from './textures.js';
import { UPHOLSTERY_PRESETS, FLOOR_PRESETS } from './data.js';

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function easeOutBack(t) {
  const c1 = 1.35;
  const c3 = c1 + 1;
  const x = clamp01(t);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

/** Creates a rounded rectangular box via ExtrudeGeometry for soft upholstery & cushions. */
function createRoundedBox(width, height, depth, radius = 0.06, bevel = 0.03) {
  const w = Math.max(0.02, width - bevel * 2);
  const h = Math.max(0.02, depth - bevel * 2);
  const r = Math.min(radius, w * 0.45, h * 0.45);
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const extrudeDepth = Math.max(0.01, height - bevel * 2);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  });
  geom.rotateX(-Math.PI / 2);
  geom.center();
  return geom;
}

/** Creates a pleated curtain panel with realistic vertical wave folds. */
function createPleatedCurtainGeometry(width, height, folds = 7) {
  const geom = new THREE.PlaneGeometry(width, height, 42, 18);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const normX = (px / width) + 0.5;
    const normY = 0.5 - (py / height); // 0 at top, 1 at bottom
    const wave = Math.sin(normX * Math.PI * 2 * folds) * (0.045 + normY * 0.02);
    pos.setZ(i, wave);
  }
  geom.computeVertexNormals();
  return geom;
}

const CAMERA_KEYFRAMES = [
  { p: 0.00, pos: [5.35, 3.65, 6.25], target: [-0.15, 0.95, -0.35], bg: '#F4EDE2' },
  { p: 0.16, pos: [2.85, 2.35, 4.95], target: [-0.35, 0.65, -0.95], bg: '#EFE6D9' },
  { p: 0.30, pos: [1.35, 1.95, 4.10], target: [-0.85, 0.80, -1.25], bg: '#ECE2D3' },
  { p: 0.45, pos: [-0.35, 1.55, 3.25], target: [-1.55, 0.65, -1.00], bg: '#EADFD0' },
  { p: 0.63, pos: [0.55, 1.85, 2.30], target: [-3.05, 1.45, -0.15], bg: '#E7DAC8' },
  { p: 0.80, pos: [3.65, 2.15, 3.45], target: [1.85, 0.72, -0.55], bg: '#EDE3D6' },
  { p: 0.94, pos: [5.15, 3.95, 6.05], target: [0.00, 0.85, -0.25], bg: '#F4EDE2' },
  { p: 1.00, pos: [5.15, 3.95, 6.05], target: [0.00, 0.85, -0.25], bg: '#F4EDE2' },
];

export class AlboeSceneController {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.scrollProgress = 0;
    this.targetProgress = 0;
    this.manualReveal = null; // null = follow scroll; number 0..1 = Before/After slider
    this.blindsTiltManual = null; // null = follow scroll; number 0..1 = manual tilt
    this.lightingMood = 'daylight';
    this.upholsteryPreset = UPHOLSTERY_PRESETS[0];
    this.floorPreset = FLOOR_PRESETS[0];

    // Pointer orbit / parallax state
    this.isDragging = false;
    this.lastPointer = { x: 0, y: 0 };
    this.orbitYaw = 0;
    this.orbitPitch = 0;
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
    this.pointerNDC = { x: 0, y: 0 };

    this.disposed = false;
    this.clock = new THREE.Clock();

    this._initRenderer();
    this._initLights();
    this._buildRoomShell();
    this._buildFlooringLayer();
    this._buildWallpaperLayer();
    this._buildLivingSanctuary();
    this._buildWindowTreatments();
    this._buildBedroomSuite();
    this._bindEvents();

    this.applyUpholsteryPreset(this.upholsteryPreset.id);
    this.applyFloorPreset(this.floorPreset.id);
    this.setLightingMood('daylight');
    this.resize();
    this._animate();
  }

  _initRenderer() {
    this.scene = new THREE.Scene();
    this.bgColor = new THREE.Color('#F4EDE2');
    this.scene.background = this.bgColor;
    this.scene.fog = new THREE.Fog('#F4EDE2', 13, 28);

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
    this.camera.position.set(5.35, 3.65, 6.25);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.bumpTexture = createFabricWeaveBumpTexture();
  }

  _initLights() {
    this.hemiLight = new THREE.HemisphereLight('#FFF8EE', '#B89B86', 0.85);
    this.scene.add(this.hemiLight);

    // Sunbeam streaming through left window wall
    this.sunLight = new THREE.DirectionalLight('#FFF1DC', 2.25);
    this.sunLight.position.set(-7.5, 5.2, 2.4);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 22;
    this.sunLight.shadow.camera.left = -5.5;
    this.sunLight.shadow.camera.right = 5.5;
    this.sunLight.shadow.camera.top = 5.0;
    this.sunLight.shadow.camera.bottom = -4.0;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    // Subtle cool sky fill from open side
    this.fillLight = new THREE.DirectionalLight('#EAEFF7', 0.55);
    this.fillLight.position.set(6.0, 4.5, 6.0);
    this.scene.add(this.fillLight);

    // Warm practical lamps (living floor lamp + bedroom bedside lamp)
    this.livingLampLight = new THREE.PointLight('#FFB978', 0, 5.5, 1.8);
    this.livingLampLight.position.set(-0.28, 1.55, -1.95);
    this.scene.add(this.livingLampLight);

    this.bedLampLight = new THREE.PointLight('#FFC388', 0, 5.0, 1.8);
    this.bedLampLight.position.set(0.75, 1.15, -2.05);
    this.scene.add(this.bedLampLight);
  }

  _buildRoomShell() {
    this.shellGroup = new THREE.Group();
    this.root.add(this.shellGroup);

    const concreteMat = new THREE.MeshStandardMaterial({
      color: '#DFD6CA',
      roughness: 0.92,
      metalness: 0.02,
    });
    const wallPlasterMat = new THREE.MeshStandardMaterial({
      color: '#EDE6DC',
      roughness: 0.9,
      metalness: 0.0,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: '#3D1816',
      roughness: 0.55,
      metalness: 0.1,
    });

    // Subfloor slab (always visible as "Before" concrete base)
    const slab = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 5.4), concreteMat);
    slab.position.set(0, -0.12, 0);
    slab.receiveShadow = true;
    this.shellGroup.add(slab);

    // Back wall (Z = -2.62)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.15, 0.16), wallPlasterMat);
    backWall.position.set(0, 1.575, -2.62);
    backWall.receiveShadow = true;
    backWall.castShadow = true;
    this.shellGroup.add(backWall);

    // Left Window Wall built around a large window opening (Z: -1.65 to +1.65, Y: 0.35 to 2.85)
    const leftWallBottom = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.35, 5.4), wallPlasterMat);
    leftWallBottom.position.set(-3.52, 0.175, 0);
    leftWallBottom.receiveShadow = true;
    this.shellGroup.add(leftWallBottom);

    const leftWallTop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.3, 5.4), wallPlasterMat);
    leftWallTop.position.set(-3.52, 3.0, 0);
    leftWallTop.castShadow = true;
    this.shellGroup.add(leftWallTop);

    const leftWallRear = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 1.05), wallPlasterMat);
    leftWallRear.position.set(-3.52, 1.6, -2.175);
    leftWallRear.castShadow = true;
    leftWallRear.receiveShadow = true;
    this.shellGroup.add(leftWallRear);

    const leftWallFront = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 1.05), wallPlasterMat);
    leftWallFront.position.set(-3.52, 1.6, 2.175);
    leftWallFront.castShadow = true;
    leftWallFront.receiveShadow = true;
    this.shellGroup.add(leftWallFront);

    // Window mullions & glass
    const mullionV1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.5, 0.06), trimMat);
    mullionV1.position.set(-3.52, 1.6, 0);
    mullionV1.castShadow = true;
    this.shellGroup.add(mullionV1);

    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 3.4), trimMat);
    sill.position.set(-3.5, 0.37, 0);
    this.shellGroup.add(sill);

    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(3.3, 2.5),
      new THREE.MeshPhysicalMaterial({
        color: '#FFFDF9',
        transparent: true,
        opacity: 0.16,
        roughness: 0.08,
        metalness: 0.1,
      })
    );
    glass.rotation.y = Math.PI / 2;
    glass.position.set(-3.52, 1.6, 0);
    this.shellGroup.add(glass);

    // Central architectural walnut divider between Living & Bedroom zones
    const dividerMat = new THREE.MeshStandardMaterial({
      color: '#4B2E24',
      roughness: 0.62,
      metalness: 0.05,
    });
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.35, 2.85), dividerMat);
    divider.position.set(0.28, 1.175, -1.12);
    divider.castShadow = true;
    divider.receiveShadow = true;
    this.shellGroup.add(divider);

    // Fluted vertical slats on the divider
    for (let i = 0; i < 11; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.25, 0.04), trimMat);
      slat.position.set(0.28, 1.15, -2.35 + i * 0.24);
      slat.castShadow = true;
      this.shellGroup.add(slat);
    }

    // Architectural blueprint wireframe overlay (fades out after Hero)
    const gridHelper = new THREE.GridHelper(7.2, 18, '#B8332A', '#B5A194');
    gridHelper.position.y = 0.008;
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.45;
    this.blueprintGrid = gridHelper;
    this.shellGroup.add(gridHelper);
  }

  _buildFlooringLayer() {
    this.floorGroup = new THREE.Group();
    this.root.add(this.floorGroup);

    this.floorTexture = createWoodFloorTexture(this.floorPreset.base, this.floorPreset.grain);
    this.floorMaterial = new THREE.MeshStandardMaterial({
      map: this.floorTexture,
      roughness: 0.56,
      metalness: 0.04,
      transparent: true,
      opacity: 0,
    });

    this.floorPlanks = [];
    const plankCount = 12;
    const plankW = 7.0 / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(plankW - 0.015, 0.04, 5.2),
        this.floorMaterial
      );
      const targetX = -3.45 + plankW * 0.5 + i * plankW;
      mesh.position.set(targetX, 0.02, 0.02);
      mesh.userData.baseY = 0.02;
      mesh.userData.order = i / plankCount;
      mesh.receiveShadow = true;
      this.floorGroup.add(mesh);
      this.floorPlanks.push(mesh);
    }

    // Woven area rug beneath Living Sanctuary (BoxGeometry gives crisp normalized 0..1 UVs for border)
    const rugTex = createRugTexture();
    this.livingRug = new THREE.Mesh(
      new THREE.BoxGeometry(3.55, 0.024, 2.85),
      new THREE.MeshStandardMaterial({
        map: rugTex,
        bumpMap: this.bumpTexture,
        bumpScale: 0.008,
        roughness: 0.94,
        transparent: true,
        opacity: 0,
      })
    );
    this.livingRug.position.set(-1.62, 0.044, 0.05);
    this.livingRug.receiveShadow = true;
    this.floorGroup.add(this.livingRug);

    // Warm jute rug in Bedroom
    this.bedroomRug = new THREE.Mesh(
      createRoundedBox(2.45, 0.024, 2.35, 0.05, 0.01),
      new THREE.MeshStandardMaterial({
        color: '#D5C3AD',
        bumpMap: this.bumpTexture,
        bumpScale: 0.01,
        roughness: 0.96,
        transparent: true,
        opacity: 0,
      })
    );
    this.bedroomRug.position.set(1.95, 0.042, 0.1);
    this.bedroomRug.receiveShadow = true;
    this.floorGroup.add(this.bedroomRug);
  }

  _buildWallpaperLayer() {
    this.wallpaperGroup = new THREE.Group();
    this.root.add(this.wallpaperGroup);

    this.wallpaperTexture = createWallpaperTexture(this.upholsteryPreset.wallpaperTint);
    this.wallpaperMaterial = new THREE.MeshStandardMaterial({
      map: this.wallpaperTexture,
      roughness: 0.85,
      metalness: 0.02,
      transparent: true,
      opacity: 0,
    });

    // Living back wall feature wallpaper
    this.livingWallpaper = new THREE.Mesh(
      new THREE.BoxGeometry(3.55, 2.72, 0.03),
      this.wallpaperMaterial
    );
    this.livingWallpaper.position.set(-1.62, 1.56, -2.52);
    this.livingWallpaper.receiveShadow = true;
    this.wallpaperGroup.add(this.livingWallpaper);

    // Bedroom headboard feature wallpaper
    this.bedroomWallpaper = new THREE.Mesh(
      new THREE.BoxGeometry(3.15, 2.72, 0.03),
      this.wallpaperMaterial
    );
    this.bedroomWallpaper.position.set(1.95, 1.56, -2.52);
    this.bedroomWallpaper.receiveShadow = true;
    this.wallpaperGroup.add(this.bedroomWallpaper);

    // Brass dado trim & framed artwork on living wall
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#C7A26B',
      roughness: 0.32,
      metalness: 0.8,
      transparent: true,
      opacity: 0,
    });
    this.wallBrassMat = brassMat;

    const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.32, 0.04), brassMat);
    frameOuter.position.set(-1.62, 1.82, -2.49);
    frameOuter.castShadow = true;
    this.wallpaperGroup.add(frameOuter);

    const artCanvas = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 1.2, 0.045),
      new THREE.MeshStandardMaterial({
        color: '#F5EFE6',
        roughness: 0.8,
        transparent: true,
        opacity: 0,
      })
    );
    artCanvas.position.set(-1.62, 1.82, -2.485);
    this.artCanvasMat = artCanvas.material;
    this.wallpaperGroup.add(artCanvas);

    // Abstract crimson arch inside frame
    const artAccent = new THREE.Mesh(
      new THREE.CircleGeometry(0.24, 32),
      new THREE.MeshStandardMaterial({
        color: '#C82820',
        roughness: 0.7,
        transparent: true,
        opacity: 0,
      })
    );
    artAccent.position.set(-1.62, 1.82, -2.46);
    this.artAccentMat = artAccent.material;
    this.wallpaperGroup.add(artAccent);
  }

  _buildLivingSanctuary() {
    this.sofaGroup = new THREE.Group();
    this.root.add(this.sofaGroup);

    const woodMat = new THREE.MeshStandardMaterial({
      color: '#4B2E22',
      roughness: 0.52,
      metalness: 0.06,
      transparent: true,
      opacity: 0,
    });
    this.sofaWoodMat = woodMat;

    this.upholsteryMat = new THREE.MeshStandardMaterial({
      color: this.upholsteryPreset.sofaHex,
      bumpMap: this.bumpTexture,
      bumpScale: 0.012,
      roughness: this.upholsteryPreset.sofaRoughness,
      metalness: 0.02,
      transparent: true,
      opacity: 0,
    });

    // Plinth & legs
    this.sofaBase = new THREE.Group();
    const plinth = new THREE.Mesh(createRoundedBox(2.45, 0.1, 1.02, 0.04, 0.015), woodMat);
    plinth.position.set(-1.62, 0.21, -1.18);
    plinth.castShadow = true;
    this.sofaBase.add(plinth);

    const legPositions = [
      [-2.74, -1.6],
      [-0.5, -1.6],
      [-2.74, -0.76],
      [-0.5, -0.76],
      [-2.74, 0.2],
      [-1.98, 0.2],
    ];
    for (const [lx, lz] of legPositions) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.02, 0.16, 12), woodMat);
      leg.position.set(lx, 0.08, lz);
      leg.castShadow = true;
      this.sofaBase.add(leg);
    }
    const chaisePlinth = new THREE.Mesh(createRoundedBox(0.88, 0.1, 0.92, 0.04, 0.015), woodMat);
    chaisePlinth.position.set(-2.38, 0.21, -0.24);
    chaisePlinth.castShadow = true;
    this.sofaBase.add(chaisePlinth);
    this.sofaGroup.add(this.sofaBase);

    // Main Upholstered Seats & Backrest
    this.sofaCushionParts = new THREE.Group();

    const seatLeft = new THREE.Mesh(createRoundedBox(0.86, 0.24, 1.88, 0.09, 0.035), this.upholsteryMat);
    seatLeft.position.set(-2.38, 0.38, -0.72);
    seatLeft.castShadow = true;
    seatLeft.receiveShadow = true;
    this.sofaCushionParts.add(seatLeft);

    const seatCenter = new THREE.Mesh(createRoundedBox(0.78, 0.24, 0.94, 0.09, 0.035), this.upholsteryMat);
    seatCenter.position.set(-1.55, 0.38, -1.16);
    seatCenter.castShadow = true;
    seatCenter.receiveShadow = true;
    this.sofaCushionParts.add(seatCenter);

    const seatRight = new THREE.Mesh(createRoundedBox(0.78, 0.24, 0.94, 0.09, 0.035), this.upholsteryMat);
    seatRight.position.set(-0.76, 0.38, -1.16);
    seatRight.castShadow = true;
    seatRight.receiveShadow = true;
    this.sofaCushionParts.add(seatRight);

    // Backrests
    const backPositions = [-2.36, -1.55, -0.76];
    for (const bx of backPositions) {
      const back = new THREE.Mesh(createRoundedBox(0.76, 0.52, 0.22, 0.08, 0.03), this.upholsteryMat);
      back.position.set(bx, 0.66, -1.54);
      back.rotation.x = -0.1;
      back.castShadow = true;
      back.receiveShadow = true;
      this.sofaCushionParts.add(back);
    }

    // Armrests
    const armL = new THREE.Mesh(createRoundedBox(0.18, 0.42, 0.96, 0.07, 0.025), this.upholsteryMat);
    armL.position.set(-2.83, 0.48, -1.16);
    armL.castShadow = true;
    this.sofaCushionParts.add(armL);

    const armR = new THREE.Mesh(createRoundedBox(0.18, 0.42, 0.96, 0.07, 0.025), this.upholsteryMat);
    armR.position.set(-0.35, 0.48, -1.16);
    armR.castShadow = true;
    this.sofaCushionParts.add(armR);

    this.sofaGroup.add(this.sofaCushionParts);

    // Coffee Table + Floor Lamp
    this.coffeeTable = new THREE.Group();
    const tableTop = new THREE.Mesh(createRoundedBox(1.18, 0.05, 0.64, 0.05, 0.01), woodMat);
    tableTop.position.set(-1.35, 0.36, 0.36);
    tableTop.castShadow = true;
    tableTop.receiveShadow = true;
    this.coffeeTable.add(tableTop);

    const tableBaseL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.33, 0.42), woodMat);
    tableBaseL.position.set(-1.72, 0.17, 0.36);
    tableBaseL.castShadow = true;
    this.coffeeTable.add(tableBaseL);

    const tableBaseR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.33, 0.42), woodMat);
    tableBaseR.position.set(-0.98, 0.17, 0.36);
    tableBaseR.castShadow = true;
    this.coffeeTable.add(tableBaseR);

    const book = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.035, 0.22),
      new THREE.MeshStandardMaterial({ color: '#B82922', roughness: 0.7, transparent: true, opacity: 0 })
    );
    book.position.set(-1.25, 0.405, 0.34);
    book.rotation.y = 0.18;
    book.castShadow = true;
    this.tableBookMat = book.material;
    this.coffeeTable.add(book);
    this.sofaGroup.add(this.coffeeTable);

    // Brass standing lamp next to sofa
    this.floorLamp = new THREE.Group();
    this.lampBrassMat = new THREE.MeshStandardMaterial({
      color: '#C7A26B',
      roughness: 0.32,
      metalness: 0.8,
      transparent: true,
      opacity: 0,
    });
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 1.62, 12), this.lampBrassMat);
    lampStem.position.set(-0.18, 0.81, -2.02);
    lampStem.castShadow = true;
    this.floorLamp.add(lampStem);

    const lampShade = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.22, 24, 1, true),
      new THREE.MeshStandardMaterial({
        color: '#F5EAD9',
        emissive: '#FFBE78',
        emissiveIntensity: 0.18,
        side: THREE.DoubleSide,
        roughness: 0.65,
        transparent: true,
        opacity: 0,
      })
    );
    lampShade.position.set(-0.24, 1.6, -1.96);
    this.lampShadeMat = lampShade.material;
    this.floorLamp.add(lampShade);
    this.sofaGroup.add(this.floorLamp);

    // Accent Throw Cushions (Layer 05)
    this.cushionsGroup = new THREE.Group();
    this.root.add(this.cushionsGroup);
    this.throwCushions = [];
    this.throwCushionMats = [];

    const cushionConfigs = [
      { pos: [-2.58, 0.61, -1.32], rot: [-0.22, 0.25, 0.08], scale: [1, 1, 1], colorIdx: 0 },
      { pos: [-2.26, 0.59, -1.28], rot: [-0.28, -0.12, -0.06], scale: [0.88, 0.88, 0.88], colorIdx: 1 },
      { pos: [-1.55, 0.59, -1.32], rot: [-0.26, 0.05, 0.04], scale: [0.92, 0.92, 0.92], colorIdx: 2 },
      { pos: [-0.66, 0.61, -1.32], rot: [-0.22, -0.28, -0.08], scale: [1, 1, 1], colorIdx: 0 },
      { pos: [-2.42, 0.56, -0.14], rot: [-0.35, 0.38, 0.1], scale: [0.86, 0.86, 0.86], colorIdx: 1 },
    ];

    const pillowGeom = createRoundedBox(0.36, 0.34, 0.13, 0.09, 0.045);
    for (let i = 0; i < cushionConfigs.length; i++) {
      const cfg = cushionConfigs[i];
      const mat = new THREE.MeshStandardMaterial({
        color: this.upholsteryPreset.cushionColors[cfg.colorIdx],
        bumpMap: this.bumpTexture,
        bumpScale: 0.015,
        roughness: 0.88,
        transparent: true,
        opacity: 0,
      });
      const mesh = new THREE.Mesh(pillowGeom, mat);
      mesh.position.set(...cfg.pos);
      mesh.rotation.set(...cfg.rot);
      mesh.scale.set(...cfg.scale);
      mesh.castShadow = true;
      mesh.userData.targetY = cfg.pos[1];
      mesh.userData.order = i * 0.14;
      this.cushionsGroup.add(mesh);
      this.throwCushions.push(mesh);
      this.throwCushionMats.push(mat);
    }
  }

  _buildWindowTreatments() {
    this.windowGroup = new THREE.Group();
    this.root.add(this.windowGroup);

    // Brass Curtain Rod
    this.curtainRodMat = new THREE.MeshStandardMaterial({
      color: '#C7A26B',
      roughness: 0.3,
      metalness: 0.82,
      transparent: true,
      opacity: 0,
    });
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 3.85, 16), this.curtainRodMat);
    rod.rotation.x = Math.PI / 2;
    rod.position.set(-3.24, 2.84, 0);
    rod.castShadow = true;
    this.windowGroup.add(rod);

    // Pleated Floor-to-Ceiling Curtains
    this.curtainMat = new THREE.MeshStandardMaterial({
      color: this.upholsteryPreset.curtainHex,
      bumpMap: this.bumpTexture,
      bumpScale: 0.008,
      roughness: 0.92,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    });

    const curtainGeom = createPleatedCurtainGeometry(0.92, 2.74, 6);
    this.curtainRear = new THREE.Mesh(curtainGeom, this.curtainMat);
    this.curtainRear.rotation.y = Math.PI / 2;
    this.curtainRear.position.set(-3.24, 1.44, -1.42);
    this.curtainRear.castShadow = true;
    this.curtainRear.receiveShadow = true;
    this.windowGroup.add(this.curtainRear);

    this.curtainFront = new THREE.Mesh(curtainGeom, this.curtainMat);
    this.curtainFront.rotation.y = Math.PI / 2;
    this.curtainFront.position.set(-3.24, 1.44, 1.42);
    this.curtainFront.castShadow = true;
    this.curtainFront.receiveShadow = true;
    this.windowGroup.add(this.curtainFront);

    // Precision Horizontal Timber Blinds inside window recess
    this.blindsMat = new THREE.MeshStandardMaterial({
      color: '#9F744E',
      roughness: 0.54,
      metalness: 0.04,
      transparent: true,
      opacity: 0,
    });

    this.blindSlats = [];
    const slatCount = 18;
    const slatGeom = new THREE.BoxGeometry(0.075, 0.012, 3.24);
    for (let i = 0; i < slatCount; i++) {
      const slat = new THREE.Mesh(slatGeom, this.blindsMat);
      const yPos = 2.74 - i * 0.132;
      slat.position.set(-3.4, yPos, 0);
      slat.castShadow = true;
      slat.userData.targetY = yPos;
      slat.userData.order = i / slatCount;
      this.windowGroup.add(slat);
      this.blindSlats.push(slat);
    }
  }

  _buildBedroomSuite() {
    this.bedroomGroup = new THREE.Group();
    this.root.add(this.bedroomGroup);

    const oakMat = new THREE.MeshStandardMaterial({
      color: '#8E623F',
      roughness: 0.56,
      metalness: 0.04,
      transparent: true,
      opacity: 0,
    });
    this.bedWoodMat = oakMat;

    // Platform Bed Frame + Headboard + Nightstand + Foot Bench
    this.bedFrameGroup = new THREE.Group();
    const bedDeck = new THREE.Mesh(createRoundedBox(1.88, 0.14, 2.18, 0.04, 0.015), oakMat);
    bedDeck.position.set(1.98, 0.24, -1.25);
    bedDeck.castShadow = true;
    bedDeck.receiveShadow = true;
    this.bedFrameGroup.add(bedDeck);

    const headboard = new THREE.Mesh(createRoundedBox(1.94, 0.96, 0.1, 0.04, 0.015), oakMat);
    headboard.position.set(1.98, 0.64, -2.32);
    headboard.castShadow = true;
    this.bedFrameGroup.add(headboard);

    const bedLegs = [
      [1.12, -2.26],
      [2.84, -2.26],
      [1.12, -0.24],
      [2.84, -0.24],
    ];
    for (const [bx, bz] of bedLegs) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.025, 0.18, 12), oakMat);
      leg.position.set(bx, 0.09, bz);
      leg.castShadow = true;
      this.bedFrameGroup.add(leg);
    }

    // Nightstand + Lamp + Terracotta Vase
    const nightstand = new THREE.Mesh(createRoundedBox(0.46, 0.44, 0.42, 0.03, 0.01), oakMat);
    nightstand.position.set(0.76, 0.24, -2.14);
    nightstand.castShadow = true;
    nightstand.receiveShadow = true;
    this.bedFrameGroup.add(nightstand);

    const vase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.075, 0.2, 16),
      new THREE.MeshStandardMaterial({ color: '#B5533C', roughness: 0.72, transparent: true, opacity: 0 })
    );
    vase.position.set(0.7, 0.56, -2.18);
    vase.castShadow = true;
    this.vaseMat = vase.material;
    this.bedFrameGroup.add(vase);

    // Bench at foot of bed for Bath towels
    const benchTop = new THREE.Mesh(createRoundedBox(1.36, 0.06, 0.44, 0.03, 0.01), oakMat);
    benchTop.position.set(1.98, 0.4, 0.55);
    benchTop.castShadow = true;
    benchTop.receiveShadow = true;
    this.bedFrameGroup.add(benchTop);

    const benchLegL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.36), oakMat);
    benchLegL.position.set(1.42, 0.19, 0.55);
    benchLegL.castShadow = true;
    this.bedFrameGroup.add(benchLegL);

    const benchLegR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.36), oakMat);
    benchLegR.position.set(2.54, 0.19, 0.55);
    benchLegR.castShadow = true;
    this.bedFrameGroup.add(benchLegR);

    this.bedroomGroup.add(this.bedFrameGroup);

    // Multi-Layer Mattress Cutaway Assembly (Pocket Coil -> Support Foam -> Quilted Top)
    const quiltTex = createMattressQuiltTexture();
    this.mattressCoreMat = new THREE.MeshStandardMaterial({
      color: '#D9CFC2',
      roughness: 0.75,
      transparent: true,
      opacity: 0,
    });
    this.mattressFoamMat = new THREE.MeshStandardMaterial({
      color: '#C79B74',
      roughness: 0.85,
      transparent: true,
      opacity: 0,
    });
    this.mattressTopMat = new THREE.MeshStandardMaterial({
      map: quiltTex,
      roughness: 0.88,
      transparent: true,
      opacity: 0,
    });

    this.mattressCore = new THREE.Mesh(createRoundedBox(1.72, 0.12, 2.02, 0.05, 0.015), this.mattressCoreMat);
    this.mattressCore.position.set(1.98, 0.37, -1.25);
    this.mattressCore.castShadow = true;
    this.bedroomGroup.add(this.mattressCore);

    this.mattressFoam = new THREE.Mesh(createRoundedBox(1.71, 0.07, 2.01, 0.05, 0.015), this.mattressFoamMat);
    this.mattressFoam.position.set(1.98, 0.465, -1.25);
    this.mattressFoam.castShadow = true;
    this.bedroomGroup.add(this.mattressFoam);

    this.mattressTop = new THREE.Mesh(createRoundedBox(1.73, 0.08, 2.03, 0.06, 0.02), this.mattressTopMat);
    this.mattressTop.position.set(1.98, 0.54, -1.25);
    this.mattressTop.castShadow = true;
    this.mattressTop.receiveShadow = true;
    this.bedroomGroup.add(this.mattressTop);

    // Bed & Bath Layer: Duvet, Waffle Throw, Sleeping Pillows, Folded Bath Towels
    this.duvetMat = new THREE.MeshStandardMaterial({
      color: '#F7F3EC',
      bumpMap: this.bumpTexture,
      bumpScale: 0.01,
      roughness: 0.9,
      transparent: true,
      opacity: 0,
    });
    this.throwMat = new THREE.MeshStandardMaterial({
      color: '#B5533C',
      bumpMap: this.bumpTexture,
      bumpScale: 0.016,
      roughness: 0.92,
      transparent: true,
      opacity: 0,
    });
    this.towelMatA = new THREE.MeshStandardMaterial({
      color: '#F3EEE6',
      bumpMap: this.bumpTexture,
      bumpScale: 0.018,
      roughness: 0.95,
      transparent: true,
      opacity: 0,
    });
    this.towelMatB = new THREE.MeshStandardMaterial({
      color: '#7A6356',
      bumpMap: this.bumpTexture,
      bumpScale: 0.018,
      roughness: 0.95,
      transparent: true,
      opacity: 0,
    });

    this.bedBathGroup = new THREE.Group();

    const duvet = new THREE.Mesh(createRoundedBox(1.78, 0.14, 1.56, 0.08, 0.03), this.duvetMat);
    duvet.position.set(1.98, 0.58, -1.0);
    duvet.castShadow = true;
    duvet.receiveShadow = true;
    this.bedBathGroup.add(duvet);

    const waffleThrow = new THREE.Mesh(createRoundedBox(1.82, 0.06, 0.62, 0.05, 0.02), this.throwMat);
    waffleThrow.position.set(1.98, 0.65, -0.58);
    waffleThrow.castShadow = true;
    this.bedBathGroup.add(waffleThrow);

    const pillowGeom = createRoundedBox(0.68, 0.16, 0.42, 0.08, 0.03);
    const pillowPositions = [
      [1.58, 0.68, -2.02],
      [2.38, 0.68, -2.02],
      [1.60, 0.66, -1.78],
      [2.36, 0.66, -1.78],
    ];
    pillowPositions.forEach(([px, py, pz], idx) => {
      const p = new THREE.Mesh(pillowGeom, idx < 2 ? this.duvetMat : this.towelMatA);
      p.position.set(px, py, pz);
      p.rotation.x = idx < 2 ? 0.38 : 0.24;
      p.castShadow = true;
      this.bedBathGroup.add(p);
    });

    // Folded Bath Towels on Foot Bench
    const towel1 = new THREE.Mesh(createRoundedBox(0.52, 0.07, 0.34, 0.03, 0.015), this.towelMatB);
    towel1.position.set(1.98, 0.465, 0.55);
    towel1.castShadow = true;
    this.bedBathGroup.add(towel1);

    const towel2 = new THREE.Mesh(createRoundedBox(0.48, 0.07, 0.32, 0.03, 0.015), this.towelMatA);
    towel2.position.set(1.98, 0.535, 0.55);
    towel2.castShadow = true;
    this.bedBathGroup.add(towel2);

    const towel3 = new THREE.Mesh(createRoundedBox(0.36, 0.055, 0.28, 0.025, 0.012), this.throwMat);
    towel3.position.set(1.98, 0.598, 0.55);
    towel3.castShadow = true;
    this.bedBathGroup.add(towel3);

    this.bedroomGroup.add(this.bedBathGroup);
  }

  _bindEvents() {
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);

    this._onPointerDown = (e) => {
      this.isDragging = true;
      this.lastPointer = { x: e.clientX, y: e.clientY };
    };
    this._onPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

      if (this.isDragging) {
        const dx = e.clientX - this.lastPointer.x;
        const dy = e.clientY - this.lastPointer.y;
        this.lastPointer = { x: e.clientX, y: e.clientY };
        this.targetOrbitYaw = Math.max(-0.95, Math.min(0.95, this.targetOrbitYaw - dx * 0.0055));
        if (e.pointerType !== 'touch') {
          this.targetOrbitPitch = Math.max(-0.28, Math.min(0.38, this.targetOrbitPitch + dy * 0.004));
        }
      }
    };
    this._onPointerUp = () => {
      this.isDragging = false;
    };

    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const width = parent.clientWidth || window.innerWidth;
    const height = parent.clientHeight || window.innerHeight;
    const aspect = width / Math.max(1, height);

    this.camera.fov = aspect < 0.85 ? 46 : 38;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  setScrollProgress(p) {
    this.targetProgress = clamp01(p);
  }

  setManualReveal(ratio) {
    this.manualReveal = ratio === null ? null : clamp01(ratio);
  }

  setBlindsTilt(ratio) {
    this.blindsTiltManual = ratio === null ? null : clamp01(ratio);
  }

  resetOrbit() {
    this.targetOrbitYaw = 0;
    this.targetOrbitPitch = 0;
  }

  applyUpholsteryPreset(presetId) {
    const preset = UPHOLSTERY_PRESETS.find((p) => p.id === presetId) || UPHOLSTERY_PRESETS[0];
    this.upholsteryPreset = preset;

    this.upholsteryMat.color.set(preset.sofaHex);
    this.upholsteryMat.roughness = preset.sofaRoughness;
    this.curtainMat.color.set(preset.curtainHex);

    const colorMap = [0, 1, 2, 0, 1];
    this.throwCushionMats.forEach((mat, idx) => {
      mat.color.set(preset.cushionColors[colorMap[idx] % preset.cushionColors.length]);
    });

    const newWallTex = createWallpaperTexture(preset.wallpaperTint);
    if (this.wallpaperTexture) this.wallpaperTexture.dispose();
    this.wallpaperTexture = newWallTex;
    this.wallpaperMaterial.map = newWallTex;
    this.wallpaperMaterial.needsUpdate = true;
  }

  applyFloorPreset(floorId) {
    const preset = FLOOR_PRESETS.find((f) => f.id === floorId) || FLOOR_PRESETS[0];
    this.floorPreset = preset;
    const newFloorTex = createWoodFloorTexture(preset.base, preset.grain);
    if (this.floorTexture) this.floorTexture.dispose();
    this.floorTexture = newFloorTex;
    this.floorMaterial.map = newFloorTex;
    this.floorMaterial.needsUpdate = true;
  }

  setLightingMood(moodId) {
    this.lightingMood = moodId;
  }

  _updateLighting(time, p, stageReveal) {
    const mood = this.lightingMood;
    let sunIntensity = 2.25;
    let sunColor = '#FFF2DF';
    let hemiIntensity = 0.85;
    let lampGlow = 0.25 + stageReveal * 0.45;

    if (mood === 'golden') {
      sunIntensity = 2.95;
      sunColor = '#FFBE78';
      hemiIntensity = 0.65;
      lampGlow = 0.95;
      this.sunLight.position.set(-8.5, 3.2, 2.8);
    } else if (mood === 'evening') {
      sunIntensity = 0.45;
      sunColor = '#8CA4D4';
      hemiIntensity = 0.42;
      lampGlow = 2.1;
      this.sunLight.position.set(-7.5, 5.2, 2.4);
    } else {
      this.sunLight.position.set(-7.5, 5.2, 2.4);
    }

    this.sunLight.intensity = sunIntensity;
    this.sunLight.color.set(sunColor);
    this.hemiLight.intensity = hemiIntensity;

    const lampActive = smoothstep(0.32, 0.5, stageReveal);
    const bedLampActive = smoothstep(0.7, 0.88, stageReveal);
    this.livingLampLight.intensity = lampActive * lampGlow;
    this.bedLampLight.intensity = bedLampActive * lampGlow * 0.9;
    if (this.lampShadeMat) {
      this.lampShadeMat.emissiveIntensity = mood === 'evening' ? 0.85 : 0.22;
    }
  }

  _updateLayers(time, p) {
    // If manual Before/After slider is active, map 0..1 across all 9 layers cleanly
    const layerClock = this.manualReveal !== null ? this.manualReveal * 0.92 : p;

    // Blueprint grid fades away as flooring settles
    if (this.blueprintGrid) {
      const gridAlpha = 1 - smoothstep(0.06, 0.24, layerClock);
      this.blueprintGrid.material.opacity = 0.45 * gridAlpha;
      this.blueprintGrid.visible = gridAlpha > 0.01;
    }

    // 1. Flooring (0.08 -> 0.25)
    const floorBase = smoothstep(0.08, 0.22, layerClock);
    this.floorMaterial.opacity = floorBase;
    this.floorGroup.visible = floorBase > 0.01;
    for (const plank of this.floorPlanks) {
      const local = easeOutCubic(smoothstep(0.08 + plank.userData.order * 0.09, 0.18 + plank.userData.order * 0.09, layerClock));
      plank.position.y = plank.userData.baseY + (1 - local) * 0.42;
    }
    const rugReveal = easeOutCubic(smoothstep(0.18, 0.28, layerClock));
    this.livingRug.material.opacity = rugReveal;
    this.livingRug.scale.set(0.92 + 0.08 * rugReveal, 1, 0.92 + 0.08 * rugReveal);
    const bedRugReveal = easeOutCubic(smoothstep(0.7, 0.82, layerClock));
    this.bedroomRug.material.opacity = bedRugReveal;

    // 2. Wallpapers & Framed Art (0.18 -> 0.33)
    const wallReveal = easeOutCubic(smoothstep(0.18, 0.31, layerClock));
    this.wallpaperGroup.visible = wallReveal > 0.01;
    this.wallpaperMaterial.opacity = wallReveal;
    this.livingWallpaper.scale.y = Math.max(0.01, wallReveal);
    this.livingWallpaper.position.y = 2.92 - (2.72 * Math.max(0.01, wallReveal)) / 2;
    this.bedroomWallpaper.scale.y = Math.max(0.01, wallReveal);
    this.bedroomWallpaper.position.y = 2.92 - (2.72 * Math.max(0.01, wallReveal)) / 2;

    const artReveal = easeOutCubic(smoothstep(0.25, 0.35, layerClock));
    this.wallBrassMat.opacity = artReveal;
    this.artCanvasMat.opacity = artReveal;
    this.artAccentMat.opacity = artReveal;

    // 3 & 4. Sofa & Upholstery + Table & Lamp (0.31 -> 0.49)
    const baseReveal = easeOutCubic(smoothstep(0.31, 0.41, layerClock));
    const sofaCushionsReveal = easeOutBack(smoothstep(0.37, 0.49, layerClock));
    this.sofaGroup.visible = baseReveal > 0.01;
    this.sofaWoodMat.opacity = baseReveal;
    this.sofaBase.position.y = (1 - baseReveal) * 0.45;
    this.coffeeTable.position.y = (1 - baseReveal) * 0.4;
    this.tableBookMat.opacity = baseReveal;
    this.lampBrassMat.opacity = baseReveal;
    this.lampShadeMat.opacity = baseReveal;

    this.upholsteryMat.opacity = clamp01(sofaCushionsReveal);
    this.sofaCushionParts.position.y = (1 - sofaCushionsReveal) * 0.65;

    // 5. Cushions (0.43 -> 0.56)
    const cushionsActive = smoothstep(0.42, 0.56, layerClock);
    this.cushionsGroup.visible = cushionsActive > 0.01;
    for (let i = 0; i < this.throwCushions.length; i++) {
      const c = this.throwCushions[i];
      const start = 0.43 + c.userData.order * 0.45;
      const t = easeOutBack(smoothstep(start, start + 0.09, layerClock));
      this.throwCushionMats[i].opacity = clamp01(t);
      c.position.y = c.userData.targetY + (1 - t) * 0.72;
    }

    // 6. Curtains (0.53 -> 0.67) — rotated Y=90deg so local X controls panel width along world Z
    const curtainReveal = easeOutCubic(smoothstep(0.53, 0.65, layerClock));
    this.windowGroup.visible = curtainReveal > 0.01;
    this.curtainRodMat.opacity = curtainReveal;
    this.curtainMat.opacity = curtainReveal * 0.94;
    const drawZ = 1.52 - curtainReveal * 0.28;
    const breeze = this.reducedMotion ? 0 : Math.sin(time * 1.15) * 0.018;
    this.curtainRear.position.z = -drawZ + breeze;
    this.curtainFront.position.z = drawZ - breeze;
    this.curtainRear.scale.x = 0.45 + 0.55 * curtainReveal;
    this.curtainFront.scale.x = 0.45 + 0.55 * curtainReveal;

    // 7. Blinds (0.59 -> 0.73)
    const blindsReveal = smoothstep(0.59, 0.72, layerClock);
    this.blindsMat.opacity = blindsReveal;
    const tiltRatio =
      this.blindsTiltManual !== null
        ? this.blindsTiltManual
        : smoothstep(0.62, 0.74, layerClock);
    const slatAngle = 0.25 + tiltRatio * 0.95;

    for (const slat of this.blindSlats) {
      const local = easeOutCubic(smoothstep(0.59 + slat.userData.order * 0.08, 0.66 + slat.userData.order * 0.08, layerClock));
      slat.position.y = slat.userData.targetY + (1 - local) * 0.28;
      slat.scale.setScalar(0.85 + 0.15 * local);
      slat.rotation.z = slatAngle;
    }

    // 8. Mattress Cutaway & Assembly (0.71 -> 0.85)
    const bedReveal = easeOutCubic(smoothstep(0.70, 0.79, layerClock));
    this.bedroomGroup.visible = bedReveal > 0.01;
    this.bedWoodMat.opacity = bedReveal;
    this.vaseMat.opacity = bedReveal;
    this.bedFrameGroup.position.y = (1 - bedReveal) * 0.4;

    const mattressAppear = easeOutCubic(smoothstep(0.72, 0.8, layerClock));
    // Exploded vertical spacing peaks around p=0.77, then compresses cleanly onto bed frame by p=0.85
    const explodeLift =
      this.manualReveal !== null
        ? (1 - smoothstep(0.78, 0.88, layerClock)) * 0.42
        : Math.sin(clamp01((layerClock - 0.72) / 0.14) * Math.PI) * 0.45;

    this.mattressCoreMat.opacity = mattressAppear;
    this.mattressFoamMat.opacity = mattressAppear;
    this.mattressTopMat.opacity = mattressAppear;

    this.mattressCore.position.y = 0.37 + (1 - mattressAppear) * 0.5;
    this.mattressFoam.position.y = 0.465 + explodeLift * 0.55 + (1 - mattressAppear) * 0.7;
    this.mattressTop.position.y = 0.54 + explodeLift * 1.1 + (1 - mattressAppear) * 0.9;

    // 9. Bed & Bath Linens & Towels (0.80 -> 0.91)
    const bedBathReveal = easeOutBack(smoothstep(0.80, 0.90, layerClock));
    const bedBathAlpha = clamp01(bedBathReveal);
    this.duvetMat.opacity = bedBathAlpha;
    this.throwMat.opacity = bedBathAlpha;
    this.towelMatA.opacity = bedBathAlpha;
    this.towelMatB.opacity = bedBathAlpha;
    this.bedBathGroup.position.y = (1 - bedBathReveal) * 0.48;

    this._updateLighting(time, p, layerClock);
  }

  _sampleCameraKeyframe(p) {
    let prev = CAMERA_KEYFRAMES[0];
    let next = CAMERA_KEYFRAMES[CAMERA_KEYFRAMES.length - 1];
    for (let i = 0; i < CAMERA_KEYFRAMES.length - 1; i++) {
      if (p >= CAMERA_KEYFRAMES[i].p && p <= CAMERA_KEYFRAMES[i + 1].p) {
        prev = CAMERA_KEYFRAMES[i];
        next = CAMERA_KEYFRAMES[i + 1];
        break;
      }
    }
    const span = Math.max(0.0001, next.p - prev.p);
    const t = smoothstep(0, 1, (p - prev.p) / span);

    const pos = new THREE.Vector3(...prev.pos).lerp(new THREE.Vector3(...next.pos), t);
    const target = new THREE.Vector3(...prev.target).lerp(new THREE.Vector3(...next.target), t);

    const cPrev = new THREE.Color(prev.bg);
    const cNext = new THREE.Color(next.bg);
    const bg = cPrev.lerp(cNext, t);

    return { pos, target, bg };
  }

  _animate() {
    if (this.disposed) return;
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;
    const damp = this.reducedMotion ? 1 : 1 - Math.exp(-6.5 * dt);

    this.scrollProgress += (this.targetProgress - this.scrollProgress) * damp;
    this.orbitYaw += (this.targetOrbitYaw - this.orbitYaw) * damp;
    this.orbitPitch += (this.targetOrbitPitch - this.orbitPitch) * damp;

    const kf = this._sampleCameraKeyframe(this.scrollProgress);

    // Apply subtle background shift (darker warm espresso tone in evening mood)
    const targetBg = kf.bg.clone();
    if (this.lightingMood === 'evening') {
      targetBg.lerp(new THREE.Color('#271715'), 0.78);
    } else if (this.lightingMood === 'golden') {
      targetBg.lerp(new THREE.Color('#E8CEB0'), 0.45);
    }
    this.scene.background.copy(targetBg);
    this.scene.fog.color.copy(targetBg);

    // Apply interactive drag orbit & subtle pointer parallax around lookAt target
    const offset = kf.pos.clone().sub(kf.target);
    const aspectScale = this.camera.aspect < 0.85 ? 1.26 : 1.0;
    offset.multiplyScalar(aspectScale);

    const parallaxYaw = this.reducedMotion ? 0 : this.pointerNDC.x * 0.045;
    const parallaxPitch = this.reducedMotion ? 0 : this.pointerNDC.y * 0.025;
    const totalYaw = this.orbitYaw + parallaxYaw;
    const totalPitch = this.orbitPitch + parallaxPitch;

    const cosY = Math.cos(totalYaw);
    const sinY = Math.sin(totalYaw);
    const rx = offset.x * cosY - offset.z * sinY;
    const rz = offset.x * sinY + offset.z * cosY;
    offset.x = rx;
    offset.z = rz;
    offset.y = Math.max(0.95, offset.y + totalPitch * 2.2);

    this.camera.position.copy(kf.target).add(offset);
    this.camera.lookAt(kf.target);

    this._updateLayers(elapsed, this.scrollProgress);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('resize', this._onResize);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    this.renderer.dispose();
  }
}
