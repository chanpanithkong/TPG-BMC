export const skills = {
  freeze: { label: 'Freeze', key: '1', icon: '\u2744', description: 'Stops words and new spawns for 3 seconds.' },
  fire: { label: 'Fire', key: '2', icon: '\u2668', description: 'Clears all visible words.' },
  slow: { label: 'Slow', key: '3', icon: '\u25BC', description: 'Halves falling speed for 5 seconds.' },
  heal: { label: 'Heal', key: '4', icon: '\u2665', description: 'Restores 1 life, up to 5.' },
} as const

export type Skill = keyof typeof skills
export const skillNames = Object.keys(skills) as Skill[]
