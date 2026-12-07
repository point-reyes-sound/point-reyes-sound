import * as THREE from "three";
import { QuantumWorldAudio, parseWorldPrompt } from "./audioEngine.js";

// =============================================================================
// 1. SIX SIGNATURE QUANTUM MATERIAL WORLDS CATALOG
// =============================================================================
const WORLDS = [
  {
    id: "carbon-diamond",
    chip: "Carbon → Diamond",
    kicker: "WORLD 01 · k-Q-BECK HIGH-PRESSURE SOLID",
    title: "Metamorphosis",
    subtitleHtml: "Amorphous Carbon &rarr; Crystalline Diamond",
    intuitionHtml:
      "Under compression to 25 GPa, disordered <em>sp</em><sup>2</sup>/<em>sp</em><sup>3</sup> rings lock into a periodic tetrahedral diamond cage as phase-space entropy crystallizes.",
    coordLabel: "Pressure",
    posAxisHtml: "r<sub>[111]</sub>",
    momAxisHtml: "p<sub>[111]</sub>",
    dataUrl: "/worlds-data/carbon_to_diamond_observables.json",
    defaultU: 0.42,
    samplePrompt: "Compress amorphous carbon into crystalline diamond at 25 GPa",
  },
  {
    id: "graphene-dirac",
    chip: "Graphene Dirac Cone",
    kicker: "WORLD 02 · k-Q-BECK 2D DIRAC SEMIMETAL",
    title: "Dirac Cone",
    subtitleHtml: "2D Honeycomb Graphene Lattice",
    intuitionHtml:
      "Traversing &Gamma; &rarr; <em>M</em> &rarr; <em>K</em> across the hexagonal Brillouin zone ignites massless Dirac-cone static correlation selectively at the <em>K</em> valley.",
    coordLabel: "Brillouin Zone",
    posAxisHtml: "r<sub>x</sub>",
    momAxisHtml: "p<sub>x</sub>",
    dataUrl: "/worlds-data/graphene_dirac_observables.json",
    defaultU: 5.0 / 7.0,
    samplePrompt: "Take me to the massless Dirac cone of graphene",
  },
  {
    id: "diamond-vacancy",
    chip: "Diamond Spin Defect",
    kicker: "WORLD 03 · k-Q-BECK QUANTUM SPIN DEFECT",
    title: "Spin Defect",
    subtitleHtml: "Neutral Vacancy in Diamond (<em>V</em><sub>C</sub><sup>0</sup>)",
    intuitionHtml:
      "Four tetrahedral dangling bonds around a missing carbon site preserve symmetric 2/3 <em>t</em><sub>2</sub> occupancy (<em>T<sub>d</sub></em>) and relax smoothly along <em>D</em><sub>2<em>d</em></sub> Jahn&ndash;Teller distortion.",
    coordLabel: "Jahn–Teller",
    posAxisHtml: "r",
    momAxisHtml: "p",
    dataUrl: "/worlds-data/diamond_vacancy_observables.json",
    defaultU: 0.15,
    samplePrompt: "Create a neutral spin defect vacancy in diamond",
  },
  {
    id: "nio-superexchange",
    chip: "NiO Superexchange",
    kicker: "WORLD 04 · k-Q-BECK CORRELATED OXIDE (ZERO U)",
    title: "Superexchange",
    subtitleHtml: "Antiferromagnetic Rock-Salt NiO",
    intuitionHtml:
      "Bridging O 2<em>p</em> orbitals mediate antiparallel Ni&uarr;&ndash;O&ndash;Ni&darr; superexchange, recovering 1.87 &mu;<sub>B</sub> local moments (exp. 1.90 &mu;<sub>B</sub>) with zero empirical Hubbard <em>U</em>.",
    coordLabel: "Superexchange",
    posAxisHtml: "x<sub>[100]</sub>",
    momAxisHtml: "p<sub>x</sub>",
    dataUrl: "/worlds-data/nio_superexchange_observables.json",
    defaultU: 0.50,
    samplePrompt: "Show antiferromagnetic superexchange in nickel oxide",
  },
  {
    id: "sio2-vacancy",
    chip: "SiO₂ Gate Oxide",
    kicker: "WORLD 05 · Q-BECK SEMICONDUCTOR TCAD DEFECT",
    title: "Gate-Oxide Defect",
    subtitleHtml: "Oxygen Vacancy in &alpha;-SiO<sub>2</sub> (<em>V</em><sub>O</sub><sup>0</sup>)",
    intuitionHtml:
      "Stretching the Si&ndash;Si dimer across an oxygen vacancy traverses the 2.74 &Aring; single-reference DFT failure onset without artificial +3.98 eV barrier spikes.",
    coordLabel: "Vacancy Strain",
    posAxisHtml: "z",
    momAxisHtml: "p<sub>z</sub>",
    dataUrl: "/eda_warm_cache/sio2_oxygen_vacancy.json",
    defaultU: 0.36,
    samplePrompt: "Strain a silicon dioxide transistor gate-oxide defect",
  },
  {
    id: "n2-bond",
    chip: "N≡N Triple Bond",
    kicker: "WORLD 06 · Q-BECK MULTIREFERENCE CLEAVAGE",
    title: "Triple-Bond Cleavage",
    subtitleHtml: "Dinitrogen Dissociation (N&equiv;N &rarr; 2N)",
    intuitionHtml:
      "Six active bonding electrons unbind smoothly as outer &pi; bonds peel away and crimson negative-Wigner quantum entanglement fringes erupt between the atoms.",
    coordLabel: "Bond Stretch",
    posAxisHtml: "z",
    momAxisHtml: "p<sub>z</sub>",
    dataUrl: "/worlds-data/n2_p2_qbec_observables.json",
    defaultU: 0.38,
    samplePrompt: "Shatter a nitrogen triple bond into entangled atoms",
  },
];

// =============================================================================
// 2. DOM ELEMENTS & AUDIO ENGINE
// =============================================================================
const canvas = document.getElementById("world-canvas");
const veilEl = document.getElementById("genesis-veil");
const kickerEl = document.getElementById("world-kicker");
const titleEl = document.getElementById("world-title");
const subtitleEl = document.getElementById("world-subtitle");
const intuitionEl = document.getElementById("world-intuition");
const bannerEl = document.getElementById("prompt-banner");
const lblPos = document.getElementById("lbl-pos");
const lblMom = document.getElementById("lbl-mom");

const btnSound = document.getElementById("btn-sound");
const soundSvg = document.getElementById("sound-svg");
const soundLabel = document.getElementById("sound-label");
const btnRecord = document.getElementById("btn-record");
const recordLabel = document.getElementById("record-label");
const btnShare = document.getElementById("btn-share");
const shareLabel = document.getElementById("share-label");

const btnPlay = document.getElementById("btn-play");
const coordCaption = document.getElementById("coord-caption");
const coordSlider = document.getElementById("coord-slider");
const coordReadout = document.getElementById("coord-readout");

const btnMic = document.getElementById("btn-mic");
const micLabel = document.getElementById("mic-label");
const promptForm = document.getElementById("prompt-form");
const promptInput = document.getElementById("prompt-input");
const voiceBarsEl = document.getElementById("voice-bars");
const worldChipsEl = document.getElementById("world-chips");

// Build 20 symmetric voice spectrum bars
const BAR_COUNT = 20;
const voiceBarNodes = [];
for (let i = 0; i < BAR_COUNT; i++) {
  const b = document.createElement("span");
  b.className = "voice-bar";
  voiceBarsEl.appendChild(b);
  voiceBarNodes.push(b);
}

const audio = new QuantumWorldAudio();

function syncSoundUI() {
  btnSound.classList.toggle("is-sound-on", audio.enabled);
  soundSvg.innerHTML = audio.enabled
    ? '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>'
    : '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line>';
  soundLabel.textContent = audio.enabled ? "Sound On" : "Sound Off";
}

function unlockAudioOnGesture() {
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
// 3. THREE.JS WEBGL2 SCENE, AXES, AND UNIFIED WIGNER FLUID SHADER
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
renderer.toneMappingExposure = 1.14;

const canFloatLinear =
  renderer.capabilities.isWebGL2 && Boolean(renderer.extensions.get("OES_texture_float_linear"));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34.0, 4 / 3, 0.1, 80.0);

