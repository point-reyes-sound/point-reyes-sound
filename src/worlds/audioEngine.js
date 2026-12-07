/**
 * Point Reyes Sound — Multimodal Quantum World Audio & Voice Engine
 * - Procedural Felt-Piano + Warm Glass Pad + Stereo Hall Reverb (WebAudio)
 * - Continuous physics-driven harmonic voicing modulated by quantum coordinate u / xi
 * - Live Microphone WebAudio Analyser + Web Speech API (SpeechRecognition)
 * - MediaStreamDestination tap for 1-click Video + Quantum Sound clip recording
 */

const MIDI_TO_HZ = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Distinct harmonic palettes for each of the 6 Quantum Material Worlds
const WORLD_SCALES = {
  "carbon-diamond": {
    // Dark D-minor amorphous -> Radiant D-Lydian crystalline diamond lock!
    lowVoicing: [38, 45, 53, 57, 62, 65],   // D2 A2 F3 A3 D4 F4 (amorphous D minor)
    highVoicing: [38, 45, 50, 57, 66, 73, 76], // D2 A2 D3 A3 F#4 C#5 E5 (radiant D Maj9/Lydian)
    tempoMs: 680,
  },
  "graphene-dirac": {
    // E Aeolian Brillouin zone -> Pure weightless open fifths at massless Dirac point K
    lowVoicing: [40, 47, 52, 55, 59, 64],   // E2 B2 E3 G3 B3 E4
    highVoicing: [40, 47, 54, 59, 66, 71, 78], // Pure stacked fifths E-B-F#-B-F#-B-F#
    tempoMs: 620,
  },
  "diamond-vacancy": {
    // Symmetric Td triad -> Jahn-Teller D2d split multiplet
    lowVoicing: [36, 48, 55, 60, 64, 67],   // Symmetric C-G-C-E-G
    highVoicing: [36, 48, 56, 60, 63, 70],  // Split Ab/Eb/Bb tetragonal multiplet
    tempoMs: 740,
  },
  "nio-superexchange": {
    // Antiparallel rocksalt counterpoint (F# minor / Dorian superexchange bridge)
    lowVoicing: [42, 49, 54, 57, 61, 66],   // F#2 C#3 F#3 A3 C#4 F#4
    highVoicing: [42, 49, 56, 61, 64, 69, 73], // F#m9/11 superexchange resonance
    tempoMs: 700,
  },
  "sio2-vacancy": {
    // Satie Gymnopedie-inspired Dmaj7 <-> Gmaj7 suspended gate-oxide relaxation
    lowVoicing: [43, 50, 59, 62, 66, 71],   // Gmaj7 (G2 D3 B3 D4 F#4 B4)
    highVoicing: [38, 45, 57, 61, 64, 69],  // Dmaj9/F# strained defect trap
    tempoMs: 780,
  },
  "n2-bond": {
    // Beethoven Moonlight-inspired C# minor covalent -> wide entangled dissociation
    lowVoicing: [37, 49, 56, 61, 64, 68],   // Tight C#m covalent triple bond
    highVoicing: [37, 44, 59, 63, 68, 73, 76], // Wide open entangled sextet
    tempoMs: 640,
  },
};

