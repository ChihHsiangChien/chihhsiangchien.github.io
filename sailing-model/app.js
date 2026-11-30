import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  DEG2RAD,
  clamp,
  wrap360,
  wrap180,
  evaluateSailingState,
  getRestClew,
  computeClewJibePath,
  spinnakerAdvice,
  spinnakerTrim,
  computeHoistPose,
  computeDousePose,
  SPIN_HATCH,
} from './sailing-physics.js';
import { evaluateLessonGoal } from './sailing-notes.js';
import { ASA_COURSES, ASA_QUIZ_BANKS, COLREGS_SCENARIOS, renderQuizDiagram, renderUnitIllustration } from './asa-curriculum.js';
import { createVessel } from './vessel-builder.js';
import {
  UNITS_PER_NM,
  VOYAGE_ROUTES,
  VOYAGE_ROUTE_LIST,
  CAPTAIN_LABS,
  CAPTAIN_LAB_MAP,
  createVoyageSession,
  stepVoyagePhysics,
  buildVoyageWorld,
  disposeVoyageWorld,
  computeTacticalManeuver,
  PRACTICE_MARK_SPAN,
  buildPracticeSeaMarks,
  wrapRelativeOffset,
} from './voyage-challenge.js';

const $ = (id) => document.getElementById(id);

const defaults = {
  windFrom: 90,
  heading: 0,
  windSpeed: 12,
  main: 26,
  jib: 31,
  twist: 10,
  camber: 12,
  traveller: 0,
  reef: 0,
  speed: 0,
  rudderAngle: 0,
  turnRate: 0,
  auto: true,
  spinnaker: false,
  spinHoist: 0,
  spinFill: 0,
  spinSheet: 55,
  spinRoute: 'inside',
};

const state = { ...defaults };
let derived = evaluateSailingState(state);
let heel = 0;
let tackSide = 1;
let boomAngle = 0;
let jibAngle = 0;
let showTrue = true;
let showApparent = false;
let showForces = false;
let showLabels = false;
let showAirflow = false;
let beginnerMode = false;
let noGoDuration = 0;
let dualStickOpen = false;
let activeLab = null;
let simTimeScale = 1;
let showSeaMarks = true;
let practiceWorldX = 0;
let practiceWorldZ = 0;
const freeTrack = [{ x: 0, z: 0 }];
let freeChartAcc = 0;
let hullView = false;
let activeViewMode = 'orbit';
let followStern = true;
let compassMode = 'boat';
let activeTab = 'wind';
let consoleCollapsed = false;
let maneuver = null;
let pendingManeuver = null;
let spinFromPose = null;
let spinSide = 1;
let spinClew = getRestClew(1, state.spinSheet);
let spinProgress = 0;
let spinStartSide = 1;
let spinStartClew = getRestClew(1, state.spinSheet);
let time = 0;
let cameraTween = null;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const inputNames = ['windFrom', 'heading', 'windSpeed', 'main', 'jib', 'twist', 'camber', 'traveller', 'spinSheet'];
const cardinalDirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

// ============================================================================
// Web Audio Synthesizer (Unlocked on First User Interaction) & Input Safety
// ============================================================================

let forceDeform = true;
let soundEnabled = true;
let ambientEnabled = true;
let audioCtx = null;
let ambientNodes = null;

let audioUnlockedPrimed = false;

function removeAudioUnlockListeners() {
  document.removeEventListener('touchstart', unlockAudio, true);
  document.removeEventListener('touchend', unlockAudio, true);
  document.removeEventListener('pointerdown', unlockAudio, true);
  document.removeEventListener('click', unlockAudio, true);
  window.removeEventListener('keydown', unlockAudio);
}

function unlockAudio() {
  if (!soundEnabled && !ambientEnabled) return;
  try {
    if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
      navigator.audioSession.type = 'playback';
    }
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (!audioCtx) return;

    // Prime iOS/iPadOS WebKit with a 1-sample silent buffer inside the user gesture
    if (!audioUnlockedPrimed) {
      audioUnlockedPrimed = true;
      try {
        const silentBuf = audioCtx.createBuffer(1, 1, 22050);
        const src = audioCtx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(audioCtx.destination);
        src.start(0);
      } catch {
        // Ignore silent buffer priming errors
      }
    }

    const onRunning = () => {
      if (ambientEnabled) {
        ensureAmbientEngine();
        updateAmbientAudio();
      }
      if (audioCtx && audioCtx.state === 'running') {
        removeAudioUnlockListeners();
      }
    };

    if (audioCtx.state === 'suspended') {
      audioCtx.resume().then(onRunning).catch(() => {});
    } else if (audioCtx.state === 'running') {
      onRunning();
    }
  } catch {
    // Audio unavailable
  }
}

function createPinkNoiseBuffer(ctx, durationSec = 2.5) {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
    b6 = white * 0.115926;
    data[i] = clamp(pink, -0.95, 0.95);
  }
  // Crossfade last 5% into start for seamless looping
  const fadeLen = Math.min(Math.floor(length * 0.05), 2048);
  for (let i = 0; i < fadeLen; i++) {
    const t = i / fadeLen;
    data[i] = data[i] * t + data[length - fadeLen + i] * (1 - t);
  }
  return buffer;
}

function ensureAmbientEngine() {
  if (ambientNodes || !audioCtx) return ambientNodes;
  try {
    const noiseBuffer = createPinkNoiseBuffer(audioCtx, 2.5);
    const masterGain = audioCtx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(audioCtx.destination);

    // 1. Wind layer (bandpass/lowpass modulated by AWS)
    const windSrc = audioCtx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;
    const windFilter = audioCtx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 0.7;
    const windGain = audioCtx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterGain);
    windSrc.start();

    // 2. Water / wake layer (modulated by SOG)
    const waterSrc = audioCtx.createBufferSource();
    waterSrc.buffer = noiseBuffer;
    waterSrc.loop = true;
    const waterFilter = audioCtx.createBiquadFilter();
    waterFilter.type = 'lowpass';
    waterFilter.frequency.value = 420;
    waterFilter.Q.value = 0.9;
    const waterGain = audioCtx.createGain();
    waterGain.gain.value = 0;
    waterSrc.connect(waterFilter);
    waterFilter.connect(waterGain);
    waterGain.connect(masterGain);
    waterSrc.start();

    // 3. Sail luffing layer (subtle LFO-modulated flutter when noGo / low quality)
    const luffSrc = audioCtx.createBufferSource();
    luffSrc.buffer = noiseBuffer;
    luffSrc.loop = true;
    const luffFilter = audioCtx.createBiquadFilter();
    luffFilter.type = 'bandpass';
    luffFilter.frequency.value = 180;
    luffFilter.Q.value = 1.4;
    const luffFlutterGain = audioCtx.createGain();
    luffFlutterGain.gain.value = 0.5;
    const luffLfo = audioCtx.createOscillator();
    luffLfo.type = 'sine';
    luffLfo.frequency.value = 6.5;
    const luffLfoDepth = audioCtx.createGain();
    luffLfoDepth.gain.value = 0.45;
    luffLfo.connect(luffLfoDepth);
    luffLfoDepth.connect(luffFlutterGain.gain);
    const luffGain = audioCtx.createGain();
    luffGain.gain.value = 0;
    luffSrc.connect(luffFilter);
    luffFilter.connect(luffFlutterGain);
    luffFlutterGain.connect(luffGain);
    luffGain.connect(masterGain);
    luffSrc.start();
    luffLfo.start();

    ambientNodes = {
      masterGain,
      windFilter,
      windGain,
      waterFilter,
      waterGain,
      luffGain,
    };
  } catch {
    ambientNodes = null;
  }
  return ambientNodes;
}

function updateAmbientAudio() {
  if (!audioCtx || !ambientNodes) return;
  const now = audioCtx.currentTime;
  const tc = 0.14;
  if (!ambientEnabled) {
    ambientNodes.masterGain.gain.setTargetAtTime(0, now, 0.08);
    return;
  }
  const aws = derived?.awa?.speed ?? 0;
  const sog = state.speed ?? 0;
  const awsNorm = clamp(aws / 25, 0, 1);
  const sogNorm = clamp(sog / 8.5, 0, 1);
  const isLuffing = (derived?.noGo || (derived?.quality ?? 1) < 0.35) && aws > 2;

  ambientNodes.masterGain.gain.setTargetAtTime(0.2, now, 0.12);
  ambientNodes.windFilter.frequency.setTargetAtTime(220 + awsNorm * 820, now, tc);
  ambientNodes.windGain.gain.setTargetAtTime(0.08 + awsNorm * 0.48, now, tc);
  ambientNodes.waterFilter.frequency.setTargetAtTime(260 + sogNorm * 680, now, tc);
  ambientNodes.waterGain.gain.setTargetAtTime(sogNorm * 0.42, now, tc);
  ambientNodes.luffGain.gain.setTargetAtTime(isLuffing ? 0.12 + awsNorm * 0.22 : 0, now, 0.1);
}

function playTone(freq, duration = 0.06, type = 'sine', gainPeak = 0.04) {
  if (!soundEnabled || !audioCtx || audioCtx.state !== 'running') return;
  try {
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore audio errors
  }
}

const soundFX = {
  click: () => playTone(560, 0.045, 'triangle', 0.03),
  success: () => {
    playTone(587.3, 0.08, 'sine', 0.045);
    setTimeout(() => playTone(880, 0.13, 'sine', 0.045), 65);
  },
  error: () => playTone(220, 0.14, 'sawtooth', 0.03),
};

document.addEventListener('touchstart', unlockAudio, { capture: true, passive: true });
document.addEventListener('touchend', unlockAudio, { capture: true, passive: true });
document.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
document.addEventListener('click', unlockAudio, { capture: true, passive: true });
window.addEventListener('keydown', unlockAudio, { passive: true });

// Prevent accidental double-tap / double-click browser zoom on cockpit controls
document.addEventListener(
  'dblclick',
  (e) => {
    if (!e.target.closest('input, textarea, select')) {
      e.preventDefault();
    }
  },
  { passive: false }
);

if ($('toggleSound')) {
  $('toggleSound').classList.toggle('active', soundEnabled);
  $('toggleSound').setAttribute('aria-pressed', String(soundEnabled));
  $('toggleSound').addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    if (soundEnabled) unlockAudio();
    $('toggleSound').classList.toggle('active', soundEnabled);
    $('toggleSound').setAttribute('aria-pressed', String(soundEnabled));
    $('toggleSound').textContent = '音效';
    if (soundEnabled) soundFX.click();
  });
}

if ($('toggleAmbient')) {
  $('toggleAmbient').classList.toggle('active', ambientEnabled);
  $('toggleAmbient').setAttribute('aria-pressed', String(ambientEnabled));
  $('toggleAmbient').addEventListener('click', () => {
    ambientEnabled = !ambientEnabled;
    if (ambientEnabled) {
      unlockAudio();
      ensureAmbientEngine();
    }
    $('toggleAmbient').classList.toggle('active', ambientEnabled);
    $('toggleAmbient').setAttribute('aria-pressed', String(ambientEnabled));
    $('toggleAmbient').textContent = '環境音';
    updateAmbientAudio();
    if (soundEnabled) soundFX.click();
  });
}

// ============================================================================
// Tabbed Console, Collapse & Slide-Over Lessons Drawer
// ============================================================================

function setActiveTab(tab) {
  activeTab = tab;
  document.querySelectorAll('.console-tabs .tab-btn').forEach((btn) => {
    const match = btn.dataset.tab === tab;
    btn.classList.toggle('active', match);
    btn.setAttribute('aria-selected', String(match));
  });
  document.querySelectorAll('.tab-pane').forEach((pane) => {
    const match = pane.id === `pane-${tab}`;
    pane.classList.toggle('active', match);
    pane.hidden = !match;
  });
}

document.querySelectorAll('.console-tabs .tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    soundFX.click();
    setActiveTab(btn.dataset.tab);
  });
});

let leftPodCollapsed = false;
let helmCollapsed = false;
let topBarCollapsed = false;

function setConsoleCollapsed(collapsed) {
  consoleCollapsed = collapsed;
  $('rightConsole').classList.toggle('collapsed', collapsed);
  if ($('toggleRightPod')) $('toggleRightPod').setAttribute('aria-expanded', String(!collapsed));
}

function setLeftPodCollapsed(collapsed) {
  leftPodCollapsed = collapsed;
  $('leftPod').classList.toggle('collapsed', collapsed);
  if ($('toggleLeftPod')) $('toggleLeftPod').setAttribute('aria-expanded', String(!collapsed));
}

function setHelmCollapsed(collapsed) {
  helmCollapsed = collapsed;
  $('helmDock').classList.toggle('collapsed', collapsed);
  const label = collapsed ? '▴ 展開' : '− 收合';
  [$('toggleHelm'), $('toggleVoyageHelm')].forEach((b) => {
    if (!b) return;
    b.setAttribute('aria-expanded', String(!collapsed));
    b.textContent = label;
  });
}

function setTopBarCollapsed(collapsed) {
  topBarCollapsed = collapsed;
  $('topBar').classList.toggle('collapsed', collapsed);
  $('topBarMini').hidden = !collapsed;
  document.body.classList.toggle('topbar-collapsed', collapsed);
  if ($('toggleTopBar')) $('toggleTopBar').setAttribute('aria-expanded', String(!collapsed));
}

$('toggleRightPod')?.addEventListener('click', () => {
  soundFX.click();
  setConsoleCollapsed(true);
});

$('expandRightPod').addEventListener('click', () => {
  soundFX.click();
  setConsoleCollapsed(false);
});

$('toggleLeftPod').addEventListener('click', () => {
  soundFX.click();
  setLeftPodCollapsed(true);
});

$('expandLeftPod').addEventListener('click', () => {
  soundFX.click();
  setLeftPodCollapsed(false);
});

[$('toggleHelm'), $('toggleVoyageHelm')].forEach((btn) => {
  if (!btn) return;
  btn.addEventListener('click', () => {
    soundFX.click();
    setHelmCollapsed(!helmCollapsed);
  });
});

$('toggleTopBar').addEventListener('click', () => {
  soundFX.click();
  setTopBarCollapsed(true);
});

$('expandTopBar')?.addEventListener('click', () => {
  soundFX.click();
  setTopBarCollapsed(false);
});

// Operable mini controls when right console is collapsed
$('miniAutoBtn').addEventListener('click', () => {
  if (activeLab?.sailLocked) {
    showVoyageAlert('目前為實驗 B（定角 45° 控舵），帆角已鎖定！', 'info', 2600);
    return;
  }
  soundFX.click();
  state.auto = !state.auto;
  maneuver = null;
  syncInputs();
  updateReadouts();
});

$('miniWindDown').addEventListener('click', () => {
  soundFX.click();
  state.windSpeed = clamp(state.windSpeed - 2, 0, 30);
  syncInputs();
  updateReadouts();
});

$('miniWindUp').addEventListener('click', () => {
  soundFX.click();
  state.windSpeed = clamp(state.windSpeed + 2, 0, 30);
  syncInputs();
  updateReadouts();
});

function nudgeMiniSail(key, delta) {
  if (activeLab?.sailLocked) {
    showVoyageAlert('目前為實驗 B（定角 45° 控舵），帆角已鎖定！', 'info', 2600);
    return;
  }
  soundFX.click();
  state.auto = false;
  maneuver = null;
  state[key] = clamp(Math.round(state[key] + delta), 5, 90);
  syncInputs();
  updateReadouts();
}

$('miniMainDown').addEventListener('click', () => nudgeMiniSail('main', -5));
$('miniMainUp').addEventListener('click', () => nudgeMiniSail('main', 5));
$('miniJibDown').addEventListener('click', () => nudgeMiniSail('jib', -5));
$('miniJibUp').addEventListener('click', () => nudgeMiniSail('jib', 5));

$('miniReefBtn').addEventListener('click', () => {
  soundFX.click();
  state.reef = (state.reef + 1) % 3;
  syncInputs();
  updateReadouts();
});

// Auto-collapse side panels on iPad Portrait / narrow tablets for spacious 3D view
if (window.innerWidth >= 701 && window.innerWidth <= 1024) {
  setConsoleCollapsed(true);
  setLeftPodCollapsed(true);
}

let colregsAnimId = null;
function stopColregsAnim() {
  if (colregsAnimId !== null) {
    cancelAnimationFrame(colregsAnimId);
    colregsAnimId = null;
  }
}

function setDrawerTab(tab) {
  stopColregsAnim();
  document.querySelectorAll('.drawer-tabs .dtab-btn').forEach((btn) => {
    const match = btn.dataset.dtab === tab;
    btn.classList.toggle('active', match);
    btn.setAttribute('aria-selected', String(match));
  });
  document.querySelectorAll('.drawer-body .dpane').forEach((pane) => {
    const match = pane.id === `drawer-pane-${tab}`;
    pane.classList.toggle('active', match);
    pane.hidden = !match;
  });
}

document.querySelectorAll('.drawer-tabs .dtab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    soundFX.click();
    setDrawerTab(btn.dataset.dtab);
  });
});

function openDrawer(initialTab = 'asa101') {
  resetTransientInput();
  setDrawerTab(initialTab);
  $('drawerBackdrop').hidden = false;
  $('lessonsDrawer').classList.add('open');
  $('lessonsDrawer').setAttribute('aria-hidden', 'false');
  $('openAcademy')?.classList.add('active');
  $('openAcademy')?.setAttribute('aria-expanded', 'true');
}

function closeDrawer() {
  stopColregsAnim();
  $('drawerBackdrop').hidden = true;
  $('lessonsDrawer').classList.remove('open');
  $('lessonsDrawer').setAttribute('aria-hidden', 'true');
  $('openAcademy')?.classList.remove('active');
  $('openAcademy')?.setAttribute('aria-expanded', 'false');
}

$('openAcademy').addEventListener('click', () => {
  soundFX.click();
  openDrawer('asa101');
});
$('closeLessons').addEventListener('click', closeDrawer);
$('drawerBackdrop').addEventListener('click', closeDrawer);
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && $('lessonsDrawer').classList.contains('open')) {
    closeDrawer();
  }
});

// ============================================================================
// UI State Helpers & Event Bindings
// ============================================================================

function setAuto(value) {
  state.auto = value;
  $('autoTrim').classList.toggle('active', value);
  $('manualTrim').classList.toggle('active', !value);
  $('autoTrim').setAttribute('aria-pressed', String(value));
  $('manualTrim').setAttribute('aria-pressed', String(!value));
}

function cancelManeuver() {
  pendingManeuver = null;
  if (maneuver) {
    maneuver = null;
    $('maneuverNote').textContent = '已中止換舷示範，回到自由操控。';
  }
}

function setParameter(key, value) {
  if (activeLab?.sailLocked && (key === 'main' || key === 'jib')) {
    showVoyageAlert('目前為實驗 B（定角 45° 控舵），帆角已鎖定，請專心練習轉舵！', 'info', 2600);
    return;
  }
  cancelManeuver();
  state[key] = value;
  forceDeform = true;
  if (['main', 'jib', 'traveller'].includes(key)) {
    setAuto(false);
  }
  derived = evaluateSailingState(state);
  if (Math.abs(derived.twa) > 0.8 && Math.abs(derived.twa) < 179.2) {
    tackSide = Math.sign(derived.twa);
  }
  updateReadouts();
}

function syncInputs() {
  for (const key of inputNames) {
    const el = $(key);
    if (!el) continue;
    el.value = state[key];
    const min = Number(el.min);
    const max = Number(el.max);
    el.style.setProperty('--fill', `${((state[key] - min) / (max - min)) * 100}%`);
  }
  $('windFromOut').textContent = `${String(Math.round(state.windFrom)).padStart(3, '0')}° ${cardinalDirs[Math.round(state.windFrom / 45) % 8]}`;
  $('headingOut').textContent = `${String(Math.round(state.heading)).padStart(3, '0')}°`;
  $('windSpeedOut').textContent = `${Math.round(state.windSpeed)} kn`;
  $('mainOut').textContent = `${Math.round(state.main)}°`;
  $('jibOut').textContent = `${Math.round(state.jib)}°`;
  $('twistOut').textContent = `${state.twist}°`;
  $('camberOut').textContent = `${state.camber}%`;
  $('travellerOut').textContent = `${state.traveller > 0 ? '+' : ''}${state.traveller}°`;
  $('spinSheetOut').textContent = `${state.spinSheet}%`;
  document.querySelectorAll('#reefButtons button').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.reef) === state.reef);
  });
}

[
  ['windFrom', Number],
  ['heading', Number],
  ['windSpeed', Number],
  ['main', Number],
  ['jib', Number],
  ['twist', Number],
  ['camber', Number],
  ['traveller', Number],
  ['spinSheet', Number],
].forEach(([id, cast]) => {
  $(id).addEventListener('input', (e) => {
    setParameter(id, cast(e.target.value));
    syncInputs();
  });
});

document.querySelectorAll('.presets button').forEach((btn) => {
  btn.addEventListener('click', () => {
    soundFX.click();
    cancelManeuver();
    forceDeform = true;
    const angle = Number(btn.dataset.angle);
    const sign = Math.abs(derived.twa) < 1 ? tackSide : Math.sign(derived.twa) || 1;
    state.windFrom = wrap360(state.heading + sign * angle);
    derived = evaluateSailingState(state);
    if (Math.abs(derived.twa) > 0.8 && Math.abs(derived.twa) < 179.2) {
      tackSide = Math.sign(derived.twa);
    }
    syncInputs();
    updateReadouts();
  });
});

