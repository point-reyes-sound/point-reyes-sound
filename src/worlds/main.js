import * as THREE from "three";
import { QuantumWorldAudio, parseWorldPrompt } from "./audioEngine.js";

// =============================================================================
// 1. SIX MATERIAL WORLDS — SINGLE-WORD EDITORIAL TITLES (TOTAL UI = 4 WORDS)
// =============================================================================
const WORLDS = [
  {
    id: "carbon-diamond",
    title: "Metamorphosis",
    dataUrl: "/worlds-data/carbon_to_diamond_observables.json",
    defaultU: 0.50,
  },
  {
    id: "graphene-dirac",
    title: "Graphene",
    dataUrl: "/worlds-data/graphene_dirac_observables.json",
    defaultU: 5.0 / 7.0,
  },
  {
    id: "diamond-vacancy",
    title: "Vacancy",
    dataUrl: "/worlds-data/diamond_vacancy_observables.json",
    defaultU: 0.14,
  },
  {
    id: "nio-superexchange",
    title: "Superexchange",
    dataUrl: "/worlds-data/nio_superexchange_observables.json",
    defaultU: 0.50,
  },
  {
    id: "sio2-vacancy",
    title: "Silica",
    dataUrl: "/eda_warm_cache/sio2_oxygen_vacancy.json",
    defaultU: 0.36,
  },
  {
    id: "n2-bond",
    title: "Dinitrogen",
    dataUrl: "/worlds-data/n2_p2_qbec_observables.json",
    defaultU: 0.32,
  },
];

// =============================================================================
// 2. DOM REFERENCES & AUDIO ENGINE
// =============================================================================
const canvas = document.getElementById("world-canvas");
const veilEl = document.getElementById("genesis-veil");
const worldNameEl = document.getElementById("world-name");
const whisperEl = document.getElementById("transcript-whisper");

const btnSound = document.getElementById("btn-sound");
const soundSvg = document.getElementById("sound-svg");
const btnRecord = document.getElementById("btn-record");
const btnShare = document.getElementById("btn-share");
const shareSvg = document.getElementById("share-svg");

const btnPrev = document.getElementById("btn-prev");
const btnNext = document.getElementById("btn-next");
const btnPlay = document.getElementById("btn-play");
const playSvg = document.getElementById("play-svg");
const coordSlider = document.getElementById("coord-slider");

const orbShell = document.getElementById("orb-shell");
const orbHalo = document.getElementById("orb-halo");
const btnMic = document.getElementById("btn-mic");
const speakCue = document.getElementById("speak-cue");
const silentForm = document.getElementById("silent-form");
const silentInput = document.getElementById("silent-input");
const dotsEl = document.getElementById("dots");

const audio = new QuantumWorldAudio();

function syncSoundUI() {
  btnSound.classList.toggle("is-active", audio.enabled);
  soundSvg.innerHTML = audio.enabled
    ? '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>'
    : '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="22" y1="9" x2="16" y2="15"></line><line x1="16" y1="9" x2="22" y2="15"></line>';
}

function syncPlayUI() {
  playSvg.innerHTML = isPlaying
    ? '<rect x="5" y="4" width="5" height="16" rx="1"></rect><rect x="14" y="4" width="5" height="16" rx="1"></rect>'
    : '<polygon points="6 4 20 12 6 20 6 4"></polygon>';
}

function unlockAudio() {
  if (!audio.enabled) {
    audio.setEnabled(true);
    syncSoundUI();
  } else {
    audio.ensureContext();
  }
}

btnSound.addEventListener("click", () => {
  audio.toggle();
  syncSoundUI();
  window.prsTrack?.("worlds_sound_toggle", { enabled: String(audio.enabled) });
});

// =============================================================================
// 3. THREE.JS WEBGL2 RENDERER, AXES & UNIFIED WIGNER FLUID SHADER
// =============================================================================
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: "high-performance",
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setClearColor(0x000000, 1.0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const canFloatLinear =
  renderer.capabilities.isWebGL2 && Boolean(renderer.extensions.get("OES_texture_float_linear"));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(33.5, 4 / 3, 0.1, 80.0);

const keyLight = new THREE.DirectionalLight(0xeef6ff, 2.35);
keyLight.position.set(5.2, 9.5, 6.2);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x7caeff, 1.2);
fillLight.position.set(-4.8, 7.2, -4.8);
scene.add(fillLight);

const crimsonRim = new THREE.DirectionalLight(0xd81848, 0.95);
crimsonRim.position.set(0, -3.2, 3.5);
scene.add(crimsonRim);

scene.add(new THREE.AmbientLight(0x3a4a78, 1.12));

// Minimalist luminous 3D phase-space plane & coordinate ring (zero text)
{
  const axisGroup = new THREE.Group();
  scene.add(axisGroup);

  const gridPos = [];
  const gridCols = [];
  const G_MAX = 4.6;
  const G_STEP = 0.80;
  for (let v = -G_MAX; v <= G_MAX + 1e-4; v += G_STEP) {
    if (Math.abs(v) < 0.01) continue;
    const fade = Math.exp(-(v * v) / 13.5) * 0.19;
    gridPos.push(-G_MAX, -0.015, v, G_MAX, -0.015, v);
    gridCols.push(fade * 0.35, fade * 0.82, fade * 1.05, fade * 0.35, fade * 0.82, fade * 1.05);
    gridPos.push(v, -0.015, -G_MAX, v, -0.015, G_MAX);
    gridCols.push(fade * 0.95, fade * 0.30, fade * 0.60, fade * 0.95, fade * 0.30, fade * 0.60);
  }
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute("position", new THREE.Float32BufferAttribute(gridPos, 3));
  gridGeo.setAttribute("color", new THREE.Float32BufferAttribute(gridCols, 3));
  axisGroup.add(
    new THREE.LineSegments(
      gridGeo,
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.72 })
    )
  );

  const ringPts = [];
  for (let i = 0; i <= 180; i++) {
    const a = (i / 180) * Math.PI * 2.0;
    ringPts.push(new THREE.Vector3(3.22 * Math.cos(a), 0.004, 3.22 * Math.sin(a)));
  }
  axisGroup.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(ringPts),
      new THREE.LineBasicMaterial({ color: 0x5c88e8, transparent: true, opacity: 0.32 })
    )
  );
}