export class QuantumWorldAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.reverbNode = null;
    this.recordDest = null;
    this.enabled = false;
    this.worldId = "carbon-diamond";
    this.xi = 0.5;
    this.stepIdx = 0;
    this.arpTimer = null;

    // Microphone spectrum analyser state
    this.micStream = null;
    this.micAnalyser = null;
    this.micData = null;
  }

  ensureContext() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
      return this.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = new AC();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.52;
    this.masterGain = master;

    // Gentle compressor so polyphonic swells never clip
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.01;
    comp.release.value = 0.22;

    // Procedural warm concert-hall impulse response (2.4s stereo exponential decay)
    const rev = ctx.createConvolver();
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * 2.4);
    const ir = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const t = i / rate;
        const env = Math.pow(1 - i / len, 2.6) * Math.exp(-t * 1.65);
        d[i] = (Math.random() * 2 - 1) * env * 0.42;
      }
    }
    rev.buffer = ir;
    this.reverbNode = rev;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.68;
    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.48;

    master.connect(dryGain);
    master.connect(rev);
    rev.connect(wetGain);
    dryGain.connect(comp);
    wetGain.connect(comp);
    comp.connect(ctx.destination);

    // MediaStream tap for recording clips with live quantum sound
    if (ctx.createMediaStreamDestination) {
      this.recordDest = ctx.createMediaStreamDestination();
      comp.connect(this.recordDest);
    }
    return ctx;
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (this.enabled) {
      this.ensureContext();
      this.startArpeggiator();
    } else {
      this.stopArpeggiator();
    }
    return this.enabled;
  }

  toggle() {
    return this.setEnabled(!this.enabled);
  }

  setWorldState(worldId, xi) {
    const changed = worldId !== this.worldId;
    this.worldId = worldId;
    this.xi = Math.max(0, Math.min(1, Number(xi) || 0));
    if (changed && this.enabled) {
      this.playGenesisChord(worldId);
      this.startArpeggiator();
    }
  }

  // Strike a single warm felt-piano + harmonic glass note
  strikeNote(midi, velocity = 0.24, duration = 2.2, delaySec = 0) {
    const ctx = this.ensureContext();
    if (!ctx || !this.enabled) return;

    const now = ctx.currentTime + delaySec;
    const freq = MIDI_TO_HZ(midi);

    const noteGain = ctx.createGain();
    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(velocity, now + 0.018);
    noteGain.gain.exponentialRampToValueAtTime(velocity * 0.36, now + 0.35);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    // Brighter crystalline overtones as xi increases
    filter.frequency.setValueAtTime(900 + this.xi * 2400 + (midi - 40) * 32, now);
    filter.frequency.exponentialRampToValueAtTime(420 + this.xi * 800, now + duration);
    filter.Q.value = 0.8;

    const osc1 = ctx.createOscillator();
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2.0, now);
    const g2 = ctx.createGain();
    g2.gain.value = 0.22 + 0.16 * this.xi;

    const osc3 = ctx.createOscillator();
    osc3.type = "sine";
    osc3.frequency.setValueAtTime(freq * 3.001, now);
    const g3 = ctx.createGain();
    g3.gain.value = 0.06 * this.xi;

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    osc3.connect(g3);
    g3.connect(filter);

    filter.connect(noteGain);
    noteGain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
    osc3.stop(now + duration + 0.05);
  }

  // Shimmering Genesis swell when an audio prompt materializes a world
  playGenesisChord(worldId) {
    if (!this.enabled) return;
    const spec = WORLD_SCALES[worldId] || WORLD_SCALES["carbon-diamond"];
    const chord = this.xi > 0.5 ? spec.highVoicing : spec.lowVoicing;
    chord.slice(0, 5).forEach((m, idx) => {
      this.strikeNote(m, idx === 0 ? 0.28 : 0.16, 2.9, idx * 0.075);
    });
  }

  startArpeggiator() {
    this.stopArpeggiator();
    if (!this.enabled) return;
    const spec = WORLD_SCALES[this.worldId] || WORLD_SCALES["carbon-diamond"];
    const tick = () => {
      if (!this.enabled) return;
      const curSpec = WORLD_SCALES[this.worldId] || WORLD_SCALES["carbon-diamond"];
      const notes = this.xi > 0.52 ? curSpec.highVoicing : curSpec.lowVoicing;
      const pattern = [0, 2, 3, 4, 5, 3, 2, 1];
      const slot = pattern[this.stepIdx % pattern.length] % notes.length;
      const midi = notes[slot];
      const isBass = this.stepIdx % 8 === 0;
      this.strikeNote(midi, isBass ? 0.24 : 0.14, isBass ? 2.8 : 1.9, 0);
      if (isBass && notes.length > 4) {
        this.strikeNote(notes[4], 0.09, 2.3, 0.04);
      }
      this.stepIdx++;
      this.arpTimer = setTimeout(tick, curSpec.tempoMs);
    };
    this.arpTimer = setTimeout(tick, 180);
  }

  stopArpeggiator() {
    if (this.arpTimer) {
      clearTimeout(this.arpTimer);
      this.arpTimer = null;
    }
  }

  async attachMicrophoneAnalyser() {
    try {
      const ctx = this.ensureContext();
      if (!ctx || !navigator.mediaDevices?.getUserMedia) return false;
      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const src = ctx.createMediaStreamSource(this.micStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.72;
      src.connect(analyser);
      this.micAnalyser = analyser;
      this.micData = new Uint8Array(analyser.frequencyBinCount);
      return true;
    } catch {
      return false;
    }
  }

  detachMicrophoneAnalyser() {
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    this.micAnalyser = null;
    this.micData = null;
  }

  sampleMicBars(count = 24) {
    if (!this.micAnalyser || !this.micData) return null;
    this.micAnalyser.getByteFrequencyData(this.micData);
    const out = new Array(count);
    for (let i = 0; i < count; i++) {
      const bin = Math.min(this.micData.length - 1, Math.floor((i / count) * 18) + 1);
      out[i] = this.micData[bin] / 255.0;
    }
    return out;
  }
}