$('autoTrim').onclick = () => {
  if (activeLab?.sailLocked) {
    showVoyageAlert('目前為實驗 B（定角 45° 控舵），帆角已鎖定！', 'info', 2600);
    return;
  }
  soundFX.click();
  forceDeform = true;
  setAuto(true);
  updateReadouts();
};
$('manualTrim').onclick = () => {
  if (activeLab?.sailLocked) {
    showVoyageAlert('目前為實驗 B（定角 45° 控舵），帆角已鎖定！', 'info', 2600);
    return;
  }
  soundFX.click();
  setAuto(false);
  updateReadouts();
};
$('alignTrim').onclick = () => {
  if (activeLab?.sailLocked) {
    showVoyageAlert('目前為實驗 B（定角 45° 控舵），帆角已鎖定！', 'info', 2600);
    return;
  }
  soundFX.click();
  forceDeform = true;
  state.main = Math.round(clamp(derived.ideal.main - state.traveller, 0, 85));
  state.jib = Math.round(clamp(derived.ideal.jib, 5, 80));
  derived = evaluateSailingState(state);
  syncInputs();
  updateReadouts();
};

document.querySelectorAll('#reefButtons button').forEach((btn) => {
  btn.addEventListener('click', () => {
    setParameter('reef', Number(btn.dataset.reef));
    syncInputs();
  });
});

$('reset').onclick = () => {
  soundFX.click();
  cancelManeuver();
  Object.assign(state, defaults);
  heel = 0;
  tackSide = 1;
  spinSide = 1;
  spinClew = getRestClew(1, state.spinSheet);
  spinProgress = 0;
  spinFromPose = null;
  showLabels = false;
  practiceWorldX = 0;
  practiceWorldZ = 0;
  freeTrack.length = 0;
  freeTrack.push({ x: 0, z: 0 });
  forceDeform = true;
  $('toggleLabels').classList.remove('active');
  $('toggleLabels').setAttribute('aria-pressed', 'false');
  setDualStickOpen(false);
  closeLessonMission();
  setAuto(true);
  derived = evaluateSailingState(state);
  syncInputs();
  setView('orbit');
  $('maneuverNote').textContent = '先選擇迎風或側順風航向，再練習相應的換舷。';
  updateReadouts();
  if (typeof renderFreeChart === 'function') renderFreeChart();
};

// About Dialog (guarded against rapid double-click while already open)
$('aboutModel').onclick = () => {
  soundFX.click();
  resetTransientInput();
  const dlg = $('aboutDialog');
  if (!dlg.open) {
    dlg.showModal();
    $('aboutModel').classList.add('active');
    $('aboutModel').setAttribute('aria-expanded', 'true');
  }
};
$('aboutDialog').addEventListener('close', () => {
  $('aboutModel')?.classList.remove('active');
  $('aboutModel')?.setAttribute('aria-expanded', 'false');
});
document.querySelector('#aboutDialog .dialog-close').onclick = () => $('aboutDialog').close();
$('aboutDialog').addEventListener('click', (e) => {
  if (e.target === $('aboutDialog')) $('aboutDialog').close();
});

// Build Radar Ticks
const dialTicks = $('dialTicks');
for (let deg = 0; deg < 360; deg += 15) {
  const radA = deg * DEG2RAD;
  const inner = deg % 45 === 0 ? 70 : 74;
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.setAttribute('x1', (100 + Math.sin(radA) * inner).toFixed(1));
  line.setAttribute('y1', (100 - Math.cos(radA) * inner).toFixed(1));
  line.setAttribute('x2', (100 + Math.sin(radA) * 80).toFixed(1));
  line.setAttribute('y2', (100 - Math.cos(radA) * 80).toFixed(1));
  line.setAttribute('stroke', deg % 45 === 0 ? 'rgba(56,214,245,0.65)' : 'rgba(143,176,194,0.35)');
  line.setAttribute('stroke-width', deg % 45 === 0 ? '1.6' : '1');
  dialTicks.appendChild(line);
}

// Radar Dragging & Keyboard Interaction (pointerId isolated + transient reset)
let dialDragging = false;
let activeDialPointerId = null;
let helmSteerDir = 0;
let activeHelmPointerId = null;

let rcRudderInput = 0;

function resetTransientInput() {
  dialDragging = false;
  activeDialPointerId = null;
  helmSteerDir = 0;
  activeHelmPointerId = null;
  rcRudderInput = 0;
  if ($('rcRightKnob')) $('rcRightKnob').style.transform = 'translate(-50%, -50%)';
  document.querySelectorAll('.steer-btn').forEach((btn) => btn.classList.remove('active'));
}

window.addEventListener('blur', resetTransientInput);

function moveDial(e) {
  const rect = $('compass').getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 200 - 100;
  const y = ((e.clientY - rect.top) / rect.height) * 200 - 100;
  const deg = wrap360(Math.atan2(x, -y) / DEG2RAD);
  if (compassMode === 'boat') {
    setParameter('windFrom', Math.round(wrap360(state.heading + deg)));
  } else {
    setParameter('heading', Math.round(wrap360(state.windFrom - deg)));
  }
  syncInputs();
}

$('compass').addEventListener('pointerdown', (e) => {
  if (activeDialPointerId !== null) return;
  dialDragging = true;
  activeDialPointerId = e.pointerId;
  e.currentTarget.setPointerCapture(e.pointerId);
  moveDial(e);
});
$('compass').addEventListener('pointermove', (e) => {
  if (dialDragging && e.pointerId === activeDialPointerId) moveDial(e);
});
$('compass').addEventListener('pointerup', (e) => {
  if (e.pointerId === activeDialPointerId) resetTransientInput();
});
$('compass').addEventListener('pointercancel', (e) => {
  if (e.pointerId === activeDialPointerId) resetTransientInput();
});
$('compass').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
    e.preventDefault();
    setParameter('windFrom', wrap360(state.windFrom - 5));
    syncInputs();
  } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
    e.preventDefault();
    setParameter('windFrom', wrap360(state.windFrom + 5));
    syncInputs();
  }
});

$('compassBoatFixed').onclick = () => {
  compassMode = 'boat';
  $('compassBoatFixed').classList.add('active');
  $('compassWindFixed').classList.remove('active');
  $('compassBoatFixed').setAttribute('aria-pressed', 'true');
  $('compassWindFixed').setAttribute('aria-pressed', 'false');
  $('compassHint').textContent = '拖曳雷達圓盤調整相對來風';
  updateReadouts();
};
$('compassWindFixed').onclick = () => {
  compassMode = 'wind';
  $('compassWindFixed').classList.add('active');
  $('compassBoatFixed').classList.remove('active');
  $('compassWindFixed').setAttribute('aria-pressed', 'true');
  $('compassBoatFixed').setAttribute('aria-pressed', 'false');
  $('compassHint').textContent = '拖曳船首方向觀察受風面切換';
  updateReadouts();
};

// Vector Toggles
$('windVector').onclick = () => {
  showTrue = !showTrue;
  $('windVector').classList.toggle('active', showTrue);
  $('windVector').setAttribute('aria-pressed', String(showTrue));
};
$('apparentVector').onclick = () => {
  showApparent = !showApparent;
  $('apparentVector').classList.toggle('active', showApparent);
  $('apparentVector').setAttribute('aria-pressed', String(showApparent));
};
$('forceVector').onclick = () => {
  showForces = !showForces;
  $('forceVector').classList.toggle('active', showForces);
  $('forceVector').setAttribute('aria-pressed', String(showForces));
};
if ($('airflowToggleBtn')) {
  $('airflowToggleBtn').onclick = () => {
    soundFX.click();
    showAirflow = !showAirflow;
    $('airflowToggleBtn').classList.toggle('active', showAirflow);
    $('airflowToggleBtn').setAttribute('aria-pressed', String(showAirflow));
    vessel.setAirflowVisible(showAirflow);
  };
}

// Spinnaker Controls
function getSpinPose() {
  return state.spinnaker
    ? computeHoistPose(state.spinHoist, spinSide, spinClew, spinFromPose || undefined)
    : computeDousePose(1 - state.spinHoist, spinSide, spinClew, spinFromPose || undefined);
}

function setSpinnaker(deployed) {
  cancelManeuver();
  if (deployed === state.spinnaker) return;
  spinFromPose = getSpinPose();
  state.spinnaker = deployed;
  if (deployed && state.spinHoist <= 0) state.spinHoist = 0.001;
  $('maneuverNote').textContent = deployed
    ? '由中艙艙口出帆：先拉 Tack 到桿端，再升 Head，最後放 Clew。'
    : '收回中艙艙口：先收 Clew，再收 Tack，最後降 Head；完成後恢復前帆。';
  updateReadouts();
}

$('toggleSpinnaker').onclick = () => setSpinnaker(!state.spinnaker);
$('spinInside').onclick = () => {
  state.spinRoute = 'inside';
  updateReadouts();
};
$('spinOutside').onclick = () => {
  state.spinRoute = 'outside';
  updateReadouts();
};
$('spinView').onclick = () => {
  setActiveTab('spin');
  setView('top');
};
$('spinDemo').onclick = () => {
  if (maneuver || pendingManeuver) return;
  setActiveTab('spin');
  const absTwa = Math.abs(derived.twa);
  if (absTwa < 110 || absTwa > 165) {
    const sign = Math.sign(derived.twa) || 1;
    state.heading = wrap360(state.windFrom - sign * 135);
    tackSide = sign;
    spinSide = sign;
    derived = evaluateSailingState(state);
    syncInputs();
  }
  if (!state.spinnaker || state.spinHoist < 1) {
    setSpinnaker(true);
    pendingManeuver = 'gybe';
  } else {
    startManeuver('gybe');
  }
};

// ============================================================================
// Maneuvers: Tack & Jibe
// ============================================================================

function startManeuver(kind) {
  if (maneuver) return;
  if (kind === 'tack' && (state.spinnaker || state.spinHoist > 0.01)) {
    setSpinnaker(false);
    pendingManeuver = 'tack';
    $('maneuverNote').textContent = '先收球帆、恢復前帆，再開始迎風換舷。';
    return;
  }
  if (kind === 'gybe' && state.spinnaker && state.spinHoist < 1) {
    pendingManeuver = 'gybe';
    return;
  }
  if (state.windSpeed < 3) {
    $('maneuverNote').textContent = '先增加風速（至少 3 kn），建立船速後再練習換舷。';
    return;
  }

  const absTwa = Math.abs(derived.twa);
  const fromSide = absTwa > 1 ? Math.sign(derived.twa) : (tackSide || 1);
  const targetAbs = clamp(absTwa, kind === 'tack' ? 42 : 120, kind === 'tack' ? 52 : 150);
  const delta =
    kind === 'tack'
      ? fromSide * (absTwa + targetAbs)
      : -fromSide * ((180 - absTwa) + (180 - targetAbs));
  spinStartSide = fromSide;
  spinStartClew = getRestClew(fromSide, state.spinSheet);
  lastManeuverKind = kind;
  followStern = false;
  cameraTween = null;

  maneuver = {
    kind,
    t: 0,
    from: state.heading,
    delta,
    fromSide,
    duration: kind === 'tack' ? 10 : state.spinnaker ? 14 : 13,
    spin: kind === 'gybe' && state.spinnaker,
    route: state.spinRoute,
  };

  $('maneuverNote').textContent =
    kind === 'tack'
      ? '1 / 確認索具與船員就緒，保持速度，準備迎風換舷。'
      : '1 / 確認人員避開帆桁掃掠路徑，先收近主帆，準備受控過帆。';
}

$('tack').onclick = () => startManeuver('tack');
$('gybe').onclick = () => startManeuver('gybe');

function startVoyageManeuver(kind) {
  if (!voyageSession || !voyageSession.active) return;
  if (maneuver || pendingManeuver) return;
  if (state.windSpeed < 3) {
    showVoyageAlert('風速過低（< 3 kn），難以靠帆力完成換舷。', 'info', 3000);
    return;
  }
  const res = computeTacticalManeuver(kind, state.windFrom, state.heading, tackSide);
  if (!res.ok) {
    soundFX.error();
    showVoyageAlert(res.reason, 'info', 3600);
    $('maneuverNote').textContent = res.reason;
    return;
  }
  soundFX.click();
  lastManeuverKind = kind === 'headup' ? null : kind;
  followStern = false;
  cameraTween = null;
  maneuver = {
    ...res,
    t: 0,
    tactical: true,
    spin: false,
    route: state.spinRoute,
  };
  $('maneuverNote').textContent =
    kind === 'tack'
      ? '實戰 Tack：平滑轉過正頂風…（按 ← / → 左右鍵或左右舵可隨時接管）'
      : kind === 'gybe'
        ? '實戰 Jibe：先收近主帆再轉過正順風…（按 ← / → 左右鍵可隨時接管）'
        : '搶風轉向：平滑靠攏 46° 最佳迎風角…';
}

function stepManeuver(dt) {
  if (!maneuver) return;
  const m = maneuver;
  m.t += dt;
  const p = clamp(m.t / m.duration, 0, 1);
  let turnFrac = 0;
  if (m.tactical) {
    turnFrac = m.kind === 'gybe' ? clamp((p - 0.18) / 0.66, 0, 1) : clamp((p - 0.04) / 0.92, 0, 1);
  } else if (m.kind === 'tack') {
    turnFrac = clamp((p - 0.15) / 0.7, 0, 1);
  } else {
    turnFrac = clamp((p - 0.32) / 0.48, 0, 1);
  }
  const s = turnFrac * turnFrac * (3 - 2 * turnFrac);
  state.heading = wrap360(m.from + m.delta * s);
  derived = evaluateSailingState(state);
  if (Math.abs(derived.twa) > 1.5 && Math.abs(derived.twa) < 178.5) {
    tackSide = Math.sign(derived.twa);
  }

  if (!m.tactical) {
    if (m.kind === 'tack') {
      $('maneuverTitle').textContent = 'TACK · 迎風換舷';
      $('maneuverPhase').textContent =
        m.t < 2 ? '1. 保持船速' : m.t < 5 ? '2. 船首進入航海禁區' : m.t < 8 ? '3. 前帆換側收緊' : '4. 新舷建立船速';
      $('maneuverNote').textContent =
        m.t < 2
          ? '1 / 保持速度，確認換舷就緒。'
          : m.t < 5
          ? '2 / 逐漸迎風，船首進入航海禁區；前帆卸載，準備鬆開舊繚繩。'
          : m.t < 8
          ? '3 / 船首過風，前帆換側；收緊新背風側繚繩。'
          : '4 / 新航向稍落風建立速度，再微調帆角。';
    } else if (!m.spin) {
      $('maneuverTitle').textContent = 'JIBE · 順風換舷';
      $('maneuverPhase').textContent =
        m.t < 4 ? '1. 先收主帆' : m.t < 6.5 ? '2. 船尾接近正順風' : m.t < 9 ? '3. 帆桁受控換側' : '4. 逐步放帆加速';
      $('maneuverNote').textContent =
        m.t < 4
          ? '1 / 先收近主帆接近中心線，避免帆桁高速甩動。'
          : m.t < 6.5
          ? '2 / 緩慢落風，讓船尾接近正對來風。'
          : m.t < 9
          ? '3 / 船尾過風，帆桁受控換側；確認索具順暢。'
          : '4 / 逐漸放出主帆，重新調整前帆與航向。';
    } else {
      const routeName = m.route === 'inside' ? '內繞' : '外繞';
      $('maneuverTitle').textContent = `SPINNAKER JIBE · ${routeName}`;
      $('maneuverPhase').textContent =
        m.t < 3 ? '1. 收近主帆與準備繚繩' : m.t < 6.5 ? '2. 鬆舊繚繩讓後下角前移' : m.t < 10 ? '3. 過風並收新繚繩' : '4. 重新充帆與放主帆';
      $('maneuverNote').textContent =
        m.t < 3
          ? `1 / ${routeName}：確認新繚繩已依路徑配置，收近主帆。`
          : m.t < 6.5
          ? m.route === 'inside'
            ? '2 / 鬆舊繚繩，後下角從前支索與球帆前緣之間穿過。'
            : '2 / 放足舊繚繩，讓後下角先飄到球帆前緣前方。'
          : m.t < 10
          ? '3 / 船尾過風，逐步收新繚繩；後下角沿金色路徑到新舷。'
          : '4 / 球帆重新充滿，放出主帆，再微調球帆繚繩。';
      spinProgress = clamp((m.t - 3) / 7, 0, 1);
      spinClew = computeClewJibePath(spinProgress, m.route, spinStartSide, spinStartClew);
      if (spinProgress >= 0.5) {
        spinSide = -spinStartSide;
      }
    }

    $('maneuverProgress').style.width = `${p * 100}%`;
    $('maneuverAngles').textContent = `主帆 ${Math.round(boomAngle / DEG2RAD)}° · 前帆 ${Math.round(jibAngle / DEG2RAD)}°`;
  }

  syncInputs();
  if (m.t >= m.duration) {
    const wasTactical = !!m.tactical;
    maneuver = null;
    spinProgress = 0;
    spinClew = getRestClew(spinSide, state.spinSheet);
    $('maneuverNote').textContent = wasTactical
      ? '實戰換舷完成！可按 ← / → 左右鍵微調對準下一座浮標。'
      : '換舷示範完成！現在可切換手動或觀察新舷受風狀態。';
  }
}

// ============================================================================
// Shared Preset Loader, Lessons, ASA 101/103 Courses & Quiz Engine
// ============================================================================

function applyPreset(preset) {
  soundFX.click();
  cancelManeuver();
  forceDeform = true;
  Object.assign(state, defaults, preset);
  if (preset.spinnaker) {
    state.spinHoist = 1;
    state.spinFill = 1;
  } else {
    state.spinHoist = 0;
    state.spinFill = 0;
  }

  setAuto(preset.auto !== false);
  showApparent = !!preset.showApparent;
  showForces = !!preset.showForces;
  showLabels = !!preset.showLabels;
  $('apparentVector').classList.toggle('active', showApparent);
  $('apparentVector').setAttribute('aria-pressed', String(showApparent));
  $('forceVector').classList.toggle('active', showForces);
  $('forceVector').setAttribute('aria-pressed', String(showForces));
  $('toggleLabels').classList.toggle('active', showLabels);
  $('toggleLabels').setAttribute('aria-pressed', String(showLabels));

  if (preset.spinnaker) setActiveTab('spin');
  else if (preset.reef !== undefined || preset.twist || preset.camber) setActiveTab('adv');
  else if (preset.auto === false) setActiveTab('trim');
  else setActiveTab('wind');

  if (consoleCollapsed) setConsoleCollapsed(false);

  derived = evaluateSailingState(state);
  tackSide = Math.abs(derived.twa) > 1 ? Math.sign(derived.twa) : 1;
  spinSide = tackSide;
  spinClew = getRestClew(spinSide, state.spinSheet);
  syncInputs();
  updateReadouts();
  const nextView = preset.view || 'orbit';
  const sameView = nextView === activeViewMode && (nextView === 'orbit' || nextView === 'top') && followStern;
  setView(nextView, sameView);
  closeDrawer();
}

let activeMissionUnit = null;
let lastManeuverKind = null;
let missionAutoAwarded = false;

function refreshCourseUI(courseKey) {
  const containerId = courseKey === 'asa101' ? 'asa101List' : 'asa103List';
  if (typeof renderCoursePanel === 'function') {
    renderCoursePanel(courseKey, containerId);
  }
}

function updateLessonMission() {
  if (!activeMissionUnit) return;
  const { courseKey, unit } = activeMissionUnit;
  const ctx = {
    showApparent,
    showForces,
    showLabels,
    hullView,
    lastManeuverKind,
    voyageActive: !!(typeof voyageSession !== 'undefined' && voyageSession && voyageSession.active),
  };
  const evalRes = evaluateLessonGoal(unit.missionId || unit.id, state, derived, ctx);
  const statusEl = $('missionStatus');
  if (statusEl) {
    statusEl.textContent = evalRes.statusText;
    statusEl.classList.toggle('done', evalRes.done);
  }
  if (evalRes.done && !missionAutoAwarded) {
    missionAutoAwarded = true;
    markUnitDone(unit.id);
    soundFX.success();
    refreshCourseUI(courseKey);
  }
  const markBtn = $('missionMarkDone');
  if (markBtn) {
    const isDone = loadDoneUnits().has(unit.id);
    markBtn.textContent = isDone ? '✓ 已學會' : '✓ 標記學會';
    markBtn.classList.toggle('done', isDone);
  }
}

function findNextMissionUnit(courseKey, unitIndex) {
  const units = ASA_COURSES[courseKey]?.units || [];
  for (let i = unitIndex + 1; i < units.length; i += 1) {
    if (units[i].preset) return { courseKey, unitIndex: i, unit: units[i] };
  }
  if (courseKey === 'asa101') {
    const u103 = ASA_COURSES.asa103?.units || [];
    for (let i = 0; i < u103.length; i += 1) {
      if (u103[i].preset) return { courseKey: 'asa103', unitIndex: i, unit: u103[i] };
    }
  }
  return null;
}

