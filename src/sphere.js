import * as THREE from 'three';

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 0, 6);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
document.body.appendChild(renderer.domElement);

// ──────────────────────────── 核心球体 ────────────────────────────

const noiseGLSL = `
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }
`;

const coreVertexShader = `
  uniform float uTime;
  uniform float uNoiseScale;
  uniform float uNoiseStrength;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying float vDisplacement;
  varying vec3 vWorldPos;

  ${noiseGLSL}

  void main() {
    vec3 pos = position;
    float noise1 = snoise(pos * uNoiseScale + uTime * 0.4);
    float noise2 = snoise(pos * uNoiseScale * 2.2 - uTime * 0.25);
    float noise3 = snoise(pos * uNoiseScale * 4.5 + uTime * 0.6);
    float displacement = noise1 * uNoiseStrength + noise2 * uNoiseStrength * 0.5 + noise3 * uNoiseStrength * 0.25;
    vec3 newPos = pos + normal * displacement;
    vDisplacement = displacement;
    vNormal = normalize(normalMatrix * normal);
    vWorldPos = newPos;
    vec4 mvPosition = modelViewMatrix * vec4(newPos, 1.0);
    vPosition = mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const coreFragmentShader = `
  uniform float uTime;
  uniform vec3 uColor1;
  uniform vec3 uColor2;
  uniform vec3 uColor3;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying float vDisplacement;
  varying vec3 vWorldPos;

  ${noiseGLSL}

  void main() {
    vec3 viewDir = normalize(-vPosition);
    float fresnel = pow(1.0 - abs(dot(vNormal, viewDir)), 3.0);

    float stripe = snoise(vWorldPos * 6.0 + uTime * 0.15) * 0.5 + 0.5;
    float stripe2 = snoise(vWorldPos * 3.0 - uTime * 0.2) * 0.5 + 0.5;

    vec3 baseColor = mix(uColor1, uColor2, stripe);
    baseColor = mix(baseColor, uColor3, stripe2 * 0.4);

    float highlight = pow(fresnel, 1.5) * 0.6;

    vec3 edgeColor = uColor3;
    vec3 finalColor = mix(baseColor, edgeColor, highlight);

    finalColor += fresnel * 0.3;

    float d = vDisplacement / 0.25;
    finalColor = mix(finalColor, uColor3, d * 0.3);

    float innerGlow = pow(1.0 - fresnel, 5.0) * 0.15;
    finalColor += uColor1 * innerGlow;

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

const coreGeometry = new THREE.SphereGeometry(1.0, 256, 256);
const coreMaterial = new THREE.ShaderMaterial({
  vertexShader: coreVertexShader,
  fragmentShader: coreFragmentShader,
  uniforms: {
    uTime: { value: 0 },
    uNoiseScale: { value: 3.0 },
    uNoiseStrength: { value: 0.15 },
    uColor1: { value: new THREE.Color('#ff2d75') },
    uColor2: { value: new THREE.Color('#3a1cc7') },
    uColor3: { value: new THREE.Color('#00e5ff') },
  },
});
const coreSphere = new THREE.Mesh(coreGeometry, coreMaterial);
scene.add(coreSphere);

// ──────────────────────────── 外层大气光晕 ────────────────────────────

const glowVertexShader = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vPosition = mvPosition.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const glowFragmentShader = `
  uniform float uTime;
  uniform vec3 uGlowColor;
  uniform float uOpacity;
  varying vec3 vNormal;
  varying vec3 vPosition;

  void main() {
    vec3 viewDir = normalize(-vPosition);
    float fresnel = pow(1.0 - abs(dot(vNormal, viewDir)), 2.5);
    float alpha = fresnel * uOpacity;
    float pulse = sin(uTime * 1.5) * 0.2 + 0.8;
    alpha *= pulse;
    gl_FragColor = vec4(uGlowColor, alpha);
  }
`;

const glowGeometry = new THREE.SphereGeometry(1.25, 128, 128);
const glowMaterial = new THREE.ShaderMaterial({
  vertexShader: glowVertexShader,
  fragmentShader: glowFragmentShader,
  uniforms: {
    uTime: { value: 0 },
    uGlowColor: { value: new THREE.Color('#00d4ff') },
    uOpacity: { value: 0.6 },
  },
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const glowSphere = new THREE.Mesh(glowGeometry, glowMaterial);
scene.add(glowSphere);

// ──────────────────────────── 第二层光晕 (更远) ────────────────────────────

const outerGlowMaterial = new THREE.ShaderMaterial({
  vertexShader: glowVertexShader,
  fragmentShader: `
    uniform float uTime;
    uniform vec3 uGlowColor;
    varying vec3 vNormal;
    varying vec3 vPosition;
    void main() {
      vec3 viewDir = normalize(-vPosition);
      float fresnel = pow(1.0 - abs(dot(vNormal, viewDir)), 4.5);
      float alpha = fresnel * 0.25;
      float pulse = sin(uTime * 2.0 + 1.5) * 0.3 + 0.7;
      alpha *= pulse;
      gl_FragColor = vec4(uGlowColor, alpha);
    }
  `,
  uniforms: {
    uTime: { value: 0 },
    uGlowColor: { value: new THREE.Color('#7b2fff') },
  },
  transparent: true,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const outerGlowSphere = new THREE.Mesh(new THREE.SphereGeometry(1.4, 64, 64), outerGlowMaterial);
scene.add(outerGlowSphere);

// ──────────────────────────── 粒子环 ────────────────────────────

function createParticleRing(radius, count, color, tiltX, tiltZ, speed, particleSize) {
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const r = radius + (Math.random() - 0.5) * 0.08;
    positions[i * 3] = Math.cos(angle) * r;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 0.05;
    positions[i * 3 + 2] = Math.sin(angle) * r;
    sizes[i] = Math.random() * particleSize + particleSize * 0.5;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.PointsMaterial({
    color,
    size: particleSize,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    opacity: 0.8,
  });

  const ring = new THREE.Points(geom, mat);
  ring.rotation.x = tiltX;
  ring.rotation.z = tiltZ;
  ring.userData = { speed, radius };
  return ring;
}

const ring1 = createParticleRing(1.55, 400, '#ff4488', Math.PI * 0.35, 0, 0.15, 0.025);
const ring2 = createParticleRing(1.6, 350, '#44aaff', Math.PI * 0.55, Math.PI * 0.3, -0.12, 0.02);
const ring3 = createParticleRing(1.65, 300, '#ff88cc', Math.PI * 0.7, Math.PI * 0.6, 0.18, 0.022);

scene.add(ring1);
scene.add(ring2);
scene.add(ring3);

// ──────────────────────────── 外围漂浮粒子 ────────────────────────────

const floatingCount = 600;
const floatingPositions = new Float32Array(floatingCount * 3);
const floatingColors = new Float32Array(floatingCount * 3);
const floatingData = [];

for (let i = 0; i < floatingCount; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  const r = 1.7 + Math.random() * 1.5;
  floatingPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
  floatingPositions[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * r;
  floatingPositions[i * 3 + 2] = Math.cos(phi) * r;

  const colorChoice = Math.random();
  let cr, cg, cb;
  if (colorChoice < 0.33) { cr = 0.4 + Math.random() * 0.3; cg = 0.1; cb = 0.6 + Math.random() * 0.4; }
  else if (colorChoice < 0.66) { cr = 0.8 + Math.random() * 0.2; cg = 0.2 + Math.random() * 0.2; cb = 0.3; }
  else { cr = 0.3; cg = 0.5 + Math.random() * 0.5; cb = 0.8 + Math.random() * 0.2; }

  floatingColors[i * 3] = cr;
  floatingColors[i * 3 + 1] = cg;
  floatingColors[i * 3 + 2] = cb;

  floatingData.push({
    baseR: r,
    theta,
    phi,
    speed: 0.1 + Math.random() * 0.4,
    verticalSpeed: 0.05 + Math.random() * 0.2,
    pulseSpeed: 1 + Math.random() * 2,
  });
}

const floatingGeom = new THREE.BufferGeometry();
floatingGeom.setAttribute('position', new THREE.BufferAttribute(floatingPositions, 3));
floatingGeom.setAttribute('color', new THREE.BufferAttribute(floatingColors, 3));

const floatingMat = new THREE.PointsMaterial({
  size: 0.015,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  transparent: true,
  opacity: 0.7,
  vertexColors: true,
});

const floatingPoints = new THREE.Points(floatingGeom, floatingMat);
scene.add(floatingPoints);

// ──────────────────────────── 星空背景 ────────────────────────────

const starsCount = 2000;
const starsPositions = new Float32Array(starsCount * 3);
for (let i = 0; i < starsCount; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  const r = 15 + Math.random() * 10;
  starsPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
  starsPositions[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * r;
  starsPositions[i * 3 + 2] = Math.cos(phi) * r;
}
const starsGeom = new THREE.BufferGeometry();
starsGeom.setAttribute('position', new THREE.BufferAttribute(starsPositions, 3));
const starsMat = new THREE.PointsMaterial({
  color: '#ffffff',
  size: 0.03,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  transparent: true,
  opacity: 0.8,
});
const stars = new THREE.Points(starsGeom, starsMat);
scene.add(stars);

// ──────────────────────────── 鼠标交互 ────────────────────────────

const target = new THREE.Group();
target.add(coreSphere);
target.add(glowSphere);
target.add(outerGlowSphere);
target.add(ring1);
target.add(ring2);
target.add(ring3);
target.add(floatingPoints);
scene.add(target);

let isDragging = false;
let prevMouse = { x: 0, y: 0 };
let rotX = 0, rotY = 0;
let targetRotX = 0, targetRotY = 0;
let zoom = 6;
let targetZoom = 6;

window.addEventListener('mousedown', (e) => {
  isDragging = true;
  prevMouse.x = e.clientX;
  prevMouse.y = e.clientY;
});

window.addEventListener('mouseup', () => { isDragging = false; });
window.addEventListener('mouseleave', () => { isDragging = false; });

window.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  const dx = e.clientX - prevMouse.x;
  const dy = e.clientY - prevMouse.y;
  targetRotY += dx * 0.005;
  targetRotX += dy * 0.005;
  targetRotX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, targetRotX));
  prevMouse.x = e.clientX;
  prevMouse.y = e.clientY;
});

window.addEventListener('wheel', (e) => {
  targetZoom += e.deltaY * 0.005;
  targetZoom = Math.max(2.5, Math.min(15, targetZoom));
});

// 触摸支持
window.addEventListener('touchstart', (e) => {
  if (e.touches.length === 1) {
    isDragging = true;
    prevMouse.x = e.touches[0].clientX;
    prevMouse.y = e.touches[0].clientY;
  }
});

window.addEventListener('touchmove', (e) => {
  if (!isDragging || e.touches.length !== 1) return;
  const dx = e.touches[0].clientX - prevMouse.x;
  const dy = e.touches[0].clientY - prevMouse.y;
  targetRotY += dx * 0.005;
  targetRotX += dy * 0.005;
  targetRotX = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, targetRotX));
  prevMouse.x = e.touches[0].clientX;
  prevMouse.y = e.touches[0].clientY;
});

window.addEventListener('touchend', () => { isDragging = false; });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ──────────────────────────── 动画循环 ────────────────────────────

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const elapsed = clock.getElapsedTime();
  const dt = Math.min(clock.getDelta(), 0.1);

  rotX += (targetRotX - rotX) * 3 * dt;
  rotY += (targetRotY - rotY) * 3 * dt;
  zoom += (targetZoom - zoom) * 3 * dt;

  if (!isDragging) {
    targetRotY += 0.15 * dt;
  }

  target.rotation.x = rotX;
  target.rotation.y = rotY;

  camera.position.z = zoom;

  coreMaterial.uniforms.uTime.value = elapsed;
  glowMaterial.uniforms.uTime.value = elapsed;
  outerGlowMaterial.uniforms.uTime.value = elapsed;

  ring1.rotation.y += ring1.userData.speed * dt;
  ring2.rotation.y += ring2.userData.speed * dt;
  ring3.rotation.y += ring3.userData.speed * dt;

  const fPositions = floatingPoints.geometry.attributes.position.array;
  for (let i = 0; i < floatingCount; i++) {
    const data = floatingData[i];
    const r = data.baseR + Math.sin(elapsed * data.pulseSpeed) * 0.1;
    const theta = data.theta + elapsed * data.speed * 0.3;
    const phi = data.phi + Math.sin(elapsed * data.verticalSpeed) * 0.15;
    fPositions[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    fPositions[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * r;
    fPositions[i * 3 + 2] = Math.cos(phi) * r;
  }
  floatingPoints.geometry.attributes.position.needsUpdate = true;

  stars.rotation.y += 0.02 * dt;
  stars.rotation.x += 0.005 * dt;

  renderer.render(scene, camera);
}

animate();