// Global lighting rig
const keyLight = new THREE.DirectionalLight(0xeef6ff, 2.25);
keyLight.position.set(5.2, 9.5, 6.2);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x7caeff, 1.15);
fillLight.position.set(-4.8, 7.0, -4.8);
scene.add(fillLight);

const crimsonRim = new THREE.DirectionalLight(0xd81848, 0.95);
crimsonRim.position.set(0, -3.2, 3.5);
scene.add(crimsonRim);

scene.add(new THREE.AmbientLight(0x3a4a78, 1.08));

// Demarcated 3D Phase-Space Axes & Perspective Grid
const axisGroup = new THREE.Group();
scene.add(axisGroup);

{
  const gridPos = [];
  const gridCols = [];
  const G_MAX = 4.6;
  const G_STEP = 0.80;
  for (let v = -G_MAX; v <= G_MAX + 1e-4; v += G_STEP) {
    if (Math.abs(v) < 0.01) continue;
    const fade = Math.exp(-(v * v) / 14.5) * 0.24;
    gridPos.push(-G_MAX, -0.015, v, G_MAX, -0.015, v);
    gridCols.push(fade * 0.35, fade * 0.85, fade * 1.05, fade * 0.35, fade * 0.85, fade * 1.05);
    gridPos.push(v, -0.015, -G_MAX, v, -0.015, G_MAX);
    gridCols.push(fade * 0.95, fade * 0.32, fade * 0.62, fade * 0.95, fade * 0.32, fade * 0.62);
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
    ringPts.push(new THREE.Vector3(3.22 * Math.cos(a), 0.005, 3.22 * Math.sin(a)));
  }
  axisGroup.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(ringPts),
      new THREE.LineBasicMaterial({ color: 0x4c78d8, transparent: true, opacity: 0.38 })
    )
  );

  function makeAxis(dirVec, perpVec, length, hexColor) {
    const g = new THREE.Group();
    const shaftMat = new THREE.MeshBasicMaterial({ color: hexColor, transparent: true, opacity: 0.88 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, length * 2.0, 12), shaftMat);
    shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirVec.clone().normalize());
    shaft.position.set(0, 0.008, 0);
    g.add(shaft);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.22, 16), shaftMat);
    tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirVec.clone().normalize());
    tip.position.copy(dirVec).multiplyScalar(length + 0.08).add(new THREE.Vector3(0, 0.008, 0));
    g.add(tip);

    const tickPts = [];
    for (let k = -3; k <= 3; k++) {
      if (k === 0) continue;
      const c = dirVec.clone().multiplyScalar(k * 1.15);
      const th = Math.abs(k) === 3 ? 0.13 : 0.09;
      const a = c.clone().addScaledVector(perpVec, -th);
      const b = c.clone().addScaledVector(perpVec, th);
      tickPts.push(a.x, 0.012, a.z, b.x, 0.012, b.z);
    }
    const tickGeo = new THREE.BufferGeometry();
    tickGeo.setAttribute("position", new THREE.Float32BufferAttribute(tickPts, 3));
    g.add(new THREE.LineSegments(tickGeo, new THREE.LineBasicMaterial({ color: hexColor, transparent: true, opacity: 0.76 })));
    return g;
  }

  axisGroup.add(makeAxis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), 3.72, 0xdceaff));
  axisGroup.add(makeAxis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), 3.72, 0xe8285c));
}

