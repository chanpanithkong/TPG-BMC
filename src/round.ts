import { words } from './words.ts'
import { skillNames, type Skill } from './skills.ts'

const settings = {
  'very-easy': { speed: 0.065, interval: 2.65 },
  easy: { speed: 0.085, interval: 2.1 },
  medium: { speed: 0.103, interval: 1.78 },
  hard: { speed: 0.137, interval: 1.42 },
  expert: { speed: 0.172, interval: 1.14 },
}

export type Difficulty = keyof typeof settings

const wordsPerLevel = 10

export interface Drop {
  word: string
  lane: number
  y: number
  skill?: Skill
}

export class Round {
  drops: Drop[] = []
  lives = 5
  score = 0
  cleared = 0
  secondsPlayed = 0
  charactersSubmitted = 0
  errors = 0
  freeze = 0
  slow = 0
  charges: Record<Skill, number> = { freeze: 0, fire: 0, slow: 0, heal: 0 }
  private nextSpawn = 0
  private spawned = 0
  private nextBonus: number
  private nextSkill = 0

  constructor(private difficulty: Difficulty = 'medium', private random = Math.random) {
    this.nextBonus = 6 + Math.floor(this.random() * 4)
  }

  get level() {
    return 1 + Math.floor(this.cleared / wordsPerLevel)
  }

  clear(word: string) {
    if (!word || this.lives === 0) return false
    this.charactersSubmitted += Array.from(word).length
    const index = this.drops.findIndex(drop => drop.word === word)
    if (index < 0) {
      this.errors++
      return false
    }
    const [drop] = this.drops.splice(index, 1)
    this.score += 10 * drop.word.length
    this.cleared++
    if (drop.skill) this.charges[drop.skill]++
    if (this.cleared % wordsPerLevel === 0) {
      this.drops = []
      this.nextSpawn = 0
    }
    return drop
  }

  canUse(skill: Skill) {
    if (this.lives === 0 || this.charges[skill] === 0) return false
    switch (skill) {
      case 'freeze': return this.freeze === 0
      case 'fire': return this.drops.length > 0
      case 'slow': return this.slow === 0
      case 'heal': return this.lives < 5
    }
  }

  useSkill(skill: Skill) {
    if (!this.canUse(skill)) return false
    this.charges[skill]--
    switch (skill) {
      case 'freeze': this.freeze = 3; break
      case 'fire': this.drops = []; break
      case 'slow': this.slow = 5; break
      case 'heal': this.lives++; break
    }
    return true
  }

  tick(seconds: number, height: number, laneCount: number, wordHeight: number) {
    if (this.lives === 0 || height <= wordHeight) return
    this.secondsPlayed += seconds
    const frozen = Math.min(this.freeze, seconds)
    this.freeze -= frozen
    this.slow = Math.max(0, this.slow - frozen)
    seconds -= frozen
    if (seconds === 0) return

    const { speed, interval } = settings[this.difficulty]
    const progression = Math.min(this.level - 1, 10)
    const slowed = Math.min(this.slow, seconds)
    this.slow -= slowed
    const distance = height * Math.min(0.205, speed + progression * 0.01) * (seconds - slowed / 2)
    for (const drop of this.drops) {
      drop.y += distance
    }
    this.drops = this.drops.filter(drop => {
      if (drop.y + wordHeight < height) return true
      this.lives = Math.max(0, this.lives - 1)
      return false
    })
    if (this.lives === 0) return

    this.nextSpawn -= seconds
    if (this.nextSpawn > 0) return
    const openLanes = Array.from({ length: laneCount }, (_, lane) => lane)
      .filter(lane => this.drops.every(drop => drop.lane !== lane || drop.y >= wordHeight + 10))
    const available = words.filter(word => !this.drops.some(drop => drop.word === word))
    if (!openLanes.length || !available.length) return

    const lane = openLanes[Math.floor(this.random() * openLanes.length)]
    const word = available[Math.floor(this.random() * available.length)]
    let skill: Skill | undefined
    if (++this.spawned === this.nextBonus) {
      skill = skillNames[this.nextSkill]
      this.nextSkill = (this.nextSkill + 1) % skillNames.length
      this.nextBonus += 5 + Math.floor(this.random() * 4)
    }
    this.drops.push({ word, lane, y: 0, skill })
    this.nextSpawn = Math.max(0.93, interval - progression * 0.085)
  }
}
