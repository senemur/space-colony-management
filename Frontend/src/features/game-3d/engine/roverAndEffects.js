// roverAndEffects.js - Modular 3D Mars Rover, Surface Anomalies, Building Level Tiers & Rocket Launch FX
import * as THREE from "three";
import { rnd, clamp } from "./colonyData.js";

/**
 * Unified proportional exterior scale factors per building type.
 * Keeps every building monumental & realistic relative to 1.82m astronauts and the 1.75m-high Mars Rover,
 * while building interiors remain at 1:1 human scale.
 */
export const BUILDING_EXT_SCALE = {
  habitat: { xz: 1.72, y: 1.72 },
  solar: { xz: 1.68, y: 1.55 },
  lab: { xz: 1.42, y: 1.55 },
  mine: { xz: 1.35, y: 1.40 },
  water: { xz: 1.42, y: 1.45 },
  farm: { xz: 1.00, y: 1.00 },
  rocket: { xz: 1.40, y: 1.60 },
};

/**
 * Builds accurate 2D footprints (Oriented Bounding Boxes for rectangular facilities,
 * Circles for domes/towers) scaled by BUILDING_EXT_SCALE so the Mars Rover cannot drive through any building.
 */
export function buildBuildingColliders(buildMeshes) {
  return buildMeshes.map((m) => {
    const b = m.userData?.ref || {};
    const t = b.t || "habitat";
    const sc = BUILDING_EXT_SCALE[t]?.xz || 1;
    const x = m.position.x;
    const z = m.position.z;
    const rotY = m.rotation.y || 0;

    if (t === "farm") {
      return {
        type: "obb",
        x,
        z,
        rotY,
        minX: -11.0 * sc,
        maxX: 11.2 * sc,
        minZ: -10.2 * sc,
        maxZ: 8.2 * sc,
        name: b.n || "Sera",
      };
    }
    if (t === "lab") {
      return {
        type: "obb",
        x,
        z,
        rotY,
        minX: -7.4 * sc,
        maxX: 8.6 * sc,
        minZ: -5.0 * sc,
        maxZ: 5.0 * sc,
        name: b.n || "Laboratuvar",
      };
    }
    if (t === "solar") {
      return {
        type: "obb",
        x,
        z,
        rotY,
        minX: -4.9 * sc,
        maxX: 4.9 * sc,
        minZ: -3.2 * sc,
        maxZ: 3.6 * sc,
        name: b.n || "Güneş Paneli",
      };
    }

    const radiusMap = {
      habitat: 5.7,
      mine: 7.4,
      water: 6.1,
      rocket: 7.0,
    };
    return {
      type: "circle",
      x,
      z,
      r: (radiusMap[t] || 5.8) * sc,
      name: b.n || "Bina",
    };
  });
}

/**
 * Resolves 2D circle vs (OBB / Circle) collisions against all colony buildings.
 * Returns pushed-out position + collision normal if a hit occurred.
 */
