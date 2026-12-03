# Rainy Day Typist

A single-player typing game set above an original, procedurally drawn rainy skyline. Your personal best is stored in this browser.

## Commands

```sh
npm install
npm run dev
npm run build
```

Open the local URL printed by Vite. The production build goes to `dist/`. Run `npm run preview` to serve that build locally.

## How to play

1. Choose **Easy** for more time between words, **Medium** for the standard pace, or **Hard** for faster falling words and more frequent spawns.
2. Type a falling word and press **Enter** or **Space**. You earn 10 points per letter. Every 10 clears advances the level and increases the pace up to a cap.
3. You start with five lives. Each word that reaches the danger line costs one life.
4. Clear a marked word to save a charge for its skill. Select a skill button or press its number key to spend one. Unused charges reset between rounds.
   - **1 · Freeze** stops falling words and new spawns for 3 seconds.
   - **2 · Fire** clears the visible words. Those clears award zero points and grant zero skill charges or level progress.
   - **3 · Slow** halves falling speed for 5 seconds. Words keep spawning at the same rate.
   - **4 · Heal** restores 1 life, up to 5.
5. Press **Enter** to start or play again. Press **Escape** to pause or resume, or use the on-screen buttons.

Edit the lowercase English words in `src/words.ts`. Short words fit best across the three lanes on phones.

Falling-word gameplay reference: [Astrotype](https://orlinromy.github.io/typing-game/).
