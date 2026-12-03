import { Round, type Difficulty, type Drop } from './round.ts'
import { skills, skillNames, type Skill } from './skills.ts'
import { drawScenery, sceneryOptions } from './skyline.ts'
import { GameAudio } from './audio.ts'

function element<T extends HTMLElement>(id: string) {
  return document.getElementById(id) as T
}

const stage = element('stage')
const game = element('game')
const avatarHud = element('avatar-hud')
const avatarName = element('avatar-name')
const avatarAbout = element('avatar-about')
const themeName = element('theme-name')
const fullscreenButton = element<HTMLButtonElement>('fullscreen')
const fullscreenLabel = element('fullscreen-label')
const field = element('field')
const input = element<HTMLInputElement>('entry')
const form = element<HTMLFormElement>('typing')
const submit = element<HTMLButtonElement>('submit')
const soundButton = element<HTMLButtonElement>('sound')
const pauseButton = element<HTMLButtonElement>('pause')
const resetButton = element<HTMLButtonElement>('reset')
const action = element<HTMLButtonElement>('action')
const actionLabel = element('action-label')
const actionKey = element('action-key')
const overlay = element('overlay')
const heading = element('heading')
const message = element('message')
const homeHeading = heading.innerHTML
const homeMessage = message.textContent
const results = element('results')
const bonus = element('bonus')
const difficulty = element<HTMLSelectElement>('difficulty')
const difficultySetting = element('difficulty-setting')
const difficultyTip = element('difficulty-tip')
const instructions = element('instructions')
const homeOptions = element('home-options')
const appearance = element<HTMLDetailsElement>('appearance')
const paletteSelect = element<HTMLSelectElement>('palette')
const scenerySelect = element<HTMLSelectElement>('scenery')
const landscape = element<HTMLCanvasElement>('landscape')
const renderScenery = drawScenery(landscape)
const lives = element('lives')
const announcement = element('announcement')
const levelProgress = element<HTMLProgressElement>('level-progress')
const laneCount = 3
const wordHeight = 38
field.style.setProperty('--word-height', `${wordHeight}px`)
const storageKey = 'rainy-day-typist.best'
const audio = new GameAudio()
const themes = [
  { id: 'sunshower', name: 'Sunshower' },
  { id: 'berry', name: 'Berry Drizzle' },
  { id: 'mint', name: 'Mint Mist' },
  { id: 'peach', name: 'Peach Sunset' },
  { id: 'moon', name: 'Moonlight Rain' },
]
const outfits = [
  { id: 'pal', name: 'Puddle Pal', score: 0 },
  { id: 'scout', name: 'Rain Scout', score: 300 },
  { id: 'ranger', name: 'Rainbow Ranger', score: 800 },
  { id: 'captain', name: 'Storm Captain', score: 1500 },
]
const avatarTemplate = element<HTMLTemplateElement>('avatar-template')
for (const id of ['avatar-thumbnail', 'profile-avatar']) {
  element(id).append(avatarTemplate.content.cloneNode(true))
}

let mode: 'ready' | 'playing' | 'paused' | 'intermission' | 'ended' = 'ready'
let round = new Round()
let levelStart = typingTotals()
let best = 0
let lastFrame: number | undefined
let frameId = 0
let composing = false
let streak = 0
let height = field.clientHeight
const tiles = new Map<Drop, { root: HTMLElement; match: HTMLElement; mismatch: HTMLElement; rest: Text }>()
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

function currentOutfit() {
  const next = outfits.findIndex(outfit => best < outfit.score)
  return next < 0 ? outfits[outfits.length - 1] : outfits[next - 1]
}

function updateAvatar() {
  const outfit = currentOutfit()
  const next = outfits.find(candidate => candidate.score > best)
  game.dataset.outfit = outfit.id
  avatarName.textContent = outfit.name
  avatarAbout.textContent = next ? `${outfit.name} · Upgrade at ${next.score.toLocaleString()}` : outfit.name
  avatarHud.title = avatarAbout.textContent
}

function applyPalette(id: string) {
  const theme = themes.find(candidate => candidate.id === id) ?? themes[0]
  game.dataset.theme = theme.id
  themeName.textContent = theme.name
  return theme.name
}

function chooseTheme(previous?: string) {
  const choices = themes.filter(theme => theme.id !== previous)
  const id = paletteSelect.value === 'random'
    ? choices[Math.floor(Math.random() * choices.length)].id
    : paletteSelect.value
  announcement.textContent = `Level ${round.level}. ${applyPalette(id)}.`
}

