for (const spoiler of document.querySelectorAll('.review .spoiler')) {
  spoiler.setAttribute('role', 'button')
  spoiler.setAttribute('aria-pressed', 'false')
  spoiler.addEventListener('click', () => {
    const revealed = spoiler.getAttribute('aria-pressed') === 'true'
    spoiler.setAttribute('aria-pressed', String(!revealed))
  })
  spoiler.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      spoiler.click()
    }
  })
}
