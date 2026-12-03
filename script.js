
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// =====================================================
// 1. 场景
// =====================================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x100811);
scene.fog = new THREE.FogExp2(0x100811, 0.004);

const camera = new THREE.PerspectiveCamera(
  42,
  window.innerWidth / window.innerHeight,
  0.1,
  200
);

camera.position.set(0, 0.4, 25);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

document.body.appendChild(renderer.domElement);

Object.assign(renderer.domElement.style, {
  position: 'fixed',
  inset: '0',
  width: '100%',
  height: '100%',
  zIndex: '0'
});

// 柔和粉白环境光
scene.add(new THREE.AmbientLight(0xffd9e8, 0.4));

// 主灯：珍珠白粉光
const mainLight = new THREE.PointLight(0xffe5ef, 65, 45);
mainLight.position.set(0, 4, 8);
scene.add(mainLight);

// 辅助灯：樱花粉
const blueLight = new THREE.PointLight(0xf0a9c7, 50, 40);
blueLight.position.set(-7, -2, 5);
scene.add(blueLight);

// =====================================================
// 2. 圣诞树参数
// =====================================================

const HEIGHT = 16;
const RADIUS = 4.8;
const TURNS = 9;

const TREE_PARTICLES = 42000;
const SPARKLE_COUNT = 4200;
const HELIX_SEGMENTS = 3000;

const GROW_TIME = 9;
const STAR_MOVE_TIME = 9;

const TREE_SCALE = 0.9;

const clock = new THREE.Clock();

const tree = new THREE.Group();
tree.scale.setScalar(TREE_SCALE);
scene.add(tree);

// =====================================================
// 3. 螺旋轨迹
// =====================================================

function spiralPoint(t) {
  t = THREE.MathUtils.clamp(t, 0, 1);

  const expansion = Math.sin(
    Math.min(t / 0.13, 1) * Math.PI / 2
  );

  const radius =
    RADIUS *
    expansion *
    Math.pow(1 - t, 0.96);

  const angle = t * Math.PI * 2 * TURNS;

  return new THREE.Vector3(
    Math.cos(angle) * radius,
    t * HEIGHT - HEIGHT / 2,
    Math.sin(angle) * radius
  );
}

// =====================================================
// 4. 树身粒子
// =====================================================

const particleRecords = [];

const colors = [
  new THREE.Color(0xffffff), // 珍珠白
  new THREE.Color(0xffdce9), // 樱花粉
  new THREE.Color(0xf3b6ce), // 柔雾粉
  new THREE.Color(0xffedf3)  // 奶白粉
];

for (let i = 0; i < TREE_PARTICLES; i++) {
  const t = Math.random();
  const radius = RADIUS * Math.pow(1 - t, 0.96);

  let x, y, z;

  if (Math.random() < 0.72) {
    const base = spiralPoint(t);
    const spread = 0.18 + radius * 0.19;
    const angle = Math.random() * Math.PI * 2;
    const distance = Math.sqrt(Math.random()) * spread;

    x = base.x + Math.cos(angle) * distance;
    y = base.y + (Math.random() - 0.5) * spread;
    z = base.z + Math.sin(angle) * distance;
  } else {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * radius * 0.94;

    x = Math.cos(angle) * r;
    y = t * HEIGHT - HEIGHT / 2;
    z = Math.sin(angle) * r;
  }

  particleRecords.push({
    t,
    x,
    y,
    z,
    color: colors[Math.floor(Math.random() * colors.length)]
  });
}

particleRecords.sort((a, b) => a.t - b.t);

const particlePositions = [];
const particleColors = [];

for (const p of particleRecords) {
  particlePositions.push(p.x, p.y, p.z);
  particleColors.push(p.color.r, p.color.g, p.color.b);
}

const particleGeometry = new THREE.BufferGeometry();

particleGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(particlePositions, 3)
);

particleGeometry.setAttribute(
  'color',
  new THREE.Float32BufferAttribute(particleColors, 3)
);

particleGeometry.setDrawRange(0, 0);

const particleMaterial = new THREE.PointsMaterial({
  size: 0.065,
  vertexColors: true,
  transparent: true,
  opacity: 0.9,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});

const treeParticles = new THREE.Points(
  particleGeometry,
  particleMaterial
);

tree.add(treeParticles);

// =====================================================
// 5. 树身闪烁粒子
// =====================================================

const sparkleRecords = [];