/**
 * Semantic Multimodal Prompt -> Material World + Target Coordinate Parser
 */
export function parseWorldPrompt(rawText) {
  const q = (rawText || "").toLowerCase().trim();
  if (!q) return null;

  let worldId = null;
  let targetU = null;

  // 1. Detect material world from natural spoken physics intuition
  if (
    /\b(graphene|dirac|honeycomb|brillouin|massless|semimetal|k[- ]?point|2d sheet)\b/.test(q)
  ) {
    worldId = "graphene-dirac";
    if (/\b(dirac|k[- ]?point|cone|apex|massless)\b/.test(q)) targetU = 5.0 / 7.0;
    else if (/\bgamma\b/.test(q)) targetU = 0.02;
  } else if (
    /\b(spin defect|qubit|neutral vacancy|vacancy|gr1|vc0|jahn[- ]?teller|ruby|missing carbon|vacancy in diamond|diamond defect|diamond vacancy)\b/.test(q)
  ) {
    worldId = "diamond-vacancy";
    if (/\b(jahn|d2d|relax|distort)\b/.test(q)) targetU = 0.50;
    else if (/\b(td|degenerate|symmetric)\b/.test(q)) targetU = 0.05;
  } else if (
    /\b(nio|nickel|superexchange|antiferromagnet|mott|hubbard|rock[- ]?salt|transition metal oxide|magnetic moment)\b/.test(q)
  ) {
    worldId = "nio-superexchange";
    targetU = 0.50;
  } else if (
    /\b(sio2|silica|silicon|gate[- ]?oxide|transistor|tcad|sentaurus|oxygen vacancy|dielectric|cmos|semiconductor|quartz|glass)\b/.test(q)
  ) {
    worldId = "sio2-vacancy";
    if (/\b(stretch|strain|rupture|break|trap|failure|spike)\b/.test(q)) targetU = 0.48;
  } else if (
    /\b(nitrogen|n2|dinitrogen|triple[- ]?bond|shatter|cleav|dissociat|entangl)\b/.test(q)
  ) {
    worldId = "n2-bond";
    if (/\b(shatter|break|cleav|stretch|apart|entangl|dissociat)\b/.test(q)) targetU = 0.48;
    else if (/\b(equilibrium|intact)\b/.test(q)) targetU = 0.04;
  } else if (
    /\b(amorphous|metamorphosis|compress|gpa|gigapascal|crystalliz|carbon|diamond)\b/.test(q)
  ) {
    worldId = "carbon-diamond";
    if (/\b(25|diamond|crystalliz|compress|lock)\b/.test(q)) targetU = 0.50;
    else if (/\b(0|amorphous|disorder|glass)\b/.test(q)) targetU = 0.02;
  }

  // Coordinate-only spoken modifiers on the currently active world
  let modifier = null;
  if (!worldId) {
    if (/\b(stretch|compress|max|peak|rupture|break|lock|crystalliz)\b/.test(q)) modifier = { targetU: 0.50 };
    else if (/\b(equilibrium|reset|start|origin|relax)\b/.test(q)) modifier = { targetU: 0.02 };
    else if (/\b(pause|freeze|hold|stop)\b/.test(q)) modifier = { playing: false };
    else if (/\b(play|evolve|breathe|resume|animate)\b/.test(q)) modifier = { playing: true };
  }

  // Extract explicit GPa if spoken ("at 18 gigapascals")
  const gpaMatch = q.match(/(\d+(?:\.\d+)?)\s*(?:gpa|gigapascal)/);
  if (gpaMatch && (worldId === "carbon-diamond" || !worldId)) {
    worldId = worldId || "carbon-diamond";
    const gpa = Math.max(0, Math.min(25, parseFloat(gpaMatch[1])));
    targetU = 0.50 * (gpa / 25.0);
  }

  return { worldId, targetU, modifier, raw: rawText.trim() };
}