export function resolveBuildingCollisions(x, z, entityRadius, colliders) {
  let px = x;
  let pz = z;
  let hit = false;
  let hitNx = 0;
  let hitNz = 0;
  let hitName = "";

  if (!colliders || !colliders.length) {
    return { x: px, z: pz, hit, nx: 0, nz: 0, hitName };
  }

  for (let pass = 0; pass < 2; pass++) {
    for (const c of colliders) {
      if (c.type === "circle") {
        const dx = px - c.x;
        const dz = pz - c.z;
        const minDist = c.r + entityRadius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.0001;
          const nx = dx / dist;
          const nz = dz / dist;
          const pen = minDist - dist;
          px += nx * pen;
          pz += nz * pen;
          hit = true;
          hitNx = nx;
          hitNz = nz;
          hitName = c.name;
        }
      } else {
        // Oriented Bounding Box (OBB) vs Circle
        const cos = Math.cos(c.rotY);
        const sin = Math.sin(c.rotY);
        const dx = px - c.x;
        const dz = pz - c.z;
        // World -> Local
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;

        const cxL = clamp(lx, c.minX, c.maxX);
        const czL = clamp(lz, c.minZ, c.maxZ);
        const diffX = lx - cxL;
        const diffZ = lz - czL;
        const distSq = diffX * diffX + diffZ * diffZ;

        if (distSq < entityRadius * entityRadius) {
          let nxL = 0;
          let nzL = 0;
          let pen = 0;

          if (distSq > 1e-6) {
            const dist = Math.sqrt(distSq);
            nxL = diffX / dist;
            nzL = diffZ / dist;
            pen = entityRadius - dist;
          } else {
            // Center is inside the OBB — push out through nearest face
            const dLeft = Math.abs(lx - c.minX);
            const dRight = Math.abs(c.maxX - lx);
            const dFront = Math.abs(lz - c.minZ);
            const dBack = Math.abs(c.maxZ - lz);
            const minSide = Math.min(dLeft, dRight, dFront, dBack);
            if (minSide === dLeft) {
              nxL = -1;
              pen = dLeft + entityRadius;
            } else if (minSide === dRight) {
              nxL = 1;
              pen = dRight + entityRadius;
            } else if (minSide === dFront) {
              nzL = -1;
              pen = dFront + entityRadius;
            } else {
              nzL = 1;
              pen = dBack + entityRadius;
            }
          }

          // Local -> World
          const nx = nxL * cos + nzL * sin;
          const nz = -nxL * sin + nzL * cos;
          px += nx * pen;
          pz += nz * pen;
          hit = true;
          hitNx = nx;
          hitNz = nz;
          hitName = c.name;
        }
      }
    }
  }

  return { x: px, z: pz, hit, nx: hitNx, nz: hitNz, hitName };
}

/**
 * Adds floating 3D holographic level/status badge, glowing tier spire rings,
 * and online/offline beacon lights onto any building group based on backend Level & IsActive.
 */
