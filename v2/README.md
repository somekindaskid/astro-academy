# Astro Academy · Version 2

Open **index.html** in a desktop browser. You can copy this entire folder to another PC. All the game files work offline.

## Flight controls

| Action | Keyboard | Mouse or touch |
| --- | --- | --- |
| Start or continue | Enter | Play or the highlighted action |
| Line up the rocket | Left and Right | Select an answer |
| Fly to the answer | Space | Launch |
| Ask for a hint | H | Hint |
| Pause or resume | Esc | Pause or Continue |
| Turn sound on or off | M | Speaker |
| Open the Hangar from the menu or result screen | C | Hangar |
| Start the offered bonus | Space | Play bonus |
| Skip or leave a bonus round | Enter | Skip |
| Replay a sequence on your turn | H | Show again |

## How the missions work

The first three questions use addition and subtraction within 20. Hints split a calculation at ten. The next three use rows of stars to explain multiplication. The final three leave out a number. Players can use the rows to work out the missing factor.

An accurate first launch gives two stars. A correction earns one, even after several attempts. Requesting a hint is free. After nine missions the results screen shows a total out of 18 and a breakdown for each topic. A replay includes different questions in each sector. A reload brings back the introductory set.

## Bonus games

After every solved question, including a correction, the result screen shows the completed equation and offers one short game. The three games rotate once per sector.

| Game | How to play |
| --- | --- |
| Gem Dash | Move with Left and Right or select a lane to catch five falling gems. |
| Planet Echo | Remember which targets light up, then repeat the pattern. Tap each target, or use Left and Right and press Space to choose. Patterns grow from three to five steps. You can watch them again. |
| Star Launch | Wait until the star is between the sparkles. Press Space or tap Launch. You have five launches and can wait for another pass. |

## XP and the Hangar

Each solved question earns 20 XP. Each gem caught, correct step or accurate star launch adds 2 XP. Skipping a bonus keeps all XP earned so far. Only the maths affects the 18-star score.

Level 2 unlocks at 20 XP. Each further level takes another 30 XP. Open the Hangar to see the available items, swap between them and preview the combination. The choices change only the artwork.

| Level | Total XP | New item |
| --- | --- | --- |
| 1 | 0 | Rocket, Stardust trail and Astro |
| 2 | 20 | Saucer |
| 3 | 50 | Robot co-pilot |
| 4 | 80 | Flames trail |
| 5 | 110 | Jet |
| 6 | 140 | Cosmo the cat |
| 7 | 170 | Bubbles trail |
| 8 | 200 | Satellite |
| 9 | 230 | Hearts trail |
| 10 | 260 | Nova the alien |

The browser saves XP, selected items, best score and sound preference locally when storage is available. If version 1 was played on the same web origin, version 2 can read its previous best and sound setting. It keeps its own saves separate. Scores can differ between a local copy and an online copy. The game collects no names and sends no player data to a server.

## Source files

| File | Purpose |
| --- | --- |
| [src/maths.js](src/maths.js) | Question banks, answer choices and hints |
| [src/arcade.js](src/arcade.js) | Bonus rounds, XP levels and Hangar unlocks |
| [src/game.js](src/game.js) | Game states, controls, flight animation, scoring and feedback |
| [src/sound.js](src/sound.js) | Music and sound effects synthesised with Web Audio |
| [src/art.js](src/art.js) | The original OpenMoji PNGs embedded for offline use |
| [style.css](style.css) | Text, button layout and motion preferences |
| [tests.cjs](tests.cjs) | Question, progression and bonus game checks |

KAPLAY handles the game loop and draws the moving sprites. Where WebGL is unavailable a 2D canvas runs the same game logic. Both modes use standard HTML buttons. You can opt into reduced motion through the device settings.

## Checks to repeat

With Node.js installed, run `node tests.cjs` from this folder. It checks the introductory questions and 1,000 replays. It also tests all unlock thresholds, saved choices, missed bonus attempts and perfect bonus runs.

For a scoring check, launch at 11 for the opening question, 7 + 5. The rocket should return and the hint should show 7 + 3 = 10. Launch at 12, then look for exactly one star. Look for the saucer unlock at 20 XP. Equip it, play a bonus, then confirm the star score has stayed at one. Reload the same page and check that the XP and ship are still there.

## Credits

- All emoji artwork comes from [OpenMoji](https://openmoji.org/) contributors under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The PNG files are unchanged. The game positions, rotates and scales them during play. [assets.csv](assets.csv) lists the sources and dimensions.
- The background is an AI-generated space illustration from the game concept, converted to WebP.
- The game uses [KAPLAY 3001.0.19](https://www.npmjs.com/package/kaplay/v/3001.0.19) with its [licence](vendor/KAPLAY-LICENSE.md).
- [Fredoka](https://fontsource.org/fonts/fredoka) by the Fredoka Project authors uses the [SIL Open Font License](vendor/FREDOKA-LICENSE.txt).
