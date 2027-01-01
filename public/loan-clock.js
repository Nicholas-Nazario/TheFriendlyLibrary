;(() => {
  const meters = [...document.querySelectorAll('.loan-meter')].map(meter => {
    const start = Number(meter.dataset.start)
    const fields = meter.querySelectorAll('.meter-screen b')
    const button = meter.querySelector('button')
    let frozen = false
    function tick() {
      if (frozen || meter.closest('details:not([open])')) return
      const seconds = Math.max(0, Math.floor((Date.now() - start) / 1000))
      const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
        Math.floor(seconds / 60) % 60, seconds % 60]
      fields.forEach((field, i) => {
        const digits = String(values[i]).padStart(i ? 2 : 3, '0')
        if (field.textContent !== digits) field.textContent = digits
      })
      meter.hidden = false
    }
    button.addEventListener('click', () => {
      frozen = !frozen
      button.textContent = frozen ? 'Resume live' : 'Freeze display'
      tick()
    })
    meter.closest('details')?.addEventListener('toggle', tick)
    tick()
    return tick
  })
  if (meters.length) setInterval(() => meters.forEach(tick => tick()), 1000)
})()