export function applyBuildingLevelVisuals(buildingGroup, b) {
  const lvl = Math.max(1, Number(b.lvl || 1));
  const isActive = b.isActive !== false;
  const sc = BUILDING_EXT_SCALE[b.t] || { xz: 1, y: 1 };

  // Height heuristic per building type scaled to exterior height
  const topYMap = {
    habitat: 5.4,
    solar: 4.0,
    farm: 8.6,
    mine: 10.2,
    lab: 5.2,
    water: 11.2,
    rocket: 17.2,
  };
  const topY = (topYMap[b.t] || 6.0) * sc.y;

  // 1. Floating Level & Status Holographic Sprite Badge
  const cvs = document.createElement("canvas");
  cvs.width = 320;
  cvs.height = 88;
  const ctx = cvs.getContext("2d");
  if (ctx) {
    ctx.fillStyle = isActive ? "rgba(12, 18, 28, 0.84)" : "rgba(42, 10, 14, 0.88)";
    ctx.beginPath();
    ctx.roundRect(4, 4, 312, 80, 16);
    ctx.fill();

    ctx.strokeStyle = !isActive
      ? "#ff5c5c"
      : lvl >= 4
        ? "#f4c542"
        : lvl >= 2
          ? "#3ddc97"
          : "#5bc8ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(4, 4, 312, 80, 16);
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 22px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const title = (b.n || "Tesis").slice(0, 22);
    ctx.fillText(title, 160, 30);

    ctx.fillStyle = !isActive ? "#fda4af" : lvl >= 4 ? "#fde047" : "#6ee7b7";
    ctx.font = "700 18px Inter, sans-serif";
    const stars = "★".repeat(Math.min(5, lvl));
    const statusText = isActive ? `Sv ${lvl} ${stars} · ONLINE` : `Sv ${lvl} · DEVRE DIŞI`;
    ctx.fillText(statusText, 160, 60);

    const tex = new THREE.CanvasTexture(cvs);
    const badge = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }),
    );
    badge.position.set(0, topY + 1.5, 0);
    badge.scale.set(4.6, 1.26, 1);
    badge.userData = { isLevelBadge: true, baseY: topY + 1.5 };
    buildingGroup.add(badge);
  }

  // 2. Status Beacon Light Orb
  const beaconColor = !isActive ? 0xff3b3b : lvl >= 4 ? 0xfacc15 : lvl >= 2 ? 0x34d399 : 0x38bdf8;
  const beaconMat = new THREE.MeshStandardMaterial({
    color: beaconColor,
    emissive: beaconColor,
    emissiveIntensity: isActive ? 2.4 : 1.2,
    roughness: 0.2,
  });
  const beaconOrb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), beaconMat);
  beaconOrb.position.set(0, topY + 0.35, 0);
  beaconOrb.userData = { isStatusBeacon: true, isActive };
  buildingGroup.add(beaconOrb);

  // 3. Visual Upgrade Tier Extensions (Level 2+ adds glowing energy rings & upgrade spires)
  if (lvl >= 2 && b.t !== "rocket") {
    const baseRingRadius = b.t === "farm" ? 11.4 : b.t === "lab" ? 7.6 : 5.1;
    const ringRadius = baseRingRadius * sc.xz;
    const tierRing = new THREE.Mesh(
      new THREE.TorusGeometry(ringRadius, 0.1 + lvl * 0.018, 8, 40),
      new THREE.MeshBasicMaterial({
        color: beaconColor,
        transparent: true,
        opacity: isActive ? 0.55 : 0.14,
      }),
    );
    tierRing.rotation.x = Math.PI / 2;
    tierRing.position.y = 0.25;
    tierRing.userData = { isTierRing: true };
    buildingGroup.add(tierRing);
  }

  if (lvl >= 3 && b.t !== "rocket") {
    // High-tier dual comm/solar booster pylons around the perimeter
    const pylonMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.7,
      roughness: 0.3,
    });
    const pylonGlowMat = new THREE.MeshStandardMaterial({
      color: beaconColor,
      emissive: beaconColor,
      emissiveIntensity: isActive ? 2.0 : 0.3,
    });
    const basePylonRadius = b.t === "farm" ? 10.8 : b.t === "lab" ? 7.2 : 4.7;
    const pylonRadius = basePylonRadius * sc.xz;
    const pylonHeight = (3.4 + lvl * 0.45) * Math.min(1.4, sc.y);
    const count = Math.min(4, lvl - 1);
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.PI / 4;
      const px = Math.cos(ang) * pylonRadius;
      const pz = Math.sin(ang) * pylonRadius;
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, pylonHeight, 8), pylonMat);
      pylon.position.set(px, pylonHeight / 2, pz);
      buildingGroup.add(pylon);

      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), pylonGlowMat);
      tip.position.set(px, pylonHeight + 0.2, pz);
      buildingGroup.add(tip);
    }
  }
}

/**
 * Builds a detailed 6-wheel drivable Mars Exploration Rover ("Pato-2")
 */
