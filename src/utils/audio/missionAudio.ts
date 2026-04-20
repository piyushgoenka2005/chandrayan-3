let audioContext: AudioContext | null = null

const ensureContext = () => {
  if (!audioContext) {
    audioContext = new AudioContext()
  }

  if (audioContext.state === 'suspended') {
    void audioContext.resume()
  }

  return audioContext
}

const playTone = (frequency: number, durationSec: number, type: OscillatorType, gainValue: number) => {
  const ctx = ensureContext()
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()

  oscillator.type = type
  oscillator.frequency.value = frequency

  gain.gain.setValueAtTime(0, ctx.currentTime)
  gain.gain.linearRampToValueAtTime(gainValue, ctx.currentTime + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec)

  oscillator.connect(gain)
  gain.connect(ctx.destination)

  oscillator.start(ctx.currentTime)
  oscillator.stop(ctx.currentTime + durationSec)
}

export const missionAudio = {
  unlock: () => {
    ensureContext()
  },
  phaseBeep: () => playTone(880, 0.18, 'triangle', 0.08),
  burnCue: () => {
    playTone(180, 0.5, 'sawtooth', 0.05)
    playTone(240, 0.35, 'square', 0.03)
  },
  launchRumble: () => playTone(60, 1.4, 'sawtooth', 0.07),
}
