import gameRules from '../../game_rules.js'

// ============================================================
// SoundSystem — 音效引擎
// ============================================================
//
// 当前使用 Web Audio API 程序化合成音效（无需音频文件）。
// 如需高音质音效，在每个 play* 方法中将 oscillator 代码替换为:
//
//   const buffer = await audioCtx.decodeAudioData(audioFileArrayBuffer)
//   const source = audioCtx.createBufferSource()
//   source.buffer = buffer
//   source.connect(masterGain)
//   source.start()
//
// 音频文件建议格式: OGG / MP3，放在 src/assets/audio/ 目录下
// 加载方式: fetch + arrayBuffer，或预加载时解码存入缓存
//
// 搜索 // PROD_AUDIO_FILE 可快速定位所有替换点
// ============================================================

/** @type {AudioContext|null} */
let audioCtx = null

/** @type {GainNode|null} */
let masterGain = null

function ensureContext() {
  if (audioCtx && audioCtx.state !== 'closed') return
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)()
    masterGain = audioCtx.createGain()
    masterGain.gain.value = gameRules.sound.masterVolume
    masterGain.connect(audioCtx.destination)
  } catch (_) {
    audioCtx = null
  }
}

function now() {
  return audioCtx ? audioCtx.currentTime : 0
}

function playSynth(opts) {
  ensureContext()
  if (!audioCtx || !masterGain) return
  try {
    const t = now()
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.type = opts.type || 'sine'
    osc.frequency.setValueAtTime(opts.freqStart || 440, t + (opts.delay || 0))
    if (opts.freqEnd !== undefined && opts.freqEnd !== opts.freqStart) {
      osc.frequency.linearRampToValueAtTime(
        opts.freqEnd,
        t + (opts.delay || 0) + (opts.duration || 0.15)
      )
    }
    gain.gain.setValueAtTime((opts.volume || 0.3) * gameRules.sound.masterVolume, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + (opts.delay || 0) + (opts.duration || 0.15))
    osc.connect(gain)
    gain.connect(masterGain)
    osc.start(t + (opts.delay || 0))
    osc.stop(t + (opts.delay || 0) + (opts.duration || 0.15) + 0.05)
  } catch (_) {
  }
}

function playNoise(duration, freqLow, freqHigh) {
  ensureContext()
  if (!audioCtx || !masterGain) return
  try {
    const t = now()
    const sampleRate = audioCtx.sampleRate
    const length = Math.ceil(sampleRate * duration)
    const buffer = audioCtx.createBuffer(1, length, sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.5
    }
    const source = audioCtx.createBufferSource()
    source.buffer = buffer

    const bandpass = audioCtx.createBiquadFilter()
    bandpass.type = 'bandpass'
    bandpass.frequency.value = (freqLow + freqHigh) / 2
    bandpass.Q.value = 0.5

    const gain = audioCtx.createGain()
    gain.gain.setValueAtTime(0.3 * gameRules.sound.masterVolume, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration)

    source.connect(bandpass)
    bandpass.connect(gain)
    gain.connect(masterGain)
    source.start(t)
    source.stop(t + duration)
  } catch (_) {
  }
}

