# Astro Academy · Version 1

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

## How the missions work

The first three questions use addition and subtraction within 20. Hints split a calculation at ten. The next three use rows of stars to explain multiplication. The final three leave out a number. Players can use the rows to work out the missing factor.

An accurate first launch gives two stars. A correction earns one, even after several attempts. Requesting a hint is free. After nine missions the results screen shows a total out of 18 and a breakdown for each topic. A replay includes different questions in each sector. A reload brings back the introductory set.

The browser saves the best score and sound preference locally when storage is available. Scores can differ between a local copy and an online copy. The game collects no names and sends no player data to a server.

## Source files

| File | Purpose |
| --- | --- |
| [src/maths.js](src/maths.js) | Question banks, answer choices and hints |
| [src/game.js](src/game.js) | Game states, controls, flight animation, scoring and feedback |
| [src/sound.js](src/sound.js) | Music and sound effects synthesised with Web Audio |
| [src/art.js](src/art.js) | The original OpenMoji PNGs embedded for offline use |
| [style.css](style.css) | Text, button layout and motion preferences |
| [tests.cjs](tests.cjs) | Checks for the question generator |

KAPLAY handles the game loop and draws the moving sprites. Where WebGL is unavailable a 2D canvas runs the same game logic. Both modes use standard HTML buttons. You can opt into reduced motion through the device settings.

## Checks to repeat

With Node.js installed, run `node tests.cjs` from this folder. It checks the introductory questions and 1,000 replays.

For a scoring check, launch at 11 for the opening question, 7 + 5. The rocket should return and the hint should show 7 + 3 = 10. Launch at 12, then look for exactly one star. Try holding Space during a launch and checking that a single landing can only score once.

## Credits

- All emoji artwork comes from [OpenMoji](https://openmoji.org/) contributors under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The PNG files are unchanged. The game positions, rotates and scales them during play. [assets.csv](assets.csv) lists the sources and dimensions.
- The background is an AI-generated space illustration from the game concept, converted to WebP.
- The game uses [KAPLAY 3001.0.19](https://www.npmjs.com/package/kaplay/v/3001.0.19) with its [licence](vendor/KAPLAY-LICENSE.md).
- [Fredoka](https://fontsource.org/fonts/fredoka) by the Fredoka Project authors uses the [SIL Open Font License](vendor/FREDOKA-LICENSE.txt).