function applyScenery() {
  const view = sceneryOptions.find(option => option === scenerySelect.value) ?? 'city'
  landscape.dataset.view = view
  renderScenery(view)
}

function restoreAppearance() {
  try {
    const palette = localStorage.getItem('rainy-day-typist.palette')
    const scenery = localStorage.getItem('rainy-day-typist.scenery')
    if (themes.some(theme => theme.id === palette) && palette) paletteSelect.value = palette
    if (sceneryOptions.some(view => view === scenery) && scenery) scenerySelect.value = scenery
  } catch {
    // Use the default appearance when storage is unavailable.
  }
  applyPalette(paletteSelect.value)
  applyScenery()
}

function saveAppearance() {
  applyPalette(paletteSelect.value)
  applyScenery()
  try {
    localStorage.setItem('rainy-day-typist.palette', paletteSelect.value)
    localStorage.setItem('rainy-day-typist.scenery', scenerySelect.value)
  } catch {
    // Keep the appearance for the current page.
  }
}

function updateStats() {
  element('best').textContent = String(best)
  element('score').textContent = String(round.score)
  element('level').textContent = String(round.level).padStart(2, '0')
  levelProgress.value = round.cleared % levelProgress.max
  lives.innerHTML = Array.from({ length: 5 }, (_, i) =>
    `<span aria-hidden="true" class="${i < round.lives ? 'full' : ''}">&#9829;</span>`).join('')
  lives.setAttribute('aria-label', `${round.lives} lives`)
}

function typingTotals() {
  return {
    words: round.cleared,
    characters: round.charactersSubmitted,
    errors: round.errors,
    seconds: round.secondsPlayed,
    score: round.score,
  }
}

function showSummary(scope: 'level' | 'round') {
  const totals = typingTotals()
  const baseline = scope === 'level' ? levelStart : { words: 0, characters: 0, errors: 0, seconds: 0, score: 0 }
  const words = totals.words - baseline.words
  const seconds = totals.seconds - baseline.seconds
  element('result-wps').textContent = seconds > 0 ? (words / seconds).toFixed(2) : '0.00'
  element('result-words').textContent = String(words)
  element('result-chars').textContent = String(totals.characters - baseline.characters)
  element('result-errors').textContent = String(totals.errors - baseline.errors)
  element('result-score').textContent = String(totals.score - baseline.score)
  element('result-score-label').textContent = scope === 'level' ? 'LEVEL SCORE' : 'FINAL SCORE'
  element('result-best-row').hidden = scope === 'level'
  element('result-best').textContent = String(best)
}

function updateMatches() {
  const prefix = input.value.toLowerCase()
  const matches = Array.from(tiles, ([drop, tile]) => {
    const word = drop.word
    let count = 0
    while (count < prefix.length && count < word.length && prefix[count] === word[count]) count++
    return { word, tile, count }
  })
  const longest = Math.max(0, ...matches.map(match => match.count))
  const invalid = matches.length > 0 && longest < prefix.length
  input.setAttribute('aria-invalid', String(invalid))

  for (const { word, tile, count: shared } of matches) {
    const count = shared === (invalid ? longest : prefix.length) ? shared : 0
    const mismatch = invalid && count > 0 ? word.slice(count, count + 1) : ''
    tile.match.textContent = word.slice(0, count)
    tile.mismatch.textContent = mismatch
    tile.rest.data = word.slice(count + mismatch.length)
    tile.root.classList.toggle('matched', Boolean(count))
    tile.root.classList.toggle('mismatched', Boolean(mismatch))
  }
}

function renderDrops() {
  let wordsChanged = false
  for (const [drop, tile] of tiles) {
    if (!round.drops.includes(drop)) {
      tile.root.remove()
      tiles.delete(drop)
      wordsChanged = true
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
      const mismatch = document.createElement('span')
      mismatch.className = 'word-mismatch'
      const rest = document.createTextNode(drop.word)
      root.append(match, mismatch, rest)
      field.append(root)
      tile = { root, match, mismatch, rest }
      tiles.set(drop, tile)
      wordsChanged = true
    }
    tile.root.style.transform = `translate(-50%, ${drop.y}px)`
  }
  if (wordsChanged) updateMatches()
}

