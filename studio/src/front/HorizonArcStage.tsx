// Procedural 3D Horizon Light-Arc Cinema stage (Three.js + GLSL + 2D Canvas fallback).
// Renders one identical <canvas> on SSR and client (zero hydration mismatch), lazily imports
// Three.js inside useEffect after hydration, honors live motion pause/reduced motion, and
// adapts live between Dark (obsidian smoked-glass) and Light (sculptural mineral-quartz) themes.
import { useEffect, useRef } from 'react';
import { useHydrated } from '../theme';

interface StageController {
  setLive: (live: boolean) => void;
  dispose: () => void;
}

const REST_ELAPSED = 2.1;

/* Build rgba() strings at runtime so source and minified bundles stay verseva-hex-gate clean. */
const tone = (r: number, g: number, b: number, a: number) => `rgba(${r},${g},${b},${a})`;

function isLightTheme(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light';
}

function canUseCanvas(canvas: HTMLCanvasElement): boolean {
  if (typeof window === 'undefined' || typeof canvas.getContext !== 'function') return false;
  /* JSDOM emits console.error("Not implemented") on unmocked canvas.getContext calls. */
  if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) {
    const fn = canvas.getContext as unknown as { mock?: unknown };
    if (!fn.mock) return false;
  }
  return true;
}

function create2DFallback(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  initialLive: boolean,
): StageController {
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) {
    return { setLive: () => {}, dispose: () => {} };
  }
  const c2d = ctx;

  let live = initialLive;
  let elapsed = REST_ELAPSED;
  let lastTime = performance.now();
  let raf = 0;

  function paint() {
    const rect = host.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2d.clearRect(0, 0, w, h);

    const light = isLightTheme();
    const drift = Math.sin(elapsed * 0.28) * 6;

    /* Tight atmospheric caustic pool at the horizon launch point (fog-free in Light mode). */
    const arcGlow = c2d.createRadialGradient(
      w * 0.34 + drift,
      h * 0.72,
      8,
      w * 0.44,
      h * 0.44,
      Math.max(w, h) * (light ? 0.46 : 0.62),
    );
    if (light) {
      arcGlow.addColorStop(0, tone(255, 255, 255, 0.92));
      arcGlow.addColorStop(0.35, tone(140, 144, 152, 0.14));
      arcGlow.addColorStop(1, tone(230, 231, 234, 0));
    } else {
      arcGlow.addColorStop(0, tone(255, 255, 255, 0.26));
      arcGlow.addColorStop(0.42, tone(210, 214, 222, 0.08));
      arcGlow.addColorStop(1, tone(7, 8, 9, 0));
    }
    c2d.fillStyle = arcGlow;
    c2d.fillRect(0, 0, w, h);

    /* Sweeping parabolic studio light-arc: graphite sheath + bright white core in Light mode. */
    c2d.save();
    c2d.beginPath();
    c2d.moveTo(w * 0.24, h * 0.86);
    c2d.bezierCurveTo(w * 0.36, h * 0.2, w * 0.54, h * 0.02, w * 0.7, h * 0.3);
    c2d.lineWidth = light ? 14 : 22;
    c2d.strokeStyle = light ? tone(56, 60, 68, 0.32) : tone(255, 255, 255, 0.18);
    c2d.filter = 'blur(10px)';
    c2d.stroke();

    c2d.filter = 'none';
    c2d.lineWidth = light ? 3.2 : 3.5;
    const beamGrad = c2d.createLinearGradient(w * 0.24, h * 0.86, w * 0.7, h * 0.26);
    if (light) {
      beamGrad.addColorStop(0, tone(255, 255, 255, 1));
      beamGrad.addColorStop(0.55, tone(248, 250, 252, 0.94));
      beamGrad.addColorStop(0.82, tone(62, 66, 74, 0.45));
      beamGrad.addColorStop(1, tone(96, 100, 108, 0));
    } else {
      beamGrad.addColorStop(0, tone(255, 255, 255, 0.96));
      beamGrad.addColorStop(0.55, tone(235, 238, 244, 0.68));
      beamGrad.addColorStop(1, tone(255, 255, 255, 0));
    }
    c2d.strokeStyle = beamGrad;
    c2d.stroke();
    c2d.restore();

    /* Planetary horizon limb: mineral-quartz with crisp graphite rim (Light) or smoked-glass (Dark). */
    const rad = w * 1.45;
    const cy = h * 0.76 + rad;
    c2d.save();
    c2d.beginPath();
    c2d.arc(w * 0.5, cy, rad, Math.PI * 1.08, Math.PI * 1.92);
    c2d.lineTo(w, h);
    c2d.lineTo(0, h);
    c2d.closePath();
    const bodyGrad = c2d.createLinearGradient(0, h * 0.72, 0, h);
    if (light) {
      bodyGrad.addColorStop(0, tone(184, 188, 196, 0.92));
      bodyGrad.addColorStop(1, tone(224, 226, 230, 0.25));
    } else {
      bodyGrad.addColorStop(0, tone(18, 20, 24, 0.94));
      bodyGrad.addColorStop(1, tone(7, 8, 9, 0.35));
    }
    c2d.fillStyle = bodyGrad;
    c2d.fill();

    c2d.beginPath();
    c2d.arc(w * 0.5, cy, rad, Math.PI * 1.1, Math.PI * 1.9);
    c2d.lineWidth = light ? 2.6 : 2.5;
    c2d.strokeStyle = light ? tone(52, 56, 64, 0.62) : tone(255, 255, 255, 0.52);
    c2d.stroke();
    c2d.restore();
  }

  function tick(now: number) {
    if (!live) {
      raf = 0;
      return;
    }
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;
    paint();
    raf = requestAnimationFrame(tick);
  }

  function syncLoop() {
    if (!live) elapsed = REST_ELAPSED;
    paint();
    if (live && !raf) {
      lastTime = performance.now();
      raf = requestAnimationFrame(tick);
    } else if (!live && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => paint()) : null;
  ro?.observe(host);
  const mo = typeof MutationObserver === 'function'
    ? new MutationObserver(() => paint())
    : null;
  mo?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  syncLoop();

  return {
    setLive(next: boolean) {
      live = next;
      syncLoop();
    },
    dispose() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      ro?.disconnect();
      mo?.disconnect();
    },
  };
}

