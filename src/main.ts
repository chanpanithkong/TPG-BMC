import './style.css'
import { Round, type Difficulty, type Drop } from './round.ts'
import { skills, skillNames, type Skill } from './skills.ts'
import { drawCity } from './skyline.ts'

function element<T extends HTMLElement>(id: string) {
  return document.getElementById(id) as T
}

const stage = element('stage')
const field = element('field')
const input = element<HTMLInputElement>('entry')
const form = element<HTMLFormElement>('typing')
const submit = element<HTMLButtonElement>('submit')
const pauseButton = element<HTMLButtonElement>('pause')
const action = element<HTMLButtonElement>('action')
const actionLabel = element('action-label')
const actionKey = element('action-key')
const overlay = element('overlay')
const heading = element('heading')
const message = element('message')
const results = element('results')
const bonus = element('bonus')
const difficulty = element<HTMLSelectElement>('difficulty')
const difficultySetting = element('difficulty-setting')
const instructions = element('instructions')
const lives = element('lives')
const announcement = element('announcement')
const laneCount = 3
const wordHeight = 38
field.style.setProperty('--word-height', `${wordHeight}px`)
const storageKey = 'rainy-day-typist.best'

let mode: 'ready' | 'playing' | 'paused' | 'ended' = 'ready'
let round = new Round()
let best = 0
let lastFrame: number | undefined
let frameId = 0
let composing = false
let height = field.clientHeight
const tiles = new Map<Drop, { root: HTMLElement; match: HTMLElement; rest: Text }>()
const skillButtons = skillNames.map(name => {
  const skill = skills[name]
  const button = document.createElement('button')
  button.type = 'button'
  button.className = `skill-button skill-${name}`
  button.title = skill.description
  button.setAttribute('aria-keyshortcuts', skill.key)
  button.innerHTML = `<kbd aria-hidden="true">${skill.key}</kbd><span aria-hidden="true">${skill.icon}</span><span>${skill.label}</span>`
  const count = document.createElement('b')
  button.append(count)
  button.addEventListener('click', () => useSkill(name))
  element('skills').append(button)
  const instruction = document.createElement('li')
  instruction.textContent = `${skill.key} · ${skill.icon} ${skill.label}. ${skill.description}`
  element('skill-instructions').append(instruction)
  return { name, button, count }
})

try {
  best = Math.max(0, Number(localStorage.getItem(storageKey)) || 0)
} catch {
  // The game remains playable when storage is unavailable.
}

function updateStats() {
  element('best').textContent = String(best)
  element('score').textContent = String(round.score)
  element('level').textContent = String(round.level).padStart(2, '0')
  lives.innerHTML = Array.from({ length: 5 }, (_, i) =>
    `<span aria-hidden="true" class="${i < round.lives ? 'full' : ''}">&#9829;</span>`).join('')
  lives.setAttribute('aria-label', `${round.lives} lives`)
}

function updateMatches() {
  const prefix = input.value.toLowerCase()
  for (const [drop, tile] of tiles) {
    const count = prefix && drop.word.startsWith(prefix) ? prefix.length : 0
    tile.match.textContent = drop.word.slice(0, count)
    tile.rest.data = drop.word.slice(count)
    tile.root.classList.toggle('matched', Boolean(count))
  }
}

function renderDrops() {
  for (const [drop, tile] of tiles) {
    if (!round.drops.includes(drop)) {
      tile.root.remove()
      tiles.delete(drop)
    }
  }
  for (const drop of round.drops) {
    let tile = tiles.get(drop)
    if (!tile) {
      const root = document.createElement('div')
      root.className = drop.skill ? `word skill-word skill-${drop.skill}` : 'word'
      root.style.left = `${(drop.lane + 0.5) * 100 / laneCount}%`
      if (drop.skill) {
        const skill = skills[drop.skill]
        const icon = document.createElement('span')
        icon.textContent = skill.icon
        icon.title = `${skill.label} bonus`
        icon.setAttribute('aria-label', `${skill.label} bonus`)
        icon.className = 'word-icon'
        root.append(icon)
      }
      const match = document.createElement('mark')
      const rest = document.createTextNode(drop.word)
      root.append(match, rest)
      field.append(root)
      tile = { root, match, rest }
      tiles.set(drop, tile)
      updateMatches()
    }
    tile.root.style.transform = `translate(-50%, ${drop.y}px)`
  }
}