function renderBonus() {
  audio.setRain(mode === 'playing' && round.freeze === 0)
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
  audio.unlock()
  audio.play(mode === 'paused' ? 'resume' : 'start')
  mode = 'playing'
  avatarHud.hidden = themeName.hidden = false
  stage.classList.add('in-play')
  stage.classList.remove('paused')
  overlay.classList.remove('celebrate')
  overlay.hidden = true
  field.inert = false
  input.disabled = submit.disabled = pauseButton.disabled = false
  resetButton.disabled = false
  renderBonus()
  input.focus({ preventScroll: true })
  lastFrame = undefined
  frameId = requestAnimationFrame(frame)
}

function stop(next: 'ready' | 'paused' | 'intermission' | 'ended') {
  mode = next
  if (!document.hidden) {
    const cue = next === 'intermission' ? 'level' : next === 'ended' ? 'end' : next === 'ready' ? 'home' : 'pause'
    audio.play(cue)
  }
  avatarHud.hidden = themeName.hidden = true
  stage.classList.remove('in-play')
  overlay.classList.toggle('celebrate', next === 'intermission')
  stage.classList.toggle('paused', next === 'paused' || next === 'intermission')
  cancelAnimationFrame(frameId)
  input.disabled = submit.disabled = pauseButton.disabled = true
  resetButton.disabled = next === 'ready'
  composing = false
  field.inert = true
  overlay.hidden = false
  overlay.scrollTop = 0
  results.hidden = next !== 'ended' && next !== 'intermission'
  difficultySetting.hidden = next === 'paused' || next === 'intermission'
  difficultyTip.hidden = next !== 'ready'
  homeOptions.hidden = next !== 'ready'
  renderBonus()
  actionKey.textContent = next === 'paused' ? 'ESC' : 'ENTER'
  action.setAttribute('aria-keyshortcuts', next === 'paused' ? 'Escape Enter' : 'Enter')
  if (next === 'ready') {
    applyPalette(paletteSelect.value)
    heading.innerHTML = homeHeading
    message.textContent = homeMessage
    actionLabel.textContent = 'Play'
    instructions.removeAttribute('open')
    appearance.open = false
  } else if (next === 'paused') {
    heading.textContent = 'Paused'
    message.textContent = ''
    actionLabel.textContent = 'Resume'
  } else if (next === 'intermission') {
    heading.textContent = `Level ${round.level - 1} complete`
    message.textContent = `Nice work! Ready for level ${round.level}?`
    actionLabel.textContent = 'Continue'
    showSummary('level')
  } else {
    heading.textContent = 'Round over'
    message.textContent = `You reached level ${round.level}!`
    actionLabel.textContent = 'Play Again'
    showSummary('round')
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
    streak = 0
    if (round.lives > 0) audio.play('miss')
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
  const previousLevel = round.level
  const cleared = round.clear(word)
  if (!cleared) {
    streak = 0
    audio.play('error')
    input.animate(
      [{ boxShadow: 'inset 0 0 0 2px #ff899a' }, { boxShadow: 'inset 0 0 0 2px transparent' }],
      { duration: 240 },
    )
    announcement.textContent = 'Word not found'
    return
  }
  streak++
  const milestone = streak % 5 === 0
  if (round.level === previousLevel) showPoints(cleared, milestone)
  const previousOutfit = currentOutfit()
  if (round.score > best) {
    best = round.score
    try {
      localStorage.setItem(storageKey, String(best))
    } catch {
      // Keep the personal best in memory for the current session.
    }
  }
  const feedback = []
  if (milestone) feedback.push(`${streak} words in a row!`)
  if (cleared.skill) feedback.push(`${skills[cleared.skill].label} saved. Press ${skills[cleared.skill].key} to use it.`)
  const outfit = currentOutfit()
  if (round.level === previousLevel) {
    audio.play(outfit !== previousOutfit ? 'outfit' : milestone ? 'streak' : 'clear')
  }
  if (outfit !== previousOutfit) {
    updateAvatar()
    feedback.push(`New outfit unlocked. ${outfit.name}!`)
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      avatarHud.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 450)
    }
  }
  announcement.textContent = feedback.join(' ')
  updateStats()
  renderDrops()
  renderBonus()
  if (round.level !== previousLevel) stop('intermission')
}

