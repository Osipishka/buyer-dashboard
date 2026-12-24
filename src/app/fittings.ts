import * as T from "three";

// Sweep the socket profile along a straight or curved centre line.
// Lengths are relative to the bore radius. These are illustrative models.
type Ring = [distance: number, radius: number, shade?: number];

function tube(length: number, angle = 0, cap = false, double = false, section = false) {
  const lip: Ring[] = [
    [-1.17, 1],
    [-1.13, 1.01],
    [-1.04, 1.08],
    [-0.99, 1.09],
    [-0.4, 1.09],
    [-0.37, 1.105],
    [-0.34, 1.155],
    [-0.31, 1.17],
    [-0.11, 1.17],
    [-0.085, 1.155],
    [-0.06, 1.11],
    [-0.025, 1.1],
    [0, 1.08],
    [0, 1.04],
    [-0.025, 1.02, 0.75],
    [-0.12, 1.02, 0.42],
    [-0.14, 1.012, -1],
    [-0.17, 0.98, -1],
    [-0.22, 0.97, -1],
    [-0.26, 0.99, -1],
    [-0.29, 1.02, -1],
    [-0.31, 1.02, 0.48],
    [-0.78, 1.02, 0.3],
    [-1.01, 0.94, 0.19],
    [-1.17, 0.93, 0.12],
  ];
  const bend = (angle * Math.PI) / 180;
  const radius = 1.32;
  const start = length - 1.21 - bend * radius;
  const rings: Ring[] = double
    ? lip.map(([d, r, v]): Ring => [-d, r, v]).reverse()
    : cap
      ? [
          [0, 0],
          [0, 1.16],
          [0.04, 1.2],
          [0.14, 1.2],
          [0.18, 1],
        ]
      : [
          [0, 0.94],
          [0.015, 0.96],
          [0.14, 1],
        ];
  for (let i = 0; i <= 36; i++)
    rings.push([start + (radius * bend * i) / 36, 1]);
  rings.push(...lip.map(([d, r, v]): Ring => [length + d, r, v]));
  for (let i = 36; i >= 0; i--)
    rings.push([start + (radius * bend * i) / 36, 0.93, 0.1]);
  if (cap) rings.push([0.2, 0.93, 0.1], [0.2, 0, 0.1]);
  else if (!double) rings.push([0.1, 0.93, 0.48], [0, 0.93, 0.65], [0, 0.94]);
  else rings.push(rings[0]);

  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const sides = section ? 49 : 96;
  rings.forEach(([d, r, s = 1], i) => {
    const a = T.MathUtils.clamp((d - start) / radius, 0, bend);
    const offset = d - start - a * radius;
    const x = radius * (1 - Math.cos(a)) + offset * Math.sin(a);
    const y = start + radius * Math.sin(a) + offset * Math.cos(a);
    const tint = new T.Color(s < 0 ? 0x221f1c : 0xe36a26).multiplyScalar(
      Math.abs(s),
    );
    for (let j = 0; j < sides; j++) {
      const phi = section ? (j / (sides - 1) - 1) * Math.PI : (j * 2 * Math.PI) / sides;
      const u = r * Math.cos(phi);
      vertices.push(
        x + u * Math.cos(a),
        y - u * Math.sin(a),
        r * Math.sin(phi),
      );
      colors.push(tint.r, tint.g, tint.b);
      if (i && (!section || j < sides - 1)) {
        const p = i * sides + j,
          q = i * sides + ((j + 1) % sides);
        indices.push(p - sides, p, q, q, q - sides, p - sides);
      }
    }
  });
  // Close the two exposed wall profiles with independent, flat-shaded faces.
  if (section) {
    for (const edge of [0, sides - 1]) {
      const contour: T.Vector2[] = [];
      rings.forEach((_, i) => {
        const k = 3 * (i * sides + edge);
        const point = new T.Vector2(vertices[k], vertices[k + 1]);
        if (!contour.at(-1)?.equals(point))
          contour.push(point);
      });
      const triangles = T.ShapeUtils.triangulateShape(contour, []);
      const offset = vertices.length / 3;
      for (const point of contour) {
        vertices.push(point.x, point.y, 0);
        colors.push(1, 0.53, 0.18);
      }
      for (const [a,b,c] of triangles) indices.push(offset+a, offset+b, offset+c);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function model(id: number, section: boolean) {
  const group = new T.Group();
  const plastic = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.31,
    side: T.DoubleSide,
  });
  const body = (length: number, angle = 0, cap = false, double = false) => {
    const mesh = new T.Mesh(tube(length, angle, cap, double, section), plastic);
    group.add(mesh);
    return mesh;
  };
  if (id === 3 || id === 4) body(id === 3 ? 4.05 : 4.85, id === 3 ? 45 : 87);
  else if (id === 5 || id === 10) {
    body(5.1);
    const branch = body(4.5);
    branch.rotation.z = -Math.PI / 4;
    branch.position.y = 0.65;
    if (id === 10) branch.scale.setScalar(0.78);
  } else if (id === 6) body(2.65, 0, false, true);
  else if (id === 7) body(1.43, 0, true);
  else if (id === 9) {
    body(5.5).rotation.z = -Math.PI / 2;
    const housing = new T.Mesh(
      new T.BoxGeometry(2.7, 1.5, 2.25),
      new T.MeshStandardMaterial({ color: 0xd05620 }),
    );
    housing.position.set(2.6, 0.45, 0);
    group.add(housing);
    const cover = new T.Mesh(
      new T.BoxGeometry(2.85, 0.19, 2.4),
      new T.MeshStandardMaterial({ color: 0x302e2c }),
    );
    cover.position.set(2.6, 1.27, 0);
    group.add(cover);
  } else body(id === 1 ? 10 : id === 2 ? 7.4 : 6.5).rotation.z = -1.24;
  group.rotation.y = section ? -0.23 : -0.66;
  const bounds = new T.Box3().setFromObject(group, true);
  group.position.sub(bounds.getCenter(new T.Vector3()));
  const pivot = new T.Group();
  pivot.add(group);
  return pivot;
}

export function mount(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3.5, 3.5, 3, -3, 0.1, 80);
  camera.position.set(0, 7.8, 18);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const sky = new T.HemisphereLight(0xfffaf5, 0xffd7c2, 1.05);
  scene.add(sky);
  function light(x: number, y: number, z: number, power: number) {
    const l = new T.DirectionalLight(0xffffff, power);
    l.position.set(x, y, z);
    scene.add(l);
  }
  light(-4, 6, 3, 1.85);
  light(3, 3, -5, 2.5);
  light(1, -1, 3, 0.28);
  // Long studio softboxes give the moulded plastic its narrow highlights.
  const studio = new T.Scene();
  studio.background = new T.Color(0x282522);
  function panel(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    intensity: number,
  ) {
    const plane = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ color: new T.Color().setScalar(intensity) }),
    );
    plane.position.set(x, y, z);
    plane.lookAt(0, 0, 0);
    studio.add(plane);
  }
  panel(-5, 2, 2, 1.4, 9, 6);
  panel(5, 1, 1, 2.5, 8, 2.8);
  panel(0, 5, -2, 7, 2, 3);
  const generator = new T.PMREMGenerator(renderer);
  const env = generator.fromScene(studio);
  scene.environment = env.texture;
  generator.dispose();

  function clear(group: T.Object3D) {
    group.traverse((mesh) => {
      if (mesh instanceof T.Mesh) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    });
  }
  clear(studio);
  let current: T.Group | undefined;
  let frame = 0,
    yaw = 0,
    pitch = 0;
  function paint() {
    if (!current) return;
    current.rotation.set(pitch, yaw, 0);
    renderer.render(scene, camera);
  }
  function resize() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2, 2560 / Math.max(width, height));
    renderer.setSize(Math.round(width * ratio), Math.round(height * ratio), false);
    // Keep the original framing while extending the viewport on the longer axis.
    const units = Math.max(7 / width, 6 / height);
    camera.right = width * units / 2;
    camera.left = -camera.right;
    camera.top = height * units / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    paint();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  function show(id: number, section = false) {
    if (current) {
      scene.remove(current);
      clear(current);
    }
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    const part = model(id, section);
    current = part;
    scene.add(part);
    part.updateMatrixWorld();
    const box = new T.Box3();
    const point = new T.Vector3();
    part.traverse((mesh) => {
      if (!(mesh instanceof T.Mesh)) return;
      const attr = mesh.geometry.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        point
          .fromBufferAttribute(attr, i)
          .applyMatrix4(mesh.matrixWorld)
          .applyMatrix4(camera.matrixWorldInverse);
        box.expandByPoint(point);
      }
    });
    const size = box.getSize(point);
    const scale = Math.min(
      6.1 / size.x,
      5.15 / size.y,
      6.6 /
        (new T.Box3()
          .setFromObject(part, true)
          .getSize(new T.Vector3())
          .length() *
          0.81),
    );
    part.scale.setScalar(scale);
    part.position
      .copy(box.getCenter(point))
      .applyMatrix4(camera.matrixWorld)
      .multiplyScalar(-scale);
    cancelAnimationFrame(frame);
    const start = performance.now();
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    function enter() {
      const progress = reduce
        ? 1
        : Math.min(1, (performance.now() - start) / 610);
      yaw = -0.84 * (1 - progress) ** 4;
      pitch = 0.14 * (1 - progress) ** 3;
      paint();
      if (progress < 1) frame = requestAnimationFrame(enter);
    }
    enter();
  }
  return {
    show,
    rotate(dx: number, dy: number) {
      cancelAnimationFrame(frame);
      yaw += dx * 0.013;
      pitch = T.MathUtils.clamp(pitch + dy * 0.01, -0.7, 0.7);
      paint();
    },
    zoom(factor: number) {
      camera.zoom = T.MathUtils.clamp(camera.zoom * factor, 0.6, 3);
      camera.updateProjectionMatrix();
      paint();
    },
    coast(speed: number) {
      cancelAnimationFrame(frame);
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      let last = performance.now();
      function tick(now: number) {
        const dt = Math.min(40, now - last);
        last = now;
        speed *= Math.exp(-dt / 180);
        yaw += speed * dt * 0.013;
        paint();
        if (Math.abs(speed) > 0.01) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      clear(scene);
      env.dispose();
      renderer.dispose();
    },
  };
}