function activateUnitMission(courseKey, unitIndex) {
  const course = ASA_COURSES[courseKey];
  const unit = course?.units?.[unitIndex];
  if (!unit) return;
  activeMissionUnit = { courseKey, unitIndex, unit };
  lastManeuverKind = null;
  missionAutoAwarded = loadDoneUnits().has(unit.id);
  $('missionBadge').textContent = `${course.code} · ${unit.code}`;
  $('missionTitle').textContent = unit.title;
  const steps = unit.steps?.length ? unit.steps : [unit.summary];
  $('missionSteps').innerHTML = steps.map((s) => `<li>${s}</li>`).join('');

  const nextTarget = findNextMissionUnit(courseKey, unitIndex);
  const nextBtn = $('missionNextBtn');
  if (nextTarget) {
    nextBtn.hidden = false;
    nextBtn.textContent = `下一單元 (${ASA_COURSES[nextTarget.courseKey].code} ${nextTarget.unit.code}) →`;
  } else {
    nextBtn.hidden = true;
  }

  if (typeof voyageSession === 'undefined' || !voyageSession || !voyageSession.active) {
    $('coachCard').hidden = true;
    $('lessonMissionCard').hidden = false;
  }
  updateLessonMission();
}

function closeLessonMission() {
  activeMissionUnit = null;
  lastManeuverKind = null;
  $('lessonMissionCard').hidden = true;
  if (typeof voyageSession === 'undefined' || !voyageSession || !voyageSession.active) {
    $('coachCard').hidden = false;
  }
}

$('closeMissionCard').addEventListener('click', () => {
  soundFX.click();
  closeLessonMission();
});

$('missionMarkDone').addEventListener('click', () => {
  if (!activeMissionUnit) return;
  soundFX.success();
  const { courseKey, unit } = activeMissionUnit;
  const doneSet = loadDoneUnits();
  const nextDone = !doneSet.has(unit.id);
  setUnitDone(unit.id, nextDone);
  missionAutoAwarded = nextDone;
  updateLessonMission();
  refreshCourseUI(courseKey);
});

$('missionNextBtn').addEventListener('click', () => {
  if (!activeMissionUnit) return;
  const nextTarget = findNextMissionUnit(activeMissionUnit.courseKey, activeMissionUnit.unitIndex);
  if (nextTarget) {
    courseActiveUnit[nextTarget.courseKey] = nextTarget.unitIndex;
    refreshCourseUI(nextTarget.courseKey);
    applyPreset(nextTarget.unit.preset);
    if (nextTarget.unit.missionId) {
      activateUnitMission(nextTarget.courseKey, nextTarget.unitIndex);
    } else {
      closeLessonMission();
    }
  }
});

const DONE_STORAGE_KEY = 'zephyr45_asa_done';
const courseActiveUnit = { asa101: 0, asa103: 0 };

function loadDoneUnits() {
  try {
    return new Set(JSON.parse(localStorage.getItem(DONE_STORAGE_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

function setUnitDone(unitId, isDone = true) {
  try {
    const done = loadDoneUnits();
    if (isDone) done.add(unitId);
    else done.delete(unitId);
    localStorage.setItem(DONE_STORAGE_KEY, JSON.stringify([...done]));
  } catch {
    // Ignore storage errors
  }
}

function markUnitDone(unitId) {
  setUnitDone(unitId, true);
}

function mountMiniLab(tool, host) {
  if (!tool || !host) return;
  if (tool === 'scope') {
    host.innerHTML = `
      <div class="mini-lab">
        <div class="mini-lab-head">
          <strong>⚓ 錨鏈 Scope 即時計算機</strong>
          <span>INTERACTIVE LAB</span>
        </div>
        <div class="lab-grid">
          <label class="lab-field">漲潮水深 (ft) <b id="labDepthOut">20 ft</b>
            <input id="labDepth" type="range" min="6" max="50" value="20">
          </label>
          <label class="lab-field">船首乾舷 (ft) <b id="labFreeOut">4 ft</b>
            <input id="labFree" type="range" min="2" max="10" value="4">
          </label>
          <label class="lab-field">海況倍率 Scope
            <select id="labRatio">
              <option value="5">5:1（短暫晝泊）</option>
              <option value="7" selected>7:1（標準過夜）</option>
              <option value="10">10:1（強風惡浪）</option>
            </select>
          </label>
        </div>
        <div class="lab-result" id="labScopeResult"></div>
      </div>
    `;
    const updateScope = () => {
      const d = Number($('labDepth').value);
      const f = Number($('labFree').value);
      const r = Number($('labRatio').value);
      $('labDepthOut').textContent = `${d} ft`;
      $('labFreeOut').textContent = `${f} ft`;
      const total = (d + f) * r;
      $('labScopeResult').innerHTML = `建議放出總長度：<strong>${total} ft</strong>（約 ${(total * 0.3048).toFixed(1)} m）<br><span style="color:var(--muted)">算式：(${d} 水深 + ${f} 乾舷) × ${r} ＝ ${total} ft</span>`;
    };
    ['labDepth', 'labFree', 'labRatio'].forEach((id) => $(id).addEventListener('input', updateScope));
    updateScope();
  } else if (tool === 'tvmdc') {
    host.innerHTML = `
      <div class="mini-lab">
        <div class="mini-lab-head">
          <strong>🧭 TVMDC 羅經航向換算器</strong>
          <span>INTERACTIVE LAB</span>
        </div>
        <div class="lab-grid">
          <label class="lab-field">真航向 True <b id="labTrueOut">090°</b>
            <input id="labTrue" type="range" min="0" max="359" value="90">
          </label>
          <label class="lab-field">磁差 Variation <b id="labVarOut">10° W</b>
            <input id="labVar" type="range" min="-20" max="20" value="10">
          </label>
          <label class="lab-field">自差 Deviation <b id="labDevOut">3° E</b>
            <input id="labDev" type="range" min="-15" max="15" value="-3">
          </label>
        </div>
        <div class="lab-result" id="labTvmdcResult"></div>
      </div>
    `;
    const fmtEW = (v) => (v === 0 ? '0°' : v > 0 ? `${v}° W` : `${Math.abs(v)}° E`);
    const updateTvmdc = () => {
      const t = Number($('labTrue').value);
      const v = Number($('labVar').value); // + means W (+), - means E (-)
      const d = Number($('labDev').value);
      $('labTrueOut').textContent = `${String(t).padStart(3, '0')}°`;
      $('labVarOut').textContent = fmtEW(v);
      $('labDevOut').textContent = fmtEW(d);
      const mag = wrap360(t + v);
      const comp = wrap360(mag + d);
      $('labTvmdcResult').innerHTML = `磁航向 Magnetic：<b>${String(mag).padStart(3, '0')}°</b> → 羅經航向 Compass：<strong>${String(comp).padStart(3, '0')}°</strong><br><span style="color:var(--muted)">口訣 T→C「西加東減」：${t}° ${v >= 0 ? '+' : '−'} ${Math.abs(v)}° → ${mag}° ${d >= 0 ? '+' : '−'} ${Math.abs(d)}°</span>`;
    };
    ['labTrue', 'labVar', 'labDev'].forEach((id) => $(id).addEventListener('input', updateTvmdc));
    updateTvmdc();
  } else if (tool === 'lights') {
    host.innerHTML = `
      <div class="mini-lab">
        <div class="mini-lab-head">
          <strong>💡 夜航燈號互動模擬器</strong>
          <span>INTERACTIVE LAB</span>
        </div>
        <div class="lab-grid" style="grid-template-columns:1fr 1fr;">
          <label class="lab-field">對方船隻狀態
            <select id="labVesselType">
              <option value="sail">純靠風力航行的帆船</option>
              <option value="motor">動力船 / 開引擎帆船</option>
            </select>
          </label>
          <label class="lab-field">你看到的方位
            <select id="labAspect">
              <option value="bow">正對船首迎面而來</option>
              <option value="port">看到對方左舷側</option>
              <option value="stbd">看到對方右舷側</option>
              <option value="stern">從後方追越看到船尾</option>
            </select>
          </label>
        </div>
        <div class="night-sky-sim" id="labSky"><div class="night-horizon"></div></div>
        <div class="lab-result" id="labLightsDesc"></div>
      </div>
    `;
    const updateLights = () => {
      const type = $('labVesselType').value;
      const aspect = $('labAspect').value;
      const sky = $('labSky');
      let dots = '<div class="night-horizon"></div>';
      let msg = '';
      if (aspect === 'stern') {
        dots += '<i class="light-dot stern"></i>';
        msg = '只見單一白色尾燈（135°）：你正從對方後方追越，不論船種均須讓路！';
      } else {
        if (type === 'motor') dots += '<i class="light-dot white"></i>';
        if (aspect === 'bow') {
          dots += '<i class="light-dot green"></i><i class="light-dot red"></i>';
          msg = `${type === 'motor' ? '上方白桅燈＋下方左綠右紅' : '僅見左綠右紅（無白桅燈）'}：對方正對你迎面駛來！`;
        } else if (aspect === 'port') {
          dots += '<i class="light-dot red"></i>';
          msg = `${type === 'motor' ? '上方白桅燈＋下方紅燈' : '單見紅燈（無白桅燈）'}：你看到對方左舷，對方的船首正朝你的左方航行。`;
        } else {
          dots += '<i class="light-dot green"></i>';
          msg = `${type === 'motor' ? '上方白桅燈＋下方綠燈' : '單見綠燈（無白桅燈）'}：你看到對方右舷，對方的船首正朝你的右方航行。`;
        }
      }
      sky.innerHTML = dots;
      $('labLightsDesc').textContent = msg;
    };
    ['labVesselType', 'labAspect'].forEach((id) => $(id).addEventListener('change', updateLights));
    updateLights();
  } else if (tool === 'colregs') {
    let activeIdx = 0;

    const buildBoatSvg = (cfg, roleColor) => {
      if (cfg.type === 'cargo') {
        return `
          <rect x="-12" y="-32" width="24" height="64" rx="6" fill="#2c4459" stroke="${roleColor}" stroke-width="2.2"/>
          <rect x="-8" y="14" width="16" height="10" rx="2" fill="#edf6fb"/>
          <rect x="-7" y="-20" width="14" height="28" rx="2" fill="#d97b48"/>
        `;
      }
      if (cfg.type === 'power') {
        return `
          <path d="M0 -22 Q10 -4 8 18 L-8 18 Q-10 -4 0 -22Z" fill="#1b4363" stroke="${roleColor}" stroke-width="2.2"/>
          <rect x="-4" y="-4" width="8" height="10" rx="2" fill="#edf6fb"/>
          <path d="M-4 18 L-4 22 M4 18 L4 22" stroke="#38d6f5" stroke-width="2"/>
        `;
      }
      const boomX = cfg.boom * 13;
      return `
        <path d="M0 -22 Q9 -4 8 18 L-8 18 Q-9 -4 0 -22Z" fill="#173854" stroke="${roleColor}" stroke-width="2.2"/>
        <line x1="0" y1="-4" x2="${boomX}" y2="15" stroke="#ffb443" stroke-width="3" stroke-linecap="round"/>
        <circle cx="0" cy="-4" r="2.2" fill="#edf6fb"/>
      `;
    };

    const renderScenario = (playNow = false) => {
      stopColregsAnim();
      const sc = COLREGS_SCENARIOS[activeIdx];
      let guessed = false;

      const ptsA = [];
      const ptsB = [];
      for (let i = 0; i <= 20; i++) {
        const pA = sc.pathA(i / 20);
        const pB = sc.pathB(i / 20);
        ptsA.push(`${pA.x.toFixed(1)},${pA.y.toFixed(1)}`);
        ptsB.push(`${pB.x.toFixed(1)},${pB.y.toFixed(1)}`);
      }
      const pA0 = sc.pathA(0);
      const pB0 = sc.pathB(0);

      let overlayMarkup = '';
      if (sc.wind) {
        overlayMarkup += `<text x="240" y="16" text-anchor="middle" fill="#38d6f5" font-size="10.5">▼ 真風從上方吹來 TRUE WIND ▼</text>`;
      }
      if (sc.overlay === 'channel') {
        overlayMarkup += `
          <line x1="15" y1="68" x2="465" y2="68" stroke="#2ee6a6" stroke-width="1.4" stroke-dasharray="6 4"/>
          <line x1="15" y1="148" x2="465" y2="148" stroke="#ff5e6c" stroke-width="1.4" stroke-dasharray="6 4"/>
          <text x="22" y="62" fill="#2ee6a6" font-size="9.5">狹窄水道邊界</text>
        `;
      } else if (sc.overlay === 'stern-sector') {
        overlayMarkup += `
          <g id="colregsSector" transform="translate(${pB0.x},${pB0.y})">
            <path d="M0 0 L-80 -54 A96 96 0 0 0 -80 54 Z" fill="rgba(255,180,67,0.16)" stroke="#ffb443" stroke-dasharray="3 2"/>
            <text x="-74" y="-36" fill="#ffb443" font-size="9.5">135° 追越扇區</text>
          </g>
        `;
      }

      const colorA = sc.answer === 'A' || sc.answer === 'both' ? '#ff5e6c' : '#2ee6a6';
      const colorB = sc.answer === 'B' || sc.answer === 'both' ? '#ff5e6c' : '#2ee6a6';

      host.innerHTML = `
        <div class="mini-lab">
          <div class="mini-lab-head">
            <strong>⚓ COLREGs 避碰互動沙盤（選擇情境並判斷誰讓路）</strong>
            <span>${sc.ruleRef}</span>
          </div>
          <div class="colregs-pills">
            ${COLREGS_SCENARIOS.map(
              (item, idx) => `<button class="colregs-pill ${idx === activeIdx ? 'active' : ''}" type="button" data-cidx="${idx}">${item.label}</button>`
            ).join('')}
          </div>
          <p style="margin:0 0 8px;font-size:12.5px;font-weight:600;color:#fff;">${sc.title}</p>
          <svg class="colregs-stage" viewBox="0 0 480 220" role="img" aria-label="${sc.title}">
            ${overlayMarkup}
            <polyline points="${ptsA.join(' ')}" fill="none" stroke="${colorA}" stroke-width="1.8" stroke-dasharray="5 4" opacity="0.65"/>
            <polyline points="${ptsB.join(' ')}" fill="none" stroke="${colorB}" stroke-width="1.8" stroke-dasharray="5 4" opacity="0.65"/>
            <g id="colregsBoatA" transform="translate(${pA0.x},${pA0.y}) rotate(${pA0.deg})">${buildBoatSvg(sc.boatA, '#38d6f5')}</g>
            <g id="colregsBoatB" transform="translate(${pB0.x},${pB0.y}) rotate(${pB0.deg})">${buildBoatSvg(sc.boatB, '#ffb443')}</g>
            <text id="colregsTagA" x="${pA0.x}" y="${Math.min(212, pA0.y + 30)}" text-anchor="middle" fill="#38d6f5" font-size="10" font-weight="bold">${sc.boatA.tag}</text>
            <text id="colregsTagB" x="${pB0.x}" y="${Math.min(212, pB0.y + 30)}" text-anchor="middle" fill="#ffb443" font-size="10" font-weight="bold">${sc.boatB.tag}</text>
          </svg>
          <div class="colregs-actions">
            <button class="colregs-guess" type="button" data-guess="A">船 A 讓路</button>
            <button class="colregs-guess" type="button" data-guess="B">船 B 讓路</button>
            <button class="colregs-guess" type="button" data-guess="both">兩船皆向右避讓</button>
            <button class="lesson-btn" id="colregsPlayBtn" type="button" style="margin-left:auto;">▶ 播放避讓動畫</button>
          </div>
          <div class="colregs-verdict" id="colregsVerdict">
            <strong style="color:var(--cyan);">請先判斷：此情境中哪一艘船是讓路船（Give-way Vessel）？</strong>
            <span style="color:var(--muted);">點選上方按鈕或直接播放避讓動畫觀察實際走線。</span>
          </div>
        </div>
      `;

      const setPoseAt = (t) => {
        const pA = sc.pathA(t);
        const pB = sc.pathB(t);
        const gA = host.querySelector('#colregsBoatA');
        const gB = host.querySelector('#colregsBoatB');
        const tA = host.querySelector('#colregsTagA');
        const tB = host.querySelector('#colregsTagB');
        if (!gA || !gB) return;
        gA.setAttribute('transform', `translate(${pA.x.toFixed(1)},${pA.y.toFixed(1)}) rotate(${pA.deg.toFixed(1)})`);
        gB.setAttribute('transform', `translate(${pB.x.toFixed(1)},${pB.y.toFixed(1)}) rotate(${pB.deg.toFixed(1)})`);
        tA.setAttribute('x', pA.x.toFixed(1));
        tA.setAttribute('y', Math.min(212, pA.y + 30).toFixed(1));
        tB.setAttribute('x', pB.x.toFixed(1));
        tB.setAttribute('y', Math.min(212, pB.y + 30).toFixed(1));
        const sec = host.querySelector('#colregsSector');
        if (sec) sec.setAttribute('transform', `translate(${pB.x.toFixed(1)},${pB.y.toFixed(1)})`);
      };

      const playAvoidance = () => {
        stopColregsAnim();
        if (reducedMotion) {
          setPoseAt(1);
          return;
        }
        const start = performance.now();
        const duration = 3000;
        const step = (now) => {
          const t = clamp((now - start) / duration, 0, 1);
          setPoseAt(t);
          if (t < 1) {
            colregsAnimId = requestAnimationFrame(step);
          } else {
            colregsAnimId = null;
          }
        };
        colregsAnimId = requestAnimationFrame(step);
      };

      const revealVerdict = (correct) => {
        const v = host.querySelector('#colregsVerdict');
        if (!v) return;
        const badgeColor = correct === null ? 'var(--amber)' : correct ? 'var(--stbd)' : 'var(--port)';
        const headline =
          correct === null
            ? `避讓示範（${sc.ruleRef}）`
            : correct
            ? `✓ 判斷正確！（${sc.ruleRef}）`
            : `✗ 再留意規則：（${sc.ruleRef}）`;
        v.innerHTML = `<strong style="color:${badgeColor};">${headline}</strong><span>${sc.summary}</span>`;
      };

      host.querySelectorAll('[data-cidx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          soundFX.click();
          activeIdx = Number(btn.dataset.cidx);
          renderScenario(false);
        });
      });

      host.querySelectorAll('[data-guess]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (guessed) return;
          guessed = true;
          const choice = btn.dataset.guess;
          const isRight = choice === sc.answer;
          host.querySelectorAll('[data-guess]').forEach((b) => {
            b.disabled = true;
            if (b.dataset.guess === sc.answer) b.classList.add('ok');
            else if (b.dataset.guess === choice) b.classList.add('no');
          });
          if (isRight) soundFX.success();
          else soundFX.error();
          revealVerdict(isRight);
          playAvoidance();
        });
      });

      host.querySelector('#colregsPlayBtn').addEventListener('click', () => {
        soundFX.click();
        revealVerdict(null);
        playAvoidance();
      });

      if (playNow) playAvoidance();
    };

    renderScenario(false);
  }
}