function showPoints(drop: Drop, milestone: boolean) {
  const points = document.createElement('span')
  points.className = milestone ? 'points-pop streak-pop' : 'points-pop'
  points.setAttribute('aria-hidden', 'true')
  const earned = `+${drop.word.length * 10}`
  points.textContent = milestone ? `${earned} · ${streak} in a row!` : earned
  const stars = document.createElement('span')
  stars.className = 'points-stars'
  stars.innerHTML = '<i>★</i><i>✦</i><i>★</i>'
  points.append(stars)
  points.style.left = `${(drop.lane + 0.5) * 100 / laneCount}%`
  points.style.top = `${Math.max(15, drop.y + 8)}px`
  points.addEventListener('animationend', event => {
    if (event.target === points) points.remove()
  })
  field.append(points)
}

function resetRound() {
  cancelAnimationFrame(frameId)
  stage.querySelectorAll('.skill-effect, .points-pop').forEach(effect => effect.remove())
  round = new Round(difficulty.value as Difficulty)
  streak = 0
  levelStart = typingTotals()
  composing = false
  input.value = ''
  updateMatches()
  announcement.textContent = ''
  updateStats()
  renderDrops()
}

function startRound() {
  resetRound()
  chooseTheme()
  play()
}

function returnHome() {
  resetRound()
  stop('ready')
}

action.addEventListener('click', () => {
  if (mode === 'paused') play()
  else if (mode === 'intermission') {
    levelStart = typingTotals()
    chooseTheme(game.dataset.theme)
    play()
  } else startRound()
})
action.addEventListener('keydown', event => {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault()
})
pauseButton.addEventListener('click', () => stop('paused'))
resetButton.addEventListener('click', returnHome)
paletteSelect.addEventListener('change', saveAppearance)
scenerySelect.addEventListener('change', saveAppearance)
appearance.addEventListener('toggle', () => {
  if (appearance.open) appearance.scrollIntoView({ block: 'nearest' })
})

function updateSoundButton() {
  soundButton.setAttribute('aria-pressed', String(audio.enabled))
  soundButton.title = audio.enabled ? 'Mute game sound' : 'Turn on game sound'
}

soundButton.addEventListener('click', () => {
  audio.setEnabled(!audio.enabled)
  updateSoundButton()
  if (audio.enabled) audio.play('resume')
  if (mode === 'playing') input.focus({ preventScroll: true })
})

function updateFullscreen() {
  const expanded = document.fullscreenElement === game || game.classList.contains('expanded')
  const label = expanded ? 'Exit fullscreen' : 'Fullscreen'
  fullscreenLabel.textContent = label
  fullscreenButton.title = `${label} (F2)`
  fullscreenButton.setAttribute('aria-label', label)
  fullscreenButton.setAttribute('aria-pressed', String(expanded))
  if (mode === 'playing') input.focus({ preventScroll: true })
}

fullscreenButton.addEventListener('click', async () => {
  if (document.fullscreenElement === game) {
    await document.exitFullscreen()
    return
  }
  if (game.classList.contains('expanded')) {
    game.classList.remove('expanded')
  } else {
    try {
      await game.requestFullscreen()
      return
    } catch {
      game.classList.add('expanded')
    }
  }
  updateFullscreen()
})
document.addEventListener('fullscreenchange', updateFullscreen)

function useSkill(name: Skill) {
  if (mode !== 'playing' || !round.useSkill(name)) return
  audio.play(name)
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
  if (event.key === 'F2') {
    event.preventDefault()
    fullscreenButton.click()
    return
  }
  if (event.key === 'F8' && !resetButton.disabled) {
    event.preventDefault()
    returnHome()
    return
  }
  const skill = skillNames.find(name => skills[name].key === event.key)
  if (skill && mode === 'playing') {
    event.preventDefault()
    useSkill(skill)
    return
  }
  if (event.key === 'Escape' && (mode === 'playing' || mode === 'paused')) {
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
  if (resized !== height && height > wordHeight && resized > wordHeight) {
    const travel = resized - wordHeight
    for (const drop of round.drops) {
      drop.y *= travel / (height - wordHeight)
    }
    // Keep later words behind the ones that spawned before them.
    for (let lane = 0; lane < laneCount; lane++) {
      let limit = travel - 0.01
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
restoreAppearance()
updateStats()
updateAvatar()
updateSoundButton()
renderBonus()
field.inert = true
element('loading').remove()
overlay.hidden = false
game.removeAttribute('data-loading')