// Unified Circular 3D Wigner Phase-Space Mesh
const WIGNER_R = 3.16;
const radSegs = 148;
const angSegs = 220;
const wignerGeo = (() => {
  const wPos = [];
  const wIdx = [];
  for (let ir = 0; ir <= radSegs; ir++) {
    const r = (ir / radSegs) * WIGNER_R;
    for (let ia = 0; ia <= angSegs; ia++) {
      const a = (ia / angSegs) * Math.PI * 2.0;
      wPos.push(r * Math.cos(a), 0.0, -r * Math.sin(a));
    }
  }
  const stride = angSegs + 1;
  for (let ir = 0; ir < radSegs; ir++) {
    for (let ia = 0; ia < angSegs; ia++) {
      const a = ir * stride + ia;
      const b = (ir + 1) * stride + ia;
      const c = (ir + 1) * stride + (ia + 1);
      const d = ir * stride + (ia + 1);
      wIdx.push(a, b, d, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(wPos, 3));
  g.setIndex(wIdx);
  return g;
})();

function makeDummyTexture() {
  const arr = canFloatLinear ? new Float32Array(16) : new Uint16Array(16);
  const t = new THREE.DataTexture(
    arr,
    2,
    2,
    THREE.RGBAFormat,
    canFloatLinear ? THREE.FloatType : THREE.HalfFloatType
  );
  t.needsUpdate = true;
  return t;
}

const dummyTex = makeDummyTexture();
const wignerUniforms = {
  uMode: { value: 0.0 }, // 0 = k-Q-BECK 2D texture grid; 1 = Q-BECK dimer/vacancy parameterization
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
      float breathAmp = 0.015 * (1.0 - 0.5 * uXi);
      float breath = 1.0 + breathAmp * sin(TWO_PI * 3.0 * uTimeU);
      vec2 uv = clamp((p * vec2(1.0, breath) / 2.88) * 0.5 + 0.5, 0.006, 0.994);
      float wA = sampleGridSmooth(uWignerTexA, uv);
      float wB = sampleGridSmooth(uWignerTexB, uv);
      float wRaw = mix(wA, wB, uBlend);
      float wShaped = 1.42 * tanh(wRaw * 1.15 / 1.42);
      W = domMask * wShaped;
    } else {
      float phi = TWO_PI * uTimeU;
      float beat = sin(16.0 * phi);
      float zEff = p.x;
      float pzEff = p.y * (1.0 + 0.025 * beat * (0.35 + 0.65 * uXi));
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

const wignerMat = new THREE.ShaderMaterial({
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

    vec3 royalSapphireCrimsonColor(float w) {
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
      vec3 baseCol = royalSapphireCrimsonColor(W0);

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

      float rimFade = smoothstep(0.02, 0.18, m0);
      gl_FragColor = vec4(mix(vec3(0.0), col, rimFade), 1.0);
    }
  `,
});
scene.add(new THREE.Mesh(wignerGeo, wignerMat));

// =============================================================================
// 4. SHARED 3D LATTICE HELPERS & PER-WORLD BUILDERS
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
        const idx = (ip * nr + ir) * 4;
        buf[idx] = ws;
        buf[idx + 1] = ws;
        buf[idx + 2] = ws;
        buf[idx + 3] = 1.0;
      }
    }
    const tex = new THREE.DataTexture(buf, nr, np, THREE.RGBAFormat, THREE.FloatType);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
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
      const idx = (ip * nr + ir) * 4;
      buf[idx] = ws;
      buf[idx + 1] = ws;
      buf[idx + 2] = ws;
      buf[idx + 3] = oneH;
    }
  }
  const tex = new THREE.DataTexture(buf, nr, np, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

const dataCache = new Map();
const builtWorlds = new Map();

async function loadWorldController(worldMeta) {
  if (builtWorlds.has(worldMeta.id)) return builtWorlds.get(worldMeta.id);

  let raw = dataCache.get(worldMeta.dataUrl);
  if (!raw) {
    const r = await fetch(worldMeta.dataUrl);
    raw = await r.json();
    dataCache.set(worldMeta.dataUrl, raw);
  }

  const group = new THREE.Group();
  let controller;

  if (worldMeta.id === "carbon-diamond") {
    controller = buildCarbonDiamondWorld(group, raw);
  } else if (worldMeta.id === "graphene-dirac") {
    controller = buildGrapheneWorld(group, raw);
  } else if (worldMeta.id === "diamond-vacancy") {
    controller = buildDiamondVacancyWorld(group, raw);
  } else if (worldMeta.id === "nio-superexchange") {
    controller = buildNioWorld(group, raw);
  } else if (worldMeta.id === "sio2-vacancy") {
    controller = buildSio2World(group, raw);
  } else {
    controller = buildN2World(group, raw);
  }

  const entry = { group, ...controller };
  builtWorlds.set(worldMeta.id, entry);
  return entry;
}

// --- WORLD 01: AMORPHOUS CARBON -> CRYSTALLINE DIAMOND ---
function buildCarbonDiamondWorld(root, DATA) {
  const FRAMES = DATA.frames;
  const NF = FRAMES.length;
  const posRef = Math.max(DATA.w_global_max, 0.05) * 0.72;
  const texs = FRAMES.map((f) => buildWignerDataTexture(f.W_pr, DATA.nr, DATA.np, posRef));

  const mol = new THREE.Group();
  mol.position.set(0, 2.24, 0);
  root.add(mol);

  const diaFr = FRAMES[NF - 1];
  const aDia = diaFr.a_ang;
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
    const rMid = [0, 1, 2].map((d) => 0.5 * (coords[0][d] + coords[1][d]));
    return { a_ang: a, coords_ang: coords, r_mid_ang: rMid };
  });

  const eX = new THREE.Vector3(1, 1, 1).normalize();
  const eZ = new THREE.Vector3().crossVectors(eX, new THREE.Vector3(0, 1, -1).normalize()).normalize();
  const eY = new THREE.Vector3().crossVectors(eZ, eX).normalize();
  const toScene = (pt, mid) => {
    const dx = pt[0] - mid[0], dy = pt[1] - mid[1], dz = pt[2] - mid[2];
    const sc = 0.54;
    return new THREE.Vector3(
      (dx * eX.x + dy * eX.y + dz * eX.z) * sc,
      (dx * eY.x + dy * eY.y + dz * eY.z) * sc,
      (dx * eZ.x + dy * eZ.y + dz * eZ.z) * sc
    );
  };

  const uDia = unwrapped[NF - 1];
  const midDia = uDia.r_mid_ang;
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
          const dist = Math.hypot(p[0] - midDia[0], p[1] - midDia[1], p[2] - midDia[2]);
          if (dist <= 2.86) {
            let isCentral = -1;
            if (sx === 0 && sy === 0 && sz === 0 && ai === 0) isCentral = 0;
            if (sx === 0 && sy === 0 && sz === 0 && ai === 1) isCentral = 1;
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
  const uAm = unwrapped[0];
  const bondPairs = [];
  for (let i = 0; i < specs.length; i++) {
    const si = specs[i];
    const piAm = [0, 1, 2].map((d) => uAm.coords_ang[si.ai][d] + [si.sx, si.sy, si.sz][d] * uAm.a_ang);
    for (let j = i + 1; j < specs.length; j++) {
      const sj = specs[j];
      const pjAm = [0, 1, 2].map((d) => uAm.coords_ang[sj.ai][d] + [sj.sx, sj.sy, sj.sz][d] * uAm.a_ang);
      const dDia = Math.hypot(si.pDia[0] - sj.pDia[0], si.pDia[1] - sj.pDia[1], si.pDia[2] - sj.pDia[2]);
      const dAm = Math.hypot(piAm[0] - pjAm[0], piAm[1] - pjAm[1], piAm[2] - pjAm[2]);
      if (dDia < 1.72 || dAm < 1.96) {
        bondPairs.push({ i, j, isDiamond: dDia < 1.72 });
      }
    }
  }

  const cCenterGeo = new THREE.SphereGeometry(0.18, 32, 24);
  const cOuterGeo = new THREE.SphereGeometry(0.14, 26, 20);
  const cCenterMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf5ff, roughness: 0.14, metalness: 0.22, clearcoat: 0.88,
    emissive: 0x3b6cb8, emissiveIntensity: 0.38,
  });
  const cOuterMat = new THREE.MeshPhysicalMaterial({
    color: 0x8fb4dc, roughness: 0.28, metalness: 0.22, clearcoat: 0.65,
    emissive: 0x1e3868, emissiveIntensity: 0.22,
  });
  const atomMeshes = specs.map((sp) => {
    const m = new THREE.Mesh(sp.isCentral >= 0 ? cCenterGeo : cOuterGeo, sp.isCentral >= 0 ? cCenterMat : cOuterMat);
    mol.add(m);
    return m;
  });
  const cylGeo = new THREE.CylinderGeometry(0.036, 0.036, 1.0, 14);
  const bondMeshes = bondPairs.map(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xe4f2ff, roughness: 0.16, metalness: 0.18, clearcoat: 0.85,
      emissive: 0x4474cc, emissiveIntensity: 0.36, transparent: true, opacity: 0.9,
    });
    const m = new THREE.Mesh(cylGeo, mat);
    mol.add(m);
    return m;
  });

  return {
    update(u, timeSec) {
      // Smooth symmetric cycle u in [0, 1] -> progress s in [0, 1] peaking at u = 0.50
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

      cOuterMat.color.setRGB(0.32 + 0.48 * s, 0.40 + 0.50 * s, 0.54 + 0.44 * s);
      bondPairs.forEach((bp, idx) => {
        const bm = bondMeshes[idx];
        const pA = pts[bp.i], pB = pts[bp.j];
        const dAng = Math.hypot(pA.p[0] - pB.p[0], pA.p[1] - pB.p[1], pA.p[2] - pB.p[2]);
        const vis = Math.max(0, Math.min(1, (1.96 - dAng) / 0.34));
        bm.visible = vis > 0.02;
        bm.material.opacity = 0.88 * vis;
        placeCyl(bm, pA.scPt, pB.scPt, 0.72 + 0.34 * vis);
      });

      mol.position.y = 2.22 + 0.08 * Math.sin(timeSec * 0.9);
      const gpa = (s * 25.0).toFixed(1);
      const phase = s > 0.76 ? "Crystalline Diamond" : s > 0.32 ? "sp²→sp³ Transition" : "Amorphous Carbon";
      return { xi: s, readout: `${gpa} GPa · ${phase}` };
    },
  };
}

// --- WORLD 02: 2D GRAPHENE DIRAC CONE ---
function buildGrapheneWorld(root, DATA) {
  const FRAMES = DATA.frames;
  const NF = FRAMES.length;
  const posRef = Math.max(DATA.w_global_max, 0.05) * 0.68;
  const texs = FRAMES.map((f) => buildWignerDataTexture(f.W_pr, DATA.nr, DATA.np, posRef));

  const mol = new THREE.Group();
  mol.position.set(0, 2.38, 0);
  mol.rotation.x = 0.32;
  root.add(mol);

  const a1 = DATA.a1_ang, a2 = DATA.a2_ang;
  const rA0 = [0, 0];
  const rB0 = [(a1[0] + a2[0]) / 3, (a1[1] + a2[1]) / 3];
  const midX = 0.5 * rB0[0], midY = 0.5 * rB0[1];
  const SC = 0.66;

  const coreAtoms = [];
  for (let i = -3; i <= 3; i++) {
    for (let j = -3; j <= 3; j++) {
      for (let sub = 0; sub < 2; sub++) {
        const base = sub === 0 ? rA0 : rB0;
        const x = base[0] + i * a1[0] + j * a2[0] - midX;
        const y = base[1] + i * a1[1] + j * a2[1] - midY;
        const dist = Math.hypot(x, y);
        if (dist <= 3.65) {
          coreAtoms.push({
            x, y, dist,
            isCenter: i === 0 && j === 0,
            pos: new THREE.Vector3(x * SC, 0, -y * SC),
          });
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
    emissive: 0x264888, emissiveIntensity: 0.22,
    transparent: true, opacity: 0.85,
  });

  coreAtoms.forEach((at) => {
    const m = new THREE.Mesh(at.isCenter ? cCenterGeo : cOuterGeo, at.isCenter ? cCenterMat : cOuterMat);
    m.position.copy(at.pos);
    mol.add(m);
  });

  const bondMatCenter = new THREE.MeshPhysicalMaterial({
    color: 0xffd2e2, roughness: 0.14, clearcoat: 0.9,
    emissive: 0xe82864, emissiveIntensity: 0.55,
  });
  const bondMatCore = new THREE.MeshPhysicalMaterial({
    color: 0xd8ecff, roughness: 0.18,
    emissive: 0x3b6ec4, emissiveIntensity: 0.24, transparent: true, opacity: 0.82,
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

  const colNorm = new THREE.Color(0x3a6ec8);
  const colDirac = new THREE.Color(0xe82864);

  return {
    update(u, timeSec) {
      const fIdx = u * (NF - 1);
      const i0 = Math.min(NF - 1, Math.floor(fIdx));
      const i1 = Math.min(NF - 1, i0 + 1);
      const frac = fIdx - i0;
      const dK = Math.abs(u - 5.0 / 7.0);
      const diracGlow = Math.exp(-(dK * dK) / (2.0 * 0.11 * 0.11));

      wignerUniforms.uMode.value = 0.0;
      wignerUniforms.uTexRes.value.set(DATA.nr, DATA.np);
      wignerUniforms.uWignerTexA.value = texs[i0];
      wignerUniforms.uWignerTexB.value = texs[i1];
      wignerUniforms.uBlend.value = frac;
      wignerUniforms.uTimeU.value = timeSec * 0.06;
      wignerUniforms.uXi.value = diracGlow;

      cCenterMat.emissive.copy(colNorm).lerp(colDirac, diracGlow * 0.88);
      cCenterMat.emissiveIntensity = 0.32 + 0.58 * diracGlow;
      bondMatCenter.emissiveIntensity = 0.36 + 0.88 * diracGlow;
      mol.position.y = 2.38 + 0.08 * Math.sin(timeSec * 0.9);

      const frCur = FRAMES[Math.min(NF - 1, Math.round(fIdx))];
      return { xi: diracGlow, readout: `${frCur.label} · ${frCur.phase_desc}` };
    },
  };
}

// --- WORLD 03: DIAMOND NEUTRAL VACANCY SPIN DEFECT (V_C^0) ---
function buildDiamondVacancyWorld(root, DATA) {
  const FRAMES = DATA.frames;
  const NF = FRAMES.length;
  const posRef = Math.max(DATA.w_global_max, 0.05) * 0.60;
  const texs = FRAMES.map((f) => buildWignerDataTexture(f.W_pr, DATA.nr, DATA.np, posRef));

  const mol = new THREE.Group();
  mol.position.set(0, 2.30, 0);
  root.add(mol);

  const SC = 0.46;
  const cNNGeo = new THREE.SphereGeometry(0.20, 30, 24);
  const cHostGeo = new THREE.SphereGeometry(0.14, 20, 16);
  const cylGeo = new THREE.CylinderGeometry(0.040, 0.040, 1.0, 12);

  const vacCoreMat = new THREE.MeshPhysicalMaterial({
    color: 0xe01638, roughness: 0.10, clearcoat: 1.0,
    emissive: 0xff1e42, emissiveIntensity: 1.35,
  });
  const vacMesh = new THREE.Mesh(new THREE.SphereGeometry(0.17, 30, 24), vacCoreMat);
  const vacAuraMat = new THREE.MeshPhysicalMaterial({
    color: 0x70d2ff, roughness: 0.12, clearcoat: 0.9,
    emissive: 0x38b6ff, emissiveIntensity: 0.55,
    transparent: true, opacity: 0.34, depthWrite: false,
  });
  const vacAura = new THREE.Mesh(new THREE.SphereGeometry(0.43, 30, 24), vacAuraMat);
  const vacLight = new THREE.PointLight(0x7ad6ff, 2.6, 4.0, 1.6);
  mol.add(vacMesh, vacAura, vacLight);

  const aDia = 3.567, q4 = aDia * 0.25;
  const nnDirs = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
  const convBasis = [
    [0, 0, 0], [0.25, 0.25, 0.25], [0, 0.5, 0.5], [0.25, 0.75, 0.75],
    [0.5, 0, 0.5], [0.75, 0.25, 0.75], [0.5, 0.5, 0], [0.75, 0.75, 0.25],
  ];
  const seen = new Set(["0,0,0"]);
  nnDirs.forEach(([sx, sy, sz]) => seen.add(`${Math.round(sx * q4 * 100)},${Math.round(sy * q4 * 100)},${Math.round(sz * q4 * 100)}`));

  const hostPos = [];
  for (let cx = -2; cx <= 2; cx++) {
    for (let cy = -2; cy <= 2; cy++) {
      for (let cz = -2; cz <= 2; cz++) {
        for (const b of convBasis) {
          const px = (cx + b[0]) * aDia, py = (cy + b[1]) * aDia, pz = (cz + b[2]) * aDia;
          const dist = Math.hypot(px, py, pz);
          if (dist < 1.80 || dist > 4.20) continue;
          if (pz * SC > 0.98 || pz * SC < -1.08) continue;
          const key = `${Math.round(px * 100)},${Math.round(py * 100)},${Math.round(pz * 100)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          hostPos.push({ p: [px, py, pz], radNorm: Math.min(1, (dist - 2.0) / 2.2) });
        }
      }
    }
  }

  const cNNMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f9ff, roughness: 0.12, clearcoat: 0.9,
    emissive: 0x5c90f0, emissiveIntensity: 0.48,
  });
  const nnMeshes = nnDirs.map(() => {
    const m = new THREE.Mesh(cNNGeo, cNNMat);
    mol.add(m);
    return m;
  });

  const hostMeshes = hostPos.map((hp) => {
    const fade = Math.exp(-hp.radNorm * hp.radNorm * 5.8);
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xcce2fa, roughness: 0.24, emissive: 0x386ac4, emissiveIntensity: 0.18 * fade,
      transparent: true, opacity: Math.max(0.02, 0.56 * fade), depthWrite: false,
    });
    const m = new THREE.Mesh(cHostGeo, mat);
    m.position.set(hp.p[0] * SC, hp.p[2] * SC, -hp.p[1] * SC);
    m.scale.setScalar(0.9 - 0.3 * hp.radNorm);
    mol.add(m);
    return m;
  });

  const nnHostBonds = [];
  for (let k = 0; k < 4; k++) {
    const [sx, sy, sz] = nnDirs[k];
    const pNN = [sx * q4, sy * q4, sz * q4];
    for (let h = 0; h < hostPos.length; h++) {
      const d = Math.hypot(pNN[0] - hostPos[h].p[0], pNN[1] - hostPos[h].p[1], pNN[2] - hostPos[h].p[2]);
      if (d > 1.1 && d < 1.72) {
        const mat = new THREE.MeshPhysicalMaterial({
          color: 0xe2f2ff, roughness: 0.18, emissive: 0x4a82dc, emissiveIntensity: 0.22,
          transparent: true, opacity: 0.54,
        });
        const m = new THREE.Mesh(cylGeo, mat);
        mol.add(m);
        nnHostBonds.push({ k, h, mesh: m });
      }
    }
  }

  const dangMat = new THREE.MeshBasicMaterial({
    color: 0x8ce0ff, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const dangMeshes = nnDirs.map(() => {
    const m = new THREE.Mesh(cylGeo, dangMat);
    mol.add(m);
    return m;
  });

  return {
    update(u, timeSec) {
      const fIdx = u * (NF - 1);
      const i0 = Math.min(NF - 1, Math.floor(fIdx));
      const i1 = Math.min(NF - 1, i0 + 1);
      const frac = fIdx - i0;
      const qCur = FRAMES[i0].q_jt_ang * (1 - frac) + FRAMES[i1].q_jt_ang * frac;
      const qNorm = Math.min(1.0, qCur / 0.16);
      const xi = 1.0 - 0.5 * qNorm;

      wignerUniforms.uMode.value = 0.0;
      wignerUniforms.uTexRes.value.set(DATA.nr, DATA.np);
      wignerUniforms.uWignerTexA.value = texs[i0];
      wignerUniforms.uWignerTexB.value = texs[i1];
      wignerUniforms.uBlend.value = frac;
      wignerUniforms.uTimeU.value = timeSec * 0.06;
      wignerUniforms.uXi.value = xi;

      const origin = new THREE.Vector3(0, 0, 0);
      for (let k = 0; k < 4; k++) {
        const [sx, sy, sz] = nnDirs[k];
        let bestIdx = DATA.nn_idx[0], bestDot = -1e9;
        for (const ai of DATA.nn_idx) {
          const p = FRAMES[0].coords_ang[ai];
          const dot = p[0] * sx + p[1] * sy + p[2] * sz;
          if (dot > bestDot) { bestDot = dot; bestIdx = ai; }
        }
        const a0 = FRAMES[i0].coords_ang[bestIdx], a1 = FRAMES[i1].coords_ang[bestIdx];
        nnMeshes[k].position.set(
          (a0[0] * (1 - frac) + a1[0] * frac) * SC,
          (a0[2] * (1 - frac) + a1[2] * frac) * SC,
          -(a0[1] * (1 - frac) + a1[1] * frac) * SC
        );
        placeCyl(dangMeshes[k], nnMeshes[k].position, origin, 0.72);
      }
      nnHostBonds.forEach((b) => placeCyl(b.mesh, nnMeshes[b.k].position, hostMeshes[b.h].position, 0.88));

      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 2.2);
      vacMesh.scale.setScalar(0.95 + 0.1 * pulse);
      vacAura.scale.setScalar(0.96 + 0.1 * pulse);
      mol.position.y = 2.30 + 0.07 * Math.sin(timeSec * 0.9);

      const sym = qNorm < 0.35 ? "Td Degeneracy (2/3 t₂)" : "D₂d Jahn–Teller";
      return { xi, readout: `${qCur.toFixed(2)} Å · ${sym}` };
    },
  };
}

