/**
 * Sound service: BGM from MP3 files (home+social, pre, post) and procedural SFX.
 */

const STORAGE_MUTE_SFX = 'jw3_mute_sfx'
const STORAGE_MUTE_MUSIC = 'jw3_mute_music'
const STORAGE_MUSIC_VOLUME = 'jw3_music_volume'
const STORAGE_SFX_VOLUME = 'jw3_sfx_volume'

function readMute(key: string): boolean {
  if (typeof localStorage === 'undefined') return false
  return localStorage.getItem(key) === '1'
}

function writeMute(key: string, value: boolean): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(key, value ? '1' : '0')
}

function readMusicVolume(): number {
  if (typeof localStorage === 'undefined') return 0.7
  const v = parseFloat(localStorage.getItem(STORAGE_MUSIC_VOLUME) ?? '0.7')
  return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.7
}

function writeMusicVolume(value: number): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(STORAGE_MUSIC_VOLUME, String(Math.max(0, Math.min(1, value))))
}

function readSfxVolume(): number {
  if (typeof localStorage === 'undefined') return 1
  const v = parseFloat(localStorage.getItem(STORAGE_SFX_VOLUME) ?? '1')
  return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1
}

function writeSfxVolume(value: number): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(STORAGE_SFX_VOLUME, String(Math.max(0, Math.min(1, value))))
}

// --- Mute state (reactive for UI) ---
let _muteSfx = readMute(STORAGE_MUTE_SFX)
let _muteMusic = readMute(STORAGE_MUTE_MUSIC)
const muteListeners: Array<() => void> = []

export function getMuteSfx(): boolean {
  return _muteSfx
}
export function getMuteMusic(): boolean {
  return _muteMusic
}
export function setMuteSfx(v: boolean): void {
  _muteSfx = v
  writeMute(STORAGE_MUTE_SFX, v)
  muteListeners.forEach((fn) => fn())
}
export function setMuteMusic(v: boolean): void {
  _muteMusic = v
  writeMute(STORAGE_MUTE_MUSIC, v)
  if (v) stopAmbient()
  muteListeners.forEach((fn) => fn())
}
export function onMuteChange(fn: () => void): () => void {
  muteListeners.push(fn)
  return () => {
    const i = muteListeners.indexOf(fn)
    if (i >= 0) muteListeners.splice(i, 1)
  }
}

// --- Music volume (0..1) for BGM ---
let _musicVolume = readMusicVolume()
const volumeListeners: Array<() => void> = []

export function getMusicVolume(): number {
  return _musicVolume
}
export function setMusicVolume(v: number): void {
  _musicVolume = Math.max(0, Math.min(1, v))
  writeMusicVolume(_musicVolume)
  if (bgmGainNode) {
    const ctx = getContext()
    bgmGainNode.gain.setValueAtTime(_musicVolume, ctx.currentTime)
  }
  volumeListeners.forEach((fn) => fn())
}
export function onMusicVolumeChange(fn: () => void): () => void {
  volumeListeners.push(fn)
  return () => {
    const i = volumeListeners.indexOf(fn)
    if (i >= 0) volumeListeners.splice(i, 1)
  }
}

// --- BGM (MP3) via Web Audio API so volume (GainNode) works on mobile ---
const BGM_BASE = (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL) || '/'
const BGM_HOME_SOCIAL = BGM_BASE + 'bgm-home-social.mp3'
const BGM_PRE = BGM_BASE + 'bgm-pre.mp3'
const BGM_POST = BGM_BASE + 'bgm-post.mp3'

let bgmAudio: HTMLAudioElement | null = null
let bgmGainNode: GainNode | null = null
let currentBgmUrl: string | null = null

export function stopAmbient(): void {
  if (bgmGainNode) {
    try { bgmGainNode.disconnect() } catch { /* already disconnected */ }
    bgmGainNode = null
  }
  if (bgmAudio) {
    bgmAudio.pause()
    bgmAudio.currentTime = 0
    bgmAudio.removeAttribute('src')
    bgmAudio.load()
  }
  bgmAudio = null
  currentBgmUrl = null
}

function getBgmUrlFor(sceneId: string, preApocalypse?: boolean): string {
  return sceneId === 'home' || sceneId === 'social'
    ? BGM_HOME_SOCIAL
    : preApocalypse
      ? BGM_PRE
      : BGM_POST
}