export function createMarsRover(scene, startX, startZ, terrainHeight, roverName = "Pato-2") {
  const root = new THREE.Group();
  // Proportional Mars Rover scale (~1.75m W x 2.9m L x 1.75m cabin height — realistic next to 1.82m astronauts and buildings)
  const ROVER_SCALE = 0.76;
  const bodyRoot = new THREE.Group();
  bodyRoot.scale.setScalar(ROVER_SCALE);
  root.add(bodyRoot);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.4, metalness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xe2703a,
    roughness: 0.45,
    metalness: 0.3,
    emissive: 0x451a03,
    emissiveIntensity: 0.25,
  });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x262d36, roughness: 0.6, metalness: 0.65 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.85, metalness: 0.4 });
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a8a,
    roughness: 0.2,
    metalness: 0.7,
    emissive: 0x0f172a,
    emissiveIntensity: 0.4,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.1,
    metalness: 0.5,
    transparent: true,
    opacity: 0.72,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.6,
  });

  // Main chassis
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.7, 3.8), bodyMat);
  chassis.position.y = 1.05;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyRoot.add(chassis);

  // Orange bumper & side stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.22, 3.9), accentMat);
  stripe.position.y = 0.82;
  bodyRoot.add(stripe);

  // Pressurized cabin dome (front)
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.95, 1.85), bodyMat);
  cabin.position.set(0, 1.8, -0.55);
  cabin.castShadow = true;
  bodyRoot.add(cabin);

  // Windshield visor
  const visor = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.62, 0.16), glassMat);
  visor.position.set(0, 1.88, -1.48);
  visor.rotation.x = 0.22;
  bodyRoot.add(visor);

  // Rear solar deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 1.5), solarMat);
  deck.position.set(0, 1.48, 1.05);
  bodyRoot.add(deck);

  // Rotating Lidar Scanner Mast
  const mast = new THREE.Group();
  mast.position.set(0.55, 2.3, 0.45);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.95, 8), darkMat);
  pole.position.y = 0.45;
  mast.add(pole);
  const camHead = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.24), accentMat);
  camHead.position.y = 0.96;
  mast.add(camHead);
  const lidarEye = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  lidarEye.position.set(0, 0.96, -0.13);
  mast.add(lidarEye);
  bodyRoot.add(mast);

  // 6 Articulated Mars Wheels
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.42, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.45, 8);
  hubGeo.rotateZ(Math.PI / 2);

  for (const sx of [-1.32, 1.32]) {
    for (const sz of [-1.35, 0, 1.35]) {
      const wGroup = new THREE.Group();
      wGroup.position.set(sx, 0.5, sz);
      const tire = new THREE.Mesh(wheelGeo, wheelMat);
      tire.castShadow = true;
      wGroup.add(tire);
      const hub = new THREE.Mesh(hubGeo, accentMat);
      wGroup.add(hub);
      bodyRoot.add(wGroup);
      wheels.push({ group: wGroup, isFront: sz < 0 });
    }
  }

  // Headlights (mesh + PointLight)
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff7cc });
  const hlLeft = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), lampMat);
  hlLeft.position.set(-0.78, 1.05, -1.94);
  bodyRoot.add(hlLeft);
  const hlRight = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), lampMat);
  hlRight.position.set(0.78, 1.05, -1.94);
  bodyRoot.add(hlRight);

  const headlight = new THREE.SpotLight(0xfff5d6, 0, 46, Math.PI / 4, 0.45, 1.2);
  headlight.position.set(0, 1.3, -1.5);
  const hlTarget = new THREE.Object3D();
  hlTarget.position.set(0, 0.3, -14);
  root.add(hlTarget);
  headlight.target = hlTarget;
  root.add(headlight);

  // Floating Holo Label
  const cvs = document.createElement("canvas");
  cvs.width = 280;
  cvs.height = 72;
  const ctx = cvs.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.beginPath();
    ctx.roundRect(4, 4, 272, 64, 14);
    ctx.fill();
    ctx.strokeStyle = "#f4c542";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(4, 4, 272, 64, 14);
    ctx.stroke();
    ctx.fillStyle = "#fef08a";
    ctx.font = "700 20px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`🚙 ROVER ${roverName}`, 140, 25);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 15px Inter, sans-serif";
    ctx.fillText("[R] Sürüş Modu", 140, 49);
  }
  const label = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cvs), transparent: true, depthTest: false }),
  );
  label.position.set(0, 2.95, 0);
  label.scale.set(2.6, 0.68, 1);
  root.add(label);

  // Dust trail pool behind rover
  const trailCount = 24;
  const trailParticles = [];
  const trailGeo = new THREE.DodecahedronGeometry(0.28, 0);
  const trailMat = new THREE.MeshBasicMaterial({ color: 0xd98a5b, transparent: true, opacity: 0.42 });
  for (let i = 0; i < trailCount; i++) {
    const p = new THREE.Mesh(trailGeo, trailMat.clone());
    p.visible = false;
    scene.add(p);
    trailParticles.push({ mesh: p, life: 0, vx: 0, vy: 0, vz: 0 });
  }
  let trailIdx = 0;
  let trailTimer = 0;

  const y0 = terrainHeight(startX, startZ);
  root.position.set(startX, y0, startZ);
  root.userData = { kind: "rover", name: roverName };
  root.traverse((o) => {
    if (o !== label) o.userData = root.userData;
  });
  scene.add(root);

  return {
    root,
    mast,
    wheels,
    headlight,
    label,
    name: roverName,
    x: startX,
    y: y0,
    z: startZ,
    yaw: Math.PI * 0.85,
    speed: 0,
    maxSpeed: 24,
    boostSpeed: 34,
    steer: 0,
    headlightsOn: true,
    occupied: false,
    radius: 1.72,
    update(dt, keys, touchMove, terrainFn, worldLimit, colliders = [], onCollide = null) {
      // Lidar mast gently scans
      this.mast.rotation.y += dt * 1.4;
      this.label.visible = !this.occupied;
      this.headlight.intensity = this.occupied && this.headlightsOn ? 55 : 0;

      if (this.occupied) {
        const throttle =
          (keys["KeyW"] || keys["ArrowUp"] ? 1 : 0) -
          (keys["KeyS"] || keys["ArrowDown"] ? 1 : 0) -
          (touchMove?.y || 0);
        const turnInput =
          (keys["KeyA"] || keys["ArrowLeft"] ? 1 : 0) -
          (keys["KeyD"] || keys["ArrowRight"] ? 1 : 0) -
          (touchMove?.x || 0);
        const boost = keys["ShiftLeft"] || keys["ShiftRight"];
        const topSpd = boost ? this.boostSpeed : this.maxSpeed;

        if (Math.abs(throttle) > 0.05) {
          this.speed += throttle * (boost ? 32 : 22) * dt;
        } else {
          // Friction braking
          this.speed *= Math.max(0, 1 - dt * 3.6);
          if (Math.abs(this.speed) < 0.15) this.speed = 0;
        }
        this.speed = clamp(this.speed, -12, topSpd);

        // Steering scales smoothly with velocity
        const steerFactor = clamp(Math.abs(this.speed) / 4.5, 0.25, 1);
        const dirSign = this.speed >= -0.1 ? 1 : -1;
        this.steer += (turnInput * 0.45 - this.steer) * Math.min(1, dt * 10);
        if (Math.abs(this.speed) > 0.25) {
          this.yaw += turnInput * dirSign * 1.85 * steerFactor * dt;
        }

        const fx = -Math.sin(this.yaw);
        const fz = -Math.cos(this.yaw);

        // Sub-step movement + building collision resolution to prevent tunneling even on turbo
        const subSteps = Math.abs(this.speed) > 15 ? 3 : 2;
        const stepDt = dt / subSteps;
        let collided = false;
        let impactSpeed = 0;
        let hitName = "";

        for (let s = 0; s < subSteps; s++) {
          let nextX = clamp(this.x + fx * this.speed * stepDt, -worldLimit / 2 + 8, worldLimit / 2 - 8);
          let nextZ = clamp(this.z + fz * this.speed * stepDt, -worldLimit / 2 + 8, worldLimit / 2 - 8);

          const res = resolveBuildingCollisions(nextX, nextZ, this.radius, colliders);
          this.x = clamp(res.x, -worldLimit / 2 + 8, worldLimit / 2 - 8);
          this.z = clamp(res.z, -worldLimit / 2 + 8, worldLimit / 2 - 8);

          if (res.hit) {
            collided = true;
            hitName = res.hitName;
            // Velocity component into the building wall
            const vx = fx * this.speed;
            const vz = fz * this.speed;
            const intoWall = -(vx * res.nx + vz * res.nz);
            if (intoWall > 0) {
              impactSpeed = Math.max(impactSpeed, intoWall);
              // Dampen / gentle bounce back if hitting head-on, allow grazing slides
              const alignment = Math.abs(fx * res.nx + fz * res.nz);
              if (alignment > 0.55) {
                this.speed = -Math.sign(this.speed) * Math.min(3.5, Math.abs(this.speed) * 0.2);
              } else {
                this.speed *= 0.72;
              }
            }
          }
        }

        if (collided && impactSpeed > 2.2 && onCollide) {
          onCollide(clamp(impactSpeed / 18, 0.25, 1), hitName);
        }

        // Spin & steer wheels
        const spin = (this.speed * dt) / 0.5;
        this.wheels.forEach((w) => {
          w.group.children[0].rotation.x -= spin;
          w.group.children[1].rotation.x -= spin;
          if (w.isFront) w.group.rotation.y = this.steer;
        });

        // Spawn trailing Mars dust when driving
        trailTimer += dt;
        if (Math.abs(this.speed) > 3.5 && trailTimer > 0.06) {
          trailTimer = 0;
          const tp = trailParticles[trailIdx++ % trailCount];
          const backX = this.x - fx * 1.9 + rnd(-0.8, 0.8);
          const backZ = this.z - fz * 1.9 + rnd(-0.8, 0.8);
          tp.mesh.position.set(backX, terrainFn(backX, backZ) + 0.35, backZ);
          tp.mesh.scale.setScalar(rnd(0.5, 1.0));
          tp.mesh.visible = true;
          tp.life = 1.0;
          tp.vx = rnd(-0.6, 0.6);
          tp.vy = rnd(0.8, 1.8);
          tp.vz = rnd(-0.6, 0.6);
        }
      } else {
        this.speed *= Math.max(0, 1 - dt * 6);
      }

      // Terrain pitch & roll alignment
      const gy = terrainFn(this.x, this.z);
      this.y += (gy - this.y) * Math.min(1, dt * 12);
      const fx = -Math.sin(this.yaw),
        fz = -Math.cos(this.yaw);
      const rx = Math.cos(this.yaw),
        rz = -Math.sin(this.yaw);
      const hFront = terrainFn(this.x + fx * 1.6, this.z + fz * 1.6);
      const hBack = terrainFn(this.x - fx * 1.6, this.z - fz * 1.6);
      const hRight = terrainFn(this.x + rx * 1.2, this.z + rz * 1.2);
      const hLeft = terrainFn(this.x - rx * 1.2, this.z - rz * 1.2);

      const pitchSlope = Math.atan2(hFront - hBack, 3.2);
      const rollSlope = Math.atan2(hLeft - hRight, 2.4);

      this.root.position.set(this.x, this.y, this.z);
      this.root.rotation.order = "YXZ";
      this.root.rotation.y = this.yaw;
      this.root.rotation.x += (pitchSlope - this.root.rotation.x) * Math.min(1, dt * 8);
      this.root.rotation.z += (rollSlope - this.root.rotation.z) * Math.min(1, dt * 8);

      // Update dust trail particles
      for (const tp of trailParticles) {
        if (tp.life <= 0) continue;
        tp.life -= dt * 1.4;
        if (tp.life <= 0) {
          tp.mesh.visible = false;
          continue;
        }
        tp.mesh.position.x += tp.vx * dt;
        tp.mesh.position.y += tp.vy * dt;
        tp.mesh.position.z += tp.vz * dt;
        tp.mesh.scale.addScalar(dt * 1.4);
        tp.mesh.material.opacity = tp.life * 0.4;
      }
    },
  };
}