// --- WORLD 04: ANTIFERROMAGNETIC ROCK-SALT NiO SUPEREXCHANGE ---
function buildNioWorld(root, DATA) {
  const FRAMES = DATA.frames;
  const NF = FRAMES.length;
  const posRef = Math.max(DATA.w_global_max, 0.05) * 0.56;
  const texs = FRAMES.map((f) => buildWignerDataTexture(f.W_pr, DATA.nr, DATA.np, posRef));

  const mol = new THREE.Group();
  mol.position.set(0, 2.36, 0);
  mol.rotation.x = 0.26;
  root.add(mol);

  const SC = 0.56, aHalf = 2.085;
  const niGeo = new THREE.SphereGeometry(0.25, 30, 24);
  const oGeo = new THREE.SphereGeometry(0.195, 26, 20);
  const cylGeo = new THREE.CylinderGeometry(0.048, 0.048, 1.0, 14);

  const niUpMat = new THREE.MeshPhysicalMaterial({
    color: 0xd6ecff, roughness: 0.14, metalness: 0.25, clearcoat: 0.9,
    emissive: 0x3b78e8, emissiveIntensity: 0.44,
  });
  const niDnMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4dce6, roughness: 0.14, metalness: 0.25, clearcoat: 0.9,
    emissive: 0xd8285c, emissiveIntensity: 0.42,
  });
  const oMat = new THREE.MeshPhysicalMaterial({
    color: 0xc81e46, roughness: 0.20, clearcoat: 0.8,
    emissive: 0x8e1230, emissiveIntensity: 0.36,
  });
  const niOuterMat = new THREE.MeshPhysicalMaterial({
    color: 0x9ab4d4, roughness: 0.24, emissive: 0x223c6e, emissiveIntensity: 0.18,
    transparent: true, opacity: 0.72,
  });

  const coreAtoms = [];
  let idxNi1 = 0, idxNi2 = 2;
  for (let ix = -2; ix <= 2; ix++) {
    for (let iy = -2; iy <= 2; iy++) {
      if (Math.abs(ix) > 1 && Math.abs(iy) > 1) continue;
      const x = ix * aHalf, y = iy * aHalf;
      const isO = (ix + iy) % 2 === 0;
      const spinUp = !isO && (ix < 0 || (ix === 0 && iy > 0));
      const isBridge = iy === 0 && Math.abs(ix) <= 1;
      const pos = new THREE.Vector3(x * SC, 0, -y * SC);
      const idx = coreAtoms.length;
      if (ix === -1 && iy === 0) idxNi1 = idx;
      if (ix === 1 && iy === 0) idxNi2 = idx;
      const mat = isO ? oMat : isBridge ? (spinUp ? niUpMat : niDnMat) : niOuterMat;
      const m = new THREE.Mesh(isO ? oGeo : niGeo, mat);
      m.position.copy(pos);
      if (!isBridge) m.scale.setScalar(0.78);
      mol.add(m);
      coreAtoms.push({ x, y, isBridge, pos });
    }
  }

  const bondBridgeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffd4e4, roughness: 0.14, clearcoat: 0.9,
    emissive: 0xe62c66, emissiveIntensity: 0.56,
  });
  const bondCoreMat = new THREE.MeshPhysicalMaterial({
    color: 0xc8dff8, roughness: 0.2, emissive: 0x305ca8, emissiveIntensity: 0.2,
    transparent: true, opacity: 0.58,
  });

  for (let i = 0; i < coreAtoms.length; i++) {
    for (let j = i + 1; j < coreAtoms.length; j++) {
      const d = Math.hypot(coreAtoms[i].x - coreAtoms[j].x, coreAtoms[i].y - coreAtoms[j].y);
      if (d > 1.0 && d < aHalf * 1.15) {
        const isB = coreAtoms[i].isBridge && coreAtoms[j].isBridge;
        const m = new THREE.Mesh(cylGeo, isB ? bondBridgeMat : bondCoreMat);
        placeCyl(m, coreAtoms[i].pos, coreAtoms[j].pos, isB ? 1.2 : 0.72);
        mol.add(m);
      }
    }
  }

  function makeSpinArrow(dirY, hexCol, hexEmiss) {
    const g = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({
      color: hexCol, emissive: hexEmiss, emissiveIntensity: 0.75, roughness: 0.16, clearcoat: 0.9,
    });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.80, 14), mat);
    shaft.position.y = dirY * 0.40;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.24, 18), mat);
    head.position.y = dirY * 0.84;
    if (dirY < 0) head.rotation.x = Math.PI;
    g.add(shaft, head);
    return g;
  }
  const aUp = makeSpinArrow(1, 0xdcf0ff, 0x4b8cff);
  aUp.position.copy(coreAtoms[idxNi1].pos).add(new THREE.Vector3(0, 0.22, 0));
  const aDn = makeSpinArrow(-1, 0xffd0e0, 0xe82864);
  aDn.position.copy(coreAtoms[idxNi2].pos).add(new THREE.Vector3(0, -0.22, 0));
  mol.add(aUp, aDn);

  return {
    update(u, timeSec) {
      const fIdx = u * (NF - 1);
      const i0 = Math.min(NF - 1, Math.floor(fIdx));
      const i1 = Math.min(NF - 1, i0 + 1);
      const frac = fIdx - i0;
      const xi = FRAMES[i0].xi * (1 - frac) + FRAMES[i1].xi * frac;

      wignerUniforms.uMode.value = 0.0;
      wignerUniforms.uTexRes.value.set(DATA.nr, DATA.np);
      wignerUniforms.uWignerTexA.value = texs[i0];
      wignerUniforms.uWignerTexB.value = texs[i1];
      wignerUniforms.uBlend.value = frac;
      wignerUniforms.uTimeU.value = timeSec * 0.06;
      wignerUniforms.uXi.value = xi;

      bondBridgeMat.emissiveIntensity = 0.36 + 0.72 * xi;
      mol.position.y = 2.36 + 0.08 * Math.sin(timeSec * 0.9);
      const mu = (1.62 + 0.25 * xi).toFixed(2);
      return { xi, readout: `${mu} μB · AFM-II (U = 0)` };
    },
  };
}