function renderBonus() {
  for (const { name, button, count } of skillButtons) {
    const inventory = String(round.charges[name])
    if (count.textContent !== inventory) {
      count.textContent = inventory
      button.setAttribute('aria-label', `${skills[name].label} (${inventory} saved)`)
    }
    button.disabled = mode !== 'playing' || !round.canUse(name)
  }
  const display = (['freeze', 'slow'] as const)
    .filter(name => round[name] > 0)
    .map(name => `${skills[name].icon} ${skills[name].label} ${(Math.ceil(round[name] * 10) / 10).toFixed(1)}s`)
    .join(' · ')
  bonus.hidden = !display
  if (bonus.textContent !== display) bonus.textContent = display
  stage.classList.toggle('frozen', round.freeze > 0)
}

function play() {
  mode = 'playing'
  stage.classList.remove('paused')
  overlay.hidden = true
  field.inert = false
  input.disabled = submit.disabled = pauseButton.disabled = false
  renderBonus()
  input.focus({ preventScroll: true })
  lastFrame = undefined
  frameId = requestAnimationFrame(frame)
}

function stop(next: 'paused' | 'ended') {
  mode = next
  stage.classList.toggle('paused', next === 'paused')
  cancelAnimationFrame(frameId)
  input.disabled = submit.disabled = pauseButton.disabled = true
  composing = false
  field.inert = true
  overlay.hidden = false
  results.hidden = next !== 'ended'
  difficultySetting.hidden = instructions.hidden = next === 'paused'
  renderBonus()
  actionKey.textContent = next === 'paused' ? 'ESC' : 'ENTER'
  action.setAttribute('aria-keyshortcuts', next === 'paused' ? 'Escape Enter' : 'Enter')
  if (next === 'paused') {
    heading.textContent = 'Paused'
    message.textContent = ''
    actionLabel.textContent = 'Resume'
  } else {
    heading.textContent = 'Round over'
    message.textContent = ''
    actionLabel.textContent = 'Play Again'
    element('final-score').textContent = String(round.score)
    element('final-best').textContent = String(best)
  }
  action.focus({ preventScroll: true })
}

function frame(now: number) {
  if (mode !== 'playing') return
  const previousLives = round.lives
  const seconds = lastFrame === undefined ? 0 : (now - lastFrame) / 1000
  lastFrame = now
  round.tick(seconds, height, laneCount, wordHeight)
  renderDrops()
  renderBonus()
  if (previousLives !== round.lives) {
    updateStats()
    announcement.textContent = `${round.lives} lives remaining`
  }
  if (round.lives === 0) stop('ended')
  else frameId = requestAnimationFrame(frame)
}

function submitWord() {
  if (mode !== 'playing' || composing) return
  const word = input.value.trim().toLowerCase()
  input.value = ''
  updateMatches()
  if (!word) return
  const cleared = round.clear(word)
  if (!cleared) {
    input.animate(
      [{ boxShadow: 'inset 0 0 0 2px #ff899a' }, { boxShadow: 'inset 0 0 0 2px transparent' }],
      { duration: 240 },
    )
    announcement.textContent = 'Word not found'
    return
  }
  if (round.score > best) {
    best = round.score
    try {
      localStorage.setItem(storageKey, String(best))
    } catch {
      // Keep the personal best in memory for the current session.
    }
  }
  announcement.textContent = cleared.skill ? `${skills[cleared.skill].label} saved. Press ${skills[cleared.skill].key} to use it.` : ''
  updateStats()
  renderDrops()
  renderBonus()
}