export const SoundSystem = {

  // ---- 吞噬音效：短促上升 blip ----
  playEat() {
    if (!gameRules.sound.enabled) return
    // PROD_AUDIO_FILE: 替换 eat.ogg bufferSource 播放
    playSynth({ type: 'sine', freqStart: 400, freqEnd: 800, duration: 0.08, volume: 0.25 })
    playSynth({ type: 'triangle', freqStart: 200, freqEnd: 600, duration: 0.06, volume: 0.15, delay: 0.02 })
    playNoise(0.04, 600, 3000)
  },

  // ---- 进化 / 升级音效：上行琶音 ----
  playLevelUp() {
    if (!gameRules.sound.enabled) return
    // PROD_AUDIO_FILE: 替换 levelup.ogg bufferSource 播放
    const notes = [440, 554, 659, 880, 1109]
    notes.forEach((freq, i) => {
      playSynth({ type: 'triangle', freqStart: freq, freqEnd: freq * 1.01, duration: 0.18, volume: 0.28, delay: i * 0.1 })
    })
    playSynth({ type: 'sine', freqStart: 1109, freqEnd: 1760, duration: 0.4, volume: 0.22, delay: notes.length * 0.1 })
  },

  // ---- 护盾激活音效：水晶闪烁感 ----
  playShield() {
    if (!gameRules.sound.enabled) return
    // PROD_AUDIO_FILE: 替换 shield.ogg bufferSource 播放
    playSynth({ type: 'sine', freqStart: 880, freqEnd: 1320, duration: 0.15, volume: 0.22 })
    playSynth({ type: 'triangle', freqStart: 600, freqEnd: 900, duration: 0.1, volume: 0.12, delay: 0.06 })
    playNoise(0.08, 2000, 8000)
  },

  // ---- Q 加速循环音（内部节流） ----
  _boostTick: 0,
  tickBoost() {
    if (!gameRules.sound.enabled) return
    // PROD_AUDIO_FILE: 替换 boost_loop.ogg bufferSource 循环播放
    this._boostTick++
    if (this._boostTick % 12 !== 0) return
    playSynth({ type: 'sawtooth', freqStart: 55, freqEnd: 80, duration: 0.06, volume: 0.1 })
    playNoise(0.04, 200, 2000)
  },

  // ---- E 吸引循环音（内部节流） ----
  _attractTick: 0,
  tickAttract() {
    if (!gameRules.sound.enabled) return
    // PROD_AUDIO_FILE: 替换 attract_loop.ogg bufferSource 循环播放
    this._attractTick++
    if (this._attractTick % 15 !== 0) return
    playSynth({ type: 'sine', freqStart: 200, freqEnd: 140, duration: 0.1, volume: 0.12 })
    playNoise(0.06, 100, 800)
  },

  // ---- 护盾弹开音效 ----
  playKnockback() {
    if (!gameRules.sound.enabled) return
    // PROD_AUDIO_FILE: 替换 knockback.ogg bufferSource 播放
    playSynth({ type: 'square', freqStart: 300, freqEnd: 120, duration: 0.12, volume: 0.18 })
    playNoise(0.06, 300, 1500)
  },

  // ---- 游戏结束音效：下行哀叹 ----
  playGameOver() {
    if (!gameRules.sound.enabled) return
    // PROD_AUDIO_FILE: 替换 gameover.ogg bufferSource 播放
    const notes = [660, 440, 330, 220, 165]
    notes.forEach((freq, i) => {
      playSynth({ type: 'triangle', freqStart: freq, freqEnd: freq * 0.8, duration: 0.3, volume: 0.25, delay: i * 0.25 })
    })
    playNoise(0.4, 100, 600)
  },

  // ---- 场地转换音效：宏大过渡 ----
  playVenueTransition() {
    if (!gameRules.sound.enabled) return
    // PROD_AUDIO_FILE: 替换 venue_transition.ogg bufferSource 播放
    playSynth({ type: 'sawtooth', freqStart: 60, freqEnd: 200, duration: 0.8, volume: 0.18 })
    playSynth({ type: 'sine', freqStart: 200, freqEnd: 800, duration: 0.5, volume: 0.15, delay: 0.3 })
    playSynth({ type: 'triangle', freqStart: 100, freqEnd: 400, duration: 0.6, volume: 0.12, delay: 0.15 })
    playNoise(0.5, 200, 3000)
  },

  // ---- 危险预警音效（附近有掠食者时循环） ----
  _dangerTick: 0,
  tickDanger() {
    if (!gameRules.sound.enabled) return
    // PROD_AUDIO_FILE: 替换 danger_pulse.ogg bufferSource 播放
    this._dangerTick++
    if (this._dangerTick % 50 !== 0) return
    playSynth({ type: 'square', freqStart: 110, freqEnd: 90, duration: 0.08, volume: 0.12 })
  },

  // ---- 点击音效 ----
  playClick() {
    if (!gameRules.sound.enabled) return
    // PROD_AUDIO_FILE: 替换 click.ogg bufferSource 播放
    playSynth({ type: 'sine', freqStart: 1000, freqEnd: 1200, duration: 0.04, volume: 0.15 })
  },

  // ---- 重置 ----
  reset() {
    this._boostTick = 0
    this._attractTick = 0
    this._dangerTick = 0
  }
}