// --- WORLD 05: alpha-SiO2 GATE-OXIDE OXYGEN VACANCY (V_O^0) ---
function buildSio2World(root, rawArchive) {
  const pts = rawArchive.points;
  const maxNs = Math.max(...pts.map((p) => p.null_space_residual_norm));
  const minNs = Math.min(...pts.map((p) => p.null_space_residual_norm));
  const OBS = {
    coord: pts.map((p) => p.coordinate_angstrom),
    R_scene: pts.map((p) => 1.15 + ((p.coordinate_angstrom - 2.20) / 1.60) * 1.65),
    xi: pts.map((p) => (p.null_space_residual_norm - minNs) / Math.max(1e-6, maxNs - minNs)),
    sig: pts.map((p) => Math.max(0, 1.0 - 1.15 * ((p.null_space_residual_norm - minNs) / Math.max(1e-6, maxNs - minNs)))),
    pi: pts.map((p) => Math.max(0, 0.45 * (1.0 - 1.4 * ((p.null_space_residual_norm - minNs) / Math.max(1e-6, maxNs - minNs))))),
  };
  const N = OBS.coord.length;
  const sample = (arr, s) => {
    const f = Math.max(0, Math.min(1, s)) * (N - 1);
    const i0 = Math.floor(f), i1 = Math.min(N - 1, i0 + 1);
    return arr[i0] * (1 - (f - i0)) + arr[i1] * (f - i0);
  };

  const mol = new THREE.Group();
  mol.position.set(0, 2.28, 0);
  root.add(mol);

  const siGeo = new THREE.SphereGeometry(0.175, 28, 22);
  const siCenterGeo = new THREE.SphereGeometry(0.205, 32, 24);
  const oGeo = new THREE.SphereGeometry(0.135, 24, 18);
  const cylGeo = new THREE.CylinderGeometry(0.030, 0.030, 1.0, 14);

  const siCenterMat = new THREE.MeshStandardMaterial({
    color: 0xd8ecff, roughness: 0.16, metalness: 0.42, emissive: 0x2a5298, emissiveIntensity: 0.42,
  });
  const siLatticeMat = new THREE.MeshStandardMaterial({
    color: 0x8eaec8, roughness: 0.24, metalness: 0.46, emissive: 0x1a3058, emissiveIntensity: 0.26,
    transparent: true, opacity: 0.86,
  });
  const oLatticeMat = new THREE.MeshStandardMaterial({
    color: 0xc81e32, roughness: 0.18, metalness: 0.26, emissive: 0x7a0c1e, emissiveIntensity: 0.42,
  });
  const bondMat = new THREE.MeshStandardMaterial({
    color: 0xd8e8f8, roughness: 0.22, metalness: 0.32, emissive: 0x2c4878, emissiveIntensity: 0.22,
    transparent: true, opacity: 0.62,
  });

  const AX = 1.40, AZ = 1.30;
  const siNodes = [];
  const nodeMap = new Map();
  for (let ix = 0; ix < 4; ix++) {
    for (let iz = 0; iz < 3; iz++) {
      const x0 = (ix - 1.5) * AX, z0 = (iz - 1.0) * AZ, y0 = (ix + iz) % 2 === 0 ? 0.14 : -0.14;
      const isCL = ix === 1 && iz === 1, isCR = ix === 2 && iz === 1;
      const mesh = new THREE.Mesh(isCL || isCR ? siCenterGeo : siGeo, isCL || isCR ? siCenterMat : siLatticeMat);
      mesh.position.set(x0, y0, z0);
      mol.add(mesh);
      const rec = { ix, iz, x0, y0, z0, isCL, isCR, mesh };
      siNodes.push(rec);
      nodeMap.set(`${ix},${iz}`, rec);
    }
  }

  const bridges = [];
  for (let ix = 0; ix < 4; ix++) {
    for (let iz = 0; iz < 3; iz++) {
      const a = nodeMap.get(`${ix},${iz}`);
      if (ix + 1 < 4 && !(ix === 1 && iz === 1)) {
        const b = nodeMap.get(`${ix + 1},${iz}`);
        const oM = new THREE.Mesh(oGeo, oLatticeMat);
        const cA = new THREE.Mesh(cylGeo, bondMat), cB = new THREE.Mesh(cylGeo, bondMat);
        mol.add(oM, cA, cB);
        bridges.push({ a, b, oM, cA, cB });
      }
      if (iz + 1 < 3) {
        const b = nodeMap.get(`${ix},${iz + 1}`);
        const oM = new THREE.Mesh(oGeo, oLatticeMat);
        const cA = new THREE.Mesh(cylGeo, bondMat), cB = new THREE.Mesh(cylGeo, bondMat);
        mol.add(oM, cA, cB);
        bridges.push({ a, b, oM, cA, cB });
      }
    }
  }

  const vacMat = new THREE.MeshPhysicalMaterial({
    color: 0xff3858, emissive: 0xd81838, emissiveIntensity: 0.7,
    roughness: 0.14, transparent: true, opacity: 0.36,
  });
  const vacSphere = new THREE.Mesh(new THREE.SphereGeometry(0.19, 28, 22), vacMat);
  mol.add(vacSphere);

  const dimerBondMat = new THREE.MeshStandardMaterial({
    color: 0xff6a88, emissive: 0xc81838, emissiveIntensity: 0.72, transparent: true, opacity: 0.9,
  });
  const dimerBond = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.0, 16), dimerBondMat);
  dimerBond.rotation.z = Math.PI / 2;
  mol.add(dimerBond);

  return {
    update(u, timeSec) {
      const s = 1.0 - Math.abs(2.0 * u - 1.0);
      const coordA = sample(OBS.coord, s);
      const R = sample(OBS.R_scene, s);
      const xi = sample(OBS.xi, s);
      const sig = sample(OBS.sig, s);
      const pi = sample(OBS.pi, s);
      const zN = 0.5 * R;

      wignerUniforms.uMode.value = 1.0;
      wignerUniforms.uTimeU.value = timeSec * 0.06;
      wignerUniforms.uHalfZ.value = zN;
      wignerUniforms.uXi.value = xi;
      wignerUniforms.uSigOrd.value = sig;
      wignerUniforms.uPiOrd.value = pi;

      const deltaHalf = zN - 0.5 * AX;
      siNodes.forEach((nd) => {
        if (nd.isCL) nd.mesh.position.set(-zN, 0, 0);
        else if (nd.isCR) nd.mesh.position.set(zN, 0, 0);
        else {
          const signX = nd.x0 < 0 ? -1 : 1;
          const el = 0.32 * deltaHalf * Math.exp(-0.28 * (nd.x0 * nd.x0 + nd.z0 * nd.z0));
          nd.mesh.position.set(nd.x0 + signX * el, nd.y0, nd.z0);
        }
      });
      bridges.forEach((br) => {
        const pA = br.a.mesh.position, pB = br.b.mesh.position;
        const midO = pA.clone().add(pB).multiplyScalar(0.5);
        midO.y += 0.13;
        br.oM.position.copy(midO);
        placeCyl(br.cA, pA, midO, 0.9);
        placeCyl(br.cB, midO, pB, 0.9);
      });

      const vis = Math.max(0, Math.min(1, 1.0 - (R - 1.35) / 1.45));
      dimerBond.visible = vis > 0.02;
      dimerBond.scale.set(0.3 + 0.85 * vis, Math.max(0.05, 2 * zN - 0.34), 0.3 + 0.85 * vis);
      dimerBondMat.opacity = 0.1 + 0.85 * vis;
      vacMat.emissiveIntensity = 0.35 + 1.4 * xi;
      vacSphere.scale.setScalar(0.88 + 0.32 * xi);
      mol.position.y = 2.28 + 0.07 * Math.sin(timeSec * 0.9);

      const tag = coordA >= 2.74 ? "PRS Smooth (DFT Spikes)" : "Covalent Si–Si Dimer";
      return { xi, readout: `${coordA.toFixed(2)} Å · ${tag}` };
    },
  };
}

