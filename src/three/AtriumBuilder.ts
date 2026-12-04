import * as THREE from 'three';
import { STORES } from '../data/catalog';
import { StoreId } from '../types/mall';
import {
  createBacklitWindowTexture,
  createBrushedBrassTexture,
  createContactShadowTexture,
  createGoldenDomeTexture,
  createObsidianMarbleTexture,
  createSignageTexture,
} from './sceneUtils';

export interface PavilionTarget {
  storeId: StoreId;
  group: THREE.Group;
  frameMaterial: THREE.MeshStandardMaterial;
  hitMesh: THREE.Mesh;
  flyToPosition: THREE.Vector3;
  flyToLookAt: THREE.Vector3;
}

export interface AtriumBuildResult {
  pavilions: PavilionTarget[];
  hitMeshes: THREE.Mesh[];
  heroCrest: THREE.Group;
  updateEscalators: (elapsedSeconds: number) => void;
}

const _stepDummy = new THREE.Object3D();

export function buildAtriumWorld(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): AtriumBuildResult {
  const { map: marbleMap, roughnessMap: marbleRough } =
    createObsidianMarbleTexture(renderer);
  const brassTex = createBrushedBrassTexture(renderer);
  const domeTex = createGoldenDomeTexture(renderer);
  const contactTex = createContactShadowTexture();

  // Shared Architectural Materials (Warm Golden Mall Palette)
  const obsidianFloorMat = new THREE.MeshStandardMaterial({
    map: marbleMap,
    roughnessMap: marbleRough,
    color: 0x2a231b,
    roughness: 0.16,
    metalness: 0.24,
  });

  const obsidianWallMat = new THREE.MeshStandardMaterial({
    color: 0x161412,
    roughness: 0.52,
    metalness: 0.14,
  });

  const basaltPlinthMat = new THREE.MeshStandardMaterial({
    color: 0x201c18,
    roughness: 0.62,
    metalness: 0.1,
  });

  const chalkStoneMat = new THREE.MeshStandardMaterial({
    color: 0xf1eadc,
    roughness: 0.64,
    metalness: 0.05,
  });

  const champagneBrassMat = new THREE.MeshStandardMaterial({
    map: brassTex,
    color: 0xe8c07b,
    roughness: 0.2,
    metalness: 0.92,
  });

  const stepMetalMat = new THREE.MeshStandardMaterial({
    color: 0x3b352d,
    roughness: 0.35,
    metalness: 0.78,
  });

  const glassBalustradeMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff0d4,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.28,
    depthWrite: false,
  });

  const warmAmberGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffd792,
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });

  // 1. Reflective Warm-Veined Marble Promenade Floor (y = 0)
  const floorGeo = new THREE.PlaneGeometry(46, 58);
  const floor = new THREE.Mesh(floorGeo, obsidianFloorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -10);
  floor.receiveShadow = !isSoftwareGl;
  scene.add(floor);

  // Golden Brass Inlaid Promenade Stripes (polygonOffset avoids Z-fighting)
  const inlayMat = champagneBrassMat.clone();
  inlayMat.polygonOffset = true;
  inlayMat.polygonOffsetFactor = -1;
  inlayMat.polygonOffsetUnits = -1;

  [-3.1, 3.1].forEach((x) => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 34), inlayMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(x, 0.01, -3);
    scene.add(strip);
  });

  // Warm Ivory Marble Center Promenade Carpet
  const runnerMat = chalkStoneMat.clone();
  runnerMat.polygonOffset = true;
  runnerMat.polygonOffsetFactor = -2;
  runnerMat.polygonOffsetUnits = -2;
  const centerRunner = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 22),
    runnerMat
  );
  centerRunner.rotation.x = -Math.PI / 2;
  centerRunner.position.set(0, 0.015, -0.5);
  centerRunner.receiveShadow = !isSoftwareGl;
  scene.add(centerRunner);

  // 2. Side Arcade Walls & Back Gallery Wall
  [-15, 15].forEach((x) => {
    const sideWall = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 12, 54),
      obsidianWallMat
    );
    sideWall.position.set(x, 6, -10);
    scene.add(sideWall);
  });

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(32, 16, 1.5),
    obsidianWallMat
  );
  backWall.position.set(0, 8, -32);
  scene.add(backWall);

  // 3. GOLDEN ARCHED SKYLIGHT DOME & CENTRAL ROTUNDA
  const barrelVaultGeo = new THREE.CylinderGeometry(
    15.4,
    15.4,
    46,
    32,
    1,
    true,
    -Math.PI * 0.44,
    Math.PI * 0.88
  );
  const domeCanvasMat = new THREE.MeshBasicMaterial({
    map: domeTex,
    side: THREE.BackSide,
  });
  const barrelVault = new THREE.Mesh(barrelVaultGeo, domeCanvasMat);
  barrelVault.rotation.x = Math.PI / 2;
  barrelVault.rotation.z = Math.PI / 2;
  barrelVault.position.set(0, 10.2, -9);
  scene.add(barrelVault);

  // Instanced Brushed Gold Skylight Arch Ribs + Warm Cove Strips
  const archCount = 9;
  const archRibGeo = new THREE.TorusGeometry(15.05, 0.2, 10, 48, Math.PI * 0.86);
  const archRibs = new THREE.InstancedMesh(
    archRibGeo,
    champagneBrassMat,
    archCount
  );
  const coveArchGeo = new THREE.TorusGeometry(14.8, 0.07, 8, 48, Math.PI * 0.86);
  const coveArches = new THREE.InstancedMesh(
    coveArchGeo,
    warmAmberGlowMat,
    archCount
  );

  for (let i = 0; i < archCount; i++) {
    const zPos = 10 - i * 4.4;
    _stepDummy.position.set(0, 10.2, zPos);
    _stepDummy.rotation.set(0, 0, Math.PI * 0.07);
    _stepDummy.updateMatrix();
    archRibs.setMatrixAt(i, _stepDummy.matrix);
    coveArches.setMatrixAt(i, _stepDummy.matrix);
  }
  archRibs.computeBoundingSphere();
  coveArches.computeBoundingSphere();
  scene.add(archRibs);
  scene.add(coveArches);

  // Monumental Golden Oculus Dome over the Mezzanine & Escalators
  const domeCanopy = new THREE.Mesh(
    new THREE.SphereGeometry(10.8, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.46),
    domeCanvasMat
  );
  domeCanopy.position.set(0, 11.4, -15.5);
  scene.add(domeCanopy);

  const domeOculusRing = new THREE.Mesh(
    new THREE.TorusGeometry(10.7, 0.25, 14, 64),
    champagneBrassMat
  );
  domeOculusRing.rotation.x = Math.PI / 2;
  domeOculusRing.position.set(0, 11.4, -15.5);
  scene.add(domeOculusRing);

  // 4. Composite Fluted Colonnade Columns
  const buildColumn = (x: number, z: number) => {
    const colGroup = new THREE.Group();
    colGroup.position.set(x, 0, z);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.55, 1.35),
      basaltPlinthMat
    );
    base.position.y = 0.275;
    base.castShadow = !isSoftwareGl;
    base.receiveShadow = !isSoftwareGl;
    colGroup.add(base);

    const brassCollarLow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.62, 0.22, 24),
      champagneBrassMat
    );
    brassCollarLow.position.y = 0.66;
    colGroup.add(brassCollarLow);

    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.52, 9.5, 18),
      obsidianWallMat
    );
    shaft.position.y = 5.5;
    shaft.castShadow = !isSoftwareGl;
    colGroup.add(shaft);

    const brassCollarHigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.5, 0.35, 24),
      champagneBrassMat
    );
    brassCollarHigh.position.y = 10.4;
    colGroup.add(brassCollarHigh);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.45, 1.4),
      chalkStoneMat
    );
    cap.position.y = 10.8;
    colGroup.add(cap);

    scene.add(colGroup);
  };

  [-11.2, 11.2].forEach((x) => {
    [5.5, -2.5, -10.5, -18.5].forEach((z) => buildColumn(x, z));
  });

  // 5. Indoor Architectural Planters (Olive/Palm Greenery Flanking Promenade)
  const planterPotMat = basaltPlinthMat;
  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x4b3b2c,
    roughness: 0.85,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3b5832,
    roughness: 0.55,
    metalness: 0.05,
  });

  const buildPlanter = (x: number, z: number) => {
    const planter = new THREE.Group();
    planter.position.set(x, 0, z);

    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.54, 0.85, 20),
      planterPotMat
    );
    pot.position.y = 0.425;
    pot.castShadow = !isSoftwareGl;
    planter.add(pot);

    const brassRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.03, 12, 32),
      champagneBrassMat
    );
    brassRim.rotation.x = Math.PI / 2;
    brassRim.position.y = 0.85;
    planter.add(brassRim);

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.1, 1.65, 12),
      barkMat
    );
    trunk.position.y = 1.5;
    planter.add(trunk);

    const frondGeo = new THREE.ConeGeometry(0.28, 0.95, 7);
    const frondCount = 9;
    const fronds = new THREE.InstancedMesh(frondGeo, leafMat, frondCount);
    const tint = new THREE.Color();
    for (let f = 0; f < frondCount; f++) {
      const ang = (f / frondCount) * Math.PI * 2;
      const tier = f % 2 === 0 ? 2.15 : 2.45;
      _stepDummy.position.set(Math.cos(ang) * 0.38, tier, Math.sin(ang) * 0.38);
      _stepDummy.rotation.set(
        Math.sin(ang) * 0.9,
        ang,
        -Math.cos(ang) * 0.9
      );
      _stepDummy.scale.setScalar(f % 2 === 0 ? 1.05 : 0.88);
      _stepDummy.updateMatrix();
      fronds.setMatrixAt(f, _stepDummy.matrix);

      tint.setHSL(0.28, 0.3, 0.25 + (f % 3) * 0.05);
      fronds.setColorAt(f, tint);
    }
    fronds.computeBoundingSphere();
    planter.add(fronds);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.9),
      contactShadowMat
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.02;
    planter.add(shadowPlane);

    scene.add(planter);
  };

  [-5.2, 5.2].forEach((x) => {
    [3.8, -8.8].forEach((z) => buildPlanter(x, z));
  });

  // 6. Central Mezzanine Bridge (Level 02 at y = 4.6) & MOVING TWIN ESCALATORS
  const mezzanineGroup = new THREE.Group();
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(28, 0.5, 12),
    obsidianWallMat
  );
  deck.position.set(0, 4.35, -22.8);
  deck.receiveShadow = !isSoftwareGl;
  mezzanineGroup.add(deck);

  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(28.1, 0.42, 0.32),
    chalkStoneMat
  );
  fascia.position.set(0, 4.35, -16.82);
  mezzanineGroup.add(fascia);

  const fasciaTrim = new THREE.Mesh(
    new THREE.BoxGeometry(28.15, 0.1, 0.36),
    champagneBrassMat
  );
  fasciaTrim.position.set(0, 4.6, -16.82);
  mezzanineGroup.add(fasciaTrim);

  // Mezzanine Glass Balustrade + Illuminated Handrail
  const glassRail = new THREE.Mesh(
    new THREE.BoxGeometry(22, 1.05, 0.06),
    glassBalustradeMat
  );
  glassRail.position.set(0, 5.15, -16.9);
  glassRail.renderOrder = 5;
  mezzanineGroup.add(glassRail);

  const topHandrail = new THREE.Mesh(
    new THREE.BoxGeometry(22.2, 0.07, 0.12),
    champagneBrassMat
  );
  topHandrail.position.set(0, 5.7, -16.9);
  mezzanineGroup.add(topHandrail);

  // Twin Escalator Tracks (x = -1.45 ascending, x = +1.45 descending)
  const escalatorStartZ = -10.2;
  const escalatorEndZ = -16.8;
  const escalatorHeight = 4.42;
  const escalatorLength = Math.hypot(
    escalatorEndZ - escalatorStartZ,
    escalatorHeight
  );
  const escalatorAngle = Math.atan2(
    escalatorHeight,
    Math.abs(escalatorEndZ - escalatorStartZ)
  );

  [-1.45, 1.45].forEach((laneX) => {
    // Under-step dark chassis beam
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 0.48, escalatorLength),
      obsidianWallMat
    );
    chassis.position.set(
      laneX,
      escalatorHeight / 2 - 0.12,
      (escalatorStartZ + escalatorEndZ) / 2
    );
    chassis.rotation.x = escalatorAngle;
    mezzanineGroup.add(chassis);

    // Side balustrades + warm amber under-rail light strips
    [-1.12, 1.12].forEach((offsetX) => {
      const sideGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.09, escalatorLength),
        warmAmberGlowMat
      );
      sideGlow.position.set(
        laneX + offsetX,
        escalatorHeight / 2 + 0.18,
        (escalatorStartZ + escalatorEndZ) / 2
      );
      sideGlow.rotation.x = escalatorAngle;
      mezzanineGroup.add(sideGlow);

      const sideGlass = new THREE.Mesh(
        new THREE.BoxGeometry(0.05, 0.92, escalatorLength),
        glassBalustradeMat
      );
      sideGlass.position.set(
        laneX + offsetX,
        escalatorHeight / 2 + 0.68,
        (escalatorStartZ + escalatorEndZ) / 2
      );
      sideGlass.rotation.x = escalatorAngle;
      sideGlass.renderOrder = 5;
      mezzanineGroup.add(sideGlass);

      const sideHandrail = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.08, escalatorLength + 0.2),
        champagneBrassMat
      );
      sideHandrail.position.set(
        laneX + offsetX,
        escalatorHeight / 2 + 1.16,
        (escalatorStartZ + escalatorEndZ) / 2
      );
      sideHandrail.rotation.x = escalatorAngle;
      mezzanineGroup.add(sideHandrail);
    });
  });

  // Animated Moving Instanced Escalator Steps (22 steps per flight = 44 total)
  const stepsPerLane = 22;
  const totalSteps = stepsPerLane * 2;
  const stepGeo = new THREE.BoxGeometry(1.96, 0.18, 0.42);
  const stepsInstanced = new THREE.InstancedMesh(
    stepGeo,
    stepMetalMat,
    totalSteps
  );
  stepsInstanced.frustumCulled = false;

  const updateEscalators = (elapsedSeconds: number) => {
    const speed = 0.14;
    for (let i = 0; i < stepsPerLane; i++) {
      // Left lane ascends (t: 0 -> 1)
      const tLeft = (i / stepsPerLane + elapsedSeconds * speed) % 1;
      _stepDummy.position.set(
        -1.45,
        0.18 + tLeft * (escalatorHeight - 0.12),
        THREE.MathUtils.lerp(escalatorStartZ, escalatorEndZ, tLeft)
      );
      _stepDummy.rotation.set(0, 0, 0);
      _stepDummy.scale.set(1, 1, 1);
      _stepDummy.updateMatrix();
      stepsInstanced.setMatrixAt(i, _stepDummy.matrix);

      // Right lane descends (t: 1 -> 0)
      const tRight =
        (i / stepsPerLane - ((elapsedSeconds * speed) % 1) + 1) % 1;
      _stepDummy.position.set(
        1.45,
        0.18 + tRight * (escalatorHeight - 0.12),
        THREE.MathUtils.lerp(escalatorStartZ, escalatorEndZ, tRight)
      );
      _stepDummy.updateMatrix();
      stepsInstanced.setMatrixAt(stepsPerLane + i, _stepDummy.matrix);
    }
    stepsInstanced.instanceMatrix.needsUpdate = true;
  };

  updateEscalators(0);
  mezzanineGroup.add(stepsInstanced);
  scene.add(mezzanineGroup);

  // 7. Central Suspended MALLVERSE Golden Crest (y = 8.4, z = -15.5)
  const heroCrest = new THREE.Group();
  heroCrest.position.set(0, 8.3, -15.5);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.09, 20, 64),
    champagneBrassMat
  );
  heroCrest.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.05, 16, 48),
    warmAmberGlowMat
  );
  innerRing.rotation.y = Math.PI / 4;
  heroCrest.add(innerRing);

  const coreGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.58, 0),
    champagneBrassMat
  );
  heroCrest.add(coreGem);
  scene.add(heroCrest);

  // 8. Four Composite Backlit 3D Storefront Pavilions
  const pavilions: PavilionTarget[] = [];
  const hitMeshes: THREE.Mesh[] = [];

  const createPavilion = (
    storeId: StoreId,
    pos: THREE.Vector3,
    rotY: number,
    flyToPosition: THREE.Vector3,
    flyToLookAt: THREE.Vector3,
    accentHex: string
  ) => {
    const meta = STORES[storeId];
    const group = new THREE.Group();
    group.position.copy(pos);
    group.rotation.y = rotY;

    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0xe5be7a,
      emissive: new THREE.Color(accentHex),
      emissiveIntensity: 0.28,
      roughness: 0.22,
      metalness: 0.88,
    });

    const leftPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 4.1, 0.7),
      basaltPlinthMat
    );
    leftPillar.position.set(-2.9, 2.05, 0);
    group.add(leftPillar);

    const rightPillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 4.1, 0.7),
      basaltPlinthMat
    );
    rightPillar.position.set(2.9, 2.05, 0);
    group.add(rightPillar);

    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.95, 0.75),
      obsidianWallMat
    );
    lintel.position.set(0, 4.15, 0);
    group.add(lintel);

    const innerTop = new THREE.Mesh(
      new THREE.BoxGeometry(5.3, 0.1, 0.14),
      frameMaterial
    );
    innerTop.position.set(0, 3.62, 0.34);
    group.add(innerTop);

    [-2.58, 2.58].forEach((px) => {
      const sideGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 3.62, 0.14),
        frameMaterial
      );
      sideGlow.position.set(px, 1.81, 0.34);
      group.add(sideGlow);
    });

    // Illuminated Storefront Marquee Signage
    const signTex = createSignageTexture(
      renderer,
      meta.name,
      meta.tagline,
      accentHex
    );
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.82,
      roughness: 0.3,
      metalness: 0.1,
    });
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 0.85),
      signMat
    );
    signMesh.position.set(0, 4.16, 0.39);
    group.add(signMesh);

    // BACKLIT GLOWING STOREFRONT INTERIOR WINDOWS
    const windowTex = createBacklitWindowTexture(renderer, storeId);
    const backlitWindow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.3, 3.55),
      new THREE.MeshStandardMaterial({
        map: windowTex,
        emissiveMap: windowTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.88,
        roughness: 0.4,
      })
    );
    backlitWindow.position.set(0, 1.8, -1.85);
    group.add(backlitWindow);

    // Subtle glass sheen across storefront opening
    const windowGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(5.1, 3.5),
      glassBalustradeMat
    );
    windowGlass.position.set(0, 1.8, -0.05);
    windowGlass.renderOrder = 4;
    group.add(windowGlass);

    const alcoveFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 2.2),
      chalkStoneMat
    );
    alcoveFloor.rotation.x = -Math.PI / 2;
    alcoveFloor.position.set(0, 0.02, -0.8);
    group.add(alcoveFloor);

    // Central Showcase Plinth + Contact Shadow
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.78, 0.86, 0.75, 28),
      basaltPlinthMat
    );
    plinth.position.set(0, 0.375, -0.7);
    group.add(plinth);

    const plinthRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.8, 0.06, 28),
      champagneBrassMat
    );
    plinthRing.position.set(0, 0.76, -0.7);
    group.add(plinthRing);

    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.2),
      contactShadowMat
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, 0.03, -0.7);
    group.add(shadowPlane);

    const propGroup = new THREE.Group();
    propGroup.position.set(0, 0.79, -0.7);

    if (storeId === 'thread-theory') {
      const stand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.08, 0.55, 16),
        champagneBrassMat
      );
      stand.position.y = 0.275;
      propGroup.add(stand);

      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.24, 0.78, 24),
        obsidianWallMat
      );
      torso.position.y = 0.88;
      propGroup.add(torso);

      const shoulder = new THREE.Mesh(
        new THREE.BoxGeometry(0.84, 0.18, 0.34),
        chalkStoneMat
      );
      shoulder.position.y = 1.24;
      propGroup.add(shoulder);
    } else if (storeId === 'sole-district') {
      const sole = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 0.18, 0.42),
        chalkStoneMat
      );
      sole.position.y = 0.14;
      propGroup.add(sole);

      const upper = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.32, 0.36),
        obsidianWallMat
      );
      upper.position.set(-0.04, 0.36, 0);
      propGroup.add(upper);

      const heelClip = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.22, 0.44),
        champagneBrassMat
      );
      heelClip.position.set(-0.36, 0.24, 0);
      propGroup.add(heelClip);
    } else if (storeId === 'form-fable') {
      const pts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.26, 0.0),
        new THREE.Vector2(0.34, 0.35),
        new THREE.Vector2(0.18, 0.72),
        new THREE.Vector2(0.22, 0.85),
      ];
      const vase = new THREE.Mesh(
        new THREE.LatheGeometry(pts, 28),
        chalkStoneMat
      );
      propGroup.add(vase);

      const warmGlobe = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 24, 24),
        new THREE.MeshStandardMaterial({
          color: 0xf0cfa0,
          emissive: 0xe6b56d,
          emissiveIntensity: 0.65,
          roughness: 0.15,
        })
      );
      warmGlobe.position.set(0.32, 0.24, 0.15);
      propGroup.add(warmGlobe);
    } else {
      const tower = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 1.05, 0.4),
        obsidianWallMat
      );
      tower.position.y = 0.525;
      propGroup.add(tower);

      const violetBlade = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.92, 0.42),
        new THREE.MeshBasicMaterial({ color: 0x8b5cf6 })
      );
      violetBlade.position.set(-0.24, 0.54, 0);
      propGroup.add(violetBlade);

      const blueBlade = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.92, 0.42),
        new THREE.MeshBasicMaterial({ color: 0x3b82f6 })
      );
      blueBlade.position.set(0.24, 0.54, 0);
      propGroup.add(blueBlade);
    }

    group.add(propGroup);

    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 4.8, 2.2),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.set(0, 2.4, -0.3);
    hitMesh.layers.set(1);
    hitMesh.userData.storeId = storeId;
    group.add(hitMesh);

    scene.add(group);

    pavilions.push({
      storeId,
      group,
      frameMaterial,
      hitMesh,
      flyToPosition,
      flyToLookAt,
    });
    hitMeshes.push(hitMesh);
  };

  createPavilion(
    'thread-theory',
    new THREE.Vector3(-8.4, 0, -4.5),
    Math.PI * 0.38,
    new THREE.Vector3(-3.8, 2.1, -3.2),
    new THREE.Vector3(-8.4, 2.0, -4.5),
    '#e5be7a'
  );

  createPavilion(
    'sole-district',
    new THREE.Vector3(8.4, 0, -4.5),
    -Math.PI * 0.38,
    new THREE.Vector3(3.8, 2.1, -3.2),
    new THREE.Vector3(8.4, 2.0, -4.5),
    '#e5be7a'
  );

  createPavilion(
    'form-fable',
    new THREE.Vector3(-7.6, 4.6, -21.2),
    Math.PI * 0.14,
    new THREE.Vector3(-5.2, 6.6, -15.5),
    new THREE.Vector3(-7.6, 6.5, -21.2),
    '#e5be7a'
  );

  createPavilion(
    'level-up',
    new THREE.Vector3(7.6, 4.6, -21.2),
    -Math.PI * 0.14,
    new THREE.Vector3(5.2, 6.6, -15.5),
    new THREE.Vector3(7.6, 6.5, -21.2),
    '#8b5cf6'
  );

  return { pavilions, hitMeshes, heroCrest, updateEscalators };
}
