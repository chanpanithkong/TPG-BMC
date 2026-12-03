export const sceneryOptions = ['city', 'rice', 'mountains', 'forest'] as const
export type Scenery = (typeof sceneryOptions)[number]

export function drawScenery(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')
  if (!context) return () => {}
  let scenery: Scenery = 'city'

  function render(ctx: CanvasRenderingContext2D) {
    const width = Math.round(canvas.clientWidth / 2)
    const height = Math.round(canvas.clientHeight / 2)
    if (!width || !height) return
    canvas.width = width
    canvas.height = height
    if (scenery === 'mountains') {
      drawMountains(ctx, width, height)
      return
    }
    if (scenery === 'rice') {
      drawRiceFields(ctx, width, height)
      return
    }
    if (scenery === 'forest') {
      drawForest(ctx, width, height)
      return
    }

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
  return (view: Scenery) => {
    scenery = view
    render(context)
  }
}

function shape(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  color: string,
  points: [number, number][],
) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(points[0][0] * width, points[0][1] * height)
  for (const [x, y] of points.slice(1)) ctx.lineTo(x * width, y * height)
  ctx.closePath()
  ctx.fill()
}

function drawMountains(ctx: CanvasRenderingContext2D, width: number, height: number) {
  shape(ctx, width, height, '#a3add4', [
    [0, .73], [.11, .28], [.23, .62], [.38, .15], [.51, .62], [.65, .38], [.82, .65],
    [.92, .25], [1, .50], [1, 1], [0, 1],
  ])
  shape(ctx, width, height, '#7489bc', [
    [0, .91], [.17, .50], [.24, .66], [.44, .54], [.63, .06], [.76, .60],
    [.87, .35], [1, .79], [1, 1], [0, 1],
  ])
  shape(ctx, width, height, '#ecf2fc', [
    [.54, .29], [.63, .06], [.71, .39], [.66, .30], [.635, .37], [.61, .26], [.57, .37],
  ])
  shape(ctx, width, height, '#d5e1f4', [[.82, .47], [.87, .35], [.91, .49], [.88, .46], [.865, .52]])
  shape(ctx, width, height, '#5876a5', [
    [0, .84], [.14, .75], [.30, .88], [.54, .79], [.73, .91], [.88, .75], [1, .78], [1, 1], [0, 1],
  ])
}

function drawRiceFields(ctx: CanvasRenderingContext2D, width: number, height: number) {
  shape(ctx, width, height, '#a7c69e', [
    [0, .64], [.17, .30], [.28, .26], [.45, .61], [.64, .39], [.82, .52], [1, .22], [1, 1], [0, 1],
  ])
  const colors = ['#d9e4a2', '#b5d488', '#89bc79', '#5d9e6e']
  for (const [row, color] of colors.entries()) {
    const y = .58 + row * .11
    shape(ctx, width, height, color, [
      [0, y + .02], [.22, y + .08], [.53, y - .03], [.77, y + .03], [1, y - .03], [1, 1], [0, 1],
    ])
    ctx.strokeStyle = '#f3edbd'
    ctx.beginPath()
    ctx.moveTo(0, (y + .02) * height)
    ctx.lineTo(.22 * width, (y + .08) * height)
    ctx.lineTo(.53 * width, (y - .03) * height)
    ctx.lineTo(.77 * width, (y + .03) * height)
    ctx.lineTo(width, (y - .03) * height)
    ctx.stroke()
  }
  ctx.fillStyle = '#63916b'
  for (let x = 6; x < width; x += 11) {
    const y = height * (.93 + (x % 7) / 120)
    ctx.fillRect(x, y, 1, 3)
    ctx.fillRect(x + 2, y + 1, 1, 2)
  }
  shape(ctx, width, height, '#b48a6e', [[.7, .49], [.76, .49], [.76, .65], [.7, .65]])
  shape(ctx, width, height, '#80627c', [[.69, .51], [.73, .36], [.77, .51]])
}

function drawForest(ctx: CanvasRenderingContext2D, width: number, height: number) {
  shape(ctx, width, height, '#adc9bb', [
    [0, .62], [.12, .51], [.32, .64], [.51, .48], [.70, .65], [.88, .45], [1, .53], [1, 1], [0, 1],
  ])
  const colors = ['#8eb4a5', '#669e8d', '#467e73']
  for (const [layer, color] of colors.entries()) {
    const base = height * (.68 + layer * .13)
    for (let x = -6 + layer * 9; x < width + 10; x += 12 + layer * 7) {
      const treeHeight = height * (.2 + ((x + 24) % 19) * .018)
      const radius = 5 + layer * 2
      ctx.fillStyle = '#547465'
      ctx.fillRect(x, base - treeHeight * .43, 2, treeHeight * .5)
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(x + 1, base - treeHeight)
      ctx.lineTo(x - radius, base - treeHeight * .26)
      ctx.lineTo(x + radius + 2, base - treeHeight * .26)
      ctx.closePath()
      ctx.fill()
    }
  }
  shape(ctx, width, height, '#517f71', [[0, .92], [.22, .97], [.56, .92], [.78, .97], [1, .91], [1, 1], [0, 1]])
}