action.addEventListener('click', () => {
  if (mode !== 'paused') {
    stage.querySelectorAll('.skill-effect').forEach(effect => effect.remove())
    round = new Round(difficulty.value as Difficulty)
    input.value = ''
    announcement.textContent = ''
    updateStats()
    renderDrops()
    renderBonus()
  }
  play()
})
pauseButton.addEventListener('click', () => stop('paused'))

function useSkill(name: Skill) {
  if (mode !== 'playing' || !round.useSkill(name)) return
  const effect = document.createElement('div')
  effect.className = `skill-effect effect-${name} skill-${name}`
  effect.setAttribute('aria-hidden', 'true')
  const symbol = document.createElement('span')
  symbol.textContent = skills[name].icon
  effect.append(symbol)
  effect.addEventListener('animationend', () => effect.remove(), { once: true })
  field.before(effect)
  announcement.textContent = `${skills[name].label} activated. ${skills[name].description}`
  updateStats()
  renderDrops()
  renderBonus()
  input.focus({ preventScroll: true })
}

document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.isComposing || composing || event.keyCode === 229 ||
      event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
  const skill = skillNames.find(name => skills[name].key === event.key)
  if (skill && mode === 'playing') {
    event.preventDefault()
    useSkill(skill)
    return
  }
  if (event.key === 'Escape' && mode !== 'ready' && mode !== 'ended') {
    event.preventDefault()
    if (mode === 'playing') stop('paused')
    else play()
    return
  }
  const target = event.target
  if (event.key === 'Enter' && mode !== 'playing' &&
      !(target instanceof Element && target.closest('button, select, summary'))) {
    event.preventDefault()
    action.click()
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'playing') stop('paused')
})

input.addEventListener('compositionstart', () => { composing = true })
input.addEventListener('compositionend', () => { composing = false })
input.addEventListener('keydown', event => {
  if (composing || event.isComposing || event.keyCode === 229) return
  if (event.key !== ' ' && event.key !== 'Enter') return
  event.preventDefault()
  if (!event.repeat) submitWord()
})
input.addEventListener('beforeinput', event => {
  if (composing || event.isComposing || event.inputType !== 'insertText' || event.data !== ' ') return
  if (event.cancelable) {
    event.preventDefault()
    submitWord()
  }
})
input.addEventListener('input', event => {
  const edit = event as InputEvent
  if (!composing && !edit.isComposing && edit.inputType === 'insertText' && input.value.endsWith(' ')) {
    submitWord()
  } else {
    updateMatches()
  }
})
form.addEventListener('submit', event => {
  event.preventDefault()
  submitWord()
  if (mode === 'playing') input.focus({ preventScroll: true })
})
field.addEventListener('pointerdown', () => {
  if (mode === 'playing') input.focus({ preventScroll: true })
})

new ResizeObserver(() => {
  const resized = field.clientHeight
  if (height > wordHeight && resized > wordHeight) {
    for (const drop of round.drops) {
      // Preserve the lane spacing as the keyboard and browser resize the playfield.
      const bottomOffset = height - wordHeight - drop.y
      drop.y = Math.max(0, resized - wordHeight - bottomOffset)
    }
    // When shrinking, push earlier drops upward to preserve their gaps.
    for (let lane = 0; lane < laneCount; lane++) {
      let limit = resized - wordHeight
      for (const drop of round.drops.filter(drop => drop.lane === lane)) {
        drop.y = Math.min(drop.y, limit)
        limit = drop.y - wordHeight - 10
      }
    }
    renderDrops()
  }
  height = resized
}).observe(field)

function resizeViewport() {
  if (window.visualViewport?.scale === 1) {
    document.documentElement.style.setProperty('--viewport', `${window.visualViewport.height}px`)
  }
}
window.visualViewport?.addEventListener('resize', resizeViewport)
resizeViewport()
drawCity(element<HTMLCanvasElement>('city'))
updateStats()
renderBonus()