export function startAmbient(sceneId: string, options?: { preApocalypse?: boolean }): void {
  if (_muteMusic) return
  const url = getBgmUrlFor(sceneId, options?.preApocalypse)
  if (url === currentBgmUrl && bgmAudio && !bgmAudio.paused) return
  stopAmbient()
  const context = getContext()
  ensureResumed()
  currentBgmUrl = url
  const audio = new Audio(url)
  audio.loop = true
  const source = context.createMediaElementSource(audio)
  const gainNode = context.createGain()
  gainNode.gain.setValueAtTime(_musicVolume, context.currentTime)
  source.connect(gainNode)
  gainNode.connect(context.destination)
  bgmAudio = audio
  bgmGainNode = gainNode
  audio.play().catch(() => {})
}

// --- SFX volume (0..1) ---
let _sfxVolume = readSfxVolume()
let sfxGainNode: GainNode | null = null

export function getSfxVolume(): number {
  return _sfxVolume
}
export function setSfxVolume(v: number): void {
  _sfxVolume = Math.max(0, Math.min(1, v))
  writeSfxVolume(_sfxVolume)
  if (sfxGainNode) {
    const c = getContext()
    sfxGainNode.gain.setValueAtTime(_sfxVolume, c.currentTime)
  }
}

function getSfxDestination(context: AudioContext): AudioNode {
  if (!sfxGainNode) {
    sfxGainNode = context.createGain()
    sfxGainNode.gain.setValueAtTime(_sfxVolume, context.currentTime)
    sfxGainNode.connect(context.destination)
  }
  return sfxGainNode
}

// --- AudioContext singleton ---
let ctx: AudioContext | null = null

function getContext(): AudioContext {
  if (!ctx) {
    ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
  }
  return ctx
}

function ensureResumed(): void {
  const c = getContext()
  if (c.state === 'suspended') c.resume()
}

// --- Noise buffer helpers ---
function createWhiteNoiseBuffer(context: AudioContext, durationSeconds: number): AudioBuffer {
  const sampleRate = context.sampleRate
  const length = Math.ceil(sampleRate * durationSeconds)
  const buffer = context.createBuffer(1, length, sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}

function createPinkNoiseBuffer(context: AudioContext, durationSeconds: number): AudioBuffer {
  const sampleRate = context.sampleRate
  const length = Math.ceil(sampleRate * durationSeconds)
  const buffer = context.createBuffer(1, length, sampleRate)
  const data = buffer.getChannelData(0)
  let b0 = 0, b1 = 0, b2 = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    b0 = 0.99886 * b0 + white * 0.0555179
    b1 = 0.99332 * b1 + white * 0.0750759
    b2 = 0.96900 * b2 + white * 0.1538520
    data[i] = (b0 + b1 + b2) * 0.25
  }
  return buffer
}

function createBrownNoiseBuffer(context: AudioContext, durationSeconds: number): AudioBuffer {
  const sampleRate = context.sampleRate
  const length = Math.ceil(sampleRate * durationSeconds)
  const buffer = context.createBuffer(1, length, sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < length; i++) {
    const white = (Math.random() * 2 - 1) * 0.5
    last = last * 0.98 + white
    data[i] = last
  }
  return buffer
}

// --- One-shot SFX ---
export type SfxId = 'click' | 'splash' | 'dig' | 'sizzle' | 'pour' | 'craft' | 'toilet' | 'page'

function playNoiseBurst(
  context: AudioContext,
  options: {
    durationMs: number
    type?: 'white' | 'pink' | 'brown'
    lowpass?: number
    highpass?: number
    gain?: number
    decayMs?: number
  }
): void {
  const duration = Math.max(0.01, (options.durationMs ?? 50) / 1000)
  const buffer =
    options.type === 'brown'
      ? createBrownNoiseBuffer(context, duration)
      : options.type === 'pink'
        ? createPinkNoiseBuffer(context, duration)
        : createWhiteNoiseBuffer(context, duration)
  const source = context.createBufferSource()
  source.buffer = buffer
  source.loop = false

  const gain = context.createGain()
  const now = context.currentTime
  gain.gain.setValueAtTime(options.gain ?? 0.15, now)
  const decay = (options.decayMs ?? duration * 500) / 1000
  gain.gain.exponentialRampToValueAtTime(0.001, now + decay)

  let node: AudioNode = source
  if (options.lowpass != null) {
    const lp = context.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = options.lowpass
    source.connect(lp)
    node = lp
  }
  if (options.highpass != null) {
    const hp = context.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = options.highpass
    node.connect(hp)
    node = hp
  }
  node.connect(gain)
  gain.connect(getSfxDestination(context))
  source.start(now)
  source.stop(now + duration)
}