/**
 * Creates 5 glowing Mars geological anomaly beacons around the colony perimeter
 * for Rover / EVA exploration mini-missions synced to Backend RoverRecon action.
 */
const ANOMALY_NAMES = [
  "Kuzey Krater Bazalt Damarı",
  "Valles Buzul Kristali",
  "Demir-Nikel Meteorit Parçası",
  "Antik Nehir Yatağı Fosili",
  "Termal Regolit Anomalisi",
  "Yüksek Saflıkta Silikat Cevheri",
  "Manyetik Kayaç Kümesi",
];

export function createSurfaceAnomalies(scene, terrainHeight, count = 5) {
  const anomalies = [];

  function spawnOne(idx) {
    const ang = (idx / count) * Math.PI * 2 + rnd(-0.3, 0.3);
    const dist = rnd(72, 122);
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    const y = terrainHeight(x, z);

    const g = new THREE.Group();
    g.position.set(x, y, z);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.8,
      roughness: 0.15,
      metalness: 0.6,
    });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), crystalMat);
    crystal.position.y = 1.2;
    g.add(crystal);

    // Tall translucent cyan scanner beam so player can spot it from the Rover!
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.45, 22, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.position.y = 11;
    g.add(beam);

    // Ground holo ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.0, 2.45, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.55 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.12;
    g.add(ring);

    scene.add(g);

    return {
      id: idx + 1,
      name: ANOMALY_NAMES[idx % ANOMALY_NAMES.length],
      x,
      z,
      y,
      group: g,
      crystal,
      ring,
      reward: 40 + (idx % 3) * 10,
      collected: false,
    };
  }

  for (let i = 0; i < count; i++) {
    anomalies.push(spawnOne(i));
  }

  return {
    list: anomalies,
    update(t) {
      for (const a of anomalies) {
        if (a.collected) continue;
        a.crystal.rotation.y = t * 1.4 + a.id;
        a.crystal.position.y = 1.25 + Math.sin(t * 2.4 + a.id) * 0.25;
        const sc = 1 + Math.sin(t * 3 + a.id) * 0.08;
        a.ring.scale.set(sc, sc, 1);
      }
    },
    relocate(anomaly) {
      const ang = rnd(0, Math.PI * 2);
      const dist = rnd(74, 126);
      anomaly.x = Math.cos(ang) * dist;
      anomaly.z = Math.sin(ang) * dist;
      anomaly.y = terrainHeight(anomaly.x, anomaly.z);
      anomaly.group.position.set(anomaly.x, anomaly.y, anomaly.z);
      anomaly.name = ANOMALY_NAMES[Math.floor(rnd(0, ANOMALY_NAMES.length))];
      anomaly.collected = false;
      anomaly.group.visible = true;
    },
  };
}