for (let i = 0; i < SPARKLE_COUNT; i++) {
  const t = Math.random();
  const radius = RADIUS * Math.pow(1 - t, 0.96);

  const angle =
    t * Math.PI * 2 * TURNS +
    Math.random() * Math.PI * 2;

  const r = radius * (0.7 + Math.random() * 0.3);

  sparkleRecords.push({
    t,
    x: Math.cos(angle) * r,
    y: t * HEIGHT - HEIGHT / 2,
    z: Math.sin(angle) * r
  });
}

sparkleRecords.sort((a, b) => a.t - b.t);

const sparklePositions = [];

for (const p of sparkleRecords) {
  sparklePositions.push(p.x, p.y, p.z);
}

const sparkleGeometry = new THREE.BufferGeometry();

sparkleGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(sparklePositions, 3)
);

sparkleGeometry.setDrawRange(0, 0);

const sparkleMaterial = new THREE.PointsMaterial({
  color: 0xffe6f0,
  size: 0.095,
  transparent: true,
  opacity: 0.8,
  blending: THREE.AdditiveBlending,
  depthWrite: false
});

const sparkles = new THREE.Points(
  sparkleGeometry,
  sparkleMaterial
);

tree.add(sparkles);

// =====================================================
// 6. 螺旋光带
// =====================================================

const helixPositions = [];

for (let i = 0; i <= HELIX_SEGMENTS; i++) {
  const p = spiralPoint(i / HELIX_SEGMENTS);
  helixPositions.push(p.x, p.y, p.z);
}

const helixGeometry = new THREE.BufferGeometry();

helixGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(helixPositions, 3)
);

helixGeometry.setDrawRange(0, 0);