function renderCoursePanel(courseKey, containerId) {
  stopColregsAnim();
  const course = ASA_COURSES[courseKey];
  const container = $(containerId);
  const doneSet = loadDoneUnits();
  const doneCount = course.units.filter((u) => doneSet.has(u.id)).length;
  const idx = clamp(courseActiveUnit[courseKey] || 0, 0, course.units.length - 1);
  const unit = course.units[idx];

  container.innerHTML = `
    <div class="asa-hero">
      <div>
        <span class="block-label">${course.code} INTERACTIVE COURSE</span>
        <h3>${course.title}</h3>
        <p>${course.subtitle}</p>
      </div>
      <button class="asa-quiz-cta" type="button" data-start-quiz="${courseKey}">前往 ${course.code} 認證測驗 →</button>
    </div>

    <div class="course-progress-wrap">
      <div class="course-progress-top">
        <span>學習進度（共 ${course.units.length} 章）</span>
        <b>已完成 ${doneCount} / ${course.units.length}</b>
      </div>
      <div class="course-progress-bar"><i style="width:${(doneCount / course.units.length) * 100}%"></i></div>
      <div class="chapter-pills">
        ${course.units
          .map(
            (u, i) => `
          <button class="chapter-pill ${i === idx ? 'active' : ''} ${doneSet.has(u.id) ? 'done' : ''}" type="button" data-unit-idx="${i}">
            <span>${u.shortLabel || u.code}</span>
          </button>
        `
          )
          .join('')}
      </div>
    </div>

    <article class="unit-reader">
      <div class="asa-unit-head">
        <span>${unit.code} · 第 ${idx + 1} / ${course.units.length} 單元</span>
        <small>${unit.enTitle}</small>
      </div>
      <h4 style="margin:0;font-size:18px;font-family:var(--display);">${unit.title}</h4>

      <div class="unit-visual-box">${renderUnitIllustration(unit.id)}</div>

      ${
        unit.analogy
          ? `<div class="lesson-analogy"><b>白話比喻</b>${unit.analogy}</div>`
          : ''
      }

      <p style="margin:0;font-size:13px;color:var(--muted);line-height:1.65;">${unit.summary}</p>

      ${
        unit.beginnerTip
          ? `<div class="beginner-tip"><strong>💡 初學者重點口訣／避坑指南</strong>${unit.beginnerTip}</div>`
          : ''
      }

      <ul class="asa-points" style="margin:0;">${unit.keyPoints.map((pt) => `<li>${pt}</li>`).join('')}</ul>

      ${
        unit.steps?.length
          ? `<ol class="lesson-steps">${unit.steps.map((s) => `<li>${s}</li>`).join('')}</ol>`
          : ''
      }

      <div id="miniLabHost"></div>

      <div class="term-chips" style="margin:0;">
        ${unit.terms.map(([en, zh]) => `<span class="term-chip"><b>${en}</b>${zh}</span>`).join('')}
      </div>

      ${
        unit.miniCheck
          ? `
        <div class="mini-check" id="miniCheckBox">
          <span>QUICK CHECK · 隨堂小試</span>
          <h5>${unit.miniCheck.q}</h5>
          <div class="mini-check-opts">
            ${unit.miniCheck.opts
              .map((o, oi) => `<button class="mini-check-opt" type="button" data-mc="${oi}">${o}</button>`)
              .join('')}
          </div>
          <p class="mini-check-why" id="miniCheckWhy" hidden></p>
        </div>
      `
          : ''
      }

      <div class="unit-footer-nav">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${idx > 0 ? '<button class="quiz-back-link" id="unitPrevBtn" type="button">← 上一單元</button>' : ''}
          ${unit.preset ? `<button class="lesson-btn" id="unit3dBtn" type="button">${unit.missionId ? '在 3D 模型中跟練 ↗' : '在 3D 模型中演練 ↗'}</button>` : ''}
          ${(unit.actions || []).map((a) => `<button class="lesson-sub-btn" data-unit-action="${a.id}" type="button">${a.label}</button>`).join('')}
        </div>
        <button class="quiz-start-btn" id="unitNextBtn" type="button">
          ${idx + 1 < course.units.length ? '標記完成・下一單元 →' : '完成課程・挑戰測驗 →'}
        </button>
      </div>
    </article>
  `;

  container.querySelector('[data-start-quiz]').addEventListener('click', () => {
    soundFX.click();
    setDrawerTab('quiz');
    startQuiz(courseKey);
  });

  container.querySelectorAll('[data-unit-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      soundFX.click();
      courseActiveUnit[courseKey] = Number(btn.dataset.unitIdx);
      renderCoursePanel(courseKey, containerId);
      $('drawer-pane-' + courseKey).scrollTop = 0;
    });
  });

  if (unit.interactiveTool) {
    mountMiniLab(unit.interactiveTool, container.querySelector('#miniLabHost'));
  }

  if (unit.miniCheck) {
    let mcAnswered = false;
    container.querySelectorAll('[data-mc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (mcAnswered) return;
        mcAnswered = true;
        const chosen = Number(btn.dataset.mc);
        const correct = unit.miniCheck.ans;
        container.querySelectorAll('[data-mc]').forEach((b, bi) => {
          b.disabled = true;
          if (bi === correct) b.classList.add('ok');
          else if (bi === chosen) b.classList.add('no');
        });
        if (chosen === correct) {
          soundFX.success();
          markUnitDone(unit.id);
        } else {
          soundFX.error();
        }
        const why = container.querySelector('#miniCheckWhy');
        why.hidden = false;
        why.textContent = `${chosen === correct ? '✓ 答對！' : '✗ 再留意：'}${unit.miniCheck.why}`;
      });
    });
  }

  const prevBtn = container.querySelector('#unitPrevBtn');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      soundFX.click();
      courseActiveUnit[courseKey] = idx - 1;
      renderCoursePanel(courseKey, containerId);
    });
  }

  const simBtn = container.querySelector('#unit3dBtn');
  if (simBtn && unit.preset) {
    simBtn.addEventListener('click', () => {
      if (unit.missionId) {
        applyPreset(unit.preset);
        activateUnitMission(courseKey, idx);
      } else {
        markUnitDone(unit.id);
        applyPreset(unit.preset);
      }
    });
  }

  container.querySelectorAll('[data-unit-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      soundFX.click();
      if (btn.dataset.unitAction === 'voyage') {
        closeDrawer();
        openVoyagePicker();
      }
    });
  });

  container.querySelector('#unitNextBtn').addEventListener('click', () => {
    soundFX.success();
    markUnitDone(unit.id);
    if (idx + 1 < course.units.length) {
      courseActiveUnit[courseKey] = idx + 1;
      renderCoursePanel(courseKey, containerId);
    } else {
      setDrawerTab('quiz');
      startQuiz(courseKey);
    }
  });
}

renderCoursePanel('asa101', 'asa101List');
renderCoursePanel('asa103', 'asa103List');

// Quiz Engine State & Renderer
const QUIZ_STORAGE_KEY = 'zephyr45_asa_best';
let quizSession = null;

function loadBestScores() {
  try {
    return JSON.parse(localStorage.getItem(QUIZ_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveBestScore(track, pct) {
  try {
    const scores = loadBestScores();
    if (!scores[track] || pct > scores[track]) {
      scores[track] = pct;
      localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(scores));
    }
  } catch {
    // Ignore storage errors in restricted modes
  }
}

function renderQuizLobby() {
  quizSession = null;
  const best = loadBestScores();
  const tracks = [
    {
      key: 'asa101',
      code: '基礎龍骨 · 30 題',
      title: '基礎龍骨帆船模擬測驗',
      desc: '依真實考綱編寫：涵蓋索具、PFD 安全裝備、七大航向、失速脫困、調帆、換舷口令、COLREGs、MOB 與繩結。',
    },
    {
      key: 'asa103',
      code: '沿岸巡航 · 30 題',
      title: '基礎沿岸巡航模擬測驗',
      desc: '依真實考綱編寫：涵蓋自排水駕駛艙、緊急舵柄、柴油引擎、滅火分級、IALA-B 浮標、TVMDC、潮汐、燈號與霧號。',
    },
    {
      key: 'combined',
      code: '全階綜合 · 30 題',
      title: '綜合巡航實力模擬考試',
      desc: '從 60 題全真模擬題庫隨機抽取 30 題，以 80% 及格標準全面檢驗完整航海知識。',
    },
  ];

  $('quizContainer').innerHTML = `
    <div class="quiz-wrap">
      <div class="quiz-lobby-intro">
        <span class="block-label">CERTIFICATION PRACTICE</span>
        <h3>航海知識模擬測驗（及格標準 80%）</h3>
        <p>每題均附完整中文解析，部分題目可直接切換至 3D 帆船場景對照驗證。選擇測驗卷立即開始：</p>
      </div>
      <div class="quiz-tracks">
        ${tracks
          .map(
            (t) => `
          <div class="quiz-track-card">
            <div>
              <span class="block-label">${t.code}</span>
              <h4>${t.title}</h4>
              <p>${t.desc}</p>
              ${best[t.key] !== undefined ? `<span class="best-badge">最高紀錄：${best[t.key]}%</span>` : ''}
            </div>
            <button class="quiz-start-btn" type="button" data-track="${t.key}">開始測驗 →</button>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  $('quizContainer').querySelectorAll('[data-track]').forEach((btn) => {
    btn.addEventListener('click', () => startQuiz(btn.dataset.track));
  });
}

function startQuiz(track, customQuestions = null) {
  let questions;
  if (customQuestions) {
    questions = customQuestions;
  } else if (track === 'asa101') {
    questions = [...ASA_QUIZ_BANKS.asa101].sort(() => Math.random() - 0.5);
  } else if (track === 'asa103') {
    questions = [...ASA_QUIZ_BANKS.asa103].sort(() => Math.random() - 0.5);
  } else {
    const pool = [...ASA_QUIZ_BANKS.asa101, ...ASA_QUIZ_BANKS.asa103].sort(() => Math.random() - 0.5);
    questions = pool.slice(0, 30);
  }
  quizSession = {
    track,
    questions,
    index: 0,
    answers: [],
    selected: null,
  };
  renderQuizQuestion();
}

function renderQuizQuestion() {
  const s = quizSession;
  const q = s.questions[s.index];
  const letters = ['A', 'B', 'C', 'D'];
  const answered = s.selected !== null;
  const pct = ((s.index + (answered ? 1 : 0)) / s.questions.length) * 100;

  $('quizContainer').innerHTML = `
    <div class="quiz-wrap">
      <div class="quiz-header">
        <span class="quiz-badge">${q.level} · ${q.topic}</span>
        <span class="quiz-count">第 ${s.index + 1} / ${s.questions.length} 題</span>
      </div>
      <div class="quiz-progress"><i style="width:${pct.toFixed(1)}%"></i></div>
      ${q.diagram ? `<div class="quiz-diagram-box">${renderQuizDiagram(q.diagram)}</div>` : ''}
      <p class="quiz-prompt">${q.prompt}</p>
      <div class="quiz-options">
        ${q.options
          .map((opt, idx) => {
            let cls = 'quiz-opt';
            if (answered) {
              if (idx === q.answer) cls += ' correct';
              else if (idx === s.selected) cls += ' wrong';
              else cls += ' dimmed';
            }
            return `<button class="${cls}" type="button" data-opt="${idx}" ${answered ? 'disabled' : ''}><b>${letters[idx]}</b><span>${opt}</span></button>`;
          })
          .join('')}
      </div>
      ${
        answered
          ? `
        <div class="quiz-explain">
          <strong style="color:${s.selected === q.answer ? 'var(--stbd)' : 'var(--port)'}">
            ${s.selected === q.answer ? '✓ 回答正確！' : `✗ 正確答案為 ${letters[q.answer]}`}
          </strong>
          <p>${q.explanation}</p>
        </div>
      `
          : ''
      }
      <div class="quiz-nav">
        <button class="quiz-back-link" id="quizExitBtn" type="button">← 返回測驗選單</button>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${q.preset ? '<button class="lesson-btn" id="quiz3dBtn" type="button">在 3D 模型查看此情境 ↗</button>' : ''}
          ${
            answered
              ? `<button class="quiz-start-btn" id="quizNextBtn" type="button">${
                  s.index + 1 < s.questions.length ? '下一題 →' : '查看成績單 →'
                }</button>`
              : ''
          }
        </div>
      </div>
    </div>
  `;

  $('quizContainer').querySelectorAll('[data-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (s.selected !== null) return;
      s.selected = Number(btn.dataset.opt);
      s.answers[s.index] = s.selected;
      if (s.selected === q.answer) soundFX.success();
      else soundFX.error();
      renderQuizQuestion();
    });
  });

  $('quizExitBtn').addEventListener('click', renderQuizLobby);
  if (q.preset && $('quiz3dBtn')) {
    $('quiz3dBtn').addEventListener('click', () => applyPreset(q.preset));
  }
  if (answered && $('quizNextBtn')) {
    $('quizNextBtn').addEventListener('click', () => {
      if (s.index + 1 < s.questions.length) {
        s.index += 1;
        s.selected = null;
        renderQuizQuestion();
      } else {
        renderQuizReport();
      }
    });
  }
}

function renderQuizReport() {
  const s = quizSession;
  const total = s.questions.length;
  const correct = s.questions.filter((q, idx) => s.answers[idx] === q.answer).length;
  const pct = Math.round((correct / total) * 100);
  const passed = pct >= 80;
  if (!s.isRetry) saveBestScore(s.track, pct);

  const missed = s.questions
    .map((q, idx) => ({ q, chosen: s.answers[idx] }))
    .filter((item) => item.chosen !== item.q.answer);
  const letters = ['A', 'B', 'C', 'D'];

  $('quizContainer').innerHTML = `
    <div class="quiz-wrap">
      <div class="quiz-report-head">
        <span class="block-label">ASSESSMENT RESULT</span>
        <div class="score-badge ${passed ? 'pass' : 'fail'}">${pct}%</div>
        <h3>${passed ? '恭喜通過模擬測驗標準（≥ 80%）！' : '尚未達 80% 標準，建議複習錯題後再戰！'}</h3>
        <p style="margin:4px 0 0;color:var(--muted);font-size:12.5px;">答對 ${correct} / ${total} 題</p>
      </div>

      ${
        missed.length > 0
          ? `
        <h4 style="margin:0 0 10px;font-size:14px;">錯題解析複習（${missed.length} 題）</h4>
        <div class="missed-list">
          ${missed
            .map(
              ({ q, chosen }) => `
            <div class="missed-item">
              <h5>[${q.level}] ${q.prompt}</h5>
              <p>您的選擇：<span style="color:var(--port)">${letters[chosen]} · ${q.options[chosen]}</span></p>
              <p>正確答案：<span style="color:var(--stbd)">${letters[q.answer]} · ${q.options[q.answer]}</span></p>
              <p style="color:var(--text);margin-top:6px;">${q.explanation}</p>
            </div>
          `
            )
            .join('')}
        </div>
      `
          : '<p style="text-align:center;color:var(--stbd);margin:14px 0 18px;">滿分全對！您已完全掌握本單元重點。</p>'
      }

      <div class="quiz-report-actions">
        ${missed.length > 0 ? '<button class="asa-quiz-cta" id="retryMissedBtn" type="button">只重練錯題</button>' : ''}
        <button class="quiz-start-btn" id="retryAllBtn" type="button">重測本卷</button>
        <button class="quiz-back-link" id="backLobbyBtn" type="button">返回測驗選單</button>
      </div>
    </div>
  `;

  if (missed.length > 0 && $('retryMissedBtn')) {
    $('retryMissedBtn').addEventListener('click', () => {
      startQuiz(s.track, missed.map((m) => m.q));
      quizSession.isRetry = true;
    });
  }
  $('retryAllBtn').addEventListener('click', () => startQuiz(s.track));
  $('backLobbyBtn').addEventListener('click', renderQuizLobby);
}

renderQuizLobby();

// ============================================================================
// Three.js Scene, Sunlit Cobalt Ocean Shader & Navigation Guides
// ============================================================================

const wrap = $('sceneWrap');
const canvas = $('scene');
const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !isCoarsePointer, powerPreference: 'high-performance' });
} catch (err) {
  const msg = $('loadMessage');
  if (msg) {
    msg.hidden = false;
    msg.innerHTML = '⚠️ 瀏覽器尚未啟用 WebGL 或 3D 繪圖環境受限，課程與測驗功能仍可正常使用。';
  }
  throw err;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarsePointer ? 1.5 : 2));
