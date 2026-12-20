// Two filtered noise beds. Slow independent changes in gain keep the loop indistinct.
export function makeLake() {
  const Context =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  const ctx = new Context()
  const volume = ctx.createGain()
  volume.gain.value = 0
  volume.connect(ctx.destination)
  function layer(hz: number, speed: number, level: number) {
    const noise = ctx.createBuffer(2, ctx.sampleRate * 6, ctx.sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const data = noise.getChannelData(channel)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    const source = ctx.createBufferSource()
    source.buffer = noise
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = hz
    filter.Q.value = -4
    const gain = ctx.createGain()
    gain.gain.value = level
    const wave = ctx.createOscillator()
    wave.frequency.value = speed
    const depth = ctx.createGain()
    depth.gain.value = level * 0.42
    wave.connect(depth).connect(gain.gain)
    source.connect(filter).connect(gain).connect(volume)
    wave.start()
    source.start()
  }
  layer(360, 0.069, 0.25)
  layer(1300, 0.15, 0.05)
  let timer: number | undefined
  return {
    async set(enabled: boolean) {
      window.clearTimeout(timer)
      volume.gain.setTargetAtTime(enabled ? 0.58 : 0, ctx.currentTime, enabled ? 0.45 : 0.105)
      if (enabled) await ctx.resume()
      else timer = window.setTimeout(() => ctx.suspend(), 750)
    },
    close() {
      window.clearTimeout(timer)
      void ctx.close()
    },
  }
}