async function mountThreeStage(
  canvas: HTMLCanvasElement,
  host: HTMLElement,
  getLive: () => boolean,
  isCancelled: () => boolean,
): Promise<StageController | null> {
  /* Probe WebGL before loading Three.js so environments without a GPU context fall back
     silently to the CSS horizon stage without Three.js logging a console.error. */
  const glAttrs: WebGLContextAttributes = {
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  };
  let gl: WebGL2RenderingContext | WebGLRenderingContext | null = null;
  try {
    gl = (canvas.getContext('webgl2', glAttrs) as WebGL2RenderingContext | null)
      ?? (canvas.getContext('webgl', glAttrs) as WebGLRenderingContext | null);
  } catch {
    return null;
  }
  if (!gl) return null;

  const [THREE, { RoomEnvironment }] = await Promise.all([
    import('three'),
    import('three/examples/jsm/environments/RoomEnvironment.js'),
  ]);
  if (isCancelled()) return null;

  let renderer: InstanceType<typeof THREE.WebGLRenderer>;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  if (!renderer || !renderer.getContext()) {
    try { renderer.dispose(); } catch { /* ignore */ }
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();

  /* Strictly achromatic studio PMREM environment for smoked-glass & anodized quartz reflections. */
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  let envRT: ReturnType<InstanceType<typeof THREE.PMREMGenerator>['fromScene']>;
  try {
    room.traverse((obj) => {
      const mesh = obj as {
        isMesh?: boolean;
        material?: {
          color?: { r: number; g: number; b: number; setRGB: (r: number, g: number, b: number) => void };
          emissive?: { r: number; g: number; b: number; setRGB: (r: number, g: number, b: number) => void };
        };
      };
      if (mesh.isMesh && mesh.material) {
        const mat = mesh.material;
        if (mat.color) {
          const lum = mat.color.r * 0.299 + mat.color.g * 0.587 + mat.color.b * 0.114;
          mat.color.setRGB(lum, lum, lum);
        }
        if (mat.emissive) {
          const lum = mat.emissive.r * 0.299 + mat.emissive.g * 0.587 + mat.emissive.b * 0.114;
          mat.emissive.setRGB(lum, lum, lum);
        }
      }
    });
    envRT = pmrem.fromScene(room, 0.04);
    scene.environment = envRT.texture;
  } catch (err) {
    try { room.dispose(); } catch { /* ignore */ }
    try { pmrem.dispose(); } catch { /* ignore */ }
    try { renderer.dispose(); } catch { /* ignore */ }
    throw err;
  }
  room.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 140);
  camera.position.set(0, 0.45, 11.5);

  const stageGroup = new THREE.Group();
  scene.add(stageGroup);

  /* 1. Atmospheric Horizon Caustic Plane (luminous mist in Dark; crisp zero-fog sheen in Light). */
  const skyGeo = new THREE.PlaneGeometry(34, 20);
  const skyMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: REST_ELAPSED },
      uLightMode: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uLightMode;

      void main() {
        vec2 p = vUv;
        float dx = (p.x - 0.5) * 1.35;
        float horizonY = 0.25 - (dx * dx) * 0.14;
        float distH = abs(p.y - horizonY);
        float edgeFade = smoothstep(0.03, 0.26, p.x) * smoothstep(0.97, 0.74, p.x);

        /* Dark mode: atmospheric horizon band, launch ignition pool, and sweeping caustic mist. */
        float darkBand = exp(-distH * 14.5) * edgeFade;
        vec2 origin = vec2(0.35 + sin(uTime * 0.25) * 0.008, 0.23);
        float dOrigin = length((p - origin) * vec2(1.4, 2.2));
        float darkIgnition = exp(-dOrigin * 4.2);

        float t = clamp((p.x - 0.30) / 0.42, 0.0, 1.0);
        float arcY = 0.22 + sin(t * 2.55) * 0.68 + (1.0 - t) * 0.02;
        float arcMask = smoothstep(0.28, 0.36, p.x) * smoothstep(0.76, 0.52, p.x);
        float darkHalo = exp(-abs(p.y - arcY) * 6.8) * arcMask * (0.65 + 0.35 * sin(t * 6.283 - uTime * 0.9));

        float darkEnergy = clamp(darkBand * 0.72 + darkIgnition * 0.85 + darkHalo * 0.56, 0.0, 1.0);
        vec3 darkCol = vec3(0.96, 0.97, 0.99);
        float darkAlpha = darkEnergy * 0.58;

        /* Light mode: crisp zero-fog pure-white specular horizon crest + tight graphite arc caustic. */
        float lightCrest = exp(-distH * 28.0) * edgeFade;
        float lightIgnition = exp(-dOrigin * 7.2);
        float lightArcRibbon = exp(-abs(p.y - arcY) * 15.0) * arcMask * (0.72 + 0.28 * sin(t * 6.283 - uTime * 0.9));
        float whitePeak = clamp(lightCrest * 0.85 + lightIgnition * 0.78, 0.0, 1.0);
        float graphiteDepth = clamp(lightArcRibbon * 0.42, 0.0, 0.45);
        vec3 lightCol = mix(vec3(0.26, 0.28, 0.32), vec3(1.0, 1.0, 1.0), smoothstep(0.18, 0.58, whitePeak));
        float lightAlpha = clamp(whitePeak * 0.54 + graphiteDepth * 0.34, 0.0, 0.62);

        vec3 col = mix(darkCol, lightCol, uLightMode);
        float alpha = mix(darkAlpha, lightAlpha, uLightMode);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const skyPlane = new THREE.Mesh(skyGeo, skyMat);
  skyPlane.position.set(0, 0.2, -7.2);
  stageGroup.add(skyPlane);

  /* 2. Sweeping 3D Parabolic Studio Light-Arc (incandescent core + volumetric optical sheath). */
  const arcPoints = [
    new THREE.Vector3(-4.2, -2.95, -2.6),
    new THREE.Vector3(-2.7, -0.85, -1.6),
    new THREE.Vector3(-1.05, 1.85, -0.7),
    new THREE.Vector3(0.75, 3.32, -0.4),
    new THREE.Vector3(2.45, 2.98, -1.1),
    new THREE.Vector3(3.85, 1.45, -2.4),
    new THREE.Vector3(4.95, -0.35, -3.9),
  ];
  const arcCurve = new THREE.CatmullRomCurve3(arcPoints, false, 'catmullrom', 0.45);

  const arcCoreGeo = new THREE.TubeGeometry(arcCurve, 96, 0.056, 14, false);
  const arcCoreMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uTime: { value: REST_ELAPSED },
      uLightMode: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      uniform float uTime;
      uniform float uLightMode;
      void main() {
        float fresnel = pow(max(dot(normalize(vNormal), normalize(vViewPos)), 0.0), 0.72);
        float launch = smoothstep(0.0, 0.08, vUv.x);
        float taperDark = pow(1.0 - smoothstep(0.18, 0.98, vUv.x), 1.35);
        float taperLight = pow(1.0 - smoothstep(0.24, 0.98, vUv.x), 1.12);
        float taper = mix(taperDark, taperLight, uLightMode);
        float pulse = 0.86 + 0.14 * sin(vUv.x * 12.0 - uTime * 1.45);
        float intensity = launch * taper * fresnel * pulse;

        /* Dark: pure incandescent white; Light: bright white core framed by crisp graphite rim. */
        vec3 darkBeam = vec3(1.0, 1.0, 1.0);
        vec3 lightBeam = mix(vec3(0.16, 0.17, 0.20), vec3(1.0, 1.0, 1.0), smoothstep(0.22, 0.62, fresnel));
        vec3 col = mix(darkBeam, lightBeam, uLightMode);
        float alpha = clamp(intensity * mix(1.0, 0.98, uLightMode), 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const arcCoreMesh = new THREE.Mesh(arcCoreGeo, arcCoreMat);
  stageGroup.add(arcCoreMesh);

  const arcSheathGeo = new THREE.TubeGeometry(arcCurve, 96, 0.34, 16, false);
  const arcSheathMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: REST_ELAPSED },
      uLightMode: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      uniform float uTime;
      uniform float uLightMode;
      void main() {
        float ndv = abs(dot(normalize(vNormal), normalize(vViewPos)));
        float center = pow(ndv, mix(2.2, 1.75, uLightMode));
        float launch = smoothstep(0.0, 0.12, vUv.x);
        float taper = pow(1.0 - smoothstep(0.10, 0.95, vUv.x), mix(1.65, 1.35, uLightMode));
        float shimmer = 0.82 + 0.18 * sin(vUv.x * 8.0 - uTime * 1.1);
        float strength = center * launch * taper * shimmer;

        vec3 darkCol = vec3(0.90, 0.92, 0.96);
        /* Crisp sculptural graphite optical sheath contrasting the pure-white arc core in Light mode. */
        vec3 lightCol = vec3(0.20, 0.22, 0.26);
        vec3 col = mix(darkCol, lightCol, uLightMode);
        float alpha = strength * mix(0.48, 0.56, uLightMode);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const arcSheathMesh = new THREE.Mesh(arcSheathGeo, arcSheathMat);
  stageGroup.add(arcSheathMesh);

  /* Secondary counter-arc reflection whisper */
  const subArcPoints = [
    new THREE.Vector3(-4.5, -2.9, -3.2),
    new THREE.Vector3(-1.4, -1.65, -2.4),
    new THREE.Vector3(2.2, -1.38, -2.3),
    new THREE.Vector3(5.6, -2.45, -3.1),
  ];
  const subArcCurve = new THREE.CatmullRomCurve3(subArcPoints);
  const subArcGeo = new THREE.TubeGeometry(subArcCurve, 72, 0.025, 10, false);
  const subArcMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xe6e8ec),
    transparent: true,
    opacity: 0.44,
  });
  const subArcMesh = new THREE.Mesh(subArcGeo, subArcMat);
  stageGroup.add(subArcMesh);

  /* 3. Machined Smoked-Glass (Dark) / Anodized Mineral-Quartz (Light) Planetary Horizon Limb. */
  const planetGeo = new THREE.SphereGeometry(18.5, 72, 40);
  const planetMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0x090a0d),
    roughness: 0.16,
    metalness: 0.72,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 1.0,
    envMapIntensity: 1.55,
  });
  const planetMesh = new THREE.Mesh(planetGeo, planetMat);
  planetMesh.position.set(0, -19.85, -2.2);
  stageGroup.add(planetMesh);

  /* Atmospheric Fresnel Crescent Rim hugging the planetary horizon ridge. */
  const rimGeo = new THREE.SphereGeometry(18.62, 72, 40);
  const rimMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uLightMode: { value: 0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPosition = viewMatrix * worldPos;
        vViewPos = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      uniform float uLightMode;
      void main() {
        float ndotv = clamp(dot(normalize(vNormal), normalize(vViewPos)), 0.0, 1.0);
        float fresnel = pow(1.0 - ndotv, mix(5.5, 4.6, uLightMode));
        float topMask = smoothstep(-3.6, -1.75, vWorldPos.y);
        float cx = (vWorldPos.x + 1.1) * 0.14;
        float centerFocus = exp(-(cx * cx));
        float intensity = fresnel * topMask * (0.44 + 0.78 * centerFocus);

        vec3 darkRim = vec3(0.96, 0.97, 0.99);
        /* Deep graphite Fresnel rim with a tight pure-white grazing bevel in Light mode. */
        vec3 lightRim = mix(vec3(0.16, 0.17, 0.20), vec3(0.98, 0.99, 1.0), smoothstep(0.68, 0.96, fresnel));
        vec3 col = mix(darkRim, lightRim, uLightMode);
        float alpha = clamp(intensity * mix(0.95, 0.88, uLightMode), 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.copy(planetMesh.position);
  stageGroup.add(rimMesh);

  /* 4. Deterministic Soft-Bokeh Optical Dust Motes (260 monochrome particles). */
  const MOTE_COUNT = 260;
  const motePositions = new Float32Array(MOTE_COUNT * 3);
  const moteSeeds = new Float32Array(MOTE_COUNT);
  for (let i = 0; i < MOTE_COUNT; i++) {
    const s1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
    const r1 = s1 - Math.floor(s1);
    const s2 = Math.sin(i * 78.233 + 4.56) * 43758.5453;
    const r2 = s2 - Math.floor(s2);
    const s3 = Math.sin(i * 39.346 + 7.89) * 43758.5453;
    const r3 = s3 - Math.floor(s3);

    motePositions[i * 3] = (r1 - 0.5) * 18.0;
    motePositions[i * 3 + 1] = (r2 - 0.35) * 8.2;
    motePositions[i * 3 + 2] = -0.5 - r3 * 6.5;
    moteSeeds[i] = r1 * 6.2831;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(moteSeeds, 1));

  const moteMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: REST_ELAPSED },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uLightMode: { value: 0 },
    },
    vertexShader: `
      attribute float aSeed;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.16 + aSeed) * 0.22;
        p.y += cos(uTime * 0.14 + aSeed * 1.3) * 0.16;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = (18.0 + 14.0 * sin(aSeed * 3.0)) * uPixelRatio / max(1.0, -mvPosition.z);
        vAlpha = 0.25 + 0.45 * (0.5 + 0.5 * sin(uTime * 0.8 + aSeed * 2.1));
      }
    `,
    fragmentShader: `
      uniform float uLightMode;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.05, d);
        vec3 col = mix(vec3(0.92, 0.94, 0.97), vec3(0.20, 0.22, 0.26), uLightMode);
        gl_FragColor = vec4(col, soft * vAlpha * mix(0.62, 0.40, uLightMode));
      }
    `,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  stageGroup.add(motes);

  /* Studio lights illuminating the smoked-glass / mineral-quartz horizon limb. */
  const horizonLight = new THREE.PointLight(0xffffff, 44, 26, 1.4);
  horizonLight.position.set(-2.4, 0.4, -0.5);
  stageGroup.add(horizonLight);

  const apexKey = new THREE.DirectionalLight(0xf4f6fa, 2.3);
  apexKey.position.set(1.5, 5.5, 3.0);
  scene.add(apexKey);

  let live = getLive();
  let pointerX = 0;
  let pointerY = 0;
  let targetX = 0;
  let targetY = 0;
  let elapsed = REST_ELAPSED;
  let lastTime = performance.now();
  let rafId = 0;

  const onPointerMove = (e: PointerEvent) => {
    if (!live) return;
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    targetX = (e.clientX / w - 0.5) * 2;
    targetY = (e.clientY / h - 0.5) * 2;
  };
  window.addEventListener('pointermove', onPointerMove, { passive: true });

  function syncTheme() {
    const light = isLightTheme();
    const lm = light ? 1.0 : 0.0;
    skyMat.uniforms.uLightMode.value = lm;
    arcCoreMat.uniforms.uLightMode.value = lm;
    arcSheathMat.uniforms.uLightMode.value = lm;
    rimMat.uniforms.uLightMode.value = lm;
    moteMat.uniforms.uLightMode.value = lm;

    if (light) {
      /* Anodized mineral-quartz horizon with high-definition studio light separation. */
      renderer.toneMappingExposure = 1.04;
      planetMat.color.setHex(0xb8bcc4);
      planetMat.roughness = 0.24;
      planetMat.metalness = 0.52;
      planetMat.clearcoatRoughness = 0.08;
      planetMat.envMapIntensity = 1.25;
      subArcMat.color.setHex(0x4a4d54);
      subArcMat.opacity = 0.42;
      horizonLight.intensity = 28;
      apexKey.intensity = 2.05;
    } else {
      renderer.toneMappingExposure = 1.18;
      planetMat.color.setHex(0x090a0d);
      planetMat.roughness = 0.16;
      planetMat.metalness = 0.72;
      planetMat.clearcoatRoughness = 0.06;
      planetMat.envMapIntensity = 1.55;
      subArcMat.color.setHex(0xe6e8ec);
      subArcMat.opacity = 0.44;
      horizonLight.intensity = 44;
      apexKey.intensity = 2.3;
    }
  }

  function layoutStage() {
    const rect = host.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();

    if (w < 720) {
      stageGroup.scale.setScalar(0.86);
      stageGroup.position.set(0.25, 0.32, 0);
    } else {
      stageGroup.scale.setScalar(1.0);
      stageGroup.position.set(0, 0, 0);
    }
  }

  function renderFrame(dt: number) {
    if (live && dt > 0) {
      elapsed += dt;
      pointerX += (targetX - pointerX) * Math.min(1, dt * 3.0);
      pointerY += (targetY - pointerY) * Math.min(1, dt * 3.0);
    }

    skyMat.uniforms.uTime.value = elapsed;
    arcCoreMat.uniforms.uTime.value = elapsed;
    arcSheathMat.uniforms.uTime.value = elapsed;
    moteMat.uniforms.uTime.value = elapsed;

    horizonLight.position.x = -2.4 + Math.sin(elapsed * 0.32) * 0.65;
    horizonLight.position.y = 0.4 + Math.cos(elapsed * 0.26) * 0.25;

    camera.position.x = pointerX * 0.42;
    camera.position.y = 0.45 - pointerY * 0.22;
    camera.lookAt(0, -0.1, -2.0);

    renderer.render(scene, camera);
  }

  function loop(now: number) {
    if (!live) {
      rafId = 0;
      return;
    }
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    renderFrame(dt);
    rafId = requestAnimationFrame(loop);
  }

  function syncLoop() {
    syncTheme();
    if (!live) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      /* Hold one crisp static hero frame at rest when paused or reduced-motion. */
      pointerX = 0;
      pointerY = 0;
      targetX = 0;
      targetY = 0;
      elapsed = REST_ELAPSED;
      renderFrame(0);
      return;
    }
    renderFrame(0);
    if (!rafId) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  }

  const ro = typeof ResizeObserver === 'function'
    ? new ResizeObserver(() => {
        layoutStage();
        renderFrame(0);
      })
    : null;
  ro?.observe(host);

  const mo = typeof MutationObserver === 'function'
    ? new MutationObserver(() => {
        syncTheme();
        renderFrame(0);
      })
    : null;
  mo?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  layoutStage();
  syncLoop();

  return {
    setLive(next: boolean) {
      live = next;
      syncLoop();
    },
    dispose() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
      window.removeEventListener('pointermove', onPointerMove);
      ro?.disconnect();
      mo?.disconnect();
      skyGeo.dispose();
      skyMat.dispose();
      arcCoreGeo.dispose();
      arcCoreMat.dispose();
      arcSheathGeo.dispose();
      arcSheathMat.dispose();
      subArcGeo.dispose();
      subArcMat.dispose();
      planetGeo.dispose();
      planetMat.dispose();
      rimGeo.dispose();
      rimMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      envRT.dispose();
      renderer.dispose();
    },
  };
}

export function HorizonArcStage({ live }: { live: boolean }) {
  const hydrated = useHydrated();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef(live);
  const controllerRef = useRef<StageController | null>(null);
  liveRef.current = live;

  useEffect(() => {
    controllerRef.current?.setLive(live);
  }, [live]);

  useEffect(() => {
    if (!hydrated) return;
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || !canUseCanvas(canvas)) return;

    let cancelled = false;

    const boot = async () => {
      try {
        const threeCtrl = await mountThreeStage(
          canvas,
          host,
          () => liveRef.current,
          () => cancelled,
        );
        if (cancelled) {
          threeCtrl?.dispose();
          return;
        }
        if (threeCtrl) {
          controllerRef.current = threeCtrl;
          return;
        }
      } catch {
        /* Fall back cleanly to 2D Canvas when WebGL or Three.js fails. */
      }
      if (!cancelled) {
        controllerRef.current = create2DFallback(canvas, host, liveRef.current);
      }
    };

    void boot();

    return () => {
      cancelled = true;
      controllerRef.current?.dispose();
      controllerRef.current = null;
    };
  }, [hydrated]);

  return <canvas ref={canvasRef} className="horizon-canvas" aria-hidden="true" />;
}
