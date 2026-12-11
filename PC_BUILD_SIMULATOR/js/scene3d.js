/* Escena 3D procedural con Three.js. No requiere modelos externos. */
(function () {
  let scene = null;
  let camera = null;
  let renderer = null;
  let controls = null;
  let animationId = null;
  let resizeObserver = null;
  let resizeHandler = null;
  let fanRotors = [];
  let activeRoot = null;
  let autoRotate = false;
  let currentContainer = null;

  const mat = (color, metalness = 0.35, roughness = 0.45, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });

  function box(parent, w, h, d, material, x, y, z, cast = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function cylinder(parent, radiusTop, radiusBottom, height, material, x, y, z, rotationX = Math.PI / 2, segments = 24) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = rotationX;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addScrew(parent, x, y, z, size = .025) {
    const screwMat = mat(0xaebdca, .88, .2);
    cylinder(parent, size, size, .025, screwMat, x, y, z, Math.PI / 2, 16);
    box(parent, size * 1.15, .008, .008, mat(0x263443, .4, .4), x, y, z + .014, false);
  }

  function addLabel(parent, text, x, y, z, width, height, background = '#12263b', foreground = '#e9f5ff') {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#6bbcff';
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);
    ctx.fillStyle = foreground;
    ctx.font = 'bold 54px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(text).toUpperCase().slice(0, 24), 256, 66);
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 4;
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    mesh.position.set(x, y, z);
    mesh.renderOrder = 5;
    parent.add(mesh);
    return mesh;
  }

  function addTube(parent, points, radius, material, segments = 24) {
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(point[0], point[1], point[2])));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 8, false), material);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addChip(parent, x, y, z, w = .12, h = .12, d = .035, color = 0x202b38) {
    const chip = box(parent, w, h, d, mat(color, .62, .28), x, y, z);
    box(parent, w * .72, h * .72, .012, mat(0x596a7c, .72, .25), x, y, z + d / 2 + .007, false);
    return chip;
  }

  function fan(parent, x, y, z, radius, color = 0x1688ff, orientation = 'z') {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    // 'z' mira hacia el vidrio lateral; 'x' se usa en ventiladores frontales/traseros.
    if (orientation === 'x') group.rotation.y = Math.PI / 2;
    if (orientation === 'y') group.rotation.x = -Math.PI / 2;
    parent.add(group);

    const housing = cylinder(group, radius * .98, radius * .98, radius * .24, mat(0x111c2a, .62, .3), 0, 0, 0, Math.PI / 2, 40);
    housing.castShadow = true;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius * .88, radius * .075, 10, 40),
      mat(color, .62, .22, { emissive: color, emissiveIntensity: .38 })
    );
    group.add(ring);

    // Cuatro brazos del bastidor y tornillos de fijación.
    const supportMat = mat(0x53677d, .72, .32);
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2 + Math.PI / 4;
      const arm = box(group, radius * 1.28, radius * .075, radius * .07, supportMat,
        Math.cos(angle) * radius * .36, Math.sin(angle) * radius * .36, radius * .12, false);
      arm.rotation.z = angle;
      addScrew(group, Math.cos(angle) * radius * .77, Math.sin(angle) * radius * .77, radius * .15, radius * .055);
    }

    // Aspas curvas: la geometría se repite alrededor del eje central.
    const rotor = new THREE.Group();
    rotor.position.z = radius * .16;
    group.add(rotor);
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(radius * .06, radius * .04);
    bladeShape.quadraticCurveTo(radius * .24, radius * .06, radius * .69, radius * .43);
    bladeShape.quadraticCurveTo(radius * .76, radius * .51, radius * .69, radius * .61);
    bladeShape.quadraticCurveTo(radius * .37, radius * .54, radius * .13, radius * .24);
    bladeShape.quadraticCurveTo(radius * .05, radius * .14, radius * .06, radius * .04);
    const bladeGeometry = new THREE.ShapeGeometry(bladeShape, 12);
    const bladeMaterial = mat(0x9aafc2, .68, .24, { side: THREE.DoubleSide });
    for (let i = 0; i < 7; i++) {
      const blade = new THREE.Mesh(bladeGeometry, bladeMaterial);
      blade.rotation.z = i * Math.PI * 2 / 7;
      blade.castShadow = true;
      rotor.add(blade);
    }

    const hub = cylinder(rotor, radius * .25, radius * .29, radius * .19, mat(0xd5e0e9, .82, .18), 0, 0, radius * .025, Math.PI / 2, 32);
    hub.castShadow = true;
    const hubCap = new THREE.Mesh(new THREE.CircleGeometry(radius * .17, 32), mat(color, .45, .2, { emissive: color, emissiveIntensity: .2 }));
    hubCap.position.z = radius * .13;
    rotor.add(hubCap);

    fanRotors.push(rotor);
    return group;
  }

  function makeCase(root) {
    const frame = mat(0xe4e8ec, .78, .26);
    const frameEdge = mat(0xf7f8fa, .78, .20);
    const black = mat(0x080e17, .48, .42);
    const inner = mat(0x111d2b, .62, .34);
    const meshMat = mat(0xc8d0d8, .58, .48);
    const rgbBlue = 0x1688ff;

    // Bandeja interior y panel trasero del chasis.
    box(root, 2.86, 4.06, .14, black, 0, 0, -.98);
    box(root, 2.62, 3.78, .055, inner, 0, 0, -.875, false);

    // Estructura exterior con perfiles metálicos más definidos.
    box(root, .105, 4.08, 1.78, frame, -1.46, 0, -.02);
    box(root, .105, 4.08, 1.78, frame, 1.46, 0, -.02);
    box(root, 2.98, .105, 1.78, frame, 0, 2.02, -.02);
    box(root, 2.98, .105, 1.78, frame, 0, -2.02, -.02);
    // Perfil frontal y trasero con acabado de aluminio.
    box(root, .045, 3.82, .045, frameEdge, -1.405, 0, .79, false);
    box(root, .045, 3.82, .045, frameEdge, 1.405, 0, .79, false);
    box(root, 2.78, .045, .045, frameEdge, 0, 1.91, .79, false);
    box(root, 2.78, .045, .045, frameEdge, 0, -1.91, .79, false);

    // Panel lateral de vidrio templado: tinte ligero, reflejo y borde oscuro.
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(2.72, 3.78, .022),
      new THREE.MeshPhysicalMaterial({
        color: 0x8bb8d8, metalness: .08, roughness: .12,
        transparent: true, opacity: .105, depthWrite: false,
        clearcoat: .92, clearcoatRoughness: .12, side: THREE.DoubleSide
      })
    );
    glass.position.set(0, 0, .815);
    glass.renderOrder = 3;
    root.add(glass);
    // Tornillos visibles del panel de vidrio.
    [[-1.30,1.78],[1.30,1.78],[-1.30,-1.78],[1.30,-1.78]].forEach(([x,y]) => {
      addScrew(root, x, y, .845, .027);
    });
    // Tirador discreto del panel.
    box(root, .045, .34, .055, frameEdge, 1.34, 0, .86, false);

    // Panel frontal metálico, filtro antipolvo y tres ventiladores de entrada.
    box(root, .115, 3.78, 1.62, black, 1.555, 0, -.02);
    box(root, .018, 3.48, 1.25, meshMat, 1.625, 0, -.02, false);
    for (let row = 0; row < 27; row++) {
      const y = -1.58 + row * .12;
      box(root, .012, .018, 1.18, mat(0x35485a, .48, .52), 1.64, y, -.02, false);
    }
    fan(root, 1.43, 1.05, .10, .285, rgbBlue, 'x');
    fan(root, 1.43, 0, .10, .285, 0x25c99a, 'x');
    fan(root, 1.43, -1.05, .10, .285, rgbBlue, 'x');

    // Ventilador trasero de extracción. El CC560 incluye tres ventiladores frontales y uno trasero.
    box(root, .075, 1.18, .82, inner, -1.50, 1.05, .08);
    fan(root, -1.39, 1.05, .10, .245, 0x25c99a, 'x');
    // La parte superior conserva la rejilla/filtro; no se dibujan ventiladores opcionales como incluidos.
    box(root, 2.72, .085, 1.55, black, 0, 1.965, -.02);

    // Cubierta inferior de la fuente y rejilla de ventilación.
    box(root, 2.78, .10, 1.52, inner, 0, -1.255, -.03);
    for (let i = 0; i < 17; i++) {
      box(root, .025, .012, .86, frameEdge, -.88 + i * .11, -1.195, .12, false);
    }
    // Patas con almohadillas de goma.
    box(root, .52, .12, .62, black, -.92, -2.105, -.10);
    box(root, .52, .12, .62, black, .92, -2.105, -.10);
    box(root, .44, .035, .54, mat(0x05090f, .15, .82), -.92, -2.18, -.10, false);
    box(root, .44, .035, .54, mat(0x05090f, .15, .82), .92, -2.18, -.10, false);

    // Panel de conexiones superior: botón, LED y puertos frontales.
    cylinder(root, .075, .075, .045, mat(0x9db2c4, .78, .2), 1.18, 2.09, .52, 0, 28);
    cylinder(root, .047, .047, .018, mat(0x1688ff, .42, .18, { emissive: 0x1688ff, emissiveIntensity: .65 }), 1.18, 2.12, .52, 0, 24);
    box(root, .16, .045, .07, mat(0x0b1420, .4, .4), .91, 2.08, .52, false);
    box(root, .10, .025, .035, mat(0x9aafc2, .65, .28), .91, 2.10, .56, false);
    // Identificación del gabinete.
    const caseModelLabel = addLabel(root, 'DEEPCOOL CC560', 1.675, -1.72, .42, .78, .09, '#f0f2f4', '#263443');
    if (caseModelLabel) caseModelLabel.rotation.y = Math.PI / 2;
    const caseFanLabel = addLabel(root, '4 x 120 MM FANS', 1.675, -1.86, .42, .72, .065, '#e3e8ed', '#354657');
    if (caseFanLabel) caseFanLabel.rotation.y = Math.PI / 2;

    // Ranuras de expansión traseras y tornillos del chasis.
    for (let i = 0; i < 7; i++) {
      box(root, .055, .20, .62, mat(0x566a7d, .78, .3), -1.49, -.45 - i * .22, -.48, false);
      box(root, .018, .025, .025, mat(0xc1ccd5, .8, .2), -1.455, -.39 - i * .22, -.15, false);
    }
  }

  // Textura procedural de PCB: pistas, vías y serigrafía para evitar una placa plana.
  function createMotherboardTexture(mb) {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1536;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#14231f');
    gradient.addColorStop(.48, '#0d1918');
    gradient.addColorStop(1, '#101d1b');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const px = (x) => ((x + 1.24) / 1.88) * canvas.width;
    const py = (y) => ((1.65 - y) / 2.86) * canvas.height;
    const trace = (points, width = 3, color = 'rgba(190,143,75,.48)') => {
      ctx.beginPath();
      points.forEach((point, index) => {
        const x = px(point[0]), y = py(point[1]);
        if (index === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    };
    const via = (x, y, r = 5) => {
      ctx.beginPath(); ctx.arc(px(x), py(y), r, 0, Math.PI * 2);
      ctx.fillStyle = '#bd9256'; ctx.fill();
      ctx.beginPath(); ctx.arc(px(x), py(y), r * .48, 0, Math.PI * 2);
      ctx.fillStyle = '#14201e'; ctx.fill();
    };
    const outline = (x1, y1, x2, y2, label) => {
      const left = px(x1), top = py(y2), width = px(x2) - px(x1), height = py(y1) - py(y2);
      ctx.strokeStyle = 'rgba(190,207,198,.36)'; ctx.lineWidth = 3;
      ctx.strokeRect(left, top, width, height);
      if (label) {
        ctx.fillStyle = 'rgba(207,221,213,.72)'; ctx.font = 'bold 19px Arial';
        ctx.fillText(label, left + 7, top + 23);
      }
    };

    [
      [[-.91,.42],[-.79,.42],[-.79,.16],[-.45,.16],[-.45,-.08]],
      [[-.30,1.28],[-.12,1.28],[-.12,1.02],[.03,1.02]],
      [[-.18,.34],[.02,.34],[.02,.08],[.28,.08],[.28,-.18]],
      [[.51,.64],[.60,.64],[.60,.20],[.48,.20]],
      [[-.98,-.68],[-.77,-.68],[-.77,-.89],[-.42,-.89]],
      [[-.18,-.72],[.08,-.72],[.08,-.93],[.42,-.93]],
      [[-.90,1.18],[-.72,1.18],[-.72,1.42],[-.45,1.42]],
      [[.03,.92],[.24,.92],[.24,.72],[.53,.72]]
    ].forEach((path, index) => trace(path, index % 2 ? 3 : 4));

    outline(-.94,.47,-.20,1.20,'AM4 SOCKET');
    outline(-.10,-.08,.61,1.24,'DDR4 DIMM');
    outline(-1.02,-.66,.56,-.48,'PCI EXPRESS');
    outline(.02,-.24,.61,-.02,'M.2 SLOT');
    outline(-1.18,.42,-.82,1.55,'VRM');
    outline(-1.15,-1.12,-.45,-.72,'AUDIO');

    [
      [-.91,.42],[-.79,.16],[-.45,-.08],[-.30,1.28],[-.12,1.02],
      [.02,.34],[.28,-.18],[.51,.64],[.48,.20],[-.77,-.89],
      [-.42,-.89],[.08,-.93],[.42,-.93],[-.72,1.42],[-.45,1.42]
    ].forEach(([x,y]) => via(x,y,5));

    [[-1.16,1.52],[.56,1.52],[-1.16,-1.08],[.56,-1.08]].forEach(([x,y]) => {
      ctx.beginPath(); ctx.arc(px(x), py(y), 13, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(210,220,214,.55)'; ctx.lineWidth = 4; ctx.stroke();
    });
    ctx.fillStyle = 'rgba(218,229,221,.82)'; ctx.font = 'bold 25px Arial';
    ctx.fillText(mb.name, px(-1.12), py(-1.15));
    ctx.font = 'bold 16px Arial'; ctx.fillStyle = 'rgba(180,199,188,.72)';
    ctx.fillText(`${mb.specs.chipset}  |  ${mb.specs.socket}  |  ${mb.specs.memoryType}`, px(-1.12), py(-.98));

    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 8;
    return texture;
  }

  function addMotherboardSurface(root, mb) {
    const texture = createMotherboardTexture(mb);
    if (!texture) return;
    const surfaceMaterial = new THREE.MeshStandardMaterial({
      map: texture, color: 0xffffff, metalness: .12, roughness: .82, side: THREE.DoubleSide
    });
    const surface = new THREE.Mesh(new THREE.PlaneGeometry(1.84, 2.82), surfaceMaterial);
    surface.position.set(-.30, .22, -.597);
    surface.renderOrder = 1;
    surface.receiveShadow = true;
    root.add(surface);
  }

  function addSmdDetail(parent, x, y, z, width = .075) {
    const body = mat(0x111923, .42, .38);
    const terminal = mat(0xb3bdc5, .82, .22);
    box(parent, width, .045, .028, body, x, y, z);
    box(parent, .014, .045, .032, terminal, x - width * .42, y, z + .003, false);
    box(parent, .014, .045, .032, terminal, x + width * .42, y, z + .003, false);
  }

  function makeMotherboard(root, selected) {
    const mb = selected.motherboard;
    if (!mb) return;
    const pcb = mat(0x0b1917, .22, .84);
    const edge = mat(0x1c4337, .38, .62);
    const gold = mat(0xd6b36d, .82, .22);
    const silver = mat(0x8fa2b5, .82, .24);
    const dark = mat(0x111b27, .58, .34);

    // PCB principal con borde y cuatro puntos de montaje.
    box(root, 1.88, 2.86, .12, pcb, -.30, .22, -.67);
    addMotherboardSurface(root, mb);
    box(root, 1.91, .035, .13, edge, -.30, 1.635, -.66, false);
    box(root, 1.91, .035, .13, edge, -.30, -1.195, -.66, false);
    [[-1.16,1.52],[.56,1.52],[-1.16,-1.08],[.56,-1.08]].forEach(([x,y]) => addScrew(root,x,y,-.575,.035));

    // Zona de alimentación VRM, disipadores y condensadores.
    box(root, .25, .78, .15, silver, -1.02, .83, -.53);
    for (let i = 0; i < 6; i++) box(root, .27, .035, .17, dark, -1.02, .50 + i * .12, -.43, false);
    for (let i = 0; i < 5; i++) {
      cylinder(root, .045, .045, .12, mat(0x8799a8,.65,.28), -.60 + i*.12, 1.50, -.50, 0, 20);
      cylinder(root, .035, .035, .035, mat(0xb9c6d0,.7,.2), -.60 + i*.12, 1.50, -.50, 0, 20);
    }

    // Socket del procesador y marco de retención.
    box(root, .69, .69, .075, dark, -.57, .83, -.535);
    box(root, .60, .60, .035, silver, -.57, .83, -.485);
    box(root, .53, .53, .025, mat(0x27384a,.55,.32), -.57, .83, -.46);
    box(root, .045, .64, .035, gold, -.91, .83, -.45, false);
    box(root, .045, .64, .035, gold, -.23, .83, -.45, false);

    // Dos ranuras DIMM con pestañas, como en la ASRock B550M-HDV.
    [-.02,.40].forEach(x => {
      box(root, .085, 1.16, .075, dark, x, .56, -.49);
      box(root, .105, .055, .09, silver, x, 1.16, -.46);
      box(root, .105, .055, .09, silver, x, -.04, -.46);
    });

    // Ranuras PCI Express y conectores de expansión.
    box(root, 1.55, .105, .085, dark, -.23, -.58, -.48);
    box(root, 1.42, .025, .025, gold, -.23, -.58, -.425, false);
    box(root, 1.18, .065, .065, dark, -.24, -.88, -.49);
    box(root, .68, .07, .06, dark, .24, -1.04, -.49);

    // Disipador de chipset y batería CMOS.
    box(root, .42, .36, .12, silver, .40, -.31, -.51);
    box(root, .33, .27, .035, mat(0x34495d,.65,.27), .40, -.31, -.435);
    cylinder(root, .105, .105, .035, mat(0xc7d1da,.8,.18), -.91, -.55, -.48, Math.PI/2, 32);
    cylinder(root, .075, .075, .012, mat(0x8d9ba8,.75,.2), -.91, -.55, -.455, Math.PI/2, 32);

    // Conectores traseros I/O con carcasas metálicas y puertos diferenciados.
    for (let i = 0; i < 5; i++) {
      const x = -1.18 + i * .15;
      box(root, .13, .12, .14, silver, x, -1.00, -.49);
      box(root, .085, .070, .022, dark, x, -1.00, -.405, false);
      box(root, .052, .025, .012, i % 2 === 0 ? mat(0x2879bd,.45,.28) : mat(0x161f29,.35,.42), x, -1.00, -.389, false);
      for (let pin = 0; pin < 3; pin++) box(root, .008, .012, .008, gold, x - .022 + pin * .022, -.985, -.378, false);
    }
    // Conectores SATA en ángulo recto y sus guías interiores.
    for (let i = 0; i < 4; i++) {
      const x = .42 + i * .17;
      box(root, .15, .09, .10, mat(0x182536,.58,.34), x, -1.02, -.49);
      box(root, .095, .045, .018, mat(i < 2 ? 0x26394b : 0x1d526f,.45,.32), x, -1.02, -.428, false);
    }

    // Pistas de cobre decorativas visibles alrededor de los módulos.
    const trace = mat(0x9a7444, .72, .35);
    [
      [[-.90,.18,-.585],[-.72,.18,-.585],[-.72,-.10,-.585],[-.40,-.10,-.585]],
      [[-.15,1.40,-.585],[.12,1.40,-.585],[.12,1.22,-.585]],
      [[.55,.02,-.585],[.70,.02,-.585],[.70,-.35,-.585]],
      [[-.82,-.98,-.585],[-.55,-.98,-.585],[-.55,-.78,-.585]]
    ].forEach(points => addTube(root, points, .009, trace, 18));

    // Capacitores y pequeños controladores alrededor del socket y del chipset.
    for (let i = 0; i < 7; i++) {
      const x = -.98 + (i % 4) * .16;
      const y = .18 - Math.floor(i / 4) * .18;
      cylinder(root, .035, .035, .085, mat(0x9aa9b7, .72, .24), x, y, -.49, 0, 18);
      cylinder(root, .028, .028, .012, mat(0x243446, .55, .32), x, y + .005, -.44, 0, 18);
    }
    // Conector ATX de 24 pines y conectores de alimentación EPS.
    box(root, .16, .40, .15, mat(0x101923, .35, .48), .68, .72, -.48);
    for (let row = 0; row < 4; row++) for (let col = 0; col < 2; col++) {
      box(root, .045, .055, .018, mat(0x9aa8b4, .45, .35), .635 + col * .07, .86 - row * .09, -.395, false);
    }
    box(root, .28, .13, .14, dark, -1.04, 1.43, -.48);
    for (let i = 0; i < 4; i++) box(root, .045, .065, .018, gold, -.14 - i * .065, 1.43, -.395, false);
    // La ranura M.2 queda libre para mostrar el SSD seleccionado.
    // Detalle de conectores de audio y USB del borde inferior.
    for (let i = 0; i < 4; i++) {
      box(root, .12, .07, .11, mat(0x182737, .55, .38), -.98 + i * .18, -1.10, -.48);
      box(root, .07, .035, .018, mat(i % 2 ? 0x2c8fca : 0x1d6b55, .35, .3), -.98 + i * .18, -1.10, -.415, false);
    }

    // Inductores VRM con núcleo metálico y encapsulado cuadrado.
    const chokeBody = mat(0x27343e, .72, .27);
    const chokeTop = mat(0x8e9ca6, .78, .24);
    [-.97,-.74,-.51,-.28].forEach((x, i) => {
      box(root, .17, .15, .105, chokeBody, x, 1.285, -.485);
      box(root, .115, .095, .025, chokeTop, x, 1.285, -.425, false);
      addLabel(root, i % 2 ? 'R22' : 'R30', x, 1.285, -.407, .075, .035, '#27343e', '#e5edf2');
    });

    // Etapas MOSFET y resistencias SMD junto al área de alimentación.
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const x = -.99 + col * .16;
        const y = .30 + row * .13;
        box(root, .095, .075, .035, mat(0x101820,.48,.34), x, y, -.49);
        box(root, .055, .040, .012, mat(0x657582,.72,.26), x, y, -.468, false);
      }
    }

    // Ranura M.2 con contactos y punto de anclaje visible bajo la unidad.
    box(root, .76, .075, .045, dark, .34, -.105, -.565);
    for (let pin = 0; pin < 18; pin++) {
      box(root, .018, .035, .012, gold, -.005 + pin * .020, -.105, -.535, false);
    }
    cylinder(root, .035, .035, .025, silver, .88, -.105, -.535, Math.PI / 2, 20);

    // Sección de audio: condensadores, códec y línea de aislamiento.
    const audioCan = mat(0x8b9aa8,.78,.22);
    [-1.02,-.86,-.70].forEach((x, i) => {
      cylinder(root, .045, .045, .12, audioCan, x, -.82, -.49, 0, 20);
      cylinder(root, .035, .035, .018, mat(i === 1 ? 0x315d83 : 0x273746,.5,.3), x, -.82, -.42, 0, 20);
    });
    box(root, .24, .18, .045, mat(0x202d3a,.58,.3), -.48, -.88, -.49);
    box(root, .78, .012, .012, mat(0xc49b58,.62,.34), -.72, -.70, -.565, false);

    // Pequeños componentes SMD alrededor de la zona inferior y del chipset.
    for (let i = 0; i < 8; i++) {
      addSmdDetail(root, -.95 + (i % 4) * .13, -.48 - Math.floor(i / 4) * .12, -.555, .065);
    }
    for (let i = 0; i < 6; i++) {
      const x = .05 + (i % 3) * .14;
      const y = -.43 - Math.floor(i / 3) * .13;
      addSmdDetail(root, x, y, -.555, .055);
    }

    // Tornillos de fijación y puntos de anclaje de disipadores.
    [[-.91,.40],[-.91,-.48],[.47,.40],[.47,-.48]].forEach(([x,y]) => addScrew(root,x,y,-.555,.018));
    addLabel(root, mb.name.toUpperCase(), -.82, -1.12, -.56, .98, .09, '#0b211d', '#c5e4d6');
  }
  function makeCPU(root, selected) {
    const processor = selected.processor;
    if (!processor) return;
    const x = -.57, y = .83;
    const substrate = mat(0x17212d, .55, .3);
    const ihs = mat(0xc5d0d9, .88, .19);
    const edge = mat(0x66798b, .82, .22);

    box(root, .49, .49, .065, substrate, x, y, -.405);
    box(root, .405, .405, .035, ihs, x, y, -.352);
    box(root, .34, .34, .008, mat(0xdbe4eb,.78,.22), x, y, -.330, false);
    // Contactos y marcas de orientación en el encapsulado.
    for (let i = 0; i < 4; i++) {
      box(root, .045, .012, .012, edge, x - .16 + i*.105, y - .205, -.33, false);
      box(root, .045, .012, .012, edge, x - .16 + i*.105, y + .205, -.33, false);
    }
    addLabel(root, processor.name.toUpperCase(), x, y, -.323, .48, .065, '#263748', '#f4f8fc');
    for (let i = 0; i < 4; i++) {
      cylinder(root, .025, .025, .035, mat(0x8b9aa7,.7,.25), x - .29 + i*.19, y + .30, -.45, 0, 16);
    }
  }
  function makeCooler(root, selected) {
    const cooler = selected.cooler;
    if (!cooler) return;
    const type = cooler.specs && cooler.specs.coolingType ? cooler.specs.coolingType.toLowerCase() : 'torre de aire';
    const x = -.57, y = .83;
    const dark = mat(0x172536, .66, .28);
    const silver = mat(0x9aabba, .82, .23);

    if (type.includes('líquida')) {
      // Bloque/bomba sobre el procesador.
      box(root, .56, .17, .56, dark, x, y, -.12);
      cylinder(root, .22, .22, .10, mat(0x263d55,.7,.22), x, y, -.015, Math.PI/2, 40);
      const pumpRing = new THREE.Mesh(new THREE.TorusGeometry(.17,.025,10,40), mat(0x26a8ff,.55,.2,{emissive:0x1688ff,emissiveIntensity:.5}));
      pumpRing.position.set(x,y,.045); root.add(pumpRing);
      addLabel(root, 'AIO PUMP', x, y, .075, .30, .065, '#10243a', '#bfe8ff');
      // Radiador superior con dos ventiladores.
      box(root, 1.05, .24, .28, dark, .05, 1.48, .22);
      for (let i=0;i<12;i++) box(root,.025,.22,.30, silver, -.45+i*.09,1.48,.24,false);
      fan(root,-.22,1.48,.39,.14,0x1688ff);
      fan(root,.31,1.48,.39,.14,0x25c99a);
      addTube(root, [[-.33,.90,.02],[-.28,1.12,.16],[-.22,1.35,.24]], .035, mat(0x172b42,.35,.35));
      addTube(root, [[-.05,.90,.02],[.12,1.10,.16],[.31,1.35,.24]], .035, mat(0x172b42,.35,.35));
      return;
    }

    if (type.includes('fábrica')) {
      // Disipador compacto tipo AMD Wraith.
      cylinder(root, .30, .32, .22, silver, x, y, -.18, Math.PI/2, 40);
      for (let i=0;i<12;i++) {
        const a=i*Math.PI*2/12;
        const fin=box(root,.11,.20,.22,silver,x+Math.cos(a)*.22,y+Math.sin(a)*.22,-.17,false);
        fin.rotation.z=a;
      }
      fan(root,x,y,-.015,.205,0x2ba8ff);
      addLabel(root,'WRAITH STEALTH',x,y-.27,.02,.42,.065,'#13283d','#dceeff');
      return;
    }

    // Disipador de torre: bloque de aletas, heatpipes y ventilador frontal.
    box(root, .58, .72, .34, silver, x, y, -.17);
    for (let i=0;i<11;i++) box(root,.61,.027,.39,dark,x,y-.32+i*.064,-.12,false);
    for (let i=0;i<4;i++) {
      const pipe = cylinder(root,.025,.025,.68,mat(0xc58b45,.82,.2),x-.19+i*.125,y,.015,0,16);
      pipe.rotation.z=Math.PI/2;
    }
    fan(root,x,y,.075,.235,0x2ba8ff);
    addLabel(root,'CPU COOLER',x,y-.28,.105,.36,.06,'#102238','#e3f4ff');
  }
  function makeRAM(root, selected) {
    const ram = selected.ram;
    if (!ram) return;
    const pcb = mat(0x101923, .5, .32);
    const heat = mat(0x263b50, .72, .25);
    const rgb = mat(0x27c99a, .45, .2, { emissive: 0x0b7d58, emissiveIntensity: .45 });
    const gold = mat(0xd8b66e, .82, .2);
    const moduleText = ram.brand || (ram.specs && ram.specs.memoryType) || 'DDR4';
    const countMatch = String(ram.specs && ram.specs.modules || '2').match(/^(\d+)/);
    const count = Math.max(1, Math.min(4, countMatch ? Number(countMatch[1]) : 2));
    const slots = count === 1 ? [-.02] : count === 2 ? [-.02,.40] : count === 3 ? [-.02,.20,.42] : [-.08,.12,.32,.52];

    slots.forEach((x,index) => {
      // PCB y contactos inferiores.
      box(root,.135,.99,.065,pcb,x,.55,-.405);
      box(root,.155,.91,.045,heat,x,.57,-.365);
      for(let i=0;i<8;i++) addChip(root,x-.045+(i%2)*.09,.25+Math.floor(i/2)*.20,-.332,.035,.095,.018,0x111a24);
      box(root,.16,.055,.065,rgb,x,1.055,-.34,false);
      for(let i=0;i<9;i++) box(root,.012,.065,.018,gold,x-.052+i*.013,.035,-.355,false);
      box(root,.018,.10,.05,gold,x-.077,.98,-.35,false);
      addLabel(root,moduleText.toUpperCase(),x,1.12,-.325,.13,.045,'#10283a','#e8f7ff');
      addLabel(root,`${ram.specs.capacity / count} GB`,x,.98,-.325,.10,.04,'#10283a','#e8f7ff');
    });
    addLabel(root, `${ram.specs.memoryType} ${ram.specs.speedMHz} · ${ram.specs.modules}`, .20, .30, -.31, .58, .055, '#10283a', '#e8f7ff');
  }
  function makeStorage(root, selected) {
    const storage = selected.storage;
    if (!storage) return;
    const storageInterface = storage.specs && storage.specs.interface ? storage.specs.interface : 'SATA';
    const pcb = mat(0x164b39,.52,.38);
    const black = mat(0x101925,.58,.3);
    const silver = mat(0x9eacb8,.82,.22);
    const gold = mat(0xd6b36d,.82,.2);

    if (storageInterface.startsWith('M.2')) {
      // Módulo M.2 con llave M, chips NAND y controlador.
      box(root,.98,.19,.055,pcb,.40,-.10,-.405);
      box(root,.16,.19,.065,gold,.90,-.10,-.395,false);
      box(root,.34,.14,.025,black,.22,-.10,-.365);
      addChip(root,.19,-.10,-.34,.20,.115,.025,0x25384a);
      addChip(root,.49,-.10,-.34,.18,.115,.025,0x26394b);
      addChip(root,.70,-.10,-.34,.12,.115,.025,0x26394b);
      addScrew(root,-.10,-.10,-.37,.025);
      addLabel(root,`${storage.brand.toUpperCase()} ${storage.specs.capacity}`,.43,-.22,-.33,.47,.065,'#102a20','#c5f6df');
      addLabel(root,storage.specs.interface.toUpperCase(),.43,-.31,-.33,.36,.05,'#102a20','#c5f6df');
      addLabel(root,storage.specs.protocol,.43,-.39,-.33,.40,.045,'#102a20','#c5f6df');
    } else {
      // Unidad SATA 2.5 pulgadas, carcasa metálica y conectores separados.
      box(root,.88,.49,.16,silver,.82,-1.42,-.13);
      box(root,.80,.41,.035,black,.82,-1.42,-.035);
      box(root,.72,.33,.012,mat(0x34485c,.55,.3),.82,-1.42,-.012,false);
      addLabel(root,'SSD 2.5 SATA',.82,-1.42,.002,.60,.10,'#132b40','#e8f5ff');
      box(root,.11,.12,.09,gold,1.32,-1.42,-.08,false);
      box(root,.11,.12,.09,mat(0x171e28,.3,.5),1.32,-1.25,-.08,false);
      for(let i=0;i<4;i++) addScrew(root,.48+i*.22,-1.61,-.035,.018);
    }
  }
  function makeGPU(root, selected) {
    const gpu = selected.gpu;
    if (!gpu) return;

    // El Ryzen 5 5600GT usa Radeon Graphics integrados; no debe dibujarse una tarjeta PCIe.
    if (gpu.specs && gpu.specs.integrated) {
      const chip = mat(0x263b50, .68, .28);
      const accent = mat(0x9b3f37, .58, .26, { emissive: 0x5a1715, emissiveIntensity: .16 });
      // Etiqueta explicativa: la GPU está dentro del procesador, no es una pieza aparte.
      addLabel(root, 'RADEON INTEGRATED', .22, -.69, -.355, .48, .055, '#241c20', '#ffe2df');
      addLabel(root, '7 CORES / 1900 MHz', .22, -.80, -.355, .48, .05, '#13283d', '#dceeff');
      return;
    }

    const color = gpu.brand === 'AMD' ? 0xc45b50 : 0x2787d5;
    const body = mat(0x111a26,.72,.26);
    const shroud = mat(0x26384b,.72,.25);
    const silver = mat(0x9eacb8,.82,.22);
    const black = mat(0x111a26,.5,.35);
    const accent = mat(color,.62,.22,{emissive:color,emissiveIntensity:.22});
    const gold = mat(0xd7b56e,.82,.2);
    const length = Number(gpu.specs && gpu.specs.length) || 250;
    const width = Math.max(1.78,Math.min(2.05,1.78+(length-240)*.012));
    const x=-.20, y=-.63;

    // PCB, disipador y backplate de la tarjeta gráfica.
    box(root,width,.43,.57,body,x,y,.00);
    box(root,width-.045,.065,.52,shroud,x,y+.235,.015);
    box(root,width-.10,.045,.50,mat(0x111d2a,.78,.24),x,y-.235,.02);
    for(let i=0;i<22;i++) box(root,.022,.34,.49,mat(0x718397,.84,.25),x-width/2+.09+i*((width-.18)/21),y,.01,false);
    // Backplate con nervaduras, tornillos y línea RGB perimetral.
    box(root,width-.08,.36,.045,shroud,x,y,.315);
    for(let i=0;i<7;i++) box(root,.025,.28,.012,mat(0x53677a,.8,.25),x-width/2+.16+i*((width-.32)/6),y,.343,false);
    box(root,width-.20,.025,.025,accent,x,y-.17,.35,false);
    for (let side of [-1,1]) {
      addScrew(root,x+side*(width/2-.09),y+.14,.35,.018);
      addScrew(root,x+side*(width/2-.09),y-.14,.35,.018);
    }

    // Tres ventiladores axiales visibles, como en una GPU gaming de gama alta.
    fan(root,x-.53,y,.385,.145,color);
    fan(root,x,y,.385,.145,color);
    fan(root,x+.53,y,.385,.145,color);

    // Placa trasera PCIe, conectores y terminales de alimentación.
    box(root,.075,.49,.62,silver,-1.27,y,.03);
    for(let i=0;i<3;i++) box(root,.025,.10,.04,black,-1.27,y-.14+i*.14,.36,false);
    box(root,1.05,.065,.12,gold,x,y-.245,.04,false);
    box(root,.30,.08,.12,black,x+.64,y+.20,.03);
    addLabel(root,gpu.brand === 'AMD' ? 'RADEON' : 'GEFORCE RTX',x,y-.205,.385,.48,.055,'#101c2b','#e7f4ff');
    addLabel(root,`${gpu.specs && gpu.specs.vram || 8} GB`,x+.84,y+.16,.20,.23,.05,'#14263a','#bde4ff');
  }
  function makePSU(root, selected) {
    const psu = selected.psu;
    if (!psu) return;
    const black = mat(0x101722,.68,.32);
    const steel = mat(0x66798b,.78,.25);
    const x=-.28,y=-1.52,z=-.35;
    box(root,1.08,.55,.78,black,x,y,z);
    box(root,.88,.39,.035,steel,x,y,z+.41);
    // Rejilla frontal tipo panal y ventilador de la fuente.
    fan(root,x,y,z+.47,.16,0x38a7ee);
    for(let row=0;row<3;row++) for(let col=0;col<5;col++) {
      const vent=box(root,.035,.035,.012,mat(0x152333,.35,.5),x-.35+col*.17,y-.17+row*.17,z+.435,false);
      vent.rotation.z=Math.PI/4;
    }
    addLabel(root,`SEASONIC ${psu.specs && psu.specs.wattage || 500} W`,x,y-.24,z+.445,.58,.06,'#101e2e','#d8eaff');
    addLabel(root, '80 PLUS GOLD', x, y-.34, z+.445, .48, .05, '#101e2e', '#f0d48b');
    box(root,.22,.20,.035,mat(0x27394b,.6,.35),x+.43,y+.12,z+.43);
    for(let i=0;i<4;i++) box(root,.025,.08,.025,mat(0x9aa8b4,.65,.3),x+.36+i*.045,y+.12,z+.455,false);
  }
  function makeCables(root, selected) {
    const sleeve = mat(0x080d14, .28, .68);
    const black = mat(0x111b27, .22, .72);
    const blue = mat(0x1768a5, .38, .48);
    const yellow = mat(0xc9a44d, .42, .5);
    const comb = mat(0x2b3d50, .62, .32);

    // Haz ATX de 24 pines: varias hebras paralelas con peines de ordenamiento.
    for (let i = 0; i < 6; i++) {
      const offset = (i - 2.5) * .018;
      addTube(root, [[.61 + offset, .95, -.37],[.88 + offset, .78, -.18],[.91 + offset, .30, -.04],[.73 + offset, -.02, -.02]], .012, i % 3 === 0 ? blue : black, 26);
    }
    for (let i = 0; i < 3; i++) box(root,.16,.055,.07,comb,.87,.62-i*.18,-.02,false);

    // Alimentación EPS del procesador, guiada por el borde superior.
    for (let i = 0; i < 4; i++) {
      const offset = (i - 1.5) * .018;
      addTube(root,[[-1.05 + offset,1.42,-.38],[-1.20 + offset,1.20,-.16],[-1.12 + offset,.92,.00],[-.92 + offset,.76,.00]],.011, i % 2 ? yellow : black,22);
    }

    // Cable PCIe solo cuando se instala una tarjeta gráfica dedicada.
    const graphics = selected && selected.gpu;
    if (!graphics || !graphics.specs || !graphics.specs.integrated) {
      for (let i = 0; i < 5; i++) {
        const offset = (i - 2) * .018;
        addTube(root,[[.46 + offset,-.66,.34],[.82 + offset,-.72,.36],[1.02 + offset,-1.08,.18],[.53 + offset,-1.48,.10]],.012, i === 0 ? blue : black,24);
      }
    }
    // Cable SATA de datos solo para unidades SATA de 2.5 pulgadas; M.2 SATA no lleva cable externo.
    const storage = selected && selected.storage;
    const storageInterface = storage && storage.specs ? String(storage.specs.interface || '') : '';
    if (storageInterface === 'SATA' || storageInterface === 'SATA 2.5"') {
      addTube(root,[[.45,-.95,-.38],[.78,-1.10,-.20],[.96,-1.36,.02],[.78,-1.48,.10]],.018,yellow,22);
    }
    addTube(root,[[-1.18,-.90,-.38],[-1.28,-1.10,-.15],[-1.10,-1.48,.02],[-.72,-1.55,.10]],.014,blue,22);
    // Bridas y peines para dar sensación de cableado organizado.
    for(let i=0;i<4;i++) box(root,.055,.10,.07,comb,.92,.48-i*.18,.00,false);
  }

  function makeMonitor(root, selected) {
    const monitor = selected.monitor;
    if (!monitor) return;
    const x = -2.72, y = .48, z = .55;
    const bezel = mat(0x151d28, .58, .28);
    const silver = mat(0xc5cbd1, .78, .24);
    const stand = mat(0xaeb7c0, .78, .28);
    const screen = mat(0x163a5c, .25, .22, { emissive: 0x0c2945, emissiveIntensity: .28 });
    // Monitor TEROS de 24 pulgadas, representado de frente junto a la torre.
    box(root, 1.72, 1.16, .105, bezel, x, y, z);
    box(root, 1.59, 1.025, .018, screen, x, y + .005, z + .062, false);
    box(root, 1.49, .035, .02, mat(0x2c8bc4, .35, .25, { emissive: 0x145b91, emissiveIntensity: .25 }), x, y - .43, z + .075, false);
    // Base y soporte central.
    box(root, .11, 1.90, .11, stand, x, -1.13, z - .015);
    box(root, .78, .075, .38, silver, x, -2.12, z + .015);
    box(root, .68, .035, .31, mat(0x89949f, .65, .3), x, -2.17, z + .015, false);
    addLabel(root, 'TEROS 24 IPS', x, y + .52, z + .065, .72, .075, '#111c28', '#f1f6fb');
    addLabel(root, '120 HZ', x, y - .50, z + .065, .34, .045, '#111c28', '#f1f6fb');
  }

  function makeStabilizer(root, selected) {
    const stabilizer = selected.stabilizer;
    if (!stabilizer) return;
    const x = 2.20, y = -1.82, z = .25;
    const body = mat(0x222b35, .62, .34);
    const edge = mat(0x9ba8b4, .72, .28);
    const panel = mat(0x111923, .42, .32);
    box(root, .76, .72, .78, body, x, y, z);
    box(root, .69, .65, .035, edge, x, y, z + .405);
    box(root, .60, .54, .018, panel, x, y, z + .43, false);
    // Indicador de estado y tomas frontales representativas.
    box(root, .19, .08, .025, mat(0x1b9b69, .35, .2, { emissive: 0x0b8d5b, emissiveIntensity: .5 }), x, y + .19, z + .45, false);
    for (let i = 0; i < 2; i++) {
      cylinder(root, .055, .055, .025, mat(0x05090e, .2, .7), x - .15 + i * .30, y - .10, z + .46, Math.PI / 2, 24);
      cylinder(root, .018, .018, .028, mat(0x05090e, .2, .7), x - .15 + i * .30, y - .10, z + .48, Math.PI / 2, 16);
    }
    addLabel(root, 'FORZA 1200 VA', x, y + .30, z + .46, .62, .07, '#142334', '#e7f2fc');
  }

  function makeEnvironment() {
    scene.add(new THREE.HemisphereLight(0xbdd8f2, 0x101722, .72));
    scene.add(new THREE.AmbientLight(0xffffff, .38));
    const key = new THREE.DirectionalLight(0xfff4e8, 2.15);
    key.position.set(4.5, 6.5, 5.5);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.camera.near = .5;
    key.shadow.camera.far = 18;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x75b9ff, .72);
    fill.position.set(-4, 2, 3);
    scene.add(fill);
    const blue = new THREE.PointLight(0x1688ff, 1.15, 8);
    blue.position.set(-2.6, .8, 2.5);
    scene.add(blue);
    const green = new THREE.PointLight(0x24d49a, .55, 6);
    green.position.set(2.4, -1.0, 1.2);
    scene.add(green);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat(0x070d16, .32, .76));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.20;
    floor.receiveShadow = true;
    scene.add(floor);
    const grid = new THREE.GridHelper(12, 24, 0x203c56, 0x13283d);
    grid.position.y = -2.19;
    if (grid.material) { grid.material.transparent = true; grid.material.opacity = .42; }
    scene.add(grid);
  }

  function shouldShow(key, installed, full) {
    return full || installed.includes(key);
  }

  // PC_STATE.selected guarda identificadores (por ejemplo, el identificador APACER M.2 del catálogo actual),
  // mientras que el modelo 3D necesita los objetos completos del catálogo.
  // Convertimos los identificadores antes de construir las piezas.
  function resolveSelectedComponents(selection) {
    const resolved = {};
    const catalog = window.PC_COMPONENTS || {};

    Object.keys(catalog).forEach(category => {
      const value = selection ? selection[category] : null;

      if (value && typeof value === 'object') {
        resolved[category] = value;
      } else if (typeof value === 'string') {
        resolved[category] = (catalog[category] || []).find(item => item.id === value) || null;
      } else {
        resolved[category] = null;
      }
    });

    return resolved;
  }

  function disposeObjectTree(root) {
    if (!root) return;
    root.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
        materials.forEach(material => {
          if (material.map) material.map.dispose();
          if (material.normalMap) material.normalMap.dispose();
          if (material.roughnessMap) material.roughnessMap.dispose();
          if (material.metalnessMap) material.metalnessMap.dispose();
          material.dispose();
        });
      }
    });
  }

  function buildModel(selected, installed, full) {
    if (activeRoot) {
      scene.remove(activeRoot);
      disposeObjectTree(activeRoot);
    }
    fanRotors = [];
    activeRoot = new THREE.Group();
    scene.add(activeRoot);
    makeCase(activeRoot);
    if (shouldShow('motherboard', installed, full)) makeMotherboard(activeRoot, selected);
    if (shouldShow('processor', installed, full)) makeCPU(activeRoot, selected);
    if (shouldShow('cooler', installed, full)) makeCooler(activeRoot, selected);
    if (shouldShow('ram', installed, full)) makeRAM(activeRoot, selected);
    if (shouldShow('storage', installed, full)) makeStorage(activeRoot, selected);
    if (shouldShow('gpu', installed, full)) makeGPU(activeRoot, selected);
    if (shouldShow('psu', installed, full)) makePSU(activeRoot, selected);
    if (shouldShow('cables', installed, full)) makeCables(activeRoot, selected);
    if (shouldShow('monitor', installed, full)) makeMonitor(activeRoot, selected);
    if (shouldShow('stabilizer', installed, full)) makeStabilizer(activeRoot, selected);
  }

  function animate() {
    animationId = requestAnimationFrame(animate);
    if (fanRotors.length) fanRotors.forEach(rotor => { rotor.rotation.z += .045; });
    if (controls) {
      controls.autoRotate = autoRotate;
      controls.autoRotateSpeed = 1.1;
      controls.update();
    }
    if (renderer && scene && camera) renderer.render(scene, camera);
  }

  function resetCamera() {
    if (!camera || !controls) return;
    camera.position.set(7.3, 4.35, 9.1);
    controls.target.set(0, 0, 0);
    controls.update();
  }

  function dispose() {
    // Cada recurso se libera por separado: un contexto WebGL perdido no debe
    // impedir que la aplicación cambie a otro módulo.
    if (animationId !== null) {
      try { cancelAnimationFrame(animationId); } catch (error) { console.warn('No se pudo detener la animación 3D:', error); }
    }
    animationId = null;

    if (resizeObserver) {
      try { resizeObserver.disconnect(); } catch (error) { console.warn('No se pudo desconectar ResizeObserver:', error); }
    }
    resizeObserver = null;

    if (resizeHandler) {
      try { window.removeEventListener('resize', resizeHandler); } catch (error) { /* no bloquear navegación */ }
    }
    resizeHandler = null;

    if (controls) {
      try { controls.dispose(); } catch (error) { console.warn('No se pudieron liberar los controles 3D:', error); }
    }
    controls = null;

    if (activeRoot) {
      try {
        if (scene) scene.remove(activeRoot);
        disposeObjectTree(activeRoot);
      } catch (error) { console.warn('No se pudieron liberar los recursos del modelo 3D:', error); }
    }
    if (renderer) {
      try { renderer.dispose(); } catch (error) { console.warn('No se pudo liberar el renderizador WebGL:', error); }
    }
    renderer = null;

    if (currentContainer) {
      try {
        currentContainer.querySelectorAll('canvas.pc3d-canvas').forEach(canvas => canvas.remove());
      } catch (error) { /* el contenedor puede haber sido retirado del DOM */ }
    }

    scene = null;
    camera = null;
    activeRoot = null;
    fanRotors = [];
    currentContainer = null;
    autoRotate = false;
  }

  // Captura el fotograma actual inmediatamente después de dibujarlo.
  window.capturePC3D = function () {
    if (!renderer || !scene || !camera || renderer.getContext().isContextLost()) return null;
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/png');
  };

  window.destroyPC3D = dispose;

  window.initPC3D = function (containerId, selected, installed = [], full = false) {
    dispose();

    const container = document.getElementById(containerId);
    if (!container) return;
    currentContainer = container;

    const showFallback = (message) => {
      container.innerHTML = `<div class="viewer-fallback"><div><strong>VISUALIZACIÓN 3D NO DISPONIBLE</strong><br>${message}<br><br><span>El catálogo, la compatibilidad y el resto del simulador continúan funcionando.</span></div></div>`;
    };

    if (!window.THREE || !window.THREE.OrbitControls) {
      showFallback('No se pudo cargar Three.js o sus controles. Comprueba la conexión a Internet y vuelve a cargar la página.');
      currentContainer = null;
      return;
    }

    try {
      const canvas = document.createElement('canvas');
      canvas.className = 'pc3d-canvas';
      canvas.setAttribute('aria-label', 'Modelo tridimensional del equipo de computación');
      container.querySelectorAll('canvas.pc3d-canvas').forEach(oldCanvas => oldCanvas.remove());
      container.appendChild(canvas);

      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0a1524);
      camera = new THREE.PerspectiveCamera(43, 1, .1, 100);
      camera.position.set(7.3, 4.35, 9.1);

      // Si el navegador no ofrece WebGL, el error queda contenido en el visor.
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.98;

      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = .06;
      controls.enablePan = false;
      controls.minDistance = 5.0;
      controls.maxDistance = 16.0;
      controls.maxPolarAngle = Math.PI * .86;
      controls.target.set(0, 0, 0);

      makeEnvironment();
      const resolvedSelection = resolveSelectedComponents(selected || {});
      buildModel(resolvedSelection, Array.isArray(installed) ? installed : [], Boolean(full));

      const resize = () => {
        if (!currentContainer || !renderer || !camera) return;
        const width = currentContainer.clientWidth;
        const height = currentContainer.clientHeight;
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      };

      if ('ResizeObserver' in window) {
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(container);
      } else {
        resizeHandler = resize;
        window.addEventListener('resize', resizeHandler);
      }
      resize();

      const resetButton = document.getElementById('pc3dReset');
      const rotateButton = document.getElementById('pc3dRotate');
      if (resetButton) resetButton.addEventListener('click', resetCamera);
      if (rotateButton) rotateButton.addEventListener('click', () => {
        autoRotate = !autoRotate;
        rotateButton.textContent = autoRotate ? 'Ⅱ' : '⟳';
        rotateButton.title = autoRotate ? 'Detener rotación' : 'Rotación automática';
      });

      canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        console.error('El navegador perdió el contexto WebGL.');
        dispose();
        if (container.isConnected) {
          showFallback('El navegador perdió el contexto gráfico. Activa la aceleración por hardware en Chrome y vuelve a cargar el proyecto.');
        }
      }, false);

      animate();
      console.info('Visor 3D iniciado correctamente.');
    } catch (error) {
      console.error('Error real al iniciar el visor 3D:', error);
      dispose();
      showFallback('Chrome no pudo crear el contexto gráfico WebGL. Activa la aceleración por hardware en Configuración → Sistema y reinicia Chrome. También puedes continuar usando los demás módulos.');
      currentContainer = null;
    }
  };

})();
