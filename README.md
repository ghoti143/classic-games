# Classic Games

Twenty-five classic games for kids, played in the browser. No ads, accounts or links out.

**Play: https://ghoti143.github.io/classic-games/**

| Game | Like | Players |
|---|---|---|
| Block Drop | Tetris | 1 |
| Snake | Snake | 1 |
| Paddle Duel | Pong | 1 or 2 |
| Brick Breaker | Breakout | 1 |
| Alien Attack | Space Invaders | 1 |
| Star Swarm | Galaga | 1 |
| Meteor Defense | Missile Command | 1 |
| Space Rocks | Asteroids | 1 |
| Maze Muncher | Pac-Man | 1 |
| Hop Home | Frogger | 1 |
| Fox Run | Super Mario Bros. | 1 |
| Barrel Climb | Donkey Kong | 1 |
| Alien Commando | Contra | 1 or 2 |
| Marble Run | Marble Madness | 1 |
| Flappy Bee | Flappy Bird | 1 |
| Mine Finder | Minesweeper | 1 |
| Double Up | 2048 | 1 |
| Memory Match | Concentration | 1 or 2 |
| Four in a Row | Connect Four | 1 or 2 |
| Checkers | Checkers | 1 or 2 |
| Island Builders | Catan | 1 or 2, plus the computer |
| Bird Haven | Wingspan | 1 or 2 |
| Mystery Manor | Clue | 1 or 2 |
| Oregon or Bust | The Oregon Trail | 1 |
| Copy Cat | Simon | 1 |

Every game has Easy, Medium and Hard, shows its controls before it starts and keeps high
scores for each level. Esc or P pauses. Sound effects and background music have separate on/off
switches at the top of the page.

Works on computers, phones and tablets, upright or sideways, in any recent Safari, Chrome, Edge or
Firefox (Safari 14 or newer). On a touch screen there are on-screen buttons, and gestures on the board
itself: slide, tap, double-tap, hold and flick. Each game lists its controls for the device before it
starts.

## High scores

Each game keeps a top 5 for each level (or a count of wins against the computer). After a good game,
kids type a name or initials, or pick one used before. **High scores** on the menu shows every list.

Scores live in the browser (localStorage), so each device and browser has its own, nothing is sent
anywhere, and clearing website data clears them.

## With Kids Time Tracker

Games pause by themselves when the tracker's screen appears.

## How it works

`site` holds everything: plain JavaScript drawn on a canvas, no libraries and no build step. Open
`site/index.html` in a browser to try a change. Pushing to `main` publishes it. To add a game, copy a
file in `site/js/games` and list it in `index.html`.

`node test/smoke.js` plays every game with random input, `node test/bots.js` proves the
longer games can be finished, and `node test/mobile.js` checks phone and
tablet layouts and touch controls. `node test/saves.js` saves and reopens every game that can be saved (all need Playwright).
