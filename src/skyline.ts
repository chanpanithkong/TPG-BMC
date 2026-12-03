export function drawCity(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  if (!context) return

  function render(ctx: CanvasRenderingContext2D) {
    const width = Math.round(canvas.clientWidth / 2)
    const height = Math.round(canvas.clientHeight / 2)
    if (!width || !height) return
    canvas.width = width
    canvas.height = height
    let seed = 761
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }

    for (let layer = 0; layer < 3; layer++) {
      const ground = height - 16 + layer * 4
      const walls = [
        ['#b2a7dc', '#a7bbe5', '#c4acdc'],
        ['#9496cf', '#a48dcc', '#83adca'],
        ['#7769b2', '#8d76ba', '#688bb3', '#b07da9'],
      ][layer]
      for (let x = -7; x < width;) {
        const size = 10 + Math.floor(random() * (12 + 7 * layer))
        const roof = ground - Math.floor(height * (0.2 + random() * (0.54 - layer * 0.09)))
        ctx.fillStyle = walls[Math.floor(random() * walls.length)]
        ctx.fillRect(x, roof, size, height - roof)
        if (random() > 0.48) {
          ctx.fillRect(x + 3, roof - 4, size - 6, 4)
          if (random() > 0.65) ctx.fillRect(x + 6, roof - 10, 1, 6)
        }
        for (let y = roof + 5; y < ground; y += 5) {
          for (let column = x + 3; column < x + size - 2; column += 4) {
            if (random() < 0.32) {
              ctx.fillStyle = random() > 0.55 ? '#ffe3a7' : ['#d1cef2', '#c9cef2', '#bcb5e7'][layer]
              ctx.fillRect(column, y, 2, 2)
            }
          }
        }
        x += size + 2 + Math.floor(random() * 4)
      }
    }
    ctx.fillStyle = '#7776b3'
    ctx.fillRect(0, height - 6, width, 6)
    for (let i = 0; i < width / 4; i++) {
      ctx.fillStyle = i % 7 ? '#9f9cd1' : '#e7b6d8'
      ctx.fillRect(random() * width, height - 6 + random() * 6, 1 + random() * 11, 1)
    }
  }

  new ResizeObserver(() => render(context)).observe(canvas)
  render(context)
}