const helixGlow = new THREE.Line(
  helixGeometry,
  new THREE.LineBasicMaterial({
    color: 0xf0a4c5,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);

const helix = new THREE.Line(
  helixGeometry,
  new THREE.LineBasicMaterial({
    color: 0xffe6f0,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);

tree.add(helixGlow);
tree.add(helix);

// =====================================================
// 7. 螺旋上的光点
// =====================================================

const HELIX_DOTS = 1000;
const helixDotPositions = [];

for (let i = 0; i < HELIX_DOTS; i++) {
  const p = spiralPoint(i / HELIX_DOTS);
  helixDotPositions.push(p.x, p.y, p.z);
}

const helixDotGeometry = new THREE.BufferGeometry();

helixDotGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(helixDotPositions, 3)
);

helixDotGeometry.setDrawRange(0, 0);

const helixDots = new THREE.Points(
  helixDotGeometry,
  new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.09,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);

tree.add(helixDots);

// =====================================================
// 8. 粒子五角星
// =====================================================

function createStarVertices(outerRadius, innerRadius) {
  const vertices = [];

  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0
      ? outerRadius
      : innerRadius;

    const angle = Math.PI / 2 + i * Math.PI / 5;

    vertices.push(
      new THREE.Vector2(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius
      )
    );
  }

  return vertices;
}

const starVertices = createStarVertices(0.72, 0.31);

function createStarParticles(count) {
  const positions = [];
  const outlineCount = Math.floor(count * 0.48);

  for (let i = 0; i < outlineCount; i++) {
    const edge = Math.floor(Math.random() * 10);
    const a = starVertices[edge];
    const b = starVertices[(edge + 1) % 10];

    const t = Math.random();

    positions.push(
      THREE.MathUtils.lerp(a.x, b.x, t),
      THREE.MathUtils.lerp(a.y, b.y, t),
      (Math.random() - 0.5) * 0.035
    );
  }

  const fillCount = count - outlineCount;

  for (let i = 0; i < fillCount; i++) {
    const edge = Math.floor(Math.random() * 10);
    const a = starVertices[edge];
    const b = starVertices[(edge + 1) % 10];

    const u = Math.random();
    const v = Math.random();
    const root = Math.sqrt(u);

    positions.push(
      root * ((1 - v) * a.x + v * b.x),
      root * ((1 - v) * a.y + v * b.y),
      (Math.random() - 0.5) * 0.04
    );
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );

  return geometry;
}

const starGroup = new THREE.Group();
tree.add(starGroup);

const starGeometry = createStarParticles(1200);

const starMaterial = new THREE.PointsMaterial({
  color: 0xfff0e5,
  size: 0.055,
  transparent: true,
  opacity: 0.82,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  sizeAttenuation: true
});

const starParticles = new THREE.Points(
  starGeometry,
  starMaterial
);

starGroup.add(starParticles);

const starLight = new THREE.PointLight(
  0xffd4e5,
  12,
  8
);

starGroup.add(starLight);

// =====================================================
// 9. 礼物盒粒子装饰
// =====================================================

const decorationRecords = [];

function createGiftParticles(size) {
  const positions = [];
  const particleColors = [];

  const half = size / 2;

  const blue = new THREE.Color(0xf0a9c7);
  const lightBlue = new THREE.Color(0xffe1ed);
  const silver = new THREE.Color(0xffffff);
  const gold = new THREE.Color(0xe9b9a9);

  function addPoint(x, y, z, color) {
    positions.push(x, y, z);
    particleColors.push(color.r, color.g, color.b);
  }

  // 礼物盒表面粒子
  const surfaceCount = 180;

  for (let i = 0; i < surfaceCount; i++) {
    const face = Math.floor(Math.random() * 6);

    const x = (Math.random() - 0.5) * size;
    const y = (Math.random() - 0.5) * size;
    const z = (Math.random() - 0.5) * size;

    let px = x;
    let py = y;
    let pz = z;

    if (face === 0) px = half;
    if (face === 1) px = -half;
    if (face === 2) py = half;
    if (face === 3) py = -half;
    if (face === 4) pz = half;
    if (face === 5) pz = -half;

    const color = Math.random() < 0.65 ? blue : lightBlue;

    addPoint(px, py, pz, color);
  }

  // 礼物盒边缘
  for (let i = 0; i <= 12; i++) {
    const t = -half + size * i / 12;

    addPoint(t, half, half, silver);
    addPoint(t, -half, half, silver);
    addPoint(-half, t, half, silver);
    addPoint(half, t, half, silver);

    addPoint(t, half, -half, silver);
    addPoint(-half, t, -half, silver);
  }

  // 正面丝带：竖向
  for (let i = 0; i <= 30; i++) {
    const y = -half + size * i / 30;

    addPoint(0, y, half + 0.015, gold);
    addPoint(0.035, y, half + 0.018, lightBlue);
  }

  // 正面丝带：横向
  for (let i = 0; i <= 30; i++) {
    const x = -half + size * i / 30;

    addPoint(x, 0, half + 0.02, gold);
  }

  // 顶部丝带
  for (let i = 0; i <= 20; i++) {
    const t = -half + size * i / 20;

    addPoint(t, half + 0.02, 0, gold);
    addPoint(0, half + 0.02, t, lightBlue);
  }

  // 蝴蝶结两个粒子环
  for (let i = 0; i < 45; i++) {
    const a = Math.random() * Math.PI * 2;

    const loopX = Math.cos(a) * 0.15;
    const loopY = Math.sin(a) * 0.09;

    addPoint(
      loopX - 0.11,
      half + 0.08 + loopY,
      0.02,
      gold
    );

    addPoint(
      loopX + 0.11,
      half + 0.08 + loopY,
      0.02,
      lightBlue
    );
  }

  // 蝴蝶结中心
  for (let i = 0; i < 12; i++) {
    addPoint(
      (Math.random() - 0.5) * 0.09,
      half + 0.08 + (Math.random() - 0.5) * 0.07,
      0.04,
      silver
    );
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );

  geometry.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(particleColors, 3)
  );

  const material = new THREE.PointsMaterial({
    size: 0.055,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const points = new THREE.Points(geometry, material);

  return { points, material };
}

// =====================================================
// 10. 铃铛粒子装饰
// =====================================================

function createBellParticles(size) {
  const positions = [];
  const particleColors = [];

  const gold = new THREE.Color(0xe9b9a9);
  const lightGold = new THREE.Color(0xffe8df);
  const silver = new THREE.Color(0xffe5ef);

  function addPoint(x, y, z, color) {
    positions.push(x, y, z);
    particleColors.push(color.r, color.g, color.b);
  }

  const height = size;
  const maxRadius = size * 0.43;

  // 铃铛主体轮廓和内部粒子
  for (let row = 0; row <= 18; row++) {
    const t = row / 18;
    const y = height * 0.35 - t * height * 0.8;

    const radius = maxRadius * (
      0.25 + 0.75 * Math.pow(t, 0.7)
    );

    const count = 15 + Math.floor(t * 14);

    for (let i = 0; i < count; i++) {
      const angle = Math.PI * 2 * i / count;

      const jitter = (Math.random() - 0.5) * 0.025;

      const r = radius + jitter;

      addPoint(
        Math.cos(angle) * r,
        y,
        Math.sin(angle) * r * 0.16,
        Math.random() < 0.75 ? gold : lightGold
      );
    }

    // 少量内部粒子
    for (let i = 0; i < 4; i++) {
      const r = Math.sqrt(Math.random()) * radius;

      const angle = Math.random() * Math.PI * 2;

      addPoint(
        Math.cos(angle) * r,
        y + (Math.random() - 0.5) * 0.035,
        0.025,
        lightGold
      );
    }
  }

  // 铃铛底部边缘
  for (let i = 0; i < 45; i++) {
    const angle = Math.PI * 2 * i / 45;

    addPoint(
      Math.cos(angle) * maxRadius,
      -height * 0.45,
      Math.sin(angle) * maxRadius * 0.16,
      silver
    );
  }

  // 铃铛顶部小圆环
  for (let i = 0; i < 24; i++) {
    const angle = Math.PI * 2 * i / 24;

    addPoint(
      Math.cos(angle) * size * 0.09,
      height * 0.43,
      Math.sin(angle) * size * 0.09,
      silver
    );
  }

  // 顶部连接线
  for (let i = 0; i < 10; i++) {
    addPoint(
      0,
      height * 0.4 + i * 0.012,
      0,
      lightGold
    );
  }

  // 内部铃锤
  for (let i = 0; i < 15; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() * 0.045;

    addPoint(
      Math.cos(angle) * r,
      -height * 0.38 + (Math.random() - 0.5) * 0.04,
      0.035,
      silver
    );
  }

  const geometry = new THREE.BufferGeometry();

  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );

  geometry.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(particleColors, 3)
  );

  const material = new THREE.PointsMaterial({
    size: 0.06,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const points = new THREE.Points(geometry, material);

  return { points, material };
}

// =====================================================
// 11. 装饰物摆放
// =====================================================

// 所有装饰都在树的正面区域，避免跑到树背后
function placeDecoration(object, t, angle, extraScale = 1) {
  const radius =
    RADIUS *
    Math.pow(1 - t, 0.96) *
    0.82;

  const x = Math.sin(angle) * radius;
  const z = Math.cos(angle) * radius;

  const y = t * HEIGHT - HEIGHT / 2;

  object.position.set(x, y, z + 0.08);
  object.rotation.y = angle * 0.3;
  object.scale.setScalar(extraScale);

  tree.add(object);
}

// 礼物盒分布
const giftSettings = [
  { t: 0.16, angle: -0.75, size: 0.68, scale: 1.0 },
  { t: 0.32, angle: 0.68, size: 0.58, scale: 0.9 },
  { t: 0.49, angle: -0.35, size: 0.52, scale: 0.85 },
  { t: 0.63, angle: 0.78, size: 0.43, scale: 0.78 }
];

for (const setting of giftSettings) {
  const group = new THREE.Group();

  const gift = createGiftParticles(setting.size);

  group.add(gift.points);

  placeDecoration(
    group,
    setting.t,
    setting.angle,
    setting.scale
  );

  decorationRecords.push({
    group,
    material: gift.material,
    revealAt: setting.t * 0.85,
    phase: Math.random() * Math.PI * 2,
    type: 'gift'
  });
}

// 铃铛分布
const bellSettings = [
  { t: 0.23, angle: 0.25, size: 0.56, scale: 0.95 },
  { t: 0.38, angle: -0.9, size: 0.52, scale: 0.9 },
  { t: 0.55, angle: 0.92, size: 0.46, scale: 0.85 },
  { t: 0.69, angle: -0.45, size: 0.4, scale: 0.8 },
  { t: 0.78, angle: 0.65, size: 0.35, scale: 0.75 }
];

for (const setting of bellSettings) {
  const group = new THREE.Group();

  const bell = createBellParticles(setting.size);

  group.add(bell.points);

  placeDecoration(
    group,
    setting.t,
    setting.angle,
    setting.scale
  );

  decorationRecords.push({
    group,
    material: bell.material,
    revealAt: setting.t * 0.85,
    phase: Math.random() * Math.PI * 2,
    type: 'bell'
  });
}

// =====================================================
// 12. 星星移动轨迹
// =====================================================

const STAR_TRAIL_SEGMENTS = 1500;
const starTrailPositions = [];

for (let i = 0; i <= STAR_TRAIL_SEGMENTS; i++) {
  const p = spiralPoint(i / STAR_TRAIL_SEGMENTS);

  starTrailPositions.push(p.x, p.y, p.z);
}

const starTrailGeometry = new THREE.BufferGeometry();

starTrailGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(starTrailPositions, 3)
);

starTrailGeometry.setDrawRange(0, 0);

const starTrail = new THREE.Line(
  starTrailGeometry,
  new THREE.LineBasicMaterial({
    color: 0xffdce9,
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);

tree.add(starTrail);

starGroup.position.set(0, -HEIGHT / 2, 0);

// =====================================================
// 13. 星空背景
// =====================================================

const BACKGROUND_STARS = 3000;
const backgroundPositions = [];

for (let i = 0; i < BACKGROUND_STARS; i++) {
  backgroundPositions.push(
    (Math.random() - 0.5) * 85,
    (Math.random() - 0.5) * 55,
    -15 - Math.random() * 35
  );
}

const backgroundGeometry = new THREE.BufferGeometry();

backgroundGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(backgroundPositions, 3)
);

const backgroundStars = new THREE.Points(
  backgroundGeometry,
  new THREE.PointsMaterial({
    color: 0xffdce9,
    size: 0.045,
    transparent: true,
    opacity: 0.7
  })
);

scene.add(backgroundStars);

// =====================================================
// 14. 周围漂浮星尘
// =====================================================

const DUST_COUNT = 1300;
const dustPositions = [];
const dustData = [];

for (let i = 0; i < DUST_COUNT; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 6.2 + Math.random() * 3.5;
  const y = Math.random() * HEIGHT - HEIGHT / 2;

  dustPositions.push(
    Math.cos(angle) * radius,
    y,
    Math.sin(angle) * radius
  );

  dustData.push({
    angle,
    radius,
    y,
    speed: 0.025 + Math.random() * 0.07,
    phase: Math.random() * Math.PI * 2
  });
}

const dustGeometry = new THREE.BufferGeometry();

dustGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(dustPositions, 3)
);

const dust = new THREE.Points(
  dustGeometry,
  new THREE.PointsMaterial({
    color: 0xf3b6ce,
    size: 0.045,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);

scene.add(dust);

// =====================================================
// 15. 飘雪
// =====================================================

const SNOW_COUNT = 600;
const snowPositions = [];

for (let i = 0; i < SNOW_COUNT; i++) {
  snowPositions.push(
    (Math.random() - 0.5) * 30,
    Math.random() * 24 - 12,
    (Math.random() - 0.5) * 22
  );
}

const snowGeometry = new THREE.BufferGeometry();

snowGeometry.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(snowPositions, 3)
);

const snow = new THREE.Points(
  snowGeometry,
  new THREE.PointsMaterial({
    color: 0xfff1f6,
    size: 0.05,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);

scene.add(snow);

// =====================================================
// 16. 两侧背景文字
// =====================================================

const codeLayer = document.createElement('div');

Object.assign(codeLayer.style, {
  position: 'fixed',
  inset: '0',
  zIndex: '1',
  pointerEvents: 'none',
  overflow: 'hidden',
  color: 'rgba(238, 165, 195, 0.12)',
  fontFamily: 'monospace',
  fontSize: '11px',
  lineHeight: '1.8',
  whiteSpace: 'pre'
});

const codeText = `
const christmas = {
  winter: true,
  snow: true,
  sparkle: true,
  light: "silver"
};

function makeAWish() {
  return "Merry Christmas";
}

createStars();
spreadLight();
makeAWish();
`;

const leftCode = document.createElement('div');
leftCode.textContent = codeText;

Object.assign(leftCode.style, {
  position: 'absolute',
  left: '2%',
  top: '20%'
});

const rightCode = document.createElement('div');
rightCode.textContent = codeText;

Object.assign(rightCode.style, {
  position: 'absolute',
  right: '2%',
  top: '40%'
});

codeLayer.appendChild(leftCode);
codeLayer.appendChild(rightCode);

document.body.appendChild(codeLayer);

// =====================================================
// 17. 两行文字：To 楼欣仪 + Merry Christmas
// =====================================================

const greeting = document.createElement('div');
greeting.id = 'christmas-greeting';

Object.assign(greeting.style, {
  position: 'fixed',
  left: '50%',
  top: '50%',
  width: '50%',
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '18px',
  transform: 'translateY(-50%)',
  zIndex: '5',
  pointerEvents: 'none'
});

document.body.appendChild(greeting);

const greetingStyle = document.createElement('style');

greetingStyle.textContent = `
  #christmas-greeting .greeting-line {
    display: flex;
    justify-content: center;
    align-items: center;
    white-space: nowrap;
    color: #fff0f5;
    font-family: Georgia, "Times New Roman", "PingFang SC", sans-serif;
    text-shadow:
      0 0 8px rgba(255,210,228,0.8),
      0 0 20px rgba(239,160,192,0.5);
  }

  #christmas-greeting .greeting-line.name {
    font-size: clamp(18px, 2.1vw, 27px);
    letter-spacing: 4px;
  }

  #christmas-greeting .greeting-line.message {
    font-size: clamp(22px, 3vw, 40px);
    letter-spacing: 3px;
  }

  #christmas-greeting .letter {
    display: inline-block;
    opacity: 0;
    transform: translateY(8px) scale(0.5);
    filter: blur(5px);
    transition:
      opacity 0.45s ease,
      transform 0.55s cubic-bezier(.2,.8,.2,1),
      filter 0.5s ease;
  }

  #christmas-greeting .letter.show {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }

  .christmas-snowflake {
    position: fixed;
    z-index: 6;
    pointer-events: none;
    color: #fff0f5;
    font-size: 12px;
    text-shadow: 0 0 8px #f3b6ce;
    animation: christmas-snow-burst 0.85s ease-out forwards;
  }

  @keyframes christmas-snow-burst {
    0% {
      opacity: 0;
      transform: translate(0,0) scale(0.3) rotate(0deg);
    }
    25% {
      opacity: 1;
    }
    100% {
      opacity: 0;
      transform:
        translate(var(--move-x),var(--move-y))
        scale(1.1)
        rotate(160deg);
    }
  }
`;

document.head.appendChild(greetingStyle);

// 创建两行文字
function createGreetingLine(text, className) {
  const line = document.createElement('div');
  line.className = `greeting-line ${className}`;

  const letters = [];

  for (const char of text) {
    const span = document.createElement('span');

    span.className = 'letter';
    span.textContent = char === ' ' ? '\u00A0' : char;

    line.appendChild(span);
    letters.push(span);
  }

  greeting.appendChild(line);

  return letters;
}

const nameLetters = createGreetingLine(
  'To 楼欣仪',
  'name'
);

const messageLetters = createGreetingLine(
  'Merry Christmas',
  'message'
);

// =====================================================
// 18. 雪花打字机效果
// =====================================================

function createSnowflakeBurst(target) {
  const rect = target.getBoundingClientRect();

  for (let i = 0; i < 5; i++) {
    const snowflake = document.createElement('span');

    snowflake.className = 'christmas-snowflake';
    snowflake.textContent = '❄';

    snowflake.style.left =
      `${rect.left + rect.width / 2}px`;

    snowflake.style.top =
      `${rect.top + rect.height / 2}px`;

    const moveX = (Math.random() - 0.5) * 55;
    const moveY = (Math.random() - 0.5) * 45;

    snowflake.style.setProperty(
      '--move-x',
      `${moveX}px`
    );

    snowflake.style.setProperty(
      '--move-y',
      `${moveY}px`
    );

    document.body.appendChild(snowflake);

    setTimeout(() => {
      snowflake.remove();
    }, 900);
  }
}

function typeLetters(letters, onComplete) {
  let index = 0;

  const typingTimer = setInterval(() => {
    if (index >= letters.length) {
      clearInterval(typingTimer);

      if (onComplete) {
        onComplete();
      }

      return;
    }

    const letter = letters[index];

    letter.classList.add('show');

    if (letter.textContent.trim() !== '') {
      requestAnimationFrame(() => {
        createSnowflakeBurst(letter);
      });
    }

    index++;
  }, 180);
}

function startGreetingTyping() {
  // 先显示 To 楼欣仪
  typeLetters(nameLetters, () => {
    // 第一行结束后稍作停顿，再显示第二行
    setTimeout(() => {
      typeLetters(messageLetters);
    }, 550);
  });
}

// =====================================================
// 19. 辉光效果
// =====================================================

const composer = new EffectComposer(renderer);

composer.addPass(new RenderPass(scene, camera));

const bloom = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.55,
  0.48,
  0.25
);

composer.addPass(bloom);

// =====================================================
// 20. 动画
// =====================================================

let greetingStarted = false;

function animate() {
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();

  const growth = Math.min(elapsed / GROW_TIME, 1);

  // 树身生长
  particleGeometry.setDrawRange(
    0,
    Math.floor(TREE_PARTICLES * growth)
  );

  sparkleGeometry.setDrawRange(
    0,
    Math.floor(SPARKLE_COUNT * growth)
  );

  const visibleHelix = Math.floor(
    (HELIX_SEGMENTS + 1) * growth
  );

  helixGeometry.setDrawRange(0, visibleHelix);

  helixDotGeometry.setDrawRange(
    0,
    Math.floor(HELIX_DOTS * growth)
  );

  // 五角星沿螺旋轨迹上升
  const starProgress = Math.min(
    elapsed / STAR_MOVE_TIME,
    1
  );

  starGroup.position.copy(
    spiralPoint(starProgress)
  );

  starTrailGeometry.setDrawRange(
    0,
    Math.floor(
      (STAR_TRAIL_SEGMENTS + 1) * starProgress
    )
  );

  starGroup.rotation.y =
    Math.sin(elapsed * 1.2) * 0.06;

  starGroup.rotation.z =
    Math.sin(elapsed * 0.35) * 0.04;

  const starScale = Math.min(
    Math.max(elapsed / 0.5, 0),
    1
  );

  const pulse = starProgress >= 1
    ? 1 + Math.sin(elapsed * 2.5) * 0.025
    : 1;

  starGroup.scale.setScalar(
    Math.max(0.001, starScale * pulse)
  );

  starLight.intensity =
    8 + Math.sin(elapsed * 2) * 1;

  // 树身粒子闪烁
  particleMaterial.opacity =
    0.84 + Math.sin(elapsed * 1.5) * 0.05;

  sparkleMaterial.opacity =
    0.65 + (Math.sin(elapsed * 2.6) + 1) * 0.12;

  // 树体轻微旋转
  tree.rotation.y =
    Math.sin(elapsed * 0.12) * 0.08;

  // 礼物盒和铃铛逐渐显现，并轻微闪烁
  decorationRecords.forEach((item) => {
    const visible = growth >= item.revealAt;

    item.group.visible = visible;

    if (visible) {
      const shimmer =
        0.78 + Math.sin(elapsed * 2.2 + item.phase) * 0.15;

      item.material.opacity = shimmer;

      if (item.type === 'bell') {
        item.group.rotation.z =
          Math.sin(elapsed * 1.3 + item.phase) * 0.045;
      }

      if (item.type === 'gift') {
        item.group.rotation.z =
          Math.sin(elapsed * 0.8 + item.phase) * 0.018;
      }
    }
  });

  // 星尘漂浮
  const dustArray = dustGeometry.attributes.position.array;

  dustData.forEach((data, i) => {
    const angle = data.angle + elapsed * data.speed;

    dustArray[i * 3] =
      Math.cos(angle) * data.radius;

    dustArray[i * 3 + 1] =
      data.y + Math.sin(elapsed + data.phase) * 0.1;

    dustArray[i * 3 + 2] =
      Math.sin(angle) * data.radius;
  });

  dustGeometry.attributes.position.needsUpdate = true;

  // 雪花下落
  const snowArray = snowGeometry.attributes.position.array;

  for (let i = 0; i < SNOW_COUNT; i++) {
    snowArray[i * 3 + 1] -= 0.02;
    snowArray[i * 3] += Math.sin(elapsed + i) * 0.001;

    if (snowArray[i * 3 + 1] < -12) {
      snowArray[i * 3 + 1] = 12;
    }
  }

  snowGeometry.attributes.position.needsUpdate = true;

  backgroundStars.rotation.y = elapsed * 0.002;

  // 树身生长完成后，开始两行文字的雪花打字机效果
  if (elapsed >= 9 && !greetingStarted) {
    greetingStarted = true;
    startGreetingTyping();
  }

  composer.render();
}

animate();

// =====================================================
// 21. 窗口尺寸适配
// =====================================================

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  composer.setSize(
    window.innerWidth,
    window.innerHeight
  );

  bloom.resolution.set(
    window.innerWidth,
    window.innerHeight
  );
});