// --- WORLD 06: N2 TRIPLE-BOND CLEAVAGE ---
function buildN2World(root, OBS) {
  const N = OBS.R_angstrom.length;
  const sample = (arr, s) => {
    const f = Math.max(0, Math.min(1, s)) * (N - 1);
    const i0 = Math.floor(f), i1 = Math.min(N - 1, i0 + 1);
    return arr[i0] * (1 - (f - i0)) + arr[i1] * (f - i0);
  };

  const mol = new THREE.Group();
  mol.position.set(0, 2.30, 0);
  root.add(mol);

  const nGeo = new THREE.SphereGeometry(0.26, 36, 28);
  const nMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2f1ff, roughness: 0.12, metalness: 0.22, clearcoat: 0.92,
    emissive: 0x3b72d8, emissiveIntensity: 0.45,
  });
  const nL = new THREE.Mesh(nGeo, nMat);
  const nR = new THREE.Mesh(nGeo, nMat);
  mol.add(nL, nR);

  const bGeo = new THREE.CylinderGeometry(0.036, 0.036, 1.0, 16);
  const bSpecs = [
    { oy: 0.0, oz: 0.0, col: 0xf4f9ff, em: 0x4c88ff, kind: "sigma" },
    { oy: 0.11, oz: 0.06, col: 0xffbfd6, em: 0xe82864, kind: "pi" },
    { oy: -0.11, oz: -0.06, col: 0xffbfd6, em: 0xe82864, kind: "pi" },
  ];
  const bonds = bSpecs.map((sp) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: sp.col, emissive: sp.em, emissiveIntensity: 0.58,
      roughness: 0.15, transparent: true, opacity: 0.92,
    });
    const m = new THREE.Mesh(bGeo, mat);
    m.rotation.z = Math.PI / 2;
    mol.add(m);
    return { mesh: m, mat, sp };
  });

  return {
    update(u, timeSec) {
      const s = 1.0 - Math.abs(2.0 * u - 1.0);
      const R = sample(OBS.R_angstrom, s);
      const xi = sample(OBS.xi_dissoc, s);
      const sig = sample(OBS.sigma_order, s);
      const pi = sample(OBS.pi_order, s);
      const zN = 0.5 * R;

      wignerUniforms.uMode.value = 1.0;
      wignerUniforms.uTimeU.value = timeSec * 0.06;
      wignerUniforms.uHalfZ.value = zN;
      wignerUniforms.uXi.value = xi;
      wignerUniforms.uSigOrd.value = sig;
      wignerUniforms.uPiOrd.value = pi;

      nL.position.set(-zN, 0, 0);
      nR.position.set(zN, 0, 0);

      const bLen = Math.max(0.05, 2 * zN - 0.36);
      bonds.forEach(({ mesh, mat, sp }) => {
        const vis = sp.kind === "pi"
          ? Math.max(0, Math.min(1, 1.0 - (R - 1.15) / 1.15))
          : Math.max(0, Math.min(1, 1.0 - (R - 1.38) / 1.45));
        const peel = sp.kind === "pi" ? (1 - vis) * 0.07 * Math.sign(sp.oy) : 0;
        mesh.position.set(0, sp.oy + peel, sp.oz);
        mesh.scale.set(0.3 + 0.85 * vis, bLen, 0.3 + 0.85 * vis);
        mat.opacity = vis > 0.02 ? 0.12 + 0.88 * vis : 0;
        mesh.visible = vis > 0.02;
      });

      mol.position.y = 2.30 + 0.08 * Math.sin(timeSec * 0.9);
      const st = xi > 0.65 ? "6e Entangled Atoms" : xi > 0.25 ? "π/σ Bond Cleavage" : "Covalent N≡N";
      return { xi, readout: `${R.toFixed(2)} Å · ${st}` };
    },
  };
}