function playSplash(context: AudioContext): void {
  const now = context.currentTime
  const buf = context.createBuffer(1, context.sampleRate * 0.15, context.sampleRate)
  const ch = buf.getChannelData(0)
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (context.sampleRate * 0.03))
  const src = context.createBufferSource()
  src.buffer = buf
  src.loop = false
  const lp = context.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 600
  const gain = context.createGain()
  gain.gain.setValueAtTime(0.25, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12)
  src.connect(lp)
  lp.connect(gain)
  gain.connect(getSfxDestination(context))
  src.start(now)
  src.stop(now + 0.15)
  const thump = context.createOscillator()
  thump.type = 'sine'
  thump.frequency.setValueAtTime(120, now)
  thump.frequency.exponentialRampToValueAtTime(40, now + 0.08)
  const thumpGain = context.createGain()
  thumpGain.gain.setValueAtTime(0.2, now)
  thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
  thump.connect(thumpGain)
  thumpGain.connect(getSfxDestination(context))
  thump.start(now)
  thump.stop(now + 0.1)
}

function playDig(context: AudioContext): void {
  playNoiseBurst(context, {
    durationMs: 120,
    type: 'brown',
    lowpass: 400,
    gain: 0.2,
    decayMs: 80
  })
  const now = context.currentTime
  const osc = context.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(80, now)
  osc.frequency.exponentialRampToValueAtTime(50, now + 0.06)
  const g = context.createGain()
  g.gain.setValueAtTime(0.15, now)
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.06)
  osc.connect(g)
  g.connect(getSfxDestination(context))
  osc.start(now)
  osc.stop(now + 0.07)
}

function playSizzle(context: AudioContext): void {
  playNoiseBurst(context, {
    durationMs: 80,
    type: 'white',
    highpass: 800,
    lowpass: 4000,
    gain: 0.12,
    decayMs: 60
  })
}

/** 翻书/翻页：纸张沙沙声 */
function playPage(context: AudioContext): void {
  const now = context.currentTime
  const duration = 0.18
  const buf = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate)
  const ch = buf.getChannelData(0)
  let b0 = 0, b1 = 0, b2 = 0
  for (let i = 0; i < ch.length; i++) {
    const white = (Math.random() * 2 - 1) * 0.6
    b0 = 0.99886 * b0 + white * 0.0555179
    b1 = 0.99332 * b1 + white * 0.0750759
    b2 = 0.96900 * b2 + white * 0.1538520
    const t = i / context.sampleRate
    const env = Math.exp(-t * 12)
    ch[i] = (b0 + b1 + b2) * 0.2 * env
  }
  const src = context.createBufferSource()
  src.buffer = buf
  src.loop = false
  const lp = context.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 2800
  const gain = context.createGain()
  gain.gain.setValueAtTime(0.2, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
  src.connect(lp)
  lp.connect(gain)
  gain.connect(getSfxDestination(context))
  src.start(now)
  src.stop(now + duration)
}

/** 抽水马桶：短促水流/冲水声 */
function playToilet(context: AudioContext): void {
  const now = context.currentTime
  const duration = 0.5
  const buf = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate)
  const ch = buf.getChannelData(0)
  for (let i = 0; i < ch.length; i++) {
    const t = i / context.sampleRate
    const env = Math.exp(-t * 4)
    ch[i] = (Math.random() * 2 - 1) * env * 0.35
  }
  const src = context.createBufferSource()
  src.buffer = buf
  src.loop = false
  const lp = context.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.setValueAtTime(2200, now)
  lp.frequency.exponentialRampToValueAtTime(200, now + duration * 0.7)
  const gain = context.createGain()
  gain.gain.setValueAtTime(0.2, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
  src.connect(lp)
  lp.connect(gain)
  gain.connect(getSfxDestination(context))
  src.start(now)
  src.stop(now + duration)
}

export function playSfx(id: SfxId): void {
  if (_muteSfx) return
  ensureResumed()
  const context = getContext()
  switch (id) {
    case 'click':
      playNoiseBurst(context, { durationMs: 45, type: 'pink', lowpass: 1200, gain: 0.12, decayMs: 40 })
      break
    case 'splash':
      playSplash(context)
      break
    case 'dig':
      playDig(context)
      break
    case 'sizzle':
      playSizzle(context)
      break
    case 'pour':
      playNoiseBurst(context, { durationMs: 100, type: 'pink', lowpass: 800, gain: 0.1, decayMs: 90 })
      break
    case 'craft':
      playNoiseBurst(context, { durationMs: 55, type: 'pink', lowpass: 1000, gain: 0.08, decayMs: 50 })
      break
    case 'toilet':
      playToilet(context)
      break
    case 'page':
      playPage(context)
      break
    default:
      playNoiseBurst(context, { durationMs: 45, type: 'pink', lowpass: 1200, gain: 0.12, decayMs: 40 })
  }
}
