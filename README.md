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
6. Press **F2** or select **Fullscreen** to toggle the expanded view.
7. Press **F8** or select **Reset** to return to the home screen. Pick a difficulty and press **Play** to start a fresh round. Your personal best is retained.

Choose from **Very Easy**, **Easy**, **Medium**, **Hard**, and **Expert** before a round. Difficulty sets the starting fall speed and spawn rate. The level still increases every 10 words cleared.

After every 10 clears, any words still falling are removed without costing lives. Review the completed level's stats and press **Continue** or **Enter** to start the next level with fresh words. When you lose your last life, the results show totals for the entire round. Words per second is words cleared divided by seconds of active play. Characters submitted includes correct and incorrect entries, and each incorrect nonempty submission counts as one error.

Open **Colors & scenery** on the home screen to preview and select a palette and a landscape. **Random each level** rotates the palette without repeating the previous level. A fixed palette and your choice of **City**, **Rice Fields**, **Mountains**, or **Forest** carry through the whole round, and your preferences are saved in the browser.

Your frog starts as **Puddle Pal** and upgrades automatically when your personal best reaches **300** (Rain Scout), **800** (Rainbow Ranger), and **1,500** (Storm Captain). Outfits are cosmetic and are restored from your saved personal best.

Game sounds start after you press **Play**. Use the music-note button beside the typing field to mute the rain and sound effects. The browser remembers your sound preference.

Edit the lowercase English words in `src/words.ts`. Short words fit best across the three lanes on phones.

Falling-word gameplay reference: [Astrotype](https://orlinromy.github.io/typing-game/).