// =============================================================================
// 5. WORLD SWITCHING, MULTI-TOUCH 3D ORBIT, & COORDINATE SCRUBBER
// =============================================================================
let activeWorldMeta = WORLDS[0];
let activeController = null;
let uCoord = WORLDS[0].defaultU;
let isPlaying = true;
let userDraggingSlider = false;

// Interactive user 3D orbit offsets
let orbitYawOffset = 0.0;
let orbitElevOffset = 0.0;
let isOrbiting = false;
let lastPtr = { x: 0, y: 0 };

canvas.addEventListener("pointerdown", (e) => {
  unlockAudioOnGesture();
  isOrbiting = true;
  lastPtr = { x: e.clientX, y: e.clientY };
  canvas.setPointerCapture?.(e.pointerId);
});
canvas.addEventListener("pointermove", (e) => {
  if (!isOrbiting) return;
  const dx = e.clientX - lastPtr.x;
  const dy = e.clientY - lastPtr.y;
  lastPtr = { x: e.clientX, y: e.clientY };
  orbitYawOffset += dx * 0.0065;
  orbitElevOffset = Math.max(-0.32, Math.min(0.46, orbitElevOffset + dy * 0.0045));
});
const endOrbit = () => { isOrbiting = false; };
canvas.addEventListener("pointerup", endOrbit);
canvas.addEventListener("pointercancel", endOrbit);

// Render World Selector Chips
const chipButtons = WORLDS.map((w) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "world-chip";
  btn.textContent = w.chip;
  btn.addEventListener("click", () => {
    unlockAudioOnGesture();
    activateWorld(w.id, { targetU: w.defaultU, promptBanner: null });
    window.prsTrack?.("worlds_select_chip", { world: w.id });
  });
  worldChipsEl.appendChild(btn);
  return { id: w.id, btn };
});

let bannerTimer = null;
function showPromptBanner(msg) {
  if (!msg) return;
  bannerEl.textContent = msg;
  bannerEl.classList.add("is-visible");
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => bannerEl.classList.remove("is-visible"), 4200);
}

function syncUrl(worldId) {
  try {
    const u = new URL(window.location.href);
    if (worldId && worldId !== WORLDS[0].id) u.searchParams.set("w", worldId);
    else u.searchParams.delete("w");
    window.history.replaceState(null, "", u.pathname + u.search);
  } catch {}
}

async function activateWorld(worldId, opts = {}) {
  const meta = WORLDS.find((w) => w.id === worldId) || WORLDS[0];
  const isSwitch = !activeController || activeWorldMeta.id !== meta.id;

  if (isSwitch) {
    veilEl.classList.add("is-active");
  }

  activeWorldMeta = meta;
  chipButtons.forEach((c) => c.btn.classList.toggle("active", c.id === meta.id));
  syncUrl(meta.id);

  kickerEl.textContent = meta.kicker;
  titleEl.textContent = meta.title;
  subtitleEl.innerHTML = meta.subtitleHtml;
  intuitionEl.innerHTML = meta.intuitionHtml;
  coordCaption.textContent = meta.coordLabel;
  lblPos.innerHTML = meta.posAxisHtml;
  lblMom.innerHTML = meta.momAxisHtml;

  const ctrl = await loadWorldController(meta);
  while (worldRoot.children.length > 0) worldRoot.remove(worldRoot.children[0]);
  worldRoot.add(ctrl.group);
  activeController = ctrl;

  if (typeof opts.targetU === "number") {
    uCoord = Math.max(0, Math.min(1, opts.targetU));
    coordSlider.value = String(Math.round(uCoord * 1000));
  }

  if (opts.promptBanner) {
    showPromptBanner(opts.promptBanner);
  }

  setTimeout(() => veilEl.classList.remove("is-active"), 180);
}

// Scrubber & Play/Pause controls
btnPlay.addEventListener("click", () => {
  unlockAudioOnGesture();
  isPlaying = !isPlaying;
  btnPlay.textContent = isPlaying ? "⏸" : "▶";
});

coordSlider.addEventListener("pointerdown", () => {
  unlockAudioOnGesture();
  userDraggingSlider = true;
});
window.addEventListener("pointerup", () => { userDraggingSlider = false; });
coordSlider.addEventListener("input", () => {
  uCoord = Number(coordSlider.value) / 1000.0;
});

// =============================================================================
// 6. MULTIMODAL AUDIO PROMPT ENGINE (WEB SPEECH + WEBAUDIO MIC + TEXT FALLBACK)
// =============================================================================
function handlePromptSubmission(text, source = "text") {
  const parsed = parseWorldPrompt(text);
  if (!parsed) return;
  unlockAudioOnGesture();

  if (parsed.worldId) {
    const wMeta = WORLDS.find((w) => w.id === parsed.worldId) || WORLDS[0];
    activateWorld(wMeta.id, {
      targetU: parsed.targetU ?? wMeta.defaultU,
      promptBanner: `“${parsed.raw}” → ${wMeta.title}`,
    });
    audio.playGenesisChord(wMeta.id);
    window.prsTrack?.("worlds_audio_prompt", { world: wMeta.id, source });
  } else if (parsed.modifier) {
    if (typeof parsed.modifier.targetU === "number") {
      uCoord = parsed.modifier.targetU;
      coordSlider.value = String(Math.round(uCoord * 1000));
    }
    if (typeof parsed.modifier.playing === "boolean") {
      isPlaying = parsed.modifier.playing;
      btnPlay.textContent = isPlaying ? "⏸" : "▶";
    }
    showPromptBanner(`“${parsed.raw}”`);
  } else {
    // Intelligent fallback cycling to the closest matching world or next world with feedback
    const nextIdx = (WORLDS.findIndex((w) => w.id === activeWorldMeta.id) + 1) % WORLDS.length;
    const wMeta = WORLDS[nextIdx];
    activateWorld(wMeta.id, {
      targetU: wMeta.defaultU,
      promptBanner: `“${parsed.raw}” → ${wMeta.title}`,
    });
    audio.playGenesisChord(wMeta.id);
  }
}

promptForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const val = promptInput.value.trim();
  if (!val) {
    // Cycle & demonstrate with current world's sample prompt if empty!
    const nextIdx = (WORLDS.findIndex((w) => w.id === activeWorldMeta.id) + 1) % WORLDS.length;
    promptInput.value = WORLDS[nextIdx].samplePrompt;
    handlePromptSubmission(promptInput.value, "sample");
    return;
  }
  handlePromptSubmission(val, "text");
});

// Live Voice Recognition (Web Speech API + Live Microphone Spectrum Visualizer)
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isListening = false;

async function stopListening() {
  isListening = false;
  btnMic.classList.remove("is-listening");
  micLabel.textContent = "Speak World";
  voiceBarsEl.classList.remove("is-active");
  audio.detachMicrophoneAnalyser();
  if (recognition) {
    try { recognition.stop(); } catch {}
  }
}

btnMic.addEventListener("click", async () => {
  unlockAudioOnGesture();
  if (isListening) {
    stopListening();
    return;
  }

  if (!SpeechRec) {
    promptInput.focus();
    showPromptBanner("Voice recognition unavailable in this browser — type any material world below.");
    return;
  }

  isListening = true;
  btnMic.classList.add("is-listening");
  micLabel.textContent = "Listening…";
  promptInput.value = "";
  promptInput.placeholder = "Listening… speak a material world (e.g. 'Graphene Dirac cone' or 'Carbon to diamond')";
  voiceBarsEl.classList.add("is-active");

  await audio.attachMicrophoneAnalyser();

  recognition = new SpeechRec();
  recognition.lang = "en-US";
  recognition.continuous = false;
  recognition.interimResults = true;

  let latestTranscript = "";
  recognition.onresult = (ev) => {
    let text = "";
    for (let i = 0; i < ev.results.length; i++) {
      text += ev.results[i][0].transcript;
    }
    latestTranscript = text.trim();
    promptInput.value = latestTranscript;
  };

  recognition.onerror = () => {
    stopListening();
  };

  recognition.onend = () => {
    const finalPrompt = latestTranscript;
    stopListening();
    promptInput.placeholder =
      'Speak or type: "Turn carbon into diamond", "Graphene Dirac cone", "Diamond spin defect", "NiO superexchange"...';
    if (finalPrompt) {
      handlePromptSubmission(finalPrompt, "voice");
    }
  };

  try {
    recognition.start();
  } catch {
    stopListening();
  }
});

// =============================================================================
// 7. VIRAL 6-SECOND VIDEO + LIVE QUANTUM SOUND CLIP RECORDER & PERMALINK SHARE
// =============================================================================
let isRecordingClip = false;
btnRecord.addEventListener("click", () => {
  if (isRecordingClip || typeof MediaRecorder === "undefined" || !canvas.captureStream) return;
  unlockAudioOnGesture();

  isRecordingClip = true;
  btnRecord.classList.add("is-recording");
  recordLabel.textContent = "Recording 6s…";
  window.prsTrack?.("worlds_record_clip", { world: activeWorldMeta.id });

  const vStream = canvas.captureStream(30);
  const tracks = [...vStream.getVideoTracks()];
  if (audio.recordDest?.stream) {
    tracks.push(...audio.recordDest.stream.getAudioTracks());
  }
  const combined = new MediaStream(tracks);

  const mime =
    ["video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((m) =>
      MediaRecorder.isTypeSupported?.(m)
    ) || "";
  const rec = mime ? new MediaRecorder(combined, { mimeType: mime }) : new MediaRecorder(combined);
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
  rec.onstop = () => {
    const ext = (rec.mimeType || "").includes("mp4") ? "mp4" : "webm";
    const blob = new Blob(chunks, { type: rec.mimeType || "video/webm" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `point-reyes-sound-${activeWorldMeta.id}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);

    isRecordingClip = false;
    btnRecord.classList.remove("is-recording");
    recordLabel.textContent = "Saved Clip ✓";
    setTimeout(() => { recordLabel.textContent = "Record Clip"; }, 1800);
  };

  rec.start();
  setTimeout(() => { if (rec.state !== "inactive") rec.stop(); }, 6000);
});

btnShare.addEventListener("click", async () => {
  const shareUrl = `${window.location.origin}/worlds?w=${encodeURIComponent(activeWorldMeta.id)}`;
  window.prsTrack?.("worlds_share_click", { world: activeWorldMeta.id });
  try {
    await navigator.clipboard.writeText(shareUrl);
    shareLabel.textContent = "Copied ✓";
    setTimeout(() => { shareLabel.textContent = "Share"; }, 1500);
  } catch {
    showPromptBanner(shareUrl);
  }
});

// =============================================================================
// 8. RESPONSIVE IPAD VIEWPORT RESIZE & 60-FPS RENDER LOOP
// =============================================================================
let viewW = 1024;
let viewH = 768;

function resizeRenderer() {
  const rect = canvas.parentElement.getBoundingClientRect();
  viewW = Math.max(320, Math.round(rect.width));
  viewH = Math.max(240, Math.round(rect.height));
  renderer.setSize(viewW, viewH, false);
  camera.aspect = viewW / viewH;
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resizeRenderer);
resizeRenderer();

function placeAxisTag(el, worldPt) {
  const p = worldPt.clone().project(camera);
  const sx = (p.x * 0.5 + 0.5) * viewW;
  const sy = (-p.y * 0.5 + 0.5) * viewH;
  el.style.left = `${Math.max(36, Math.min(viewW - 36, sx)).toFixed(1)}px`;
  el.style.top = `${Math.max(90, Math.min(viewH - 125, sy)).toFixed(1)}px`;
}

let lastTs = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTs) / 1000.0);
  lastTs = now;
  const timeSec = now * 0.001;

  if (isPlaying && !userDraggingSlider) {
    // Calm 16-second periodic quantum breathing cycle
    uCoord = (uCoord + dt / 16.0) % 1.0;
    coordSlider.value = String(Math.round(uCoord * 1000));
  }

  // Update live microphone spectrum bars if listening
  if (isListening) {
    const bars = audio.sampleMicBars(BAR_COUNT);
    for (let i = 0; i < BAR_COUNT; i++) {
      const amp = bars ? bars[i] : 0.25 + 0.22 * Math.sin(timeSec * 9.0 + i * 0.6);
      voiceBarNodes[i].style.height = `${Math.round(3 + amp * 15)}px`;
    }
  }

  if (activeController) {
    const { xi, readout } = activeController.update(uCoord, timeSec);
    coordReadout.textContent = readout;
    audio.setWorldState(activeWorldMeta.id, xi);
  }

  // Adaptive 4:3 iPad camera framing (wider distance if portrait narrow screen)
  const aspectBoost = camera.aspect < 1.0 ? (1.0 - camera.aspect) * 4.8 : 0.0;
  const camYaw = orbitYawOffset + 0.26 * Math.sin(2.0 * Math.PI * uCoord);
  const camElev = Math.max(
    0.16,
    Math.min(1.15, (25.5 + 3.8 * Math.cos(2.0 * Math.PI * uCoord)) * (Math.PI / 180.0) + orbitElevOffset)
  );
  const camDist = 12.15 + aspectBoost;

  camera.position.set(
    camDist * Math.cos(camElev) * Math.sin(camYaw),
    camDist * Math.sin(camElev) + 0.85,
    camDist * Math.cos(camElev) * Math.cos(camYaw)
  );
  camera.lookAt(0.0, 1.15, 0.0);
  camera.updateMatrixWorld(true);

  renderer.render(scene, camera);

  placeAxisTag(lblPos, new THREE.Vector3(4.02, 0.08, 0.0));
  placeAxisTag(lblMom, new THREE.Vector3(0.0, 0.08, -4.02));
}

// Expose deterministic hook for headless verification & prompt demos
window.__PRS_WORLDS__ = {
  activateWorld,
  prompt: (txt) => {
    promptInput.value = txt;
    handlePromptSubmission(txt, "api");
  },
  setU: (u) => {
    isPlaying = false;
    uCoord = u;
    coordSlider.value = String(Math.round(u * 1000));
  },
};

(async () => {
  const qWorld = new URLSearchParams(window.location.search).get("w");
  const startMeta = WORLDS.find((w) => w.id === qWorld) || WORLDS[0];
  await activateWorld(startMeta.id, { targetU: startMeta.defaultU });
  window.__WORLDS_READY__ = true;
  requestAnimationFrame(animate);
})();