renderer.setSize(wrap.clientWidth || 800, wrap.clientHeight || 600, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#9fc8de');
scene.fog = new THREE.Fog('#9fc8de', 65, 195);

const camera = new THREE.PerspectiveCamera(40, (wrap.clientWidth || 800) / (wrap.clientHeight || 600), 0.25, 320);
camera.position.set(19.5, 11.5, 22.5);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.target.set(0, 4.0, 0);
controls.minDistance = 8;
controls.maxDistance = 52;
controls.maxPolarAngle = Math.PI * 0.485;
controls.addEventListener('start', () => {
  cameraTween = null;
  followStern = false;
});

const hemi = new THREE.HemisphereLight('#f2fbff', '#2a5a7a', 1.25);
scene.add(hemi);

const sun = new THREE.DirectionalLight('#fff6e8', 2.4);
sun.position.set(20, 30, 15);
sun.castShadow = !isCoarsePointer;
if (sun.castShadow) {
  sun.shadow.mapSize.set(512, 512);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 80;
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 20;
  sun.shadow.camera.bottom = -12;
  sun.shadow.bias = -0.0005;
}
scene.add(sun);

const fillLight = new THREE.DirectionalLight('#8cd3f0', 0.95);
fillLight.position.set(-16, 10, -20);
scene.add(fillLight);

const envScene = new THREE.Scene();
envScene.background = new THREE.Color('#8ec2dc');
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(envScene, 0.03).texture;
pmrem.dispose();

// Fast Optical-Flow Cobalt Ocean Shader (zero pow()/exp() per pixel for high FPS)
const waterUniforms = {
  uTime: { value: 0 },
  uTravel: { value: new THREE.Vector2(0, 0) },
  uWakePhase: { value: 0 },
  uSpeed: { value: 0 },
  uHeadingRad: { value: state.heading * DEG2RAD },
  uOpacity: { value: 0.92 },
  uSunDir: { value: new THREE.Vector3(20, 30, 15).normalize() },
};

const waterMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: waterUniforms,
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform vec2 uTravel;
    uniform float uWakePhase;
    uniform float uSpeed;
    uniform float uHeadingRad;
    uniform float uOpacity;
    uniform vec3 uSunDir;
    varying vec3 vWorldPos;

    const vec2 D1 = vec2(0.8, 0.6);
    const vec2 D2 = vec2(-0.502, 0.865);
    const vec2 D3 = vec2(0.301, -0.953);

    void main() {
      vec2 p = vWorldPos.xz;
      vec2 wp = p + uTravel;
      float t = uTime;

      // Travelling wave crests + surface bands scroll past the boat at true sailing speed
      float c1 = cos(dot(wp, D1) * 0.42 + t * 1.15);
      float c2 = cos(dot(wp, D2) * 0.72 + t * 1.55);
      float c3 = cos(dot(wp, D3) * 1.25 + t * 2.05);
      float dx = 0.06 * (0.8 * c1 - 0.5 * c2 + 0.3 * c3);
      float dz = 0.06 * (0.6 * c1 + 0.86 * c2 - 0.95 * c3);
      vec3 n = normalize(vec3(-dx, 1.0, -dz));

      vec3 viewDir = normalize(cameraPosition - vWorldPos);
      float f = clamp(1.0 - max(dot(viewDir, n), 0.0), 0.0, 1.0);
      float fresnel = f * f * f;

      float shimmer = sin(wp.x * 0.28 + wp.y * 0.22) * sin(wp.x * 0.19 - wp.y * 0.31);
      vec3 deepCol = vec3(0.05, 0.25, 0.42) + vec3(0.03, 0.06, 0.08) * shimmer;
      vec3 skyCol = vec3(0.55, 0.79, 0.91);
      vec3 col = mix(deepCol, skyCol, 0.24 + 0.62 * fresnel);

      // Fast polynomial sun specular (zero pow calls)
      vec3 halfVec = normalize(uSunDir + viewDir);
      float ndh = max(dot(n, halfVec), 0.0);
      float s2 = ndh * ndh;
      float s4 = s2 * s2;
      float s8 = s4 * s4;
      float s16 = s8 * s8;
      float s32 = s16 * s16;
      col += vec3(1.0, 0.96, 0.88) * (s32 * 0.45);

      // Animated bow wave + stern foam wake (smoothstep instead of exp/pow)
      if (uSpeed > 0.15) {
        float ch = cos(-uHeadingRad);
        float sh = sin(-uHeadingRad);
        float bx = p.x * ch - p.y * sh;
        float bz = p.x * sh + p.y * ch;
        float wakeFactor = clamp(uSpeed / 7.0, 0.0, 1.0);
        if (bz > -6.5 && bz < 32.0) {
          float distBow = max(0.0, bz + 6.2);
          float vSpread = 0.25 + distBow * 0.20;
          float bowArm = (1.0 - smoothstep(0.0, 0.52, abs(abs(bx) - vSpread))) * (1.0 - smoothstep(10.0, 32.0, distBow));
          float sternCenter = (1.0 - smoothstep(0.0, 1.1, abs(bx))) * smoothstep(4.5, 6.5, bz) * (1.0 - smoothstep(14.0, 32.0, bz));
          float ripple = 0.68 + 0.32 * sin(bz * 2.2 - uWakePhase);
          float foam = clamp((bowArm * 0.75 + sternCenter * 0.85) * wakeFactor * ripple, 0.0, 0.82);
          col = mix(col, vec3(0.88, 0.98, 1.0), foam);
        }
      }

      float dist = length(p);
      float alpha = uOpacity * (1.0 - smoothstep(48.0, 145.0, dist));
      gl_FragColor = vec4(col, alpha);
    }
  `,
});

const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(300, 300, 1, 1), waterMat);
waterMesh.rotation.x = -Math.PI / 2;
waterMesh.position.y = 0;
waterMesh.renderOrder = 2;
scene.add(waterMesh);

// Surface Water-Foam Streaks (1 draw call, zero per-frame allocations)
const FOAM_COUNT = 64;
const foamSeeds = Array.from({ length: FOAM_COUNT }, () => ({
  x: (Math.random() - 0.5) * 44,
  z: (Math.random() - 0.5) * 44,
}));
const foamPositions = new Float32Array(FOAM_COUNT * 6);
const foamGeo = new THREE.BufferGeometry();
foamGeo.setAttribute('position', new THREE.BufferAttribute(foamPositions, 3));
const foamStreaks = new THREE.LineSegments(
  foamGeo,
  new THREE.LineBasicMaterial({ color: '#c4f2ff', transparent: true, opacity: 0.55, depthWrite: false })
);
scene.add(foamStreaks);

// ============================================================================
// On-Water Radar Rings, No-Go Wedge & 3D Vectors
// ============================================================================

const navigation = new THREE.Group();
navigation.position.y = 0.06;
scene.add(navigation);

function makeCircleArc(radius, startDeg, endDeg, color, opacity) {
  const pts = [];
  for (let a = startDeg; a <= endDeg; a += 2) {
    pts.push(new THREE.Vector3(Math.sin(a * DEG2RAD) * radius, 0, -Math.cos(a * DEG2RAD) * radius));
  }
  return new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
  );
}

navigation.add(
  makeCircleArc(8.5, 0, 360, '#4ee0fa', 0.42),
  makeCircleArc(11.3, 0, 360, '#4ee0fa', 0.28),
  makeCircleArc(14.0, 0, 360, '#4ee0fa', 0.16)
);

function makeTextSprite(text) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const cx = c.getContext('2d');
  cx.fillStyle = '#e6f7ff';
  cx.font = 'bold 34px "Space Grotesk", sans-serif';
  cx.textAlign = 'center';
  cx.fillText(text, 64, 42);
  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.78, depthWrite: false })
  );
  sp.scale.set(1.9, 0.95, 1);
  return sp;
}

[
  ['N', 0, -12.6],
  ['E', 12.6, 0],
  ['S', 0, 12.6],
  ['W', -12.6, 0],
].forEach(([txt, x, z]) => {
  const sp = makeTextSprite(txt);
  sp.position.set(x, 0.25, z);
  navigation.add(sp);
});

const noGoGroup = new THREE.Group();
navigation.add(noGoGroup);
const wedgeVerts = [0, 0.01, 0];
for (let a = -40; a <= 40; a += 2) {
  wedgeVerts.push(Math.sin(a * DEG2RAD) * 11.2, 0.01, -Math.cos(a * DEG2RAD) * 11.2);
}
const wedgeIndices = [];
for (let i = 1; i < 41; i++) wedgeIndices.push(0, i, i + 1);
const wedgeGeo = new THREE.BufferGeometry();
wedgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(wedgeVerts, 3));
wedgeGeo.setIndex(wedgeIndices);
noGoGroup.add(
  new THREE.Mesh(
    wedgeGeo,
    new THREE.MeshBasicMaterial({
      color: '#ff5e6c',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  )
);

const trueArrows = new THREE.Group();
const apparentArrows = new THREE.Group();
const voyageContainer = new THREE.Group();
const practiceMarks = buildPracticeSeaMarks(THREE);
scene.add(trueArrows, apparentArrows, voyageContainer, practiceMarks.group);

function makeArrow(color, len = 4) {
  const a = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(), len, color, 0.65, 0.3);
  a.line.material.transparent = true;
  a.line.material.opacity = 0.85;
  a.cone.material.transparent = true;
  a.cone.material.opacity = 0.92;
  return a;
}

const trueArrowList = [
  [-5.5, 4.5, -5.5],
  [5.5, 4.5, -5.5],
  [-6.5, 4.5, 4.5],
  [6.5, 4.5, 4.5],
].map(([x, y, z]) => {
  const a = makeArrow('#38d6f5', 3.8);
  a.position.set(x, y, z);
  trueArrows.add(a);
  return a;
});

const appArrowList = [
  [-3.8, 6.2, -3.5],
  [3.8, 6.2, -3.5],
].map(([x, y, z]) => {
  const a = makeArrow('#ffb443', 3.6);
  a.position.set(x, y, z);
  apparentArrows.add(a);
  return a;
});

const TRACE_COUNT = 75;
const traceSeeds = Array.from({ length: TRACE_COUNT }, () => ({
  x: (Math.random() - 0.5) * 32,
  y: 1.5 + Math.random() * 12,
  z: (Math.random() - 0.5) * 32,
}));
const tracePositions = new Float32Array(TRACE_COUNT * 6);
const traceGeo = new THREE.BufferGeometry();
traceGeo.setAttribute('position', new THREE.BufferAttribute(tracePositions, 3));
const traces = new THREE.LineSegments(
  traceGeo,
  new THREE.LineBasicMaterial({ color: '#d8f6ff', transparent: true, opacity: 0.48, depthWrite: false })
);
scene.add(traces);

// ============================================================================
// Boat Hierarchy & Sail Force Vectors
// ============================================================================

const headingGroup = new THREE.Group();
const heelGroup = new THREE.Group();
headingGroup.add(heelGroup);
scene.add(headingGroup);

const vessel = createVessel(heelGroup);

const forceGroup = new THREE.Group();
forceGroup.position.set(0, 5.4, -0.4);
headingGroup.add(forceGroup);

const thrustArrow = makeArrow('#2ee6a6', 3);
const sideArrow = makeArrow('#ff5e6c', 3);
const totalForceArrow = makeArrow('#ffb443', 3);
forceGroup.add(thrustArrow, sideArrow, totalForceArrow);

const labelsContainer = $('labels');
const labelNodes = vessel.labelAnchors.map(([text, pos]) => {
  const el = document.createElement('span');
  el.className = 'part-label';
  el.textContent = text;
  labelsContainer.appendChild(el);
  return { el, pos };
});

const spinHatchLabel = document.createElement('span');
spinHatchLabel.className = 'spin-hatch-label';
spinHatchLabel.textContent = '中艙艙口 · 出帆／收帆';
spinHatchLabel.hidden = true;
wrap.appendChild(spinHatchLabel);

const spinCornerNodes = ['01 Tack · 前下角', '02 Head · 帆頭', '03 Clew · 後下角'].map((txt, idx) => {
  const el = document.createElement('span');
  el.className = `spin-corner-label corner-${idx}`;
  el.textContent = txt;
  el.hidden = true;
  wrap.appendChild(el);
  return el;
});

window.__sailingAppReady = true;
$('loadMessage').hidden = true;
$('loadMessage').style.display = 'none';
$('assetStatus').textContent = '光華號模型就緒';

// ============================================================================
// View Mode Switching & Camera Tweening
// ============================================================================

const _followPos = new THREE.Vector3();
const _followLook = new THREE.Vector3();

function boatLocalToWorld(lx, ly, lz, headingDeg, outVec) {
  const rad = headingDeg * DEG2RAD;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  outVec.set(lx * c - lz * s, ly, lx * s + lz * c);
  return outVec;
}

function computeViewPose(mode, headingDeg, outPos, outLook) {
  if (mode === 'top') {
    boatLocalToWorld(0, 31, 0.25, headingDeg, outPos);
    boatLocalToWorld(0, 1.5, -1.5, headingDeg, outLook);
  } else if (mode === 'hull') {
    boatLocalToWorld(15, -4.5, 9, headingDeg, outPos);
    boatLocalToWorld(0, -0.8, 0.5, headingDeg, outLook);
  } else {
    boatLocalToWorld(4.8, 11.8, 25.5, headingDeg, outPos);
    boatLocalToWorld(0, 3.8, -1.5, headingDeg, outLook);
  }
}

function setView(mode, immediate = false) {
  activeViewMode = mode;
  hullView = mode === 'hull';
  followStern = mode === 'orbit' || mode === 'top';
  $('viewOrbit').classList.toggle('active', mode === 'orbit');
  $('viewOrbit').setAttribute('aria-pressed', String(mode === 'orbit'));
  $('viewTop').classList.toggle('active', mode === 'top');
  $('viewTop').setAttribute('aria-pressed', String(mode === 'top'));
  $('viewHull').classList.toggle('active', mode === 'hull');
  $('viewHull').setAttribute('aria-pressed', String(mode === 'hull'));

  controls.maxPolarAngle = hullView ? Math.PI * 0.85 : Math.PI * 0.485;
  waterUniforms.uOpacity.value = hullView ? 0.30 : 0.92;

  const targetPos = new THREE.Vector3();
  const targetLook = new THREE.Vector3();
  computeViewPose(mode, state.heading, targetPos, targetLook);

  if (immediate || reducedMotion) {
    camera.position.copy(targetPos);
    controls.target.copy(targetLook);
    controls.update();
    cameraTween = null;
  } else {
    cameraTween = {
      startPos: camera.position.clone(),
      startTarget: controls.target.clone(),
      endPos: targetPos,
      endTarget: targetLook,
      t: 0,
      duration: 0.65,
    };
  }
}

setView('orbit', true);

$('viewOrbit').onclick = () => setView('orbit');
$('viewTop').onclick = () => setView('top');
$('viewHull').onclick = () => setView(hullView ? 'orbit' : 'hull');
$('toggleLabels').onclick = () => {
  showLabels = !showLabels;
  $('toggleLabels').classList.toggle('active', showLabels);
  $('toggleLabels').setAttribute('aria-pressed', String(showLabels));
};
$('toggleSeaMarks').onclick = () => {
  soundFX.click();
  showSeaMarks = !showSeaMarks;
  $('toggleSeaMarks').classList.toggle('active', showSeaMarks);
  $('toggleSeaMarks').setAttribute('aria-pressed', String(showSeaMarks));
};

// ============================================================================
// Telemetry & Readout Sync
// ============================================================================

function updateReadouts() {
  const twa = derived.twa;
  const absTwa = Math.round(Math.abs(twa));

  $('pointEnglish').textContent = derived.point.en;
  $('pointName').textContent = derived.point.name;
  $('twaValue').textContent = String(absTwa);

  const presetAngles = [45, 65, 90, 135, 180];
  let bestPreset = null;
  let bestDist = 999;
  presetAngles.forEach((pa) => {
    const d = Math.abs(absTwa - pa);
    if (d < bestDist && d <= 8) {
      bestDist = d;
      bestPreset = pa;
    }
  });
  document.querySelectorAll('.presets button').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.angle) === bestPreset);
  });

  // Tack Badge & Radar SVG
  const tackEl = $('tackLabel');
  if (absTwa < 5) {
    tackEl.textContent = '正頂風';
    tackEl.className = 'tack-badge neutral';
  } else if (absTwa > 175) {
    tackEl.textContent = '正順風';
    tackEl.className = 'tack-badge neutral';
  } else if (twa > 0) {
    tackEl.textContent = '右舷受風';
    tackEl.className = 'tack-badge starboard';
  } else {
    tackEl.textContent = '左舷受風';
    tackEl.className = 'tack-badge port';
  }
  $('compass').setAttribute('aria-valuenow', String(Math.round(wrap360(twa))));

  const boomDeg = boomAngle / DEG2RAD;
  $('dialBoom').setAttribute('transform', `rotate(${(tackSide * boomDeg).toFixed(1)} 100 90)`);

  if (compassMode === 'boat') {
    $('dialVessel').setAttribute('transform', '');
    $('dialWind').setAttribute('transform', `rotate(${twa.toFixed(1)} 100 100)`);
    $('dialNorth').textContent = '船首 0°';
    $('dialSouth').textContent = '180°';
  } else {
    $('dialWind').setAttribute('transform', '');
    $('dialVessel').setAttribute('transform', `rotate(${(-twa).toFixed(1)} 100 100)`);
    $('dialNorth').textContent = '來風 0°';
    $('dialSouth').textContent = '順風';
  }

  // Trim Recommendations & Telltale Preview SVG
  $('mainTarget').textContent = `${Math.round(derived.ideal.main)}°`;
  $('jibTarget').textContent = `${Math.round(derived.ideal.jib)}°`;
  const mainDiff = Math.abs(derived.main - derived.ideal.main);
  const jibDiff = Math.abs(state.jib - derived.ideal.jib);
  if (state.auto) {
    $('trimAlignment').textContent = '自動對準中';
    $('trimAlignment').style.color = 'var(--stbd)';
  } else if (mainDiff < 5 && jibDiff < 5) {
    $('trimAlignment').textContent = '已對準建議角';
    $('trimAlignment').style.color = 'var(--stbd)';
  } else {
    $('trimAlignment').textContent = '可依風向線微調';
    $('trimAlignment').style.color = 'var(--amber)';
  }

  const feedback = derived.jibStatus;
  $('trimFeedback').dataset.state = feedback.id;
  $('flowLabel').textContent = feedback.label;
  $('flowTip').textContent = feedback.text;

  // Live Mini Telltale SVG Indicator
  const ww = $('telltaleWindward');
  const lw = $('telltaleLeeward');
  if (feedback.id === 'luff') {
    ww.setAttribute('d', 'M26 26 Q32 14 40 10');
    lw.setAttribute('d', 'M28 28 L46 21');
  } else if (feedback.id === 'stall') {
    ww.setAttribute('d', 'M26 26 L44 19');
    lw.setAttribute('d', 'M28 28 Q34 36 42 39');
  } else {
    ww.setAttribute('d', 'M26 26 L45 17');
    lw.setAttribute('d', 'M28 28 L47 19');
  }

  // Spinnaker UI
  const adv = spinnakerAdvice(twa, state.windSpeed);
  const tr = spinnakerTrim(state.spinSheet);
  const on = state.spinnaker;
  $('toggleSpinnaker').setAttribute('aria-pressed', String(on));
  $('toggleSpinnaker').textContent = on ? '收回球帆' : '升起球帆';
  $('spinState').textContent =
    state.spinHoist <= 0.005
      ? '未升球帆'
      : state.spinHoist >= 0.995
      ? `已升起（${tr.label}）`
      : on
      ? '升帆中…'
      : '收帆中…';
  $('spinAdvice').textContent = adv.label;
  $('spinAdviceDetail').textContent = adv.text;
  $('spinTrimControls').hidden = !on && state.spinHoist <= 0.01;

  const movingSpin = state.spinHoist > 0 && state.spinHoist < 1;
  $('spinHoistSteps').hidden = !movingSpin && !on;
  $('spinHoistProgress').style.width = `${state.spinHoist * 100}%`;
  const pose = getSpinPose();
  ['tack', 'head', 'clew'].forEach((stepName) => {
    const el = $(`step${stepName}`);
    el.classList.toggle('active', pose.phase === stepName);
    const done =
      (stepName === 'tack' && pose.tackOut > 0.95) ||
      (stepName === 'head' && pose.headUp > 0.95) ||
      (stepName === 'clew' && pose.clewOut > 0.95);
    el.classList.toggle('done', done);
  });

  const isInside = state.spinRoute === 'inside';
  $('spinInside').classList.toggle('active', isInside);
  $('spinOutside').classList.toggle('active', !isInside);
  $('spinInside').setAttribute('aria-pressed', String(isInside));
  $('spinOutside').setAttribute('aria-pressed', String(!isInside));
  $('spinRouteText').textContent = isInside
    ? '後下角從前支索與球帆前緣之間通過。'
    : '先放長舊繚繩，讓後下角繞過球帆前緣前方，再收新繚繩。';
  $('insideDiagramPath').setAttribute('opacity', isInside ? '1' : '0.22');
  $('outsideDiagramPath').setAttribute('opacity', isInside ? '0.22' : '1');
  const activeSvgPath = isInside ? $('insideDiagramPath') : $('outsideDiagramPath');
  const clewPt = activeSvgPath.getPointAtLength(spinProgress * activeSvgPath.getTotalLength());
  $('spinDiagramClew').setAttribute('cx', clewPt.x.toFixed(1));
  $('spinDiagramClew').setAttribute('cy', clewPt.y.toFixed(1));

  // Left Pod Telemetry Tiles + Collapsed Mini Readouts
  $('speedValue').textContent = state.speed.toFixed(1);
  if ($('miniSpeed')) $('miniSpeed').textContent = state.speed.toFixed(1);
  const speedRatio = clamp(state.speed / 8.6, 0, 1);
  $('speedArc').setAttribute('stroke-dashoffset', (53.4 * (1 - speedRatio)).toFixed(1));
  $('vmgValue').textContent = `VMG ${derived.vmg >= 0 ? '+' : ''}${derived.vmg.toFixed(1)} kn`;

  const awaRounded = String(Math.round(Math.abs(derived.awa.angle)));
  $('awaValue').textContent = awaRounded;
  if ($('miniAwa')) $('miniAwa').textContent = awaRounded;
  const awaSideEl = $('awaSide');
  if (Math.abs(derived.awa.angle) < 3) {
    awaSideEl.textContent = '正對船首';
    awaSideEl.style.color = 'var(--amber)';
  } else if (derived.awa.angle > 0) {
    awaSideEl.textContent = '由右舷吹來';
    awaSideEl.style.color = 'var(--stbd)';
  } else {
    awaSideEl.textContent = '由左舷吹來';
    awaSideEl.style.color = 'var(--port)';
  }
  $('awsValue').textContent = derived.awa.speed.toFixed(1);

  const heelRounded = String(Math.round(heel));
  $('heelValue').textContent = heelRounded;
  if ($('miniHeel')) $('miniHeel').textContent = heelRounded;
  if ($('miniAutoBtn')) {
    $('miniAutoBtn').classList.toggle('active', state.auto);
    $('miniAutoBtn').setAttribute('aria-pressed', String(state.auto));
    $('miniAutoBtn').textContent = state.auto ? '自動調帆' : '手動調帆';
  }
  if ($('miniWindOut')) $('miniWindOut').textContent = `${Math.round(state.windSpeed)}kn`;
  if ($('miniMainOut')) $('miniMainOut').textContent = `${Math.round(state.main)}°`;
  if ($('miniJibOut')) $('miniJibOut').textContent = `${Math.round(state.jib)}°`;
  if ($('miniReefBtn')) {
    $('miniReefBtn').textContent = state.reef === 0 ? '全帆' : state.reef === 1 ? '1段縮帆' : '2段縮帆';
  }
  $('heelIcon').style.transform = `rotate(${(tackSide * heel).toFixed(1)}deg)`;
  $('heelMessage').textContent =
    heel < 5
      ? '平穩直立'
      : heel < 16
      ? '舒適平衡'
      : heel < 23
      ? '微傾高效'
      : '側傾過大·建議縮帆';

  $('situationLabel').textContent = `${derived.point.name} · 調帆重點`;
  $('situationTip').textContent = derived.point.tip;

  $('maneuverOverlay').hidden = !maneuver || !!maneuver.tactical;
  $('tack').disabled = !!maneuver || !!pendingManeuver;
  $('gybe').disabled = !!maneuver || !!pendingManeuver;
  $('spinDemo').disabled = !!maneuver || !!pendingManeuver;

  if ($('voyageTack') && $('voyageGybe') && $('voyageHeadUp')) {
    const busy = !!maneuver || !!pendingManeuver;
    const absTwaCur = Math.abs(derived.twa);
    $('voyageTack').disabled = busy;
    $('voyageGybe').disabled = busy;
    $('voyageHeadUp').disabled = busy;
    $('voyageTack').classList.toggle('dimmed', absTwaCur > 98);
    $('voyageGybe').classList.toggle('dimmed', absTwaCur < 82);
  }

  const spinFloating = $('spinFloating');
  if (movingSpin) {
    spinFloating.hidden = false;
    spinFloating.textContent = on
      ? `升球帆中：${pose.phase.toUpperCase()} 階段`
      : `收球帆中：${pose.phase.toUpperCase()} 階段`;
  } else {
    spinFloating.hidden = true;
  }

  if ($('rcLeftReadout')) {
    $('rcLeftReadout').textContent = activeLab?.sailLocked
      ? `${Math.round(state.main)}° (鎖定)`
      : `${Math.round(state.main)}°`;
  }
  if ($('rcRightReadout')) {
    const rDeg = Math.round(state.rudderAngle || 0);
    const brakePct = Math.round(derived.rudderBrakePct || 0);
    $('rcRightReadout').textContent =
      brakePct > 4 ? `${rDeg > 0 ? '+' : ''}${rDeg}° · 煞車 -${brakePct}%` : `${rDeg > 0 ? '+' : ''}${rDeg}°`;
  }
  if (activeLab?.rudderBrakeDemo && voyageSession?.active && !maneuver) {
    const rDeg = Math.round(state.rudderAngle || 0);
    const brakePct = Math.round(derived.rudderBrakePct || 0);
    $('maneuverNote').textContent =
      brakePct > 4
        ? `實驗 C 煞車監測：舵角 ${rDeg > 0 ? '+' : ''}${rDeg}° · 煞車阻力 -${brakePct}% · 船速 ${state.speed.toFixed(1)} kn`
        : `實驗 C 煞車監測：舵角 ${rDeg > 0 ? '+' : ''}${rDeg}° · 無顯著煞車阻力 · 船速 ${state.speed.toFixed(1)} kn`;
  }

  if (typeof updateLessonMission === 'function') {
    updateLessonMission();
  }
}

// ============================================================================
// Animation Loop
// ============================================================================

let lastTime = performance.now();
let uiAccumulator = 0;
let deformAccumulator = 0;
let rafId = null;
let lastSyncedMain = state.main;
let lastSyncedJib = state.jib;
let lastSyncedHeading = state.heading;
let lastSyncedHoist = state.spinHoist;
let lastSyncedWindSpeed = state.windSpeed;
let lastSyncedWindFrom = state.windFrom;

// Reusable scratch vectors for updateVectors (zero per-frame allocations)
const _trueDir = new THREE.Vector3();
const _appDir = new THREE.Vector3();
const _fwdVec = new THREE.Vector3(0, 0, -1);
const _sideVec = new THREE.Vector3();
const _totDir = new THREE.Vector3();

function updateVectors(dt) {
  const blowX = -Math.sin(state.windFrom * DEG2RAD);
  const blowZ = Math.cos(state.windFrom * DEG2RAD);
  _trueDir.set(blowX, 0, blowZ).normalize();

  trueArrows.visible = showTrue && state.windSpeed > 0.5;
  if (trueArrows.visible) {
    const len = clamp(1.8 + state.windSpeed * 0.16, 1.8, 5.5);
    trueArrowList.forEach((a) => {
      a.setDirection(_trueDir);
      a.setLength(len, 0.6, 0.28);
    });
  }

  const appFromDeg = wrap360(state.heading + derived.awa.angle);
  _appDir.set(-Math.sin(appFromDeg * DEG2RAD), 0, Math.cos(appFromDeg * DEG2RAD)).normalize();
  apparentArrows.visible = showApparent && derived.awa.speed > 0.5;
  if (apparentArrows.visible) {
    const len = clamp(1.8 + derived.awa.speed * 0.16, 1.8, 5.5);
    appArrowList.forEach((a) => {
      a.setDirection(_appDir);
      a.setLength(len, 0.6, 0.28);
    });
  }

  forceGroup.visible = showForces && derived.forces.totalForce > 0.05;
  if (forceGroup.visible) {
    const { thrust, sideForce, totalForce } = derived.forces;
    const scale = 4.5;
    thrustArrow.visible = thrust > 0.04;
    if (thrustArrow.visible) {
      thrustArrow.setDirection(_fwdVec);
      thrustArrow.setLength(Math.max(0.6, thrust * scale), 0.55, 0.26);
    }
    sideArrow.visible = Math.abs(sideForce) > 0.04;
    if (sideArrow.visible) {
      _sideVec.set(Math.sign(sideForce), 0, 0);
      sideArrow.setDirection(_sideVec);
      sideArrow.setLength(Math.max(0.6, Math.abs(sideForce) * scale), 0.55, 0.26);
    }
    _totDir.set(sideForce, 0, -thrust).normalize();
    totalForceArrow.setDirection(_totDir);
    totalForceArrow.setLength(Math.max(0.6, totalForce * scale), 0.6, 0.28);
  }

  traces.visible = state.windSpeed > 0.5 && !reducedMotion;
  if (traces.visible) {
    const moveDist = clamp(state.windSpeed * 0.45, 2, 14) * dt;
    const arr = traceGeo.attributes.position.array;
    const tailLen = 1.6 + state.windSpeed * 0.06;
    for (let i = 0; i < TRACE_COUNT; i++) {
      const s = traceSeeds[i];
      s.x += blowX * moveDist;
      s.z += blowZ * moveDist;
      if (s.x > 16) s.x -= 32;
      if (s.x < -16) s.x += 32;
      if (s.z > 16) s.z -= 32;
      if (s.z < -16) s.z += 32;

      const base = i * 6;
      arr[base] = s.x;
      arr[base + 1] = s.y;
      arr[base + 2] = s.z;
      arr[base + 3] = s.x - blowX * tailLen;
      arr[base + 4] = s.y;
      arr[base + 5] = s.z - blowZ * tailLen;
    }
    traceGeo.attributes.position.needsUpdate = true;
  }
}

const projVec = new THREE.Vector3();
function updateLabels(spinCorners) {
  labelNodes.forEach(({ el, pos }, i) => {
    const isUnderWater = i === 4 || i === 5;
    const isJibBlocked = i === 1 && (state.spinnaker || state.spinHoist > 0.01);
    if (!showLabels || (!hullView && isUnderWater) || isJibBlocked) {
      el.hidden = true;
      return;
    }
    projVec.copy(pos);
    heelGroup.localToWorld(projVec);
    projVec.project(camera);
    const inFront = projVec.z > -1 && projVec.z < 1;
    el.hidden = !inFront;
    if (inFront) {
      el.style.left = `${(projVec.x * 0.5 + 0.5) * wrap.clientWidth}px`;
      el.style.top = `${(-projVec.y * 0.5 + 0.5) * wrap.clientHeight}px`;
    }
  });

  const movingSpin = state.spinHoist > 0 && state.spinHoist < 1;
  if (movingSpin) {
    projVec.set(SPIN_HATCH[0], SPIN_HATCH[1] + 0.4, SPIN_HATCH[2]);
    heelGroup.localToWorld(projVec).project(camera);
    const visible = projVec.z > -1 && projVec.z < 1;
    spinHatchLabel.hidden = !visible;
    if (visible) {
      spinHatchLabel.style.left = `${(projVec.x * 0.5 + 0.5) * wrap.clientWidth}px`;
      spinHatchLabel.style.top = `${(-projVec.y * 0.5 + 0.5) * wrap.clientHeight}px`;
    }
  } else {
    spinHatchLabel.hidden = true;
  }

  const showCorners = state.spinHoist > 0 && (movingSpin || showLabels);
  spinCornerNodes.forEach((el, i) => {
    if (!showCorners || !spinCorners) {
      el.hidden = true;
      return;
    }
    const c = spinCorners[i];
    projVec.set(c[0], c[1] + 0.35, c[2]);
    heelGroup.localToWorld(projVec).project(camera);
    const visible = projVec.z > -1 && projVec.z < 1;
    el.hidden = !visible;
    if (visible) {
      el.style.left = `${(projVec.x * 0.5 + 0.5) * wrap.clientWidth}px`;
      el.style.top = `${(-projVec.y * 0.5 + 0.5) * wrap.clientHeight}px`;
    }
  });
}

function frame(now) {
  if (document.hidden) {
    rafId = null;
    return;
  }
  rafId = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  time += dt;

  const simScale = voyageSession && voyageSession.active ? voyageSession.timeScale : simTimeScale;
  const effDt = dt * simScale;
  const wasManeuvering = !!maneuver;
  stepManeuver(effDt);
  if (wasManeuvering && !maneuver) {
    soundFX.success();
    forceDeform = true;
  }

  const prevHoist = state.spinHoist;
  state.spinHoist = clamp(state.spinHoist + (state.spinnaker ? 1 : -1) * (dt / 8), 0, 1);
  if (prevHoist !== state.spinHoist) {
    forceDeform = true;
    if (state.spinHoist === 0 || state.spinHoist === 1) {
      spinFromPose = null;
      soundFX.success();
      if (pendingManeuver === 'tack' && state.spinHoist === 0) {
        pendingManeuver = null;
        startManeuver('tack');
      } else if (pendingManeuver === 'gybe' && state.spinHoist === 1) {
        pendingManeuver = null;
        startManeuver('gybe');
      }
    }
  }

  derived = evaluateSailingState(state);

  if (state.auto) {
    let targetMain = derived.ideal.main;
    let targetJib = derived.ideal.jib;
    if (maneuver?.kind === 'gybe') {
      const mp = clamp(maneuver.t / maneuver.duration, 0, 1);
      if (mp < 0.3) targetMain = THREE.MathUtils.lerp(derived.ideal.main, 4, mp / 0.3);
      else if (mp < 0.72) targetMain = 4;
      else targetMain = THREE.MathUtils.lerp(4, derived.ideal.main, clamp((mp - 0.72) / 0.28, 0, 1));
    }
    state.main = clamp(targetMain - state.traveller, 0, 85);
    state.jib = clamp(targetJib, 5, 80);
  }

  state.speed += (derived.targetSpeed - state.speed) * clamp(effDt * 2.2, 0, 1);
  heel += (derived.heel - heel) * clamp(effDt * 3.0, 0, 1);

  const targetBoomRad = clamp((state.main + state.traveller) * DEG2RAD, 0, 85 * DEG2RAD);
  const targetJibRad = clamp(state.jib * DEG2RAD, 5 * DEG2RAD, 80 * DEG2RAD);
  boomAngle += (targetBoomRad - boomAngle) * clamp(dt * 6.0, 0, 1);
  jibAngle += (targetJibRad - jibAngle) * clamp(dt * 6.0, 0, 1);

  headingGroup.rotation.y = -state.heading * DEG2RAD;
  heelGroup.rotation.z = tackSide * heel * DEG2RAD;
  if (!reducedMotion) {
    heelGroup.position.y = Math.sin(time * 1.45) * 0.045;
    heelGroup.rotation.x = Math.cos(time * 1.15) * 0.012;
  }

  const prevHeadingForRate = state.heading;
  const rudderInput = helmSteerDir !== 0 ? helmSteerDir : rcRudderInput;
  const rudderTarget = maneuver
    ? Math.sign(maneuver.delta) * 0.42 * Math.sin(Math.PI * clamp(maneuver.t / maneuver.duration, 0, 1))
    : rudderInput !== 0
      ? -rudderInput * 0.56
      : 0;
  vessel.rudderRig.rotation.y += (rudderTarget - vessel.rudderRig.rotation.y) * clamp(dt * 5, 0, 1);

  if (Math.abs(rudderInput) > 0.02) {
    cancelManeuver();
    state.heading = wrap360(state.heading + rudderInput * 32 * effDt);
    derived = evaluateSailingState(state);
    if (Math.abs(derived.twa) > 1.2 && Math.abs(derived.twa) < 178.8) {
      tackSide = Math.sign(derived.twa);
    }
  }
  state.rudderAngle = vessel.rudderRig.rotation.y / DEG2RAD;
  state.turnRate = dt > 0 ? Math.abs(wrap180(state.heading - prevHeadingForRate)) / dt : 0;

  vessel.mainRig.rotation.y = -tackSide * boomAngle;
  vessel.jibRig.quaternion.setFromAxisAngle(vessel.jibAxis, -tackSide * jibAngle);

  const jibVisible = state.spinHoist < 0.01 && !state.spinnaker;
  vessel.jibRig.visible = jibVisible;
  vessel.jibSheet.visible = jibVisible;

  // Throttle sail mesh deformation & normal recomputation to ~30 Hz (or immediate on user edit)
  deformAccumulator += dt;
  const doDeform = forceDeform || deformAccumulator >= 0.033;
  if (doDeform) {
    deformAccumulator = 0;
    forceDeform = false;
    vessel.updateMainsail({
      tackSide,
      camber: state.camber,
      twist: state.twist,
      reef: state.reef,
      quality: derived.quality,
      windSpeed: state.windSpeed,
      time: reducedMotion ? 0 : time,
    });

    if (jibVisible) {
      vessel.updateJib({
        tackSide,
        camber: state.camber,
        twist: state.twist,
        jibStatus: derived.jibStatus,
        windSpeed: state.windSpeed,
        time: reducedMotion ? 0 : time,
      });
    }
  }

  vessel.updateRopes({
    boomAngleRad: boomAngle,
    jibAngleRad: jibAngle,
    tackSide,
    travellerDeg: state.traveller,
  });

  if (!maneuver?.spin) {
    spinSide = tackSide;
    spinClew = getRestClew(spinSide, state.spinSheet);
    spinStartSide = spinSide;
    spinStartClew = spinClew;
  }
  const fullness = clamp(
    derived.spinAdvice.power * derived.spinTrim.quality * (maneuver?.spin ? 1 - 0.85 * Math.sin(Math.PI * spinProgress) : 1),
    0.08,
    1
  );
  const spinCorners = vessel.spinRig.update({
    hoist: state.spinHoist,
    clew: spinClew,
    side: spinSide,
    fullness,
    time: reducedMotion ? 0 : time,
    route: maneuver?.route || state.spinRoute,
    progress: spinProgress,
    startSide: spinStartSide,
    startClew: spinStartClew,
    showPath: activeTab === 'spin' || !!maneuver?.spin,
    showCorners: state.spinHoist > 0 && (state.spinHoist < 1 || showLabels),
    pose: getSpinPose(),
    deform: doDeform,
  });

  const hRad = state.heading * DEG2RAD;
  const fwdX = Math.sin(hRad);
  const fwdZ = -Math.cos(hRad);
  const vVisual = state.speed * 0.78;
  if (!reducedMotion && vVisual > 0.02) {
    waterUniforms.uTravel.value.x = (waterUniforms.uTravel.value.x + fwdX * vVisual * effDt) % 64;
    waterUniforms.uTravel.value.y = (waterUniforms.uTravel.value.y + fwdZ * vVisual * effDt) % 64;
    waterUniforms.uWakePhase.value = (waterUniforms.uWakePhase.value + vVisual * 2.6 * effDt) % (Math.PI * 20);
  }

  // Update surface foam streaks flowing bow-to-stern past the hull
  foamStreaks.visible = !hullView && !reducedMotion;
  if (foamStreaks.visible) {
    const move = vVisual * effDt;
    const streakLen = 0.25 + clamp(state.speed * 0.24, 0, 2.0);
    const fArr = foamGeo.attributes.position.array;
    foamStreaks.material.opacity = clamp(0.18 + state.speed * 0.055, 0.18, 0.62);
    for (let i = 0; i < FOAM_COUNT; i++) {
      const s = foamSeeds[i];
      s.x -= fwdX * move;
      s.z -= fwdZ * move;
      if (s.x > 22) s.x -= 44;
      if (s.x < -22) s.x += 44;
      if (s.z > 22) s.z -= 44;
      if (s.z < -22) s.z += 44;
      const base = i * 6;
      fArr[base] = s.x;
      fArr[base + 1] = 0.05;
      fArr[base + 2] = s.z;
      fArr[base + 3] = s.x - fwdX * streakLen;
      fArr[base + 4] = 0.05;
      fArr[base + 5] = s.z - fwdZ * streakLen;
    }
    foamGeo.attributes.position.needsUpdate = true;
  }

  const inVoyage = !!(voyageSession && voyageSession.active);
  if (derived.noGo && !inVoyage && !maneuver) {
    noGoDuration += dt;
  } else {
    noGoDuration = 0;
  }
  const noGoPill = $('noGoRecoveryPill');
  if (noGoPill) {
    noGoPill.hidden = !(noGoDuration > 1.5 && !inVoyage && !maneuver);
  }

  if (inVoyage) {
    practiceMarks.group.visible = false;
    stepVoyageFrame(dt);
  } else {
    if (vVisual > 0.01) {
      practiceWorldX += fwdX * vVisual * effDt;
      practiceWorldZ += fwdZ * vVisual * effDt;
      const lastPt = freeTrack[freeTrack.length - 1];
      if (!lastPt || Math.hypot(practiceWorldX - lastPt.x, practiceWorldZ - lastPt.z) >= 2.2) {
        freeTrack.push({ x: practiceWorldX, z: practiceWorldZ });
        if (freeTrack.length > 280) freeTrack.shift();
      }
    }
    freeChartAcc += dt;
    if (freeChartAcc >= 0.16) {
      freeChartAcc = 0;
      renderFreeChart();
    }
    practiceMarks.group.visible = showSeaMarks && !hullView;
    if (practiceMarks.group.visible) {
      const list = practiceMarks.items;
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        const rx = wrapRelativeOffset(m.baseX, practiceWorldX, PRACTICE_MARK_SPAN);
        const rz = wrapRelativeOffset(m.baseZ, practiceWorldZ, PRACTICE_MARK_SPAN);
        m.mesh.position.x = rx;
        m.mesh.position.z = rz;
        if (!m.isRock && !reducedMotion) {
          m.mesh.position.y = Math.sin(time * 1.65 + m.phase) * 0.14;
          m.mesh.rotation.z = Math.sin(time * 1.25 + m.phase) * 0.045;
        }
      }
    }
  }

  noGoGroup.rotation.y = -state.windFrom * DEG2RAD;
  waterUniforms.uTime.value = reducedMotion ? 0 : time;
  waterUniforms.uSpeed.value = state.speed;
  waterUniforms.uHeadingRad.value = hRad;

  updateVectors(dt);
  vessel.updateAirflow(state, derived, reducedMotion ? 0 : time);

  if (cameraTween) {
    cameraTween.t += dt / cameraTween.duration;
    const p = clamp(cameraTween.t, 0, 1);
    const ease = p * p * (3 - 2 * p);
    camera.position.lerpVectors(cameraTween.startPos, cameraTween.endPos, ease);
    controls.target.lerpVectors(cameraTween.startTarget, cameraTween.endTarget, ease);
    if (p >= 1) cameraTween = null;
  } else if (followStern && !maneuver && (activeViewMode === 'orbit' || activeViewMode === 'top')) {
    computeViewPose(activeViewMode, state.heading, _followPos, _followLook);
    if (reducedMotion) {
      camera.position.copy(_followPos);
      controls.target.copy(_followLook);
    } else {
      const k = clamp(dt * 4.5, 0, 1);
      camera.position.lerp(_followPos, k);
      controls.target.lerp(_followLook, k);
    }
  }
  controls.update();

  updateLabels(spinCorners);
  renderer.render(scene, camera);

  // Dirty-tracked DOM sync so idle frames skip input style mutations
  uiAccumulator += dt;
  if (uiAccumulator >= 0.08) {
    uiAccumulator = 0;
    const changed =
      Math.abs(state.main - lastSyncedMain) >= 0.2 ||
      Math.abs(state.jib - lastSyncedJib) >= 0.2 ||
      Math.abs(state.heading - lastSyncedHeading) >= 0.2 ||
      Math.abs(state.spinHoist - lastSyncedHoist) >= 0.01 ||
      Math.abs(state.windSpeed - lastSyncedWindSpeed) >= 0.5 ||
      Math.abs(state.windFrom - lastSyncedWindFrom) >= 0.5;
    if (changed) {
      lastSyncedMain = state.main;
      lastSyncedJib = state.jib;
      lastSyncedHeading = state.heading;
      lastSyncedHoist = state.spinHoist;
      lastSyncedWindSpeed = state.windSpeed;
      lastSyncedWindFrom = state.windFrom;
      syncInputs();
    }
    updateReadouts();
    if (ambientEnabled) updateAmbientAudio();
  }
}

function handleResize() {
  const w = wrap.clientWidth;
  const h = wrap.clientHeight;
  if (w > 0 && h > 0) {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarsePointer ? 1.5 : 2));
    renderer.setSize(w, h, false);
  }
}

const resizeObserver = new ResizeObserver(handleResize);
resizeObserver.observe(wrap);
let orientResizeTimer = null;
window.addEventListener('orientationchange', () => {
  handleResize();
  clearTimeout(orientResizeTimer);
  orientResizeTimer = setTimeout(handleResize, 120);
});

document.addEventListener('visibilitychange', () => {
  resetTransientInput();
  if (document.hidden) {
    if (audioCtx && audioCtx.state === 'running') {
      audioCtx.suspend().catch(() => {});
    }
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  } else {
    if ((soundEnabled || ambientEnabled) && audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    lastTime = performance.now();
    if (rafId === null) rafId = requestAnimationFrame(frame);
  }
});

syncInputs();
updateReadouts();

// ============================================================================
// Coastal Passage / Long-Distance Voyage Challenge Integration
// ============================================================================

let voyageSession = null;
let voyageWorld = null;
let voyageBackupState = null;
let voyageAlertTimer = null;
let voyageChartAcc = 0;

function formatVoyageClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function showVoyageAlert(msg, kind = 'info', durationMs = 4200) {
  const box = $('voyageAlert');
  if (!box) return;
  box.textContent = msg;
  box.classList.remove('danger', 'good');
  if (kind === 'danger') box.classList.add('danger');
  else if (kind === 'good') box.classList.add('good');
  box.hidden = false;
  if (voyageAlertTimer) clearTimeout(voyageAlertTimer);
  voyageAlertTimer = setTimeout(() => {
    box.hidden = true;
  }, durationMs);
}

function updateVoyageHudReadouts(distNm, bearingDeg) {
  if (!voyageSession) return;
  const route = voyageSession.route;
  const wp = route.waypoints[Math.min(voyageSession.wpIndex, route.waypoints.length - 1)];
  $('voyageRouteBadge').textContent = route.code;
  $('voyageWpLabel').textContent = voyageSession.rcPool
    ? `第 ${voyageSession.rcPool.lap}/${voyageSession.rcPool.totalLaps} 圈 · ${wp.id}`
    : `${wp.id} · ${wp.label}`;
  $('voyageDist').textContent = distNm.toFixed(2);
  $('voyageBrg').textContent = `${String(Math.round(bearingDeg)).padStart(3, '0')}°`;
  $('voyageTime').textContent = formatVoyageClock(voyageSession.elapsedSec);
  $('voyageGroundings').textContent = String(
    voyageSession.rcPool ? voyageSession.rcPool.penalties : voyageSession.groundings
  );
}

function renderFreeChart() {
  const svg = $('voyageChartSvg');
  if (!svg) return;
  if ($('voyageChartTitle')) $('voyageChartTitle').textContent = '自由航跡圖 · CHARTPLOTTER';
  if ($('clearFreeTrackBtn')) $('clearFreeTrackBtn').hidden = false;
  if ($('voyageChartProgress')) $('voyageChartProgress').hidden = true;

  let minX = practiceWorldX - 45;
  let maxX = practiceWorldX + 45;
  let minZ = practiceWorldZ - 45;
  let maxZ = practiceWorldZ + 45;
  for (let i = 0; i < freeTrack.length; i++) {
    const pt = freeTrack[i];
    if (pt.x - 16 < minX) minX = pt.x - 16;
    if (pt.x + 16 > maxX) maxX = pt.x + 16;
    if (pt.z - 16 < minZ) minZ = pt.z - 16;
    if (pt.z + 16 > maxZ) maxZ = pt.z + 16;
  }

  const W = 240;
  const H = 210;
  const pad = 16;
  const spanX = Math.max(90, maxX - minX);
  const spanZ = Math.max(90, maxZ - minZ);
  const scale = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanZ);
  const offX = (W - spanX * scale) * 0.5 - minX * scale;
  const offZ = (H - spanZ * scale) * 0.5 - minZ * scale;

  const px = (wx) => (wx * scale + offX).toFixed(1);
  const pz = (wz) => (wz * scale + offZ).toFixed(1);

  const parts = [];
  for (let gx = 40; gx < W; gx += 40) {
    parts.push(`<line x1="${gx}" y1="0" x2="${gx}" y2="${H}" stroke="rgba(56,214,245,0.08)" stroke-width="0.8"/>`);
  }
  for (let gz = 40; gz < H; gz += 40) {
    parts.push(`<line x1="0" y1="${gz}" x2="${W}" y2="${gz}" stroke="rgba(56,214,245,0.08)" stroke-width="0.8"/>`);
  }

  if (showSeaMarks && practiceMarks?.items) {
    practiceMarks.items.forEach((m) => {
      const rx = wrapRelativeOffset(m.baseX, practiceWorldX, PRACTICE_MARK_SPAN);
      const rz = wrapRelativeOffset(m.baseZ, practiceWorldZ, PRACTICE_MARK_SPAN);
      const mx = px(practiceWorldX + rx);
      const mz = pz(practiceWorldZ + rz);
      const col = m.isRock ? '#8fb0c2' : '#ffb443';
      parts.push(`<circle cx="${mx}" cy="${mz}" r="2.6" fill="${col}" fill-opacity="0.75" stroke="#06131f" stroke-width="0.8"/>`);
    });
  }

  if (freeTrack.length > 1) {
    const tPts = freeTrack.map((p) => `${px(p.x)},${pz(p.z)}`).join(' ');
    parts.push(`<polyline points="${tPts}" fill="none" stroke="#38d6f5" stroke-width="1.8" stroke-linecap="round"/>`);
  }

  const bx = Number(px(practiceWorldX));
  const bz = Number(pz(practiceWorldZ));
  const hRad = state.heading * DEG2RAD;
  const vx = (bx + Math.sin(hRad) * 24).toFixed(1);
  const vz = (bz - Math.cos(hRad) * 24).toFixed(1);
  parts.push(`<line x1="${bx}" y1="${bz}" x2="${vx}" y2="${vz}" stroke="#e9f4fa" stroke-opacity="0.7" stroke-dasharray="2 2" stroke-width="1.1"/>`);
  parts.push(
    `<g transform="translate(${bx} ${bz}) rotate(${state.heading.toFixed(1)})"><polygon points="0,-6.5 4.2,5.2 0,3 -4.2,5.2" fill="#e9f4fa" stroke="#06131f" stroke-width="0.9"/></g>`
  );

  // North & True Wind indicators
  parts.push('<text x="10" y="15" fill="#8fb0c2" font-size="9" font-family="JetBrains Mono, monospace">N ↑</text>');
  const wBlowDeg = wrap360(state.windFrom + 180);
  parts.push(
    `<g transform="translate(222 18) rotate(${wBlowDeg.toFixed(1)})"><line x1="0" y1="-8" x2="0" y2="8" stroke="#38d6f5" stroke-width="1.6"/><polygon points="0,10 -3,4 3,4" fill="#38d6f5"/></g>`
  );

  svg.innerHTML = parts.join('');
}

function renderVoyageChart() {
  if (!voyageSession) return;
  const svg = $('voyageChartSvg');
  if (!svg) return;
  const route = voyageSession.route;

  // Compute bounding box covering origin, waypoints, islands, and squall
  let minX = -30;
  let maxX = 30;
  let minZ = -40;
  let maxZ = 30;
  route.waypoints.forEach((wp) => {
    minX = Math.min(minX, wp.x - wp.radius - 10);
    maxX = Math.max(maxX, wp.x + wp.radius + 10);
    minZ = Math.min(minZ, wp.z - wp.radius - 10);
    maxZ = Math.max(maxZ, wp.z + wp.radius + 10);
  });
  route.islands.forEach((isl) => {
    minX = Math.min(minX, isl.x - isl.r - 12);
    maxX = Math.max(maxX, isl.x + isl.r + 12);
    minZ = Math.min(minZ, isl.z - isl.r - 12);
    maxZ = Math.max(maxZ, isl.z + isl.r + 12);
  });
  minX = Math.min(minX, voyageSession.x - 18);
  maxX = Math.max(maxX, voyageSession.x + 18);
  minZ = Math.min(minZ, voyageSession.z - 18);
  maxZ = Math.max(maxZ, voyageSession.z + 18);

  const W = 240;
  const H = 210;
  const pad = 16;
  const spanX = Math.max(80, maxX - minX);
  const spanZ = Math.max(80, maxZ - minZ);
  const scale = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanZ);
  const offX = (W - spanX * scale) * 0.5 - minX * scale;
  const offZ = (H - spanZ * scale) * 0.5 - minZ * scale;

  const px = (wx) => (wx * scale + offX).toFixed(1);
  const pz = (wz) => (wz * scale + offZ).toFixed(1);

  const parts = [];
  // Subtle nautical grid
  for (let gx = 40; gx < W; gx += 40) {
    parts.push(`<line x1="${gx}" y1="0" x2="${gx}" y2="${H}" stroke="rgba(56,214,245,0.08)" stroke-width="0.8"/>`);
  }
  for (let gz = 40; gz < H; gz += 40) {
    parts.push(`<line x1="0" y1="${gz}" x2="${W}" y2="${gz}" stroke="rgba(56,214,245,0.08)" stroke-width="0.8"/>`);
  }

  // Squall warning zone
  if (route.squall) {
    const sr = (route.squall.r * scale).toFixed(1);
    parts.push(
      `<circle cx="${px(route.squall.x)}" cy="${pz(route.squall.z)}" r="${sr}" fill="rgba(56,214,245,0.08)" stroke="rgba(56,214,245,0.45)" stroke-dasharray="4 3" stroke-width="1"/>`
    );
  }

  // Rhumb legs
  let legPts = `${px(0)},${pz(0)}`;
  route.waypoints.forEach((wp) => {
    legPts += ` ${px(wp.x)},${pz(wp.z)}`;
  });
  parts.push(`<polyline points="${legPts}" fill="none" stroke="rgba(143,176,194,0.34)" stroke-dasharray="3 3" stroke-width="1.2"/>`);

  // Islands & shallow shoal shelves
  route.islands.forEach((isl) => {
    const cx = px(isl.x);
    const cz = pz(isl.z);
    const shoalR = ((isl.r + 7) * scale).toFixed(1);
    const rockR = Math.max(3.5, isl.r * 0.72 * scale).toFixed(1);
    parts.push(`<circle cx="${cx}" cy="${cz}" r="${shoalR}" fill="rgba(59,134,134,0.28)" stroke="rgba(255,180,67,0.35)" stroke-width="0.9"/>`);
    parts.push(`<circle cx="${cx}" cy="${cz}" r="${rockR}" fill="#4a5b51" stroke="#c2ab7a" stroke-width="1"/>`);
  });

  // Traveled track
  if (voyageSession.trail.length > 1) {
    const tPts = voyageSession.trail.map((p) => `${px(p.x)},${pz(p.z)}`).join(' ');
    parts.push(`<polyline points="${tPts}" fill="none" stroke="#38d6f5" stroke-width="1.8" stroke-linecap="round"/>`);
  }

  // Waypoints
  route.waypoints.forEach((wp, idx) => {
    const cx = px(wp.x);
    const cz = pz(wp.z);
    const done = idx < voyageSession.wpIndex;
    const isTarget = idx === voyageSession.wpIndex;
    const color = done ? '#2ee6a6' : wp.isFinish ? '#2ee6a6' : isTarget ? '#ffb443' : '#8fb0c2';
    if (isTarget) {
      parts.push(`<circle cx="${cx}" cy="${cz}" r="9" fill="none" stroke="${color}" stroke-opacity="0.55" stroke-width="1.4"/>`);
    }
    parts.push(`<circle cx="${cx}" cy="${cz}" r="${isTarget ? 4.4 : 3.2}" fill="${color}" stroke="#06131f" stroke-width="1"/>`);
    parts.push(`<text x="${Number(cx) + 6}" y="${Number(cz) + 3}" fill="${color}" font-size="8.5" font-family="JetBrains Mono, monospace">${wp.id}</text>`);
  });

  // Boat icon & projected heading vector
  const bx = Number(px(voyageSession.x));
  const bz = Number(pz(voyageSession.z));
  const hRad = state.heading * DEG2RAD;
  const vx = (bx + Math.sin(hRad) * 24).toFixed(1);
  const vz = (bz - Math.cos(hRad) * 24).toFixed(1);
  parts.push(`<line x1="${bx}" y1="${bz}" x2="${vx}" y2="${vz}" stroke="#e9f4fa" stroke-opacity="0.7" stroke-dasharray="2 2" stroke-width="1.1"/>`);
  parts.push(
    `<g transform="translate(${bx} ${bz}) rotate(${state.heading.toFixed(1)})"><polygon points="0,-6.5 4.2,5.2 0,3 -4.2,5.2" fill="#e9f4fa" stroke="#06131f" stroke-width="0.9"/></g>`
  );

  // North indicator
  parts.push('<text x="10" y="15" fill="#8fb0c2" font-size="9" font-family="JetBrains Mono, monospace">N ↑</text>');

  svg.innerHTML = parts.join('');
  $('voyageChartProgress').textContent = `${Math.min(voyageSession.wpIndex, route.waypoints.length)} / ${route.waypoints.length} 標`;
}

function showVoyageDebrief(summary) {
  resetTransientInput();
  soundFX.success();
  const route = voyageSession.route;
  const starsText = '★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars);
  const gradeNote = summary.stars === 3
    ? '完美航行！零觸礁且掌握極佳搶風與調帆速度。'
    : summary.stars === 2
      ? '表現穩健！若能再減少淺灘觸礁或縮短換舷掉速可拿下三星。'
      : '成功完成航線！試著提前繞開礁岩並善用 2× 觀察長距離風向線。';

  $('voyagePickerView').hidden = true;
  $('voyageDebriefView').hidden = false;
  $('voyageDebriefTitle').textContent = `${route.title} · 完成！`;
  $('voyageDebriefBody').innerHTML = `
    <div class="voyage-stars" aria-label="獲得 ${summary.stars} 顆星">${starsText}</div>
    <p style="margin: 0 0 12px; font-size: 13.5px; color: var(--muted); line-height: 1.55;">${gradeNote}</p>
    <div class="voyage-debrief-grid">
      <div class="voyage-stat-cell"><small>總航時 (標準 ${formatVoyageClock(route.parSec)})</small><b>${formatVoyageClock(summary.elapsedSec)}</b></div>
      <div class="voyage-stat-cell"><small>實航距離</small><b>${summary.distanceNm.toFixed(2)} NM</b></div>
      <div class="voyage-stat-cell"><small>淺灘觸礁</small><b>${summary.groundings} 次</b></div>
      <div class="voyage-stat-cell"><small>最高船速</small><b>${summary.peakSpeed.toFixed(1)} kn</b></div>
      <div class="voyage-stat-cell"><small>最大側傾</small><b>${Math.round(summary.peakHeel)}°</b></div>
      <div class="voyage-stat-cell"><small>換舷次數</small><b>${summary.tacksCount} 次</b></div>
    </div>
    <div class="voyage-debrief-actions">
      <button id="voyageReplayBtn" class="voyage-go-btn" type="button">再挑戰一次</button>
      <button id="voyageSwitchBtn" class="voyage-secondary-btn" type="button">選擇其他航線</button>
      <button id="voyageDoneBtn" class="voyage-secondary-btn" type="button">返回自由模擬</button>
    </div>
  `;

  $('voyageReplayBtn').onclick = () => {
    soundFX.click();
    startVoyage(route.id);
  };
  $('voyageSwitchBtn').onclick = () => {
    soundFX.click();
    openVoyagePicker();
  };
  $('voyageDoneBtn').onclick = () => {
    soundFX.click();
    $('voyageDialog').close();
    exitVoyage(true);
  };

  const dlg = $('voyageDialog');
  if (!dlg.open) dlg.showModal();
}

function updateVoyageMarks(dt) {
  if (!voyageWorld || !voyageSession) return;
  const curIdx = voyageSession.wpIndex;
  voyageWorld.markMeshes.forEach((m, i) => {
    const isTarget = i === curIdx;
    const isDone = i < curIdx;
    m.ringMat.opacity = isTarget ? 0.55 + 0.35 * Math.sin(time * 4.5) : isDone ? 0.14 : 0.25;
    m.beaconMat.emissiveIntensity = isTarget ? 1.25 : isDone ? 0.2 : 0.65;
    if (isTarget) {
      const s = 1 + 0.12 * Math.sin(time * 4.5);
      m.ringMesh.scale.set(s, s, 1);
    } else {
      m.ringMesh.scale.set(1, 1, 1);
    }
    if (!reducedMotion) {
      m.group.position.y = Math.sin(time * 1.6 + i * 1.4) * 0.16;
      m.group.rotation.z = Math.sin(time * 1.3 + i) * 0.04;
    }
    void dt;
  });
}

function stepVoyageFrame(dt) {
  if (!voyageSession || !voyageSession.active) return;
  const vStep = stepVoyagePhysics(voyageSession, state, dt);

  // Smoothly slew true wind toward route shift / squall gust
  const windDelta = wrap180(vStep.targetWindFrom - state.windFrom);
  state.windFrom = wrap360(state.windFrom + windDelta * clamp(dt * 1.8, 0, 1));
  state.windSpeed += (vStep.targetWindSpeed - state.windSpeed) * clamp(dt * 1.6, 0, 1);

  // Move 3D buoys & islands in exact lockstep with ocean optical flow
  voyageContainer.position.set(-voyageSession.x, 0, -voyageSession.z);
  updateVoyageMarks(dt);

  if (vStep.roundedWp) {
    soundFX.success();
    showVoyageAlert(`✓ 通過 ${vStep.roundedWp.id} · ${vStep.roundedWp.label}`, 'good', 3800);
  }
  if (vStep.windShiftNow && voyageSession.route.windShift) {
    showVoyageAlert(`🌬️ ${voyageSession.route.windShift.label}`, 'info', 5500);
  }
  if (vStep.squallEntered && voyageSession.route.squall) {
    showVoyageAlert(`⛈️ ${voyageSession.route.squall.label}`, 'danger', 5500);
  }
  if (vStep.grounded) {
    soundFX.error();
    state.speed = 0.4;
    showVoyageAlert(`⚠️ 觸及 ${vStep.grounded.name}！已推離淺灘 (觸礁 +1)`, 'danger', 4200);
  }
  if (vStep.penaltyNotice) {
    soundFX.error();
    state.heading = vStep.penaltyNotice.resetHeading;
    state.speed = 0.5;
    derived = evaluateSailingState(state);
    if (Math.abs(derived.twa) > 1.2 && Math.abs(derived.twa) < 178.8) {
      tackSide = Math.sign(derived.twa);
    }
    syncInputs();
    showVoyageAlert(vStep.penaltyNotice.message, 'danger', 4200);
  }
  if (vStep.lapCompleted) {
    soundFX.success();
    showVoyageAlert(`完成第 ${Math.max(1, vStep.lapNumber - 1)} / ${vStep.totalLaps} 圈！`, 'good', 3200);
  }
  if (vStep.labFeedback) {
    showVoyageAlert(vStep.labFeedback, 'info', 4500);
  }

  updateVoyageHudReadouts(vStep.distToWpNm, vStep.bearingDeg);

  voyageChartAcc += dt;
  if (voyageChartAcc >= 0.16 || vStep.roundedWp || vStep.grounded || vStep.finished) {
    voyageChartAcc = 0;
    renderVoyageChart();
  }

  if (vStep.finished && vStep.summaryStats) {
    showVoyageDebrief(vStep.summaryStats);
  }
}

function openVoyagePicker() {
  resetTransientInput();
  const list = $('voyageRouteList');
  list.innerHTML = VOYAGE_ROUTE_LIST.map((r) => `
    <article class="voyage-route-card">
      <div class="voyage-route-head">
        <div>
          <span class="voyage-badge">${r.code} · ${r.difficulty}</span>
          <h3>${r.title}</h3>
        </div>
        <div class="voyage-route-meta">
          <span>${r.distanceNm.toFixed(2)} NM</span>
          <span>風向 ${String(r.windFrom).padStart(3, '0')}° / ${r.windSpeed} kn</span>
          <span>標準 ${formatVoyageClock(r.parSec)}</span>
        </div>
      </div>
      <p>${r.summary}</p>
      <div class="voyage-route-foot">
        <div class="voyage-skills">${r.skills.map((s) => `<span>${s}</span>`).join('')}</div>
        <button class="voyage-go-btn" data-route="${r.id}" type="button">啟航出發 →</button>
      </div>
    </article>
  `).join('');

  list.querySelectorAll('.voyage-go-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      soundFX.click();
      startVoyage(btn.dataset.route);
    });
  });

  $('voyagePickerView').hidden = false;
  $('voyageDebriefView').hidden = true;
  const dlg = $('voyageDialog');
  if (!dlg.open) dlg.showModal();
}

function syncVoyageModeButtons() {
  const inVoyage = !!(voyageSession && voyageSession.active);
  const isPool = !!(inVoyage && voyageSession.route?.isPoolArena);
  const isLab = !!(inVoyage && activeLab);
  const isOpenVoyage = inVoyage && !isPool;
  const isRelayOnly = isPool && !isLab;

  if ($('openVoyage')) {
    $('openVoyage').classList.toggle('active', isOpenVoyage);
    $('openVoyage').setAttribute('aria-pressed', String(isOpenVoyage));
  }
  if ($('captainLabBtn')) {
    $('captainLabBtn').classList.toggle('active', isPool);
    $('captainLabBtn').setAttribute('aria-pressed', String(isPool));
  }
  document.querySelectorAll('.rc-relay-launch').forEach((btn) => {
    btn.classList.toggle('active', isRelayOnly);
    btn.setAttribute('aria-pressed', String(isRelayOnly));
  });
}

function startVoyage(routeId, options = {}) {
  resetTransientInput();
  if (!voyageBackupState) {
    voyageBackupState = {
      windFrom: state.windFrom,
      heading: state.heading,
      windSpeed: state.windSpeed,
      main: state.main,
      jib: state.jib,
      reef: state.reef,
      auto: state.auto,
      spinnaker: state.spinnaker,
      spinHoist: state.spinHoist,
    };
  }

  if (voyageWorld) {
    voyageContainer.remove(voyageWorld.group);
    disposeVoyageWorld(voyageWorld.group);
    voyageWorld = null;
  }

  cancelManeuver();
  voyageSession = createVoyageSession(routeId, options);
  voyageWorld = buildVoyageWorld(THREE, voyageSession.route);
  voyageContainer.add(voyageWorld.group);
  voyageContainer.position.set(-voyageSession.x, 0, -voyageSession.z);

  const route = voyageSession.route;
  state.windFrom = options.windFrom ?? route.windFrom;
  state.windSpeed = options.windSpeed ?? route.windSpeed;
  state.heading = options.startHeading ?? route.startHeading;
  state.reef = 0;
  state.spinnaker = false;
  state.spinHoist = 0;
  if (options.autoTrim === false) {
    setAuto(false);
    if (options.fixedMain != null) state.main = options.fixedMain;
    if (options.fixedJib != null) state.jib = options.fixedJib;
  } else {
    setAuto(true);
  }
  forceDeform = true;
  derived = evaluateSailingState(state);
  if (Math.abs(derived.twa) > 1 && Math.abs(derived.twa) < 179) {
    tackSide = Math.sign(derived.twa);
  }
  state.speed = Math.max(2.5, derived.targetSpeed * 0.65);

  syncInputs();
  updateReadouts();

  $('coachCard').hidden = true;
  $('lessonMissionCard').hidden = true;
  $('voyageChartCard').hidden = false;
  if ($('voyageChartTitle')) $('voyageChartTitle').textContent = '電子海圖 · CHARTPLOTTER';
  if ($('clearFreeTrackBtn')) $('clearFreeTrackBtn').hidden = true;
  if ($('voyageChartProgress')) $('voyageChartProgress').hidden = false;
  $('voyageHud').hidden = false;
  $('freeHelmRow').hidden = true;
  $('voyageHelmRow').hidden = false;
  $('voyageAlert').hidden = true;
  if ($('captainLabBar')) $('captainLabBar').hidden = !route.isPoolArena;
  $('maneuverNote').textContent = '遠航舵機模式：長按 ← / → 左右鍵或左右舵平順轉向；實戰 Tack / Jibe 直接在原海域連續換舷。';

  setSimTimeScale(1);

  if ($('voyageDialog').open) $('voyageDialog').close();
  if ($('lessonsDrawer').classList.contains('open')) closeDrawer();

  const wp0 = route.waypoints[0];
  const initDist = Math.hypot(wp0.x, wp0.z) / UNITS_PER_NM;
  const initBrg = wrap360(Math.atan2(wp0.x, -wp0.z) * 180 / Math.PI);
  updateVoyageHudReadouts(initDist, initBrg);
  renderVoyageChart();
  setView('orbit', true);
  syncVoyageModeButtons();
  showVoyageAlert(`⛵ 啟航：前往 ${wp0.id} · ${wp0.label}`, 'good', 3500);
}

function exitVoyage(restoreState = true) {
  cancelManeuver();
  resetTransientInput();
  activeLab = null;
  syncSailLockUI();
  if ($('captainLabBar')) {
    $('captainLabBar').hidden = true;
    document.querySelectorAll('.captain-lab-pill').forEach((b) => b.classList.remove('active'));
  }
  if (voyageAlertTimer) {
    clearTimeout(voyageAlertTimer);
    voyageAlertTimer = null;
  }
  $('voyageHud').hidden = true;
  $('voyageChartCard').hidden = false;
  $('voyageHelmRow').hidden = true;
  $('freeHelmRow').hidden = false;
  $('maneuverNote').textContent = '← / → 左右鍵可連續轉舵；Tack 讓船首過風，Jibe 先收主帆再過風。';
  $('lessonMissionCard').hidden = !activeMissionUnit;
  $('coachCard').hidden = !!activeMissionUnit;

  if (voyageWorld) {
    voyageContainer.remove(voyageWorld.group);
    disposeVoyageWorld(voyageWorld.group);
    voyageWorld = null;
  }
  voyageContainer.position.set(0, 0, 0);
  voyageSession = null;
  syncVoyageModeButtons();

  if (restoreState && voyageBackupState) {
    Object.assign(state, voyageBackupState);
    voyageBackupState = null;
    setAuto(state.auto);
    forceDeform = true;
    derived = evaluateSailingState(state);
    if (Math.abs(derived.twa) > 1 && Math.abs(derived.twa) < 179) {
      tackSide = Math.sign(derived.twa);
    }
    syncInputs();
    updateReadouts();
    if (ambientEnabled) updateAmbientAudio();
  }
  renderFreeChart();
}

if ($('clearFreeTrackBtn')) {
  $('clearFreeTrackBtn').addEventListener('click', () => {
    soundFX.click();
    freeTrack.length = 0;
    freeTrack.push({ x: practiceWorldX, z: practiceWorldZ });
    renderFreeChart();
  });
}

renderFreeChart();

$('openVoyage').addEventListener('click', () => {
  soundFX.click();
  openVoyagePicker();
});

document.querySelectorAll('.rc-relay-launch').forEach((btn) => {
  btn.addEventListener('click', () => {
    soundFX.click();
    if ($('captainLabModal')?.open) $('captainLabModal').close();
    if (voyageSession?.active && voyageSession.routeId === 'rc_pool_relay' && !activeLab) {
      exitVoyage(true);
      return;
    }
    activeLab = null;
    syncSailLockUI();
    document.querySelectorAll('.captain-lab-pill').forEach((b) => b.classList.remove('active'));
    startVoyage('rc_pool_relay');
  });
});

$('closeVoyageDialog').addEventListener('click', () => {
  $('voyageDialog').close();
});

$('voyageDialog').addEventListener('click', (e) => {
  if (e.target === $('voyageDialog')) $('voyageDialog').close();
});

$('voyageRestartBtn').addEventListener('click', () => {
  if (!voyageSession) return;
  soundFX.click();
  startVoyage(voyageSession.routeId);
});

$('voyageExitBtn').addEventListener('click', () => {
  soundFX.click();
  exitVoyage(true);
});

function setSimTimeScale(warp) {
  simTimeScale = clamp(Number(warp) || 1, 1, 4);
  if (voyageSession) voyageSession.timeScale = simTimeScale;
  document.querySelectorAll('.warp-btn[data-warp]').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.warp) === simTimeScale);
  });
}

document.querySelectorAll('.warp-btn[data-warp]').forEach((btn) => {
  btn.addEventListener('click', () => {
    soundFX.click();
    setSimTimeScale(Number(btn.dataset.warp) || 1);
  });
});

function bindHelmButton(el, dir) {
  if (!el) return;
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (activeHelmPointerId !== null) return;
    cancelManeuver();
    activeHelmPointerId = e.pointerId;
    helmSteerDir = dir;
    el.classList.add('active');
    if (el.setPointerCapture) {
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if capture is unsupported
      }
    }
  });
  const release = (e) => {
    if (e.pointerId === activeHelmPointerId) resetTransientInput();
  };
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('lostpointercapture', release);
}

bindHelmButton($('freeSteerPort'), -1);
bindHelmButton($('freeSteerStbd'), 1);
bindHelmButton($('steerPort'), -1);
bindHelmButton($('steerStbd'), 1);

$('voyageTack').addEventListener('click', () => startVoyageManeuver('tack'));
$('voyageGybe').addEventListener('click', () => startVoyageManeuver('gybe'));
$('voyageHeadUp').addEventListener('click', () => startVoyageManeuver('headup'));

window.addEventListener('keydown', (e) => {
  const activeEl = document.activeElement;
  const tag = activeEl?.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || activeEl === $('compass')) return;
  if ($('voyageDialog').open || $('aboutDialog').open || $('lessonsDrawer').classList.contains('open')) return;
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    cancelManeuver();
    helmSteerDir = -1;
    $('steerPort')?.classList.add('active');
    $('freeSteerPort')?.classList.add('active');
  } else if (e.key === 'ArrowRight') {
    e.preventDefault();
    cancelManeuver();
    helmSteerDir = 1;
    $('steerStbd')?.classList.add('active');
    $('freeSteerStbd')?.classList.add('active');
  }
});

window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' && helmSteerDir === -1) {
    helmSteerDir = 0;
    $('steerPort')?.classList.remove('active');
    $('freeSteerPort')?.classList.remove('active');
  } else if (e.key === 'ArrowRight' && helmSteerDir === 1) {
    helmSteerDir = 0;
    $('steerStbd')?.classList.remove('active');
    $('freeSteerStbd')?.classList.remove('active');
  }
});

rafId = requestAnimationFrame(frame);

// ============================================================================
// Beginner Mode, 4-Step Welcome Tour, No-Go Recovery & Glossary Tooltips
// ============================================================================

const BEGINNER_STORAGE_KEY = 'zephyr45_beginner_mode';
const TOUR_STORAGE_KEY = 'zephyr45_tour_seen';
let beginnerPulseTimer = null;

function setBeginnerMode(enabled, persist = true) {
  beginnerMode = !!enabled;
  document.body.classList.toggle('beginner-mode', beginnerMode);
  const btn = $('beginnerModeBtn');
  if (btn) {
    btn.classList.toggle('active', beginnerMode);
    btn.setAttribute('aria-pressed', String(beginnerMode));
  }
  if (beginnerMode) {
    showLabels = true;
    showForces = true;
    setAuto(true);
    $('toggleLabels')?.classList.add('active');
    $('toggleLabels')?.setAttribute('aria-pressed', 'true');
    $('forceVector')?.classList.add('active');
    $('forceVector')?.setAttribute('aria-pressed', 'true');
    if (activeTab === 'spin' || activeTab === 'adv') {
      setActiveTab('wind');
    }
    if (persist) {
      if (consoleCollapsed) setConsoleCollapsed(false);
      const rc = $('rightConsole');
      if (rc) {
        rc.classList.remove('just-toggled');
        void rc.offsetWidth;
        rc.classList.add('just-toggled');
        if (beginnerPulseTimer) clearTimeout(beginnerPulseTimer);
        beginnerPulseTimer = setTimeout(() => {
          rc.classList.remove('just-toggled');
          beginnerPulseTimer = null;
        }, 900);
      }
    }
  }
  if (persist) {
    try {
      localStorage.setItem(BEGINNER_STORAGE_KEY, beginnerMode ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }
  updateReadouts();
}

if ($('beginnerModeBtn')) {
  $('beginnerModeBtn').addEventListener('click', () => {
    soundFX.click();
    setBeginnerMode(!beginnerMode);
  });
}

try {
  if (localStorage.getItem(BEGINNER_STORAGE_KEY) === '1') {
    setBeginnerMode(true, false);
  }
} catch {
  // Ignore storage errors
}

// 4-Step Welcome Tour
const TOUR_STEPS = [
  {
    title: '歡迎登上光華號！',
    body: '先看左側風向雷達：藍色箭頭是風吹來的方向，10 點到 2 點鐘方向的紅色扇形「航海禁區」不能正對航行，否則帆會失速。',
  },
  {
    title: '看懂風向線（Telltales）',
    body: '前帆上的紅綠小布條就是風的眼睛！開啟「自動調帆」可由系統幫你對準風向，或切到「02 調帆」手動體會迎風收帆、順風放帆。',
  },
  {
    title: '舵柄轉向與落風脫困',
    body: '用畫面下方「左舵 / 右舵」或鍵盤 ← / → 轉向。如果不小心頂風失速，畫面會跳出「落風脫困 46°」按鈕一鍵救回！',
  },
  {
    title: '新手試航與第 1 課',
    body: '想直接體驗航行可點「遠航挑戰 → ROUTE 00 新手試航」，或點右側教練卡的「新手必看：第 1 課」邊看 3D 邊闖關。',
  },
];

let tourStepIndex = 0;
function renderTourStep() {
  const overlay = $('beginnerTourOverlay');
  if (!overlay) return;
  const step = TOUR_STEPS[tourStepIndex];
  $('tourStepBadge').textContent = `新手導覽 · ${tourStepIndex + 1} / ${TOUR_STEPS.length}`;
  $('tourStepTitle').textContent = step.title;
  $('tourStepBody').textContent = step.body;
  $('tourPrevBtn').disabled = tourStepIndex === 0;
  $('tourNextBtn').textContent = tourStepIndex === TOUR_STEPS.length - 1 ? '開始航行 ✓' : '下一步 →';
  document.querySelectorAll('#tourDots span').forEach((dot, idx) => {
    dot.classList.toggle('active', idx === tourStepIndex);
  });
}

function closeBeginnerTour(markSeen = true) {
  const overlay = $('beginnerTourOverlay');
  if (!overlay) return;
  overlay.hidden = true;
  if (markSeen) {
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  }
}

if ($('beginnerTourOverlay')) {
  $('tourPrevBtn')?.addEventListener('click', () => {
    soundFX.click();
    if (tourStepIndex > 0) {
      tourStepIndex -= 1;
      renderTourStep();
    }
  });
  $('tourNextBtn')?.addEventListener('click', () => {
    soundFX.click();
    if (tourStepIndex < TOUR_STEPS.length - 1) {
      tourStepIndex += 1;
      renderTourStep();
    } else {
      closeBeginnerTour(true);
    }
  });
  $('tourSkipBtn')?.addEventListener('click', () => {
    soundFX.click();
    closeBeginnerTour(true);
  });
  $('tourCloseBtn')?.addEventListener('click', () => {
    soundFX.click();
    closeBeginnerTour(true);
  });
}

// No-Go Zone Floating Recovery Pill
if ($('noGoRecoverBtn')) {
  $('noGoRecoverBtn').addEventListener('click', () => {
    if (maneuver || pendingManeuver) return;
    const sign = Math.abs(derived.twa) > 1 ? Math.sign(derived.twa) : tackSide || 1;
    const res = computeTacticalManeuver('headup', state.windFrom, state.heading, sign);
    soundFX.click();
    if (res.ok) {
      maneuver = { ...res, t: 0, tactical: true, spin: false, route: state.spinRoute };
    } else {
      const targetHeading = wrap360(state.windFrom - sign * 46);
      maneuver = {
        kind: 'headup',
        from: state.heading,
        delta: wrap180(targetHeading - state.heading),
        fromSide: sign,
        duration: 2.2,
        t: 0,
        tactical: true,
        spin: false,
        route: state.spinRoute,
      };
    }
    noGoDuration = 0;
    $('noGoRecoveryPill').hidden = true;
    $('maneuverNote').textContent = '落風脫困中：船首轉向 46° 最佳迎風角，帆面即將重新受風加速！';
  });
}

// Glossary Popover (?) Tooltips & Coach Beginner CTA
const GLOSSARY_ENTRIES = {
  sog: {
    title: 'SOG · 對地船速（節 kn）',
    body: '就像汽車時速表，只是單位換成「節（knots）」，1 節 ≈ 時速 1.85 公里。下方 VMG 代表「真正朝迎風方向推進的有效速度」。',
  },
  heel: {
    title: 'HEEL · 船身橫傾角',
    body: '風吹在帆上會讓船微微側斜，就像騎腳踏車過彎壓車。10°–18° 是健康有動力的角度；超過 23° 表示風太強，建議縮帆或放帆減壓。',
  },
  awa: {
    title: 'AWA · 視風角度',
    body: `把手伸出移動中的車窗外，會感覺風從更前方吹來！${ASA_COURSES.asa101.units[1]?.analogy || '視風是「真實風」加上「船前進產生的風」後的合成風向。'}`,
  },
  aws: {
    title: 'AWS · 視風風速',
    body: '船上的風速計實際量到的風速。迎風航行時船速會疊加進去，所以感覺風比靜止時更大；順風航行時感覺風會變小。',
  },
  'main-trim': {
    title: '主帆開角（Main Trim）',
    body: '主帆就像船的油門踏板：迎風航行時要收緊（角度小），順風航行時要放出（角度大）讓風推著走。',
  },
  'jib-trim': {
    title: '前帆開角（Jib Trim）',
    body: '前帆是主帆的前導翼！觀察前帆上的紅綠風向線，兩側同時向後飄直代表氣流最順暢、推力最大。',
  },
};

function hideGlossaryPopover() {
  const pop = $('glossaryPopover');
  if (pop) pop.hidden = true;
}

document.querySelectorAll('.glossary-help-btn[data-glossary]').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    soundFX.click();
    const key = btn.dataset.glossary;
    const entry = GLOSSARY_ENTRIES[key];
    const pop = $('glossaryPopover');
    if (!entry || !pop) return;
    $('glossaryTitle').textContent = entry.title;
    $('glossaryBody').textContent = entry.body;
    pop.hidden = false;
    const rect = btn.getBoundingClientRect();
    const popW = Math.min(280, window.innerWidth - 24);
    const left = clamp(rect.left - popW * 0.5 + rect.width * 0.5, 12, window.innerWidth - popW - 12);
    const top = rect.bottom + 8 + 130 > window.innerHeight ? Math.max(12, rect.top - 135) : rect.bottom + 8;
    pop.style.left = `${left.toFixed(0)}px`;
    pop.style.top = `${top.toFixed(0)}px`;
  });
});

$('glossaryCloseBtn')?.addEventListener('click', hideGlossaryPopover);
document.addEventListener('click', (e) => {
  const pop = $('glossaryPopover');
  if (pop && !pop.hidden && !e.target.closest('#glossaryPopover') && !e.target.closest('.glossary-help-btn')) {
    hideGlossaryPopover();
  }
});

if ($('coachBeginnerBtn')) {
  $('coachBeginnerBtn').addEventListener('click', () => {
    const unit0 = ASA_COURSES.asa101?.units?.[0];
    if (!unit0) return;
    courseActiveUnit.asa101 = 0;
    if (unit0.preset) applyPreset(unit0.preset);
    activateUnitMission('asa101', 0);
  });
}

// ============================================================================
// RC Dual-Stick Touch Overlay & Captain's Labs A–E
// ============================================================================

function setDualStickOpen(open) {
  dualStickOpen = !!open;
  document.body.classList.toggle('dual-stick-open', dualStickOpen);
  if ($('rcDualStickOverlay')) $('rcDualStickOverlay').hidden = !dualStickOpen;
  if ($('rcDualStickBtn')) {
    $('rcDualStickBtn').classList.toggle('active', dualStickOpen);
    $('rcDualStickBtn').setAttribute('aria-pressed', String(dualStickOpen));
  }
}

if ($('rcDualStickBtn')) {
  $('rcDualStickBtn').addEventListener('click', () => {
    soundFX.click();
    setDualStickOpen(!dualStickOpen);
  });
}

function bindStickPad(padEl, knobEl, onMove, onRelease) {
  if (!padEl || !knobEl) return;
  let pointerId = null;
  const updateFromEvent = (e) => {
    const rect = padEl.getBoundingClientRect();
    const norm = clamp(((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1, -1, 1);
    const maxOffset = Math.max(16, rect.width * 0.34);
    knobEl.style.transform = `translate(calc(-50% + ${(norm * maxOffset).toFixed(1)}px), -50%)`;
    onMove(norm);
  };
  padEl.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (pointerId !== null) return;
    pointerId = e.pointerId;
    try {
      padEl.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
    updateFromEvent(e);
  });
  padEl.addEventListener('pointermove', (e) => {
    if (e.pointerId === pointerId) updateFromEvent(e);
  });
  const release = (e) => {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    if (onRelease) onRelease();
  };
  padEl.addEventListener('pointerup', release);
  padEl.addEventListener('pointercancel', release);
  padEl.addEventListener('lostpointercapture', release);
}

bindStickPad(
  $('rcLeftStick'),
  $('rcLeftKnob'),
  (norm) => {
    if (activeLab?.sailLocked) {
      if ($('rcLeftReadout')) $('rcLeftReadout').textContent = `${Math.round(state.main)}° (鎖定)`;
      return;
    }
    const sailDeg = Math.round(clamp(5 + ((norm + 1) * 0.5) * 80, 5, 85));
    setAuto(false);
    cancelManeuver();
    state.main = sailDeg;
    state.jib = clamp(sailDeg + 4, 5, 80);
    forceDeform = true;
    derived = evaluateSailingState(state);
    syncInputs();
    updateReadouts();
  },
  null
);

bindStickPad(
  $('rcRightStick'),
  $('rcRightKnob'),
  (norm) => {
    cancelManeuver();
    rcRudderInput = Math.abs(norm) < 0.08 ? 0 : norm;
  },
  () => {
    rcRudderInput = 0;
    if ($('rcRightKnob')) $('rcRightKnob').style.transform = 'translate(-50%, -50%)';
  }
);

const activeLabVariantIdx = {};

function syncSailLockUI() {
  const locked = !!activeLab?.sailLocked;
  ['main', 'jib', 'autoTrim', 'manualTrim', 'alignTrim'].forEach((id) => {
    if ($(id)) $(id).disabled = locked;
  });
}

function launchCaptainLab(letterOrId) {
  const key = letterOrId.startsWith('lab_') ? letterOrId : `lab_${String(letterOrId).toLowerCase()}`;
  const lab = CAPTAIN_LAB_MAP[key];
  if (!lab) return;
  soundFX.click();

  let variant = null;
  if (lab.variants?.length) {
    if (activeLab?.id === lab.id) {
      activeLabVariantIdx[lab.id] = ((activeLabVariantIdx[lab.id] || 0) + 1) % lab.variants.length;
    } else {
      activeLabVariantIdx[lab.id] = 0;
    }
    variant = lab.variants[activeLabVariantIdx[lab.id]];
  }

  activeLab = lab;
  syncSailLockUI();

  const startPos = variant?.startPos ?? lab.startPos;
  const startHeading = variant?.startHeading ?? lab.startHeading;
  const resetMode = variant?.resetMode ?? lab.resetMode;
  const tip = variant?.tip ?? lab.tip;

  startVoyage(lab.routeId, {
    startPos,
    startHeading,
    windFrom: lab.windFrom,
    windSpeed: lab.windSpeed,
    autoTrim: lab.autoTrim,
    fixedMain: lab.fixedMain,
    fixedJib: lab.fixedJib,
    resetMode,
    labId: lab.id,
  });
  document.querySelectorAll('.captain-lab-pill').forEach((btn) => {
    btn.classList.toggle('active', `lab_${String(btn.dataset.lab || '').toLowerCase()}` === lab.id);
  });
  const displayTip = variant?.label ? `[${variant.label}] ${tip}（再點一次可切換對照組）` : tip;
  $('maneuverNote').textContent = displayTip;
  showVoyageAlert(displayTip, 'info', 6000);
  if ($('captainLabModal')?.open) $('captainLabModal').close();
}

const openLabModal = () => {
  soundFX.click();
  resetTransientInput();
  const dlg = $('captainLabModal');
  if (dlg && !dlg.open) dlg.showModal();
};

$('captainLabBtn')?.addEventListener('click', openLabModal);
$('captainLabMoreBtn')?.addEventListener('click', openLabModal);
$('closeCaptainLabModal')?.addEventListener('click', () => $('captainLabModal')?.close());
$('captainLabModal')?.addEventListener('click', (e) => {
  if (e.target === $('captainLabModal')) $('captainLabModal').close();
});
document.querySelectorAll('.captain-lab-pill[data-lab], .captain-lab-launch[data-lab]').forEach((btn) => {
  btn.addEventListener('click', () => launchCaptainLab(btn.dataset.lab));
});

// Deep-link support from root index.html (?tab=voyage | asa101 | asa103 | quiz101 | quiz103 | quiz | sim)
const urlTab = new URLSearchParams(window.location.search).get('tab');
if (urlTab === 'voyage') {
  openVoyagePicker();
} else if (urlTab === 'asa101') {
  openDrawer('asa101');
} else if (urlTab === 'asa103') {
  openDrawer('asa103');
} else if (urlTab === 'quiz101') {
  openDrawer('quiz');
  startQuiz('asa101');
} else if (urlTab === 'quiz103') {
  openDrawer('quiz');
  startQuiz('asa103');
} else if (urlTab === 'quiz') {
  openDrawer('quiz');
} else if (urlTab === 'sim') {
  setActiveTab('wind');
} else {
  try {
    if (localStorage.getItem(TOUR_STORAGE_KEY) !== '1' && $('beginnerTourOverlay')) {
      tourStepIndex = 0;
      renderTourStep();
      $('beginnerTourOverlay').hidden = false;
    }
  } catch {
    // Ignore storage errors
  }
}