/**
 * Manages animated Rocket Launch sequence (flame cone, exhaust smoke plume, vertical liftoff & orbital return)
 */
export function createRocketLaunchController(scene, rocketMesh) {
  if (!rocketMesh) {
    return {
      launching: false,
      triggerLaunch: () => false,
      update: () => {},
    };
  }

  // Separate movable rocket vehicle parts (white cylinder body, orange nose cone, 3 boosters)
  // We animate a dedicated launch FX group anchored at the rocket pad
  const padPos = rocketMesh.position.clone();
  const baseY = padPos.y;

  // Thruster flame cone
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(2.2, 8.5, 12),
    new THREE.MeshBasicMaterial({
      color: 0xff8c24,
      transparent: true,
      opacity: 0.9,
    }),
  );
  flame.rotation.x = Math.PI;
  flame.position.set(0, -3.2, 0);
  flame.visible = false;
  rocketMesh.add(flame);

  const flameLight = new THREE.PointLight(0xff7722, 0, 55);
  flameLight.position.set(0, -1, 0);
  rocketMesh.add(flameLight);

  // Smoke plume particles at launch pad
  const smokePool = [];
  const smokeGeo = new THREE.DodecahedronGeometry(1.4, 0);
  for (let i = 0; i < 28; i++) {
    const s = new THREE.Mesh(
      smokeGeo,
      new THREE.MeshBasicMaterial({ color: 0xe2d5c8, transparent: true, opacity: 0.5 }),
    );
    s.visible = false;
    scene.add(s);
    smokePool.push({ mesh: s, life: 0, vx: 0, vy: 0, vz: 0 });
  }
  let smokeIdx = 0;
  let smokeTimer = 0;

  let phase = "idle"; // idle | ignition | ascent | descent
  let timer = 0;
  let altitude = 0;

  return {
    get launching() {
      return phase !== "idle";
    },
    triggerLaunch() {
      if (phase !== "idle") return false;
      phase = "ignition";
      timer = 0;
      altitude = 0;
      flame.visible = true;
      flameLight.intensity = 90;
      return true;
    },
    update(dt) {
      // Update active smoke puffs regardless of phase
      for (const sp of smokePool) {
        if (sp.life <= 0) continue;
        sp.life -= dt * 0.7;
        if (sp.life <= 0) {
          sp.mesh.visible = false;
          continue;
        }
        sp.mesh.position.x += sp.vx * dt;
        sp.mesh.position.y += sp.vy * dt;
        sp.mesh.position.z += sp.vz * dt;
        sp.mesh.scale.addScalar(dt * 1.8);
        sp.mesh.material.opacity = sp.life * 0.45;
      }

      if (phase === "idle") return;
      timer += dt;

      // Flicker thruster flame
      flame.scale.set(
        0.9 + Math.random() * 0.25,
        0.85 + Math.random() * 0.35,
        0.9 + Math.random() * 0.25,
      );
      flameLight.intensity = 70 + Math.random() * 45;

      // Spawn launch pad exhaust smoke
      smokeTimer += dt;
      if ((phase === "ignition" || (phase === "ascent" && altitude < 45)) && smokeTimer > 0.05) {
        smokeTimer = 0;
        const sp = smokePool[smokeIdx++ % smokePool.length];
        const ang = rnd(0, Math.PI * 2);
        const spd = rnd(4, 11);
        sp.mesh.position.set(padPos.x + rnd(-2, 2), baseY + 1.2, padPos.z + rnd(-2, 2));
        sp.mesh.scale.setScalar(rnd(0.8, 1.5));
        sp.mesh.visible = true;
        sp.life = 1.0;
        sp.vx = Math.cos(ang) * spd;
        sp.vy = rnd(1.5, 4.5);
        sp.vz = Math.sin(ang) * spd;
      }

      if (phase === "ignition") {
        // Slight launch vibration
        rocketMesh.position.x = padPos.x + rnd(-0.12, 0.12);
        rocketMesh.position.z = padPos.z + rnd(-0.12, 0.12);
        if (timer >= 1.6) {
          phase = "ascent";
          timer = 0;
          rocketMesh.position.x = padPos.x;
          rocketMesh.position.z = padPos.z;
        }
      } else if (phase === "ascent") {
        // Accelerating vertical ascent into Mars sky
        const speed = 6 + timer * timer * 11;
        altitude += speed * dt;
        rocketMesh.position.y = baseY + altitude;
        if (altitude > 220) {
          phase = "descent";
          timer = 0;
        }
      } else if (phase === "descent") {
        // Smooth orbital cargo return landing onto the pad after delivery
        altitude = Math.max(0, altitude - (18 + altitude * 0.6) * dt);
        rocketMesh.position.y = baseY + altitude;
        if (altitude <= 0.05) {
          rocketMesh.position.copy(padPos);
          flame.visible = false;
          flameLight.intensity = 0;
          phase = "idle";
          timer = 0;
        }
      }
    },
  };
}