// Sculpted Circular Wigner Fluid Disc
const WIGNER_R = 3.16;
const radSegs = 152;
const angSegs = 224;
const wignerGeo = (() => {
  const pos = [];
  const idx = [];
  for (let ir = 0; ir <= radSegs; ir++) {
    const r = (ir / radSegs) * WIGNER_R;
    for (let ia = 0; ia <= angSegs; ia++) {
      const a = (ia / angSegs) * Math.PI * 2.0;
      pos.push(r * Math.cos(a), 0.0, -r * Math.sin(a));
    }
  }
  const stride = angSegs + 1;
  for (let ir = 0; ir < radSegs; ir++) {
    for (let ia = 0; ia < angSegs; ia++) {
      const a = ir * stride + ia;
      const b = (ir + 1) * stride + ia;
      const c = (ir + 1) * stride + (ia + 1);
      const d = ir * stride + (ia + 1);
      idx.push(a, b, d, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
})();

const dummyTex = (() => {
  const arr = canFloatLinear ? new Float32Array(16) : new Uint16Array(16);
  const t = new THREE.DataTexture(arr, 2, 2, THREE.RGBAFormat, canFloatLinear ? THREE.FloatType : THREE.HalfFloatType);
  t.needsUpdate = true;
  return t;
})();

const wignerUniforms = {
  uMode: { value: 0.0 },
  uWignerTexA: { value: dummyTex },
  uWignerTexB: { value: dummyTex },
  uTexRes: { value: new THREE.Vector2(64, 64) },
  uBlend: { value: 0.0 },
  uTimeU: { value: 0.0 },
  uXi: { value: 0.0 },
  uHalfZ: { value: 0.55 },
  uSigOrd: { value: 0.90 },
  uPiOrd: { value: 0.80 },
};

const wignerCommonGLSL = `
  uniform float uMode;
  uniform sampler2D uWignerTexA;
  uniform sampler2D uWignerTexB;
  uniform vec2 uTexRes;
  uniform float uBlend;
  uniform float uTimeU;
  uniform float uXi;
  uniform float uHalfZ;
  uniform float uSigOrd;
  uniform float uPiOrd;

  const float TWO_PI = 6.28318530718;

  float sampleGridSmooth(sampler2D tex, vec2 uv) {
    vec2 du = vec2(1.0 / max(uTexRes.x, 2.0), 0.0);
    vec2 dv = vec2(0.0, 1.0 / max(uTexRes.y, 2.0));
    float c  = texture2D(tex, uv).r;
    float px = texture2D(tex, uv + du).r;
    float mx = texture2D(tex, uv - du).r;
    float py = texture2D(tex, uv + dv).r;
    float my = texture2D(tex, uv - dv).r;
    return 0.44 * c + 0.14 * (px + mx + py + my);
  }

  void evalWignerField(vec2 p, out float H, out float W, out float domMask) {
    float rOrig = length(p);
    domMask = 0.5 * (1.0 - tanh((rOrig - 2.94) / 0.20));

    if (uMode < 0.5) {
      float breathAmp = 0.014 * (1.0 - 0.5 * uXi);
      float breath = 1.0 + breathAmp * sin(TWO_PI * 3.0 * uTimeU);
      vec2 uv = clamp((p * vec2(1.0, breath) / 2.88) * 0.5 + 0.5, 0.006, 0.994);
      float wRaw = mix(sampleGridSmooth(uWignerTexA, uv), sampleGridSmooth(uWignerTexB, uv), uBlend);
      W = domMask * (1.42 * tanh(wRaw * 1.15 / 1.42));
    } else {
      float phi = TWO_PI * uTimeU;
      float beat = sin(16.0 * phi);
      float zEff = p.x;
      float pzEff = p.y * (1.0 + 0.024 * beat * (0.35 + 0.65 * uXi));
      float zN = uHalfZ;
      float sigZ = mix(0.54, 0.40, uXi);
      float sigP = mix(0.76, 0.56, uXi);
      float lobeL = exp(-((zEff + zN) * (zEff + zN)) / (2.0 * sigZ * sigZ) - (pzEff * pzEff) / (2.0 * sigP * sigP));
      float lobeR = exp(-((zEff - zN) * (zEff - zN)) / (2.0 * sigZ * sigZ) - (pzEff * pzEff) / (2.0 * sigP * sigP));
      float sigmaBridge = uSigOrd * 0.96 * exp(-(zEff * zEff) / (2.0 * 0.46 * 0.46) - (pzEff * pzEff) / (2.0 * 0.50 * 0.50));
      float piShoulder = uPiOrd * 0.62 * (
        exp(-(zEff * zEff) / (2.0 * 0.52 * 0.52) - pow(pzEff - 1.08, 2.0) / (2.0 * 0.36 * 0.36)) +
        exp(-(zEff * zEff) / (2.0 * 0.52 * 0.52) - pow(pzEff + 1.08, 2.0) / (2.0 * 0.36 * 0.36))
      );
      float chasmW = 0.34 + 0.28 * uXi;
      float envChasm = exp(-(zEff * zEff) / (2.0 * chasmW * chasmW) - (pzEff * pzEff) / (2.0 * 1.65 * 1.65));
      float kFringe = 1.85 + 2.35 * zN;
      float phaseDrift = 0.28 * sin(2.0 * phi);
      float wInterf = -(0.18 + 1.32 * uXi) * envChasm * cos(kFringe * pzEff + phaseDrift);
      float envFlankL = exp(-((zEff + zN) * (zEff + zN)) / (2.0 * 0.58 * 0.58)) * (1.0 - exp(-(pzEff * pzEff) / 0.55)) * exp(-(pzEff * pzEff) / 3.4);
      float envFlankR = exp(-((zEff - zN) * (zEff - zN)) / (2.0 * 0.58 * 0.58)) * (1.0 - exp(-(pzEff * pzEff) / 0.55)) * exp(-(pzEff * pzEff) / 3.4);
      float wFlankNeg = -(0.28 + 0.44 * uXi) * (envFlankL + envFlankR) * (0.65 + 0.35 * cos(2.2 * pzEff - phaseDrift));
      float Wpos = (0.78 + 0.46 * uXi) * (lobeL + lobeR) + sigmaBridge + piShoulder;
      W = 1.48 * tanh((domMask * (Wpos + wInterf + wFlankNeg)) / 1.48);
    }

    float baseDisc = 0.16 * domMask;
    H = max(0.0, baseDisc + domMask * (0.78 * pow(max(W, 0.0), 0.92) - 0.25 * pow(max(-W, 0.0), 0.94)));
  }
`;

scene.add(
  new THREE.Mesh(
    wignerGeo,
    new THREE.ShaderMaterial({
      uniforms: wignerUniforms,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vPhase;
        varying vec3 vWorldPos;
        ${wignerCommonGLSL}
        void main() {
          vec2 p = vec2(position.x, -position.z);
          float H, W, dm;
          evalWignerField(p, H, W, dm);
          vec4 wp = modelMatrix * vec4(position.x, H, position.z, 1.0);
          vWorldPos = wp.xyz;
          vPhase = p;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec2 vPhase;
        varying vec3 vWorldPos;
        ${wignerCommonGLSL}

        vec3 palette(float w) {
          vec3 cRosePink  = vec3(0.98, 0.42, 0.62);
          vec3 cBeaconCri = vec3(0.86, 0.09, 0.28);
          vec3 cBurgundy  = vec3(0.46, 0.04, 0.18);
          vec3 cRoyalSea  = vec3(0.05, 0.13, 0.36);
          vec3 cLunarMist = vec3(0.24, 0.40, 0.68);
          vec3 cMoonBlue  = vec3(0.64, 0.80, 0.96);
          vec3 cMoonPearl = vec3(0.93, 0.97, 1.00);
          if (w < -0.78) return mix(cRosePink,  cBeaconCri, smoothstep(-1.32, -0.78, w));
          if (w < -0.20) return mix(cBeaconCri, cBurgundy,  smoothstep(-0.78, -0.20, w));
          if (w <  0.00) return mix(cBurgundy,  cRoyalSea,  smoothstep(-0.20,  0.00, w));
          if (w <  0.22) return mix(cRoyalSea,  cLunarMist, smoothstep( 0.00,  0.22, w));
          if (w <  0.64) return mix(cLunarMist, cMoonBlue,  smoothstep( 0.22,  0.64, w));
          return mix(cMoonBlue, cMoonPearl, smoothstep(0.64, 1.16, w));
        }

        void main() {
          float eps = 0.024;
          float H0, W0, m0, Hx1, Hx0, Hy1, Hy0, tW, tM;
          evalWignerField(vPhase, H0, W0, m0);
          evalWignerField(vPhase + vec2(eps, 0.0), Hx1, tW, tM);
          evalWignerField(vPhase - vec2(eps, 0.0), Hx0, tW, tM);
          evalWignerField(vPhase + vec2(0.0, eps), Hy1, tW, tM);
          evalWignerField(vPhase - vec2(0.0, eps), Hy0, tW, tM);

          vec3 N = normalize(vec3(-(Hx1 - Hx0) / (2.0 * eps), 1.0, (Hy1 - Hy0) / (2.0 * eps)));
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 baseCol = palette(W0);

          float cPhase = W0 * 4.2;
          float cDist = abs(fract(cPhase - 0.5) - 0.5) / max(fwidth(cPhase), 0.0006);
          float contour = (1.0 - smoothstep(0.65, 1.75, cDist)) * smoothstep(0.09, 0.24, abs(W0)) * m0;
          float zDist = abs(W0) / max(fwidth(W0), 0.0006);
          float zeroLine = (1.0 - smoothstep(0.8, 2.0, zDist)) * m0;

          vec3 L1 = normalize(vec3(-0.45, 0.76, 0.48));
          vec3 L2 = normalize(vec3(0.62, 0.72, -0.36));
          float nd1 = max(dot(N, L1), 0.0);
          float nd2 = max(dot(N, L2), 0.0);
          float sp1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 56.0);
          float sp2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 24.0);
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

          float edgeAO = clamp(m0 * 1.15, 0.0, 1.0);
          float diff = (0.40 + 0.56 * nd1 + 0.24 * nd2) * edgeAO;
          float crestGlow = clamp((W0 - 0.18) * 0.28, 0.0, 0.26) * edgeAO;
          float negGlow = clamp((-W0 - 0.10) * 0.36, 0.0, 0.36) * edgeAO;

          vec3 col = baseCol * (diff + crestGlow)
                   + vec3(0.92, 0.14, 0.36) * negGlow * 0.46
                   + vec3(0.92, 0.97, 1.00) * (0.50 * sp1 + 0.20 * sp2) * edgeAO
                   + vec3(0.42, 0.68, 1.00) * 0.20 * fresnel * edgeAO
                   + vec3(0.84, 0.93, 1.00) * 0.12 * contour
                   + vec3(0.96, 0.78, 0.88) * 0.15 * zeroLine;

          gl_FragColor = vec4(mix(vec3(0.0), col, smoothstep(0.02, 0.18, m0)), 1.0);
        }
      `,
    })
  )
);

// =============================================================================
// 4. SHARED HELPERS & 6 QUANTUM MATERIAL WORLD BUILDERS
// =============================================================================
const worldRoot = new THREE.Group();
scene.add(worldRoot);

const upVec = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
function placeCyl(mesh, p1, p2, rScale = 1.0) {
  _dir.subVectors(p2, p1);
  const len = _dir.length();
  _mid.addVectors(p1, p2).multiplyScalar(0.5);
  mesh.position.copy(_mid);
  mesh.scale.set(rScale, Math.max(0.01, len), rScale);
  if (len > 1e-5) mesh.quaternion.setFromUnitVectors(upVec, _dir.normalize());
}

function buildWignerDataTexture(W_pr, nr, np, posRef) {
  const len = nr * np * 4;
  if (canFloatLinear) {
    const buf = new Float32Array(len);
    for (let ip = 0; ip < np; ip++) {
      const row = W_pr[ip];
      for (let ir = 0; ir < nr; ir++) {
        const val = row[ir] / posRef;
        const ws = val >= 0.0 ? val : val * 2.15;
        const i = (ip * nr + ir) * 4;
        buf[i] = ws; buf[i + 1] = ws; buf[i + 2] = ws; buf[i + 3] = 1.0;
      }
    }
    const tex = new THREE.DataTexture(buf, nr, np, THREE.RGBAFormat, THREE.FloatType);
    tex.minFilter = tex.magFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return tex;
  }
  const buf = new Uint16Array(len);
  const oneH = THREE.DataUtils.toHalfFloat(1.0);
  for (let ip = 0; ip < np; ip++) {
    const row = W_pr[ip];
    for (let ir = 0; ir < nr; ir++) {
      const val = row[ir] / posRef;
      const ws = THREE.DataUtils.toHalfFloat(Math.max(-4.0, Math.min(4.0, val >= 0.0 ? val : val * 2.15)));
      const i = (ip * nr + ir) * 4;
      buf[i] = ws; buf[i + 1] = ws; buf[i + 2] = ws; buf[i + 3] = oneH;
    }
  }
  const tex = new THREE.DataTexture(buf, nr, np, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

const dataCache = new Map();
const builtWorlds = new Map();

async function loadWorldController(meta) {
  if (builtWorlds.has(meta.id)) return builtWorlds.get(meta.id);
  let raw = dataCache.get(meta.dataUrl);
  if (!raw) {
    const r = await fetch(meta.dataUrl);
    raw = await r.json();
    dataCache.set(meta.dataUrl, raw);
  }
  const group = new THREE.Group();
  let ctrl;
  if (meta.id === "carbon-diamond") ctrl = buildCarbonDiamondWorld(group, raw);
  else if (meta.id === "graphene-dirac") ctrl = buildGrapheneWorld(group, raw);
  else if (meta.id === "diamond-vacancy") ctrl = buildDiamondVacancyWorld(group, raw);
  else if (meta.id === "nio-superexchange") ctrl = buildNioWorld(group, raw);
  else if (meta.id === "sio2-vacancy") ctrl = buildSio2World(group, raw);
  else ctrl = buildN2World(group, raw);
  const entry = { group, ...ctrl };
  builtWorlds.set(meta.id, entry);
  return entry;
}

// --- WORLD 01: METAMORPHOSIS (CARBON -> DIAMOND WITH BLOOMING PERIODIC HALO) ---
function buildCarbonDiamondWorld(root, DATA) {
  const FRAMES = DATA.frames, NF = FRAMES.length;
  const texs = FRAMES.map((f) => buildWignerDataTexture(f.W_pr, DATA.nr, DATA.np, Math.max(DATA.w_global_max, 0.05) * 0.72));

  const mol = new THREE.Group();
  mol.position.set(0, 2.28, 0);
  root.add(mol);

  const diaFr = FRAMES[NF - 1], aDia = diaFr.a_ang;
  const diaFrac = diaFr.coords_ang.map((c) => [c[0] / aDia, c[1] / aDia, c[2] / aDia]);
  const unwrapped = FRAMES.map((fr) => {
    const a = fr.a_ang;
    const coords = fr.coords_ang.map((c, ai) =>
      [0, 1, 2].map((d) => {
        let df = c[d] / a - diaFrac[ai][d];
        df -= Math.round(df);
        return (diaFrac[ai][d] + df) * a;
      })
    );
    return { a_ang: a, coords_ang: coords, r_mid_ang: [0, 1, 2].map((d) => 0.5 * (coords[0][d] + coords[1][d])) };
  });

  const eX = new THREE.Vector3(1, 1, 1).normalize();
  const eZ = new THREE.Vector3().crossVectors(eX, new THREE.Vector3(0, 1, -1).normalize()).normalize();
  const eY = new THREE.Vector3().crossVectors(eZ, eX).normalize();
  const toScene = (pt, mid) => {
    const dx = pt[0] - mid[0], dy = pt[1] - mid[1], dz = pt[2] - mid[2], sc = 0.54;
    return new THREE.Vector3(
      (dx * eX.x + dy * eX.y + dz * eX.z) * sc,
      (dx * eY.x + dy * eY.y + dz * eY.z) * sc,
      (dx * eZ.x + dy * eZ.y + dz * eZ.z) * sc
    );
  };

  const uDia = unwrapped[NF - 1], midDia = uDia.r_mid_ang;
  const rawSpecs = [];
  for (let sx = -1; sx <= 1; sx++) {
    for (let sy = -1; sy <= 1; sy++) {
      for (let sz = -1; sz <= 1; sz++) {
        for (let ai = 0; ai < 8; ai++) {
          const p = [
            uDia.coords_ang[ai][0] + sx * aDia,
            uDia.coords_ang[ai][1] + sy * aDia,
            uDia.coords_ang[ai][2] + sz * aDia,
          ];
          if (Math.hypot(p[0] - midDia[0], p[1] - midDia[1], p[2] - midDia[2]) <= 2.86) {
            const isCentral = sx === 0 && sy === 0 && sz === 0 && ai <= 1 ? ai : -1;
            rawSpecs.push({ ai, sx, sy, sz, isCentral, pDia: p });
          }
        }
      }
    }
  }
  const deg = new Array(rawSpecs.length).fill(0);
  for (let i = 0; i < rawSpecs.length; i++) {
    for (let j = i + 1; j < rawSpecs.length; j++) {
      const d = Math.hypot(
        rawSpecs[i].pDia[0] - rawSpecs[j].pDia[0],
        rawSpecs[i].pDia[1] - rawSpecs[j].pDia[1],
        rawSpecs[i].pDia[2] - rawSpecs[j].pDia[2]
      );
      if (d < 1.72) { deg[i]++; deg[j]++; }
    }
  }
  const specs = rawSpecs.filter((s, i) => s.isCentral >= 0 || deg[i] >= 2);
  const bondPairs = [];
  for (let i = 0; i < specs.length; i++) {
    for (let j = i + 1; j < specs.length; j++) {
      const dDia = Math.hypot(
        specs[i].pDia[0] - specs[j].pDia[0],
        specs[i].pDia[1] - specs[j].pDia[1],
        specs[i].pDia[2] - specs[j].pDia[2]
      );
      if (dDia < 1.72) bondPairs.push({ i, j });
    }
  }

  const cCenterGeo = new THREE.SphereGeometry(0.185, 32, 24);
  const cOuterGeo = new THREE.SphereGeometry(0.145, 26, 20);
  const cCenterMat = new THREE.MeshPhysicalMaterial({
    color: 0xeef7ff, roughness: 0.12, metalness: 0.22, clearcoat: 0.92,
    emissive: 0x4b82e0, emissiveIntensity: 0.42,
  });
  const cOuterMat = new THREE.MeshPhysicalMaterial({
    color: 0xa4c6ea, roughness: 0.20, metalness: 0.22, clearcoat: 0.78,
    emissive: 0x264b8c, emissiveIntensity: 0.28,
  });
  const atomMeshes = specs.map((sp) => {
    const m = new THREE.Mesh(sp.isCentral >= 0 ? cCenterGeo : cOuterGeo, sp.isCentral >= 0 ? cCenterMat : cOuterMat);
    mol.add(m);
    return m;
  });

  const cylGeo = new THREE.CylinderGeometry(0.036, 0.036, 1.0, 14);
  const bondMeshes = bondPairs.map(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xe4f2ff, roughness: 0.14, metalness: 0.18, clearcoat: 0.88,
      emissive: 0x4c82dc, emissiveIntensity: 0.40, transparent: true, opacity: 0.90,
    });
    const m = new THREE.Mesh(cylGeo, mat);
    mol.add(m);
    return m;
  });

  // Subtle translucent periodic Bloch halo blooming near diamond lock
  const coreKeys = new Set(specs.map((sp) => `${sp.ai},${sp.sx},${sp.sy},${sp.sz}`));
  const haloItems = [];
  for (let sx = -2; sx <= 2; sx++) {
    for (let sy = -2; sy <= 2; sy++) {
      for (let sz = -2; sz <= 2; sz++) {
        for (let ai = 0; ai < 8; ai++) {
          if (coreKeys.has(`${ai},${sx},${sy},${sz}`)) continue;
          const p = [
            uDia.coords_ang[ai][0] + sx * aDia,
            uDia.coords_ang[ai][1] + sy * aDia,
            uDia.coords_ang[ai][2] + sz * aDia,
          ];
          const dist = Math.hypot(p[0] - midDia[0], p[1] - midDia[1], p[2] - midDia[2]);
          if (dist <= 4.75) {
            const sPt = toScene(p, midDia);
            if (sPt.y > 1.38 || sPt.y < -1.18) continue;
            const rn = Math.max(0, Math.min(1, (dist - 2.4) / 2.35));
            const mat = new THREE.MeshPhysicalMaterial({
              color: 0xdcf0ff, roughness: 0.18, emissive: 0x4c84dc, emissiveIntensity: 0.32,
              transparent: true, opacity: 0, depthWrite: false,
            });
            const m = new THREE.Mesh(cOuterGeo, mat);
            m.position.copy(sPt);
            m.scale.setScalar(0.80 - 0.18 * rn);
            mol.add(m);
            haloItems.push({ mat, fade: Math.exp(-rn * rn * 3.0) });
          }
        }
      }
    }
  }

  return {
    update(u, timeSec) {
      const s = 1.0 - Math.abs(2.0 * u - 1.0);
      const fIdx = s * (NF - 1);
      const i0 = Math.min(NF - 1, Math.floor(fIdx));
      const i1 = Math.min(NF - 1, i0 + 1);
      const frac = fIdx - i0;

      wignerUniforms.uMode.value = 0.0;
      wignerUniforms.uTexRes.value.set(DATA.nr, DATA.np);
      wignerUniforms.uWignerTexA.value = texs[i0];
      wignerUniforms.uWignerTexB.value = texs[i1];
      wignerUniforms.uBlend.value = frac;
      wignerUniforms.uTimeU.value = timeSec * 0.06;
      wignerUniforms.uXi.value = s;

      const u0 = unwrapped[i0], u1 = unwrapped[i1];
      const aCur = u0.a_ang * (1 - frac) + u1.a_ang * frac;
      const midCur = [0, 1, 2].map((d) => u0.r_mid_ang[d] * (1 - frac) + u1.r_mid_ang[d] * frac);

      const pts = specs.map((sp, idx) => {
        const c0 = u0.coords_ang[sp.ai], c1 = u1.coords_ang[sp.ai];
        const p = [
          c0[0] * (1 - frac) + c1[0] * frac + sp.sx * aCur,
          c0[1] * (1 - frac) + c1[1] * frac + sp.sy * aCur,
          c0[2] * (1 - frac) + c1[2] * frac + sp.sz * aCur,
        ];
        const scPt = toScene(p, midCur);
        atomMeshes[idx].position.copy(scPt);
        return { p, scPt };
      });

      cOuterMat.color.setRGB(0.42 + 0.44 * s, 0.50 + 0.42 * s, 0.64 + 0.34 * s);
      bondPairs.forEach((bp, idx) => {
        const bm = bondMeshes[idx];
        const pA = pts[bp.i], pB = pts[bp.j];
        const dAng = Math.hypot(pA.p[0] - pB.p[0], pA.p[1] - pB.p[1], pA.p[2] - pB.p[2]);
        const vis = Math.max(0, Math.min(1, (2.32 - dAng) / 0.58));
        bm.visible = vis > 0.02;
        bm.material.opacity = 0.88 * vis;
        placeCyl(bm, pA.scPt, pB.scPt, 0.68 + 0.36 * vis);
      });

      const haloGain = Math.max(0, (s - 0.55) / 0.45);
      for (const hi of haloItems) {
        hi.mat.opacity = 0.24 * hi.fade * haloGain;
      }

      mol.position.y = 2.24 + 0.07 * Math.sin(timeSec * 0.9);
      return s;
    },
  };
}

// --- WORLD 02: GRAPHENE ---
function buildGrapheneWorld(root, DATA) {
  const FRAMES = DATA.frames, NF = FRAMES.length;
  const texs = FRAMES.map((f) => buildWignerDataTexture(f.W_pr, DATA.nr, DATA.np, Math.max(DATA.w_global_max, 0.05) * 0.68));
  const mol = new THREE.Group();
  mol.position.set(0, 2.38, 0);
  mol.rotation.x = 0.32;
  root.add(mol);

  const a1 = DATA.a1_ang, a2 = DATA.a2_ang;
  const rB0 = [(a1[0] + a2[0]) / 3, (a1[1] + a2[1]) / 3];
  const midX = 0.5 * rB0[0], midY = 0.5 * rB0[1], SC = 0.66;
  const coreAtoms = [];
  for (let i = -3; i <= 3; i++) {
    for (let j = -3; j <= 3; j++) {
      for (let sub = 0; sub < 2; sub++) {
        const b = sub === 0 ? [0, 0] : rB0;
        const x = b[0] + i * a1[0] + j * a2[0] - midX;
        const y = b[1] + i * a1[1] + j * a2[1] - midY;
        if (Math.hypot(x, y) <= 3.65) {
          coreAtoms.push({ x, y, isCenter: i === 0 && j === 0, pos: new THREE.Vector3(x * SC, 0, -y * SC) });
        }
      }
    }
  }
  const cCenterGeo = new THREE.SphereGeometry(0.21, 30, 22);
  const cOuterGeo = new THREE.SphereGeometry(0.155, 24, 18);
  const cylGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.0, 14);
  const cCenterMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf4ff, roughness: 0.14, metalness: 0.18, clearcoat: 0.9,
    emissive: 0x4882e0, emissiveIntensity: 0.38,
  });
  const cOuterMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2d8f2, roughness: 0.22, metalness: 0.22, clearcoat: 0.7,
    emissive: 0x264888, emissiveIntensity: 0.22, transparent: true, opacity: 0.85,
  });
  coreAtoms.forEach((at) => {
    const m = new THREE.Mesh(at.isCenter ? cCenterGeo : cOuterGeo, at.isCenter ? cCenterMat : cOuterMat);
    m.position.copy(at.pos);
    mol.add(m);
  });
  const bondMatCenter = new THREE.MeshPhysicalMaterial({
    color: 0xffd2e2, roughness: 0.14, clearcoat: 0.9, emissive: 0xe82864, emissiveIntensity: 0.55,
  });
  const bondMatCore = new THREE.MeshPhysicalMaterial({
    color: 0xd8ecff, roughness: 0.18, emissive: 0x3b6ec4, emissiveIntensity: 0.24, transparent: true, opacity: 0.82,
  });
  for (let i = 0; i < coreAtoms.length; i++) {
    for (let j = i + 1; j < coreAtoms.length; j++) {
      const d = Math.hypot(coreAtoms[i].x - coreAtoms[j].x, coreAtoms[i].y - coreAtoms[j].y);
      if (d > 0.8 && d < 1.62) {
        const isC = coreAtoms[i].isCenter && coreAtoms[j].isCenter;
        const m = new THREE.Mesh(cylGeo, isC ? bondMatCenter : bondMatCore);
        placeCyl(m, coreAtoms[i].pos, coreAtoms[j].pos, isC ? 1.16 : 0.84);
        mol.add(m);
      }
    }
  }
  const colNorm = new THREE.Color(0x3a6ec8), colDirac = new THREE.Color(0xe82864);

  return {
    update(u, timeSec) {
      const fIdx = u * (NF - 1), i0 = Math.min(NF - 1, Math.floor(fIdx)), i1 = Math.min(NF - 1, i0 + 1);
      const dK = Math.abs(u - 5.0 / 7.0);
      const diracGlow = Math.exp(-(dK * dK) / (2.0 * 0.11 * 0.11));
      wignerUniforms.uMode.value = 0.0;
      wignerUniforms.uTexRes.value.set(DATA.nr, DATA.np);
      wignerUniforms.uWignerTexA.value = texs[i0];
      wignerUniforms.uWignerTexB.value = texs[i1];
      wignerUniforms.uBlend.value = fIdx - i0;
      wignerUniforms.uTimeU.value = timeSec * 0.06;
      wignerUniforms.uXi.value = diracGlow;
      cCenterMat.emissive.copy(colNorm).lerp(colDirac, diracGlow * 0.88);
      cCenterMat.emissiveIntensity = 0.32 + 0.58 * diracGlow;
      bondMatCenter.emissiveIntensity = 0.36 + 0.88 * diracGlow;
      mol.position.y = 2.34 + 0.07 * Math.sin(timeSec * 0.9);
      return diracGlow;
    },
  };
}

// --- WORLD 03: VACANCY (DIAMOND SPIN DEFECT) ---
function buildDiamondVacancyWorld(root, DATA) {
  const FRAMES = DATA.frames, NF = FRAMES.length;
  const texs = FRAMES.map((f) => buildWignerDataTexture(f.W_pr, DATA.nr, DATA.np, Math.max(DATA.w_global_max, 0.05) * 0.60));
  const mol = new THREE.Group();
  mol.position.set(0, 2.30, 0);
  root.add(mol);

  const SC = 0.46;
  const vacMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.175, 30, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xe01638, roughness: 0.10, clearcoat: 1.0, emissive: 0xff1e42, emissiveIntensity: 1.35 })
  );
  const vacAura = new THREE.Mesh(
    new THREE.SphereGeometry(0.44, 30, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x70d2ff, roughness: 0.12, clearcoat: 0.9, emissive: 0x38b6ff, emissiveIntensity: 0.55, transparent: true, opacity: 0.34, depthWrite: false })
  );
  mol.add(vacMesh, vacAura, new THREE.PointLight(0x7ad6ff, 2.6, 4.0, 1.6));

  const aDia = 3.567, q4 = aDia * 0.25;
  const nnDirs = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
  const basis = [[0,0,0],[0.25,0.25,0.25],[0,0.5,0.5],[0.25,0.75,0.75],[0.5,0,0.5],[0.75,0.25,0.75],[0.5,0.5,0],[0.75,0.75,0.25]];
  const seen = new Set(["0,0,0"]);
  nnDirs.forEach(([sx, sy, sz]) => seen.add(`${Math.round(sx * q4 * 100)},${Math.round(sy * q4 * 100)},${Math.round(sz * q4 * 100)}`));

  const hostPos = [];
  for (let cx = -2; cx <= 2; cx++) for (let cy = -2; cy <= 2; cy++) for (let cz = -2; cz <= 2; cz++) {
    for (const b of basis) {
      const px = (cx + b[0]) * aDia, py = (cy + b[1]) * aDia, pz = (cz + b[2]) * aDia;
      const dist = Math.hypot(px, py, pz);
      if (dist < 1.80 || dist > 4.20 || pz * SC > 0.98 || pz * SC < -1.08) continue;
      const k = `${Math.round(px * 100)},${Math.round(py * 100)},${Math.round(pz * 100)}`;
      if (seen.has(k)) continue;
      seen.add(k);
      hostPos.push({ p: [px, py, pz], radNorm: Math.min(1, (dist - 2.0) / 2.2) });
    }
  }
  const cNNGeo = new THREE.SphereGeometry(0.20, 30, 24);
  const cHostGeo = new THREE.SphereGeometry(0.14, 20, 16);
  const cylGeo = new THREE.CylinderGeometry(0.040, 0.040, 1.0, 12);
  const cNNMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f9ff, roughness: 0.12, clearcoat: 0.9, emissive: 0x5c90f0, emissiveIntensity: 0.48 });
  const nnMeshes = nnDirs.map(() => { const m = new THREE.Mesh(cNNGeo, cNNMat); mol.add(m); return m; });
  const hostMeshes = hostPos.map((hp) => {
    const fade = Math.exp(-hp.radNorm * hp.radNorm * 5.8);
    const m = new THREE.Mesh(cHostGeo, new THREE.MeshPhysicalMaterial({ color: 0xcce2fa, roughness: 0.24, emissive: 0x386ac4, emissiveIntensity: 0.18 * fade, transparent: true, opacity: Math.max(0.02, 0.56 * fade), depthWrite: false }));
    m.position.set(hp.p[0] * SC, hp.p[2] * SC, -hp.p[1] * SC);
    m.scale.setScalar(0.9 - 0.3 * hp.radNorm);
    mol.add(m);
    return m;
  });
  const nnHostBonds = [];
  for (let k = 0; k < 4; k++) {
    const [sx, sy, sz] = nnDirs[k], pNN = [sx * q4, sy * q4, sz * q4];
    for (let h = 0; h < hostPos.length; h++) {
      const d = Math.hypot(pNN[0] - hostPos[h].p[0], pNN[1] - hostPos[h].p[1], pNN[2] - hostPos[h].p[2]);
      if (d > 1.1 && d < 1.72) {
        const m = new THREE.Mesh(cylGeo, new THREE.MeshPhysicalMaterial({ color: 0xe2f2ff, roughness: 0.18, emissive: 0x4a82dc, emissiveIntensity: 0.22, transparent: true, opacity: 0.54 }));
        mol.add(m);
        nnHostBonds.push({ k, h, mesh: m });
      }
    }
  }
  const dangMat = new THREE.MeshBasicMaterial({ color: 0x8ce0ff, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending, depthWrite: false });
  const dangMeshes = nnDirs.map(() => { const m = new THREE.Mesh(cylGeo, dangMat); mol.add(m); return m; });

  return {
    update(u, timeSec) {
      const fIdx = u * (NF - 1), i0 = Math.min(NF - 1, Math.floor(fIdx)), i1 = Math.min(NF - 1, i0 + 1), frac = fIdx - i0;
      const qCur = FRAMES[i0].q_jt_ang * (1 - frac) + FRAMES[i1].q_jt_ang * frac;
      const xi = 1.0 - 0.5 * Math.min(1.0, qCur / 0.16);
      wignerUniforms.uMode.value = 0.0;
      wignerUniforms.uTexRes.value.set(DATA.nr, DATA.np);
      wignerUniforms.uWignerTexA.value = texs[i0];
      wignerUniforms.uWignerTexB.value = texs[i1];
      wignerUniforms.uBlend.value = frac;
      wignerUniforms.uTimeU.value = timeSec * 0.06;
      wignerUniforms.uXi.value = xi;
      const origin = new THREE.Vector3();
      for (let k = 0; k < 4; k++) {
        const [sx, sy, sz] = nnDirs[k];
        let bestIdx = DATA.nn_idx[0], bestDot = -1e9;
        for (const ai of DATA.nn_idx) {
          const p = FRAMES[0].coords_ang[ai], dot = p[0] * sx + p[1] * sy + p[2] * sz;
          if (dot > bestDot) { bestDot = dot; bestIdx = ai; }
        }
        const a0 = FRAMES[i0].coords_ang[bestIdx], a1 = FRAMES[i1].coords_ang[bestIdx];
        nnMeshes[k].position.set((a0[0]*(1-frac)+a1[0]*frac)*SC, (a0[2]*(1-frac)+a1[2]*frac)*SC, -(a0[1]*(1-frac)+a1[1]*frac)*SC);
        placeCyl(dangMeshes[k], nnMeshes[k].position, origin, 0.72);
      }
      nnHostBonds.forEach((b) => placeCyl(b.mesh, nnMeshes[b.k].position, hostMeshes[b.h].position, 0.88));
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 2.2);
      vacMesh.scale.setScalar(0.95 + 0.1 * pulse);
      vacAura.scale.setScalar(0.96 + 0.1 * pulse);
      mol.position.y = 2.26 + 0.07 * Math.sin(timeSec * 0.9);
      return xi;
    },
  };
}

// --- WORLD 04: SUPEREXCHANGE (NiO) ---
function buildNioWorld(root, DATA) {
  const FRAMES = DATA.frames, NF = FRAMES.length;
  const texs = FRAMES.map((f) => buildWignerDataTexture(f.W_pr, DATA.nr, DATA.np, Math.max(DATA.w_global_max, 0.05) * 0.56));
  const mol = new THREE.Group();
  mol.position.set(0, 2.34, 0);
  mol.rotation.x = 0.26;
  root.add(mol);

  const SC = 0.56, aHalf = 2.085;
  const niGeo = new THREE.SphereGeometry(0.25, 30, 24);
  const oGeo = new THREE.SphereGeometry(0.195, 26, 20);
  const cylGeo = new THREE.CylinderGeometry(0.048, 0.048, 1.0, 14);
  const niUpMat = new THREE.MeshPhysicalMaterial({ color: 0xd6ecff, roughness: 0.14, metalness: 0.25, clearcoat: 0.9, emissive: 0x3b78e8, emissiveIntensity: 0.44 });
  const niDnMat = new THREE.MeshPhysicalMaterial({ color: 0xf4dce6, roughness: 0.14, metalness: 0.25, clearcoat: 0.9, emissive: 0xd8285c, emissiveIntensity: 0.42 });
  const oMat = new THREE.MeshPhysicalMaterial({ color: 0xc81e46, roughness: 0.20, clearcoat: 0.8, emissive: 0x8e1230, emissiveIntensity: 0.36 });
  const niOuterMat = new THREE.MeshPhysicalMaterial({ color: 0x9ab4d4, roughness: 0.24, emissive: 0x223c6e, emissiveIntensity: 0.18, transparent: true, opacity: 0.72 });

  const coreAtoms = [];
  let idxNi1 = 0, idxNi2 = 2;
  for (let ix = -2; ix <= 2; ix++) for (let iy = -2; iy <= 2; iy++) {
    if (Math.abs(ix) > 1 && Math.abs(iy) > 1) continue;
    const x = ix * aHalf, y = iy * aHalf, isO = (ix + iy) % 2 === 0;
    const spinUp = !isO && (ix < 0 || (ix === 0 && iy > 0)), isBridge = iy === 0 && Math.abs(ix) <= 1;
    const pos = new THREE.Vector3(x * SC, 0, -y * SC);
    if (ix === -1 && iy === 0) idxNi1 = coreAtoms.length;
    if (ix === 1 && iy === 0) idxNi2 = coreAtoms.length;
    const m = new THREE.Mesh(isO ? oGeo : niGeo, isO ? oMat : isBridge ? (spinUp ? niUpMat : niDnMat) : niOuterMat);
    m.position.copy(pos);
    if (!isBridge) m.scale.setScalar(0.78);
    mol.add(m);
    coreAtoms.push({ x, y, isBridge, pos });
  }
  const bondBridgeMat = new THREE.MeshPhysicalMaterial({ color: 0xffd4e4, roughness: 0.14, clearcoat: 0.9, emissive: 0xe62c66, emissiveIntensity: 0.56 });
  const bondCoreMat = new THREE.MeshPhysicalMaterial({ color: 0xc8dff8, roughness: 0.2, emissive: 0x305ca8, emissiveIntensity: 0.2, transparent: true, opacity: 0.58 });
  for (let i = 0; i < coreAtoms.length; i++) for (let j = i + 1; j < coreAtoms.length; j++) {
    const d = Math.hypot(coreAtoms[i].x - coreAtoms[j].x, coreAtoms[i].y - coreAtoms[j].y);
    if (d > 1.0 && d < aHalf * 1.15) {
      const isB = coreAtoms[i].isBridge && coreAtoms[j].isBridge;
      const m = new THREE.Mesh(cylGeo, isB ? bondBridgeMat : bondCoreMat);
      placeCyl(m, coreAtoms[i].pos, coreAtoms[j].pos, isB ? 1.2 : 0.72);
      mol.add(m);
    }
  }
  const makeArrow = (dirY, hexCol, hexEmiss) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({ color: hexCol, emissive: hexEmiss, emissiveIntensity: 0.75, roughness: 0.16, clearcoat: 0.9 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.80, 14), mat);
    shaft.position.y = dirY * 0.40;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.24, 18), mat);
    head.position.y = dirY * 0.84;
    if (dirY < 0) head.rotation.x = Math.PI;
    g.add(shaft, head);
    return g;
  };
  const aUp = makeArrow(1, 0xdcf0ff, 0x4b8cff); aUp.position.copy(coreAtoms[idxNi1].pos).add(new THREE.Vector3(0, 0.22, 0));
  const aDn = makeArrow(-1, 0xffd0e0, 0xe82864); aDn.position.copy(coreAtoms[idxNi2].pos).add(new THREE.Vector3(0, -0.22, 0));
  mol.add(aUp, aDn);

  return {
    update(u, timeSec) {
      const fIdx = u * (NF - 1), i0 = Math.min(NF - 1, Math.floor(fIdx)), i1 = Math.min(NF - 1, i0 + 1), frac = fIdx - i0;
      const xi = FRAMES[i0].xi * (1 - frac) + FRAMES[i1].xi * frac;
      wignerUniforms.uMode.value = 0.0;
      wignerUniforms.uTexRes.value.set(DATA.nr, DATA.np);
      wignerUniforms.uWignerTexA.value = texs[i0];
      wignerUniforms.uWignerTexB.value = texs[i1];
      wignerUniforms.uBlend.value = frac;
      wignerUniforms.uTimeU.value = timeSec * 0.06;
      wignerUniforms.uXi.value = xi;
      bondBridgeMat.emissiveIntensity = 0.36 + 0.72 * xi;
      mol.position.y = 2.30 + 0.07 * Math.sin(timeSec * 0.9);
      return xi;
    },
  };
}

// --- WORLD 05: SILICA (SiO2 GATE-OXIDE VACANCY) ---
function buildSio2World(root, rawArchive) {
  const pts = rawArchive.points;
  const maxNs = Math.max(...pts.map((p) => p.null_space_residual_norm));
  const minNs = Math.min(...pts.map((p) => p.null_space_residual_norm));
  const OBS = {
    R_scene: pts.map((p) => 1.15 + ((p.coordinate_angstrom - 2.20) / 1.60) * 1.65),
    xi: pts.map((p) => (p.null_space_residual_norm - minNs) / Math.max(1e-6, maxNs - minNs)),
    sig: pts.map((p) => Math.max(0, 1.0 - 1.15 * ((p.null_space_residual_norm - minNs) / Math.max(1e-6, maxNs - minNs)))),
    pi: pts.map((p) => Math.max(0, 0.45 * (1.0 - 1.4 * ((p.null_space_residual_norm - minNs) / Math.max(1e-6, maxNs - minNs))))),
  };
  const N = OBS.R_scene.length;
  const sample = (arr, s) => {
    const f = Math.max(0, Math.min(1, s)) * (N - 1), i0 = Math.floor(f), i1 = Math.min(N - 1, i0 + 1);
    return arr[i0] * (1 - (f - i0)) + arr[i1] * (f - i0);
  };
  const mol = new THREE.Group();
  mol.position.set(0, 2.26, 0);
  root.add(mol);

  const siGeo = new THREE.SphereGeometry(0.175, 28, 22), siCGeo = new THREE.SphereGeometry(0.205, 32, 24);
  const oGeo = new THREE.SphereGeometry(0.135, 24, 18), cylGeo = new THREE.CylinderGeometry(0.030, 0.030, 1.0, 14);
  const siCMat = new THREE.MeshStandardMaterial({ color: 0xd8ecff, roughness: 0.16, metalness: 0.42, emissive: 0x2a5298, emissiveIntensity: 0.42 });
  const siLMat = new THREE.MeshStandardMaterial({ color: 0x8eaec8, roughness: 0.24, metalness: 0.46, emissive: 0x1a3058, emissiveIntensity: 0.26, transparent: true, opacity: 0.86 });
  const oMat = new THREE.MeshStandardMaterial({ color: 0xc81e32, roughness: 0.18, metalness: 0.26, emissive: 0x7a0c1e, emissiveIntensity: 0.42 });
  const bMat = new THREE.MeshStandardMaterial({ color: 0xd8e8f8, roughness: 0.22, metalness: 0.32, emissive: 0x2c4878, emissiveIntensity: 0.22, transparent: true, opacity: 0.62 });

  const AX = 1.40, AZ = 1.30, siNodes = [], nodeMap = new Map();
  for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 3; iz++) {
    const x0 = (ix - 1.5) * AX, z0 = (iz - 1.0) * AZ, y0 = (ix + iz) % 2 === 0 ? 0.14 : -0.14;
    const isCL = ix === 1 && iz === 1, isCR = ix === 2 && iz === 1;
    const mesh = new THREE.Mesh(isCL || isCR ? siCGeo : siGeo, isCL || isCR ? siCMat : siLMat);
    mesh.position.set(x0, y0, z0);
    mol.add(mesh);
    const rec = { x0, y0, z0, isCL, isCR, mesh };
    siNodes.push(rec); nodeMap.set(`${ix},${iz}`, rec);
  }
  const bridges = [];
  for (let ix = 0; ix < 4; ix++) for (let iz = 0; iz < 3; iz++) {
    const a = nodeMap.get(`${ix},${iz}`);
    if (ix + 1 < 4 && !(ix === 1 && iz === 1)) {
      const b = nodeMap.get(`${ix + 1},${iz}`), oM = new THREE.Mesh(oGeo, oMat), cA = new THREE.Mesh(cylGeo, bMat), cB = new THREE.Mesh(cylGeo, bMat);
      mol.add(oM, cA, cB); bridges.push({ a, b, oM, cA, cB });
    }
    if (iz + 1 < 3) {
      const b = nodeMap.get(`${ix},${iz + 1}`), oM = new THREE.Mesh(oGeo, oMat), cA = new THREE.Mesh(cylGeo, bMat), cB = new THREE.Mesh(cylGeo, bMat);
      mol.add(oM, cA, cB); bridges.push({ a, b, oM, cA, cB });
    }
  }
  const vacMat = new THREE.MeshPhysicalMaterial({ color: 0xff3858, emissive: 0xd81838, emissiveIntensity: 0.7, roughness: 0.14, transparent: true, opacity: 0.36 });
  const vacSphere = new THREE.Mesh(new THREE.SphereGeometry(0.19, 28, 22), vacMat);
  const dimerMat = new THREE.MeshStandardMaterial({ color: 0xff6a88, emissive: 0xc81838, emissiveIntensity: 0.72, transparent: true, opacity: 0.9 });
  const dimer = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.0, 16), dimerMat);
  dimer.rotation.z = Math.PI / 2;
  mol.add(vacSphere, dimer);

  return {
    update(u, timeSec) {
      const s = 1.0 - Math.abs(2.0 * u - 1.0);
      const R = sample(OBS.R_scene, s), xi = sample(OBS.xi, s), zN = 0.5 * R;
      wignerUniforms.uMode.value = 1.0;
      wignerUniforms.uTimeU.value = timeSec * 0.06;
      wignerUniforms.uHalfZ.value = zN;
      wignerUniforms.uXi.value = xi;
      wignerUniforms.uSigOrd.value = sample(OBS.sig, s);
      wignerUniforms.uPiOrd.value = sample(OBS.pi, s);
      const dH = zN - 0.5 * AX;
      siNodes.forEach((nd) => {
        if (nd.isCL) nd.mesh.position.set(-zN, 0, 0);
        else if (nd.isCR) nd.mesh.position.set(zN, 0, 0);
        else nd.mesh.position.set(nd.x0 + (nd.x0 < 0 ? -1 : 1) * 0.32 * dH * Math.exp(-0.28 * (nd.x0 * nd.x0 + nd.z0 * nd.z0)), nd.y0, nd.z0);
      });
      bridges.forEach((br) => {
        const pA = br.a.mesh.position, pB = br.b.mesh.position;
        const mO = pA.clone().add(pB).multiplyScalar(0.5); mO.y += 0.13;
        br.oM.position.copy(mO); placeCyl(br.cA, pA, mO, 0.9); placeCyl(br.cB, mO, pB, 0.9);
      });
      const vis = Math.max(0, Math.min(1, 1.0 - (R - 1.35) / 1.45));
      dimer.visible = vis > 0.02;
      dimer.scale.set(0.3 + 0.85 * vis, Math.max(0.05, 2 * zN - 0.34), 0.3 + 0.85 * vis);
      dimerMat.opacity = 0.1 + 0.85 * vis;
      vacMat.emissiveIntensity = 0.35 + 1.4 * xi;
      vacSphere.scale.setScalar(0.88 + 0.32 * xi);
      mol.position.y = 2.26 + 0.07 * Math.sin(timeSec * 0.9);
      return xi;
    },
  };
}

// --- WORLD 06: DINITROGEN ---
function buildN2World(root, OBS) {
  const N = OBS.R_angstrom.length;
  const sample = (arr, s) => {
    const f = Math.max(0, Math.min(1, s)) * (N - 1), i0 = Math.floor(f), i1 = Math.min(N - 1, i0 + 1);
    return arr[i0] * (1 - (f - i0)) + arr[i1] * (f - i0);
  };
  const mol = new THREE.Group();
  mol.position.set(0, 2.28, 0);
  root.add(mol);
  const nGeo = new THREE.SphereGeometry(0.26, 36, 28);
  const nMat = new THREE.MeshPhysicalMaterial({ color: 0xe2f1ff, roughness: 0.12, metalness: 0.22, clearcoat: 0.92, emissive: 0x3b72d8, emissiveIntensity: 0.45 });
  const nL = new THREE.Mesh(nGeo, nMat), nR = new THREE.Mesh(nGeo, nMat);
  mol.add(nL, nR);
  const bGeo = new THREE.CylinderGeometry(0.036, 0.036, 1.0, 16);
  const bonds = [
    { oy: 0.0, oz: 0.0, col: 0xf4f9ff, em: 0x4c88ff, kind: "sigma" },
    { oy: 0.11, oz: 0.06, col: 0xffbfd6, em: 0xe82864, kind: "pi" },
    { oy: -0.11, oz: -0.06, col: 0xffbfd6, em: 0xe82864, kind: "pi" },
  ].map((sp) => {
    const mat = new THREE.MeshPhysicalMaterial({ color: sp.col, emissive: sp.em, emissiveIntensity: 0.58, roughness: 0.15, transparent: true, opacity: 0.92 });
    const mesh = new THREE.Mesh(bGeo, mat);
    mesh.rotation.z = Math.PI / 2;
    mol.add(mesh);
    return { mesh, mat, sp };
  });

  return {
    update(u, timeSec) {
      const s = 1.0 - Math.abs(2.0 * u - 1.0);
      const R = sample(OBS.R_angstrom, s), xi = sample(OBS.xi_dissoc, s), zN = 0.5 * R;
      wignerUniforms.uMode.value = 1.0;
      wignerUniforms.uTimeU.value = timeSec * 0.06;
      wignerUniforms.uHalfZ.value = zN;
      wignerUniforms.uXi.value = xi;
      wignerUniforms.uSigOrd.value = sample(OBS.sigma_order, s);
      wignerUniforms.uPiOrd.value = sample(OBS.pi_order, s);
      nL.position.set(-zN, 0, 0); nR.position.set(zN, 0, 0);
      const bLen = Math.max(0.05, 2 * zN - 0.36);
      bonds.forEach(({ mesh, mat, sp }) => {
        const vis = sp.kind === "pi" ? Math.max(0, Math.min(1, 1.0 - (R - 1.15) / 1.15)) : Math.max(0, Math.min(1, 1.0 - (R - 1.38) / 1.45));
        mesh.position.set(0, sp.oy + (sp.kind === "pi" ? (1 - vis) * 0.07 * Math.sign(sp.oy) : 0), sp.oz);
        mesh.scale.set(0.3 + 0.85 * vis, bLen, 0.3 + 0.85 * vis);
        mat.opacity = vis > 0.02 ? 0.12 + 0.88 * vis : 0;
        mesh.visible = vis > 0.02;
      });
      mol.position.y = 2.28 + 0.07 * Math.sin(timeSec * 0.9);
      return xi;
    },
  };
}

// =============================================================================
// 5. WORLD CONTROLLER, INERTIAL 3D ORBIT, & MICRO-DOT PAGINATION
// =============================================================================
let activeIdx = 0;
let activeController = null;
let uCoord = WORLDS[0].defaultU;
let isPlaying = true;
let draggingSlider = false;
let currentXi = 0.5;

// Smooth CoreAnimation-style orbit inertia + zoom
let orbitYaw = 0, orbitElev = 0, yawVel = 0, elevVel = 0, zoomOffset = 0;
let isOrbiting = false, lastPtr = { x: 0, y: 0 };

canvas.addEventListener("pointerdown", (e) => {
  unlockAudio();
  isOrbiting = true;
  yawVel = 0; elevVel = 0;
  lastPtr = { x: e.clientX, y: e.clientY };
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (!isOrbiting) return;
  const dx = e.clientX - lastPtr.x, dy = e.clientY - lastPtr.y;
  lastPtr = { x: e.clientX, y: e.clientY };
  yawVel = dx * 0.0055;
  elevVel = dy * 0.0040;
  orbitYaw += yawVel;
  orbitElev = Math.max(-0.30, Math.min(0.48, orbitElev + elevVel));
});
const endOrbit = () => { isOrbiting = false; };
canvas.addEventListener("pointerup", endOrbit);
canvas.addEventListener("pointercancel", endOrbit);
canvas.addEventListener("wheel", (e) => {
  e.preventDefault();
  zoomOffset = Math.max(-2.4, Math.min(3.2, zoomOffset + e.deltaY * 0.0035));
}, { passive: false });

const dotNodes = WORLDS.map((w, idx) => {
  const d = document.createElement("button");
  d.type = "button";
  d.className = "dot";
  d.setAttribute("aria-label", w.title);
  d.addEventListener("click", () => {
    unlockAudio();
    activateWorld(w.id, { targetU: w.defaultU });
  });
  dotsEl.appendChild(d);
  return d;
});

let whisperTimer = null;
function showWhisper(text, ms = 2600) {
  whisperEl.textContent = text ? `“${text}”` : "";
  whisperEl.classList.toggle("is-visible", Boolean(text));
  if (whisperTimer) clearTimeout(whisperTimer);
  if (text && ms > 0) {
    whisperTimer = setTimeout(() => whisperEl.classList.remove("is-visible"), ms);
  }
}

function syncUrl(id) {
  try {
    const u = new URL(window.location.href);
    if (id !== WORLDS[0].id) u.searchParams.set("w", id);
    else u.searchParams.delete("w");
    window.history.replaceState(null, "", u.pathname + u.search);
  } catch {}
}

async function activateWorld(worldId, opts = {}) {
  const idx = Math.max(0, WORLDS.findIndex((w) => w.id === worldId));
  const meta = WORLDS[idx];
  const isSwitch = !activeController || idx !== activeIdx;

  if (isSwitch) {
    veilEl.classList.add("is-active");
    worldNameEl.classList.add("is-switching");
  }

  activeIdx = idx;
  dotNodes.forEach((d, i) => d.classList.toggle("active", i === idx));
  syncUrl(meta.id);

  const ctrl = await loadWorldController(meta);
  while (worldRoot.children.length > 0) worldRoot.remove(worldRoot.children[0]);
  worldRoot.add(ctrl.group);
  activeController = ctrl;

  if (typeof opts.targetU === "number") {
    uCoord = Math.max(0, Math.min(1, opts.targetU));
    coordSlider.value = String(Math.round(uCoord * 1000));
  }

  worldNameEl.textContent = meta.title;
  requestAnimationFrame(() => {
    worldNameEl.classList.remove("is-switching");
    setTimeout(() => veilEl.classList.remove("is-active"), 150);
  });
}

function stepWorld(delta) {
  unlockAudio();
  const next = (activeIdx + delta + WORLDS.length) % WORLDS.length;
  activateWorld(WORLDS[next].id, { targetU: WORLDS[next].defaultU });
}

btnPrev.addEventListener("click", () => stepWorld(-1));
btnNext.addEventListener("click", () => stepWorld(1));

btnPlay.addEventListener("click", () => {
  unlockAudio();
  isPlaying = !isPlaying;
  syncPlayUI();
});
coordSlider.addEventListener("pointerdown", () => { unlockAudio(); draggingSlider = true; });
window.addEventListener("pointerup", () => { draggingSlider = false; });
coordSlider.addEventListener("input", () => { uCoord = Number(coordSlider.value) / 1000; });

// =============================================================================
// 6. MULTIMODAL VOICE ORB + INVISIBLE-AT-REST KEYBOARD INPUT
// =============================================================================
function submitPrompt(rawText, source = "voice") {
  const parsed = parseWorldPrompt(rawText);
  if (!parsed) return;
  unlockAudio();

  if (parsed.worldId) {
    const meta = WORLDS.find((w) => w.id === parsed.worldId) || WORLDS[0];
    activateWorld(meta.id, { targetU: parsed.targetU ?? meta.defaultU });
    audio.playGenesisChord(meta.id);
    showWhisper(parsed.raw, 2400);
    window.prsTrack?.("worlds_audio_prompt", { world: meta.id, source });
  } else if (parsed.modifier) {
    if (typeof parsed.modifier.targetU === "number") {
      uCoord = parsed.modifier.targetU;
      coordSlider.value = String(Math.round(uCoord * 1000));
    }
    if (typeof parsed.modifier.playing === "boolean") {
      isPlaying = parsed.modifier.playing;
      syncPlayUI();
    }
    showWhisper(parsed.raw, 1800);
  } else {
    stepWorld(1);
    audio.playGenesisChord(WORLDS[activeIdx].id);
    showWhisper(parsed.raw, 2200);
  }
}

function openSilentInput() {
  speakCue.classList.add("is-hidden");
  silentForm.classList.add("is-open");
  silentInput.value = "";
  silentInput.focus();
}
function closeSilentInput() {
  silentForm.classList.remove("is-open");
  speakCue.classList.remove("is-hidden");
}

speakCue.addEventListener("click", openSilentInput);
silentInput.addEventListener("blur", () => {
  if (!silentInput.value.trim()) closeSilentInput();
});
silentForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const val = silentInput.value.trim();
  closeSilentInput();
  if (val) submitPrompt(val, "text");
});

document.addEventListener("keydown", (e) => {
  if (document.activeElement === silentInput) {
    if (e.key === "Escape") closeSilentInput();
    return;
  }
  if (e.key === "ArrowRight") stepWorld(1);
  else if (e.key === "ArrowLeft") stepWorld(-1);
  else if (e.key === " ") {
    e.preventDefault();
    btnMic.click();
  } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
    openSilentInput();
  }
});

// Web Speech API + Live Microphone Radial Halo
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isListening = false;

function stopListening() {
  isListening = false;
  orbShell.classList.remove("is-listening");
  audio.detachMicrophoneAnalyser();
  if (recognition) {
    try { recognition.stop(); } catch {}
  }
}

btnMic.addEventListener("click", async () => {
  unlockAudio();
  if (isListening) {
    stopListening();
    return;
  }
  if (!SpeechRec) {
    openSilentInput();
    return;
  }
  isListening = true;
  orbShell.classList.add("is-listening");
  closeSilentInput();
  await audio.attachMicrophoneAnalyser();

  recognition = new SpeechRec();
  recognition.lang = "en-US";
  recognition.continuous = false;
  recognition.interimResults = true;

  let latest = "";
  recognition.onresult = (ev) => {
    let txt = "";
    for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
    latest = txt.trim();
    if (latest) showWhisper(latest, 0);
  };
  recognition.onerror = () => {
    stopListening();
    showWhisper("", 0);
  };
  recognition.onend = () => {
    const out = latest;
    stopListening();
    if (out) submitPrompt(out, "voice");
    else showWhisper("", 0);
  };
  try {
    recognition.start();
  } catch {
    stopListening();
  }
});

// =============================================================================
// 7. ICON-ONLY 6-SECOND VIDEO + QUANTUM AUDIO RECORDER & SHARE
// =============================================================================
let isRecording = false;
btnRecord.addEventListener("click", () => {
  if (isRecording || typeof MediaRecorder === "undefined" || !canvas.captureStream) return;
  unlockAudio();
  isRecording = true;
  btnRecord.classList.add("is-recording");
  window.prsTrack?.("worlds_record_clip", { world: WORLDS[activeIdx].id });

  const tracks = [...canvas.captureStream(30).getVideoTracks()];
  if (audio.recordDest?.stream) tracks.push(...audio.recordDest.stream.getAudioTracks());
  const stream = new MediaStream(tracks);
  const mime = ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((m) => MediaRecorder.isTypeSupported?.(m)) || "";
  const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
  rec.onstop = () => {
    const ext = (rec.mimeType || "").includes("mp4") ? "mp4" : "webm";
    const url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || "video/webm" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `point-reyes-sound-${WORLDS[activeIdx].id}.${ext}`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    isRecording = false;
    btnRecord.classList.remove("is-recording");
  };
  rec.start();
  setTimeout(() => { if (rec.state !== "inactive") rec.stop(); }, 6000);
});

const SHARE_ICON = '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path><polyline points="16 6 12 2 8 6"></polyline><line x1="12" y1="2" x2="12" y2="15"></line>';
const CHECK_ICON = '<polyline points="20 6 9 17 4 12"></polyline>';

btnShare.addEventListener("click", async () => {
  const shareUrl = `${window.location.origin}/worlds?w=${encodeURIComponent(WORLDS[activeIdx].id)}`;
  window.prsTrack?.("worlds_share_click", { world: WORLDS[activeIdx].id });
  try {
    await navigator.clipboard.writeText(shareUrl);
    btnShare.classList.add("is-active");
    shareSvg.innerHTML = CHECK_ICON;
    setTimeout(() => {
      btnShare.classList.remove("is-active");
      shareSvg.innerHTML = SHARE_ICON;
    }, 1500);
  } catch {}
});

// =============================================================================
// 8. RESIZE & 60-FPS RENDER LOOP
// =============================================================================
function resize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const w = Math.max(320, Math.round(rect.width));
  const h = Math.max(240, Math.round(rect.height));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

let lastTs = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;
  const t = now * 0.001;

  if (isPlaying && !draggingSlider) {
    uCoord = (uCoord + dt / 18.0) % 1.0;
    coordSlider.value = String(Math.round(uCoord * 1000));
  }

  // Smooth inertial damping after drag release
  if (!isOrbiting) {
    orbitYaw += yawVel;
    orbitElev = Math.max(-0.30, Math.min(0.48, orbitElev + elevVel));
    yawVel *= 0.92;
    elevVel *= 0.92;
  }

  if (activeController) {
    currentXi = activeController.update(uCoord, t);
    audio.setWorldState(WORLDS[activeIdx].id, currentXi);
  }

  // Audio-reactive halo breathing around the liquid-glass voice orb
  if (isListening) {
    const bars = audio.sampleMicBars(8);
    const rms = bars ? bars.reduce((a, b) => a + b, 0) / bars.length : 0.35 + 0.2 * Math.sin(t * 8);
    orbHalo.style.transform = `scale(${(1.02 + rms * 0.72).toFixed(3)})`;
  } else {
    const breathe = 0.88 + 0.14 * currentXi + 0.05 * Math.sin(t * 2.1);
    orbHalo.style.transform = `scale(${breathe.toFixed(3)})`;
  }

  const aspectBoost = camera.aspect < 1.0 ? (1.0 - camera.aspect) * 5.0 : 0.0;
  const camYaw = orbitYaw + 0.24 * Math.sin(2.0 * Math.PI * uCoord);
  const camElev = Math.max(0.16, Math.min(1.15, (25.0 + 3.5 * Math.cos(2.0 * Math.PI * uCoord)) * (Math.PI / 180) + orbitElev));
  const camDist = 11.4 + aspectBoost + zoomOffset;

  camera.position.set(
    camDist * Math.cos(camElev) * Math.sin(camYaw),
    camDist * Math.sin(camElev) + 0.72,
    camDist * Math.cos(camElev) * Math.cos(camYaw)
  );
  camera.lookAt(0.0, 1.02, 0.0);
  camera.updateMatrixWorld(true);
  renderer.render(scene, camera);
}

window.__PRS_WORLDS__ = {
  activateWorld,
  prompt: (txt) => submitPrompt(txt, "api"),
  setU: (u) => {
    isPlaying = false;
    syncPlayUI();
    uCoord = u;
    coordSlider.value = String(Math.round(u * 1000));
  },
};

(async () => {
  const qW = new URLSearchParams(window.location.search).get("w");
  const start = WORLDS.find((w) => w.id === qW) || WORLDS[0];
  await activateWorld(start.id, { targetU: start.defaultU });
  window.__WORLDS_READY__ = true;
  requestAnimationFrame(animate);
})();
