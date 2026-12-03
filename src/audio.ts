const melodies = {
  start: [392, 494, 587],
  resume: [494, 587],
  pause: [494, 392],
  home: [587, 494, 392],
  clear: [660, 880],
  error: [330, 277],
  miss: [294, 220],
  streak: [523, 659, 784, 1047],
  level: [392, 523, 659, 784, 1047],
  end: [523, 440, 392, 330],
  outfit: [523, 784, 659, 1047, 1319],
  freeze: [988, 784, 587],
  fire: [196, 294, 440, 659],
  slow: [587, 440, 349],
  heal: [440, 554, 659, 880],
} as const

type Cue = keyof typeof melodies
const preferenceKey = 'rainy-day-typist.sound'

export class GameAudio {
  enabled = true
  private context?: AudioContext
  private master?: GainNode
  private rain?: GainNode
  private raining = false

  constructor() {
    try {
      this.enabled = localStorage.getItem(preferenceKey) !== 'off'
    } catch {
      // Sound still works when storage is unavailable.
    }
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled
    try {
      localStorage.setItem(preferenceKey, enabled ? 'on' : 'off')
    } catch {
      // Keep the preference for the current page.
    }
    if (enabled) this.unlock()
    if (this.context && this.master) {
      this.master.gain.setTargetAtTime(enabled ? 0.32 : 0, this.context.currentTime, 0.025)
    }
  }

  unlock() {
    if (!this.enabled || typeof AudioContext === 'undefined') return
    if (!this.context) this.initialize()
    if (this.context?.state === 'suspended') {
      void this.context.resume().catch(() => {
        // The browser can require a new user gesture before playing audio.
      })
    }
  }

  setRain(active: boolean) {
    if (active === this.raining) return
    this.raining = active
    if (this.context && this.rain) {
      this.rain.gain.setTargetAtTime(active ? 0.075 : 0, this.context.currentTime, 0.12)
    }
  }

  play(cue: Cue) {
    const context = this.context
    const master = this.master
    if (!this.enabled || !context || !master) return

    for (const [index, frequency] of melodies[cue].entries()) {
      const onset = context.currentTime + index * 0.085
      const note = context.createOscillator()
      const envelope = context.createGain()
      note.type = cue === 'fire' ? 'triangle' : 'sine'
      note.frequency.value = frequency
      envelope.gain.setValueAtTime(0.0001, onset)
      envelope.gain.exponentialRampToValueAtTime(cue === 'clear' ? 0.085 : 0.13, onset + 0.012)
      envelope.gain.exponentialRampToValueAtTime(0.0001, onset + 0.2)
      note.connect(envelope).connect(master)
      note.start(onset)
      note.stop(onset + 0.21)
    }
  }

  private initialize() {
    try {
      const context = new AudioContext()
      const master = context.createGain()
      master.gain.value = 0.32
      master.connect(context.destination)

      const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate)
      const samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      const noise = context.createBufferSource()
      noise.buffer = buffer
      noise.loop = true
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 1450
      const rain = context.createGain()
      rain.gain.value = this.raining ? 0.075 : 0
      noise.connect(filter).connect(rain).connect(master)
      noise.start()
      this.context = context
      this.master = master
      this.rain = rain
    } catch {
      // Audio is optional if the browser cannot open an output context.
    }
  }
}
