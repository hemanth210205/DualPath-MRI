/* HybridDualPathNet — Interactive Three.js 3D Brain MRI Axial Slice Visualizer
 * Renders a parametric dual-hemisphere cortical point cloud with a sweeping
 * surgical-emerald axial scan plane that illuminates intersecting voxels.
 */

(function () {
  const container = document.getElementById("brain-canvas-wrap");
  if (!container || typeof THREE === "undefined") return;

  const sliceReadout = document.getElementById("mri-slice-readout");
  const width = container.clientWidth || 540;
  const height = container.clientHeight || 410;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
  camera.position.set(0, 0.55, 6.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  const root = new THREE.Group();
  root.rotation.x = 0.22;
  root.rotation.y = -0.55;
  scene.add(root);

  // Subtle anatomical reference ring
  const ringGeo = new THREE.RingGeometry(2.15, 2.165, 96);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x2a333a,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55,
  });
  const baseRing = new THREE.Mesh(ringGeo, ringMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = -1.35;
  root.add(baseRing);

  // Generate parametric two-hemisphere cortical point cloud
  const count = 4200;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const baseYs = new Float32Array(count);

  const bone = new THREE.Color(0xd7ddd8);
  const ash = new THREE.Color(0x52606b);
  const emerald = new THREE.Color(0x2dd4bf);

  let idx = 0;
  for (let i = 0; i < count; i++) {
    const hemi = i % 2 === 0 ? 1 : -1;
    // Fibonacci-like distribution over unit sphere with slight organic jitter
    const u = Math.random();
    const v = Math.random();
    const theta = u * 2.0 * Math.PI;
    const phi = Math.acos(2.0 * v - 1.0);

    // Slight shell thickness so axial slices look like cortex + white matter
    const shell = Math.random() < 0.72 ? 0.88 + Math.random() * 0.14 : 0.45 + Math.random() * 0.42;

    let sx = Math.sin(phi) * Math.cos(theta);
    let sy = Math.cos(phi);
    let sz = Math.sin(phi) * Math.sin(theta);

    // Flatten medial wall where hemispheres meet
    if (hemi > 0 && sx < 0) sx *= 0.18;
    if (hemi < 0 && sx > 0) sx *= 0.18;

    // Cortical folds (gyri/sulci) modulation
    const fold =
      1.0 +
      0.065 * Math.sin(sz * 6.5 + sy * 4.5) * Math.cos(sx * 5.0) +
      0.045 * Math.sin(sy * 9.0 + sx * 6.0);

    // Anatomical proportions: elongated front-to-back (Z), narrower top-to-bottom (Y)
    const x = (sx * 0.86 + hemi * 0.19) * shell * fold * 1.15;
    let y = sy * 0.92 * shell * fold * 1.05;
    const z = sz * 1.38 * shell * fold * 1.02;

    // Taper frontal/temporal underside slightly
    if (y < -0.35 && z > 0.25) y += 0.18 * z;

    positions[idx * 3] = x;
    positions[idx * 3 + 1] = y;
    positions[idx * 3 + 2] = z;
    baseYs[idx] = y;

    const shade = 0.25 + 0.75 * Math.min(1, shell);
    const c = ash.clone().lerp(bone, shade * 0.85);
    colors[idx * 3] = c.r;
    colors[idx * 3 + 1] = c.g;
    colors[idx * 3 + 2] = c.b;
    idx++;
  }

  const brainGeo = new THREE.BufferGeometry();
  brainGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  brainGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  const brainMat = new THREE.PointsMaterial({
    size: 0.036,
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });

  const brainPoints = new THREE.Points(brainGeo, brainMat);
  root.add(brainPoints);

  // Subtle corpus callosum / dual-path bridge lines between hemispheres
  const bridgeGroup = new THREE.Group();
  const lineMat = new THREE.LineBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.22,
  });
  for (let i = 0; i < 14; i++) {
    const z = -0.55 + (i / 13) * 1.1;
    const arcY = 0.18 + 0.16 * Math.cos((z / 0.7) * Math.PI * 0.5);
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.38, arcY - 0.1, z),
      new THREE.Vector3(0, arcY + 0.15, z),
      new THREE.Vector3(0.38, arcY - 0.1, z)
    );
    const pts = curve.getPoints(16);
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    bridgeGroup.add(new THREE.Line(geo, lineMat));
  }
  root.add(bridgeGroup);

  // Sweeping Axial MRI Scan Plane
  const scanSize = 3.5;
  const planeGeo = new THREE.PlaneGeometry(scanSize, scanSize);
  const planeMat = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.075,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const scanPlane = new THREE.Mesh(planeGeo, planeMat);
  scanPlane.rotation.x = Math.PI / 2;
  root.add(scanPlane);

  // Crisp square reticle border around the axial scan plane
  const edgeGeo = new THREE.EdgesGeometry(planeGeo);
  const edgeMat = new THREE.LineBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.55,
  });
  const scanBorder = new THREE.LineSegments(edgeGeo, edgeMat);
  scanPlane.add(scanBorder);

  // Drag & hover interaction
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;
  let targetRotY = -0.55;
  let targetRotX = 0.22;
  let autoSpin = true;

  container.addEventListener("pointerdown", (e) => {
    isDragging = true;
    autoSpin = false;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener("pointerup", () => {
    isDragging = false;
  });

  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    targetRotY += dx * 0.008;
    targetRotX = Math.max(-0.55, Math.min(0.85, targetRotX + dy * 0.006));
    lastX = e.clientX;
    lastY = e.clientY;
  });

  // Resize handling
  function handleResize() {
    const w = container.clientWidth || 540;
    const h = container.clientHeight || 410;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener("resize", handleResize);

  const colorAttr = brainGeo.getAttribute("color");
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    if (autoSpin) {
      targetRotY += 0.0018;
    }

    root.rotation.y += (targetRotY - root.rotation.y) * 0.08;
    root.rotation.x += (targetRotX - root.rotation.x) * 0.08;

    // Smooth axial scan plane sweep between y = -1.05 and +1.05
    const scanY = Math.sin(t * 0.65) * 1.02;
    scanPlane.position.y = scanY;

    if (sliceReadout) {
      const normalized = (scanY + 1.02) / 2.04;
      const sliceNum = String(Math.round(normalized * 127) + 1).padStart(3, "0");
      sliceReadout.textContent = sliceNum;
    }

    // Highlight cortical points intersected by the axial scan plane
    const band = 0.095;
    for (let i = 0; i < count; i++) {
      const dy = Math.abs(baseYs[i] - scanY);
      if (dy < band) {
        const k = 1.0 - dy / band;
        const r = bone.r + (emerald.r - bone.r) * k;
        const g = bone.g + (emerald.g - bone.g) * k;
        const b = bone.b + (emerald.b - bone.b) * k;
        colorAttr.setXYZ(i, r, g, b);
      } else {
        const depth = Math.max(0.28, 1.0 - Math.abs(baseYs[i] - scanY) * 0.48);
        colorAttr.setXYZ(i, bone.r * depth * 0.72, bone.g * depth * 0.74, bone.b * depth * 0.76);
      }
    }
    colorAttr.needsUpdate = true;

    renderer.render(scene, camera);
  }

  animate();
})();
