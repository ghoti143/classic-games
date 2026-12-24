# Classic Games

Twelve classic games for kids in one Mac app. Works offline, with no ads, accounts or links out.

| Game | Like | Players |
|---|---|---|
| Block Drop | Tetris | 1 |
| Snake | Snake | 1 |
| Paddle Duel | Pong | 1 or 2 |
| Brick Breaker | Breakout | 1 |
| Alien Attack | Space Invaders | 1 |
| Space Rocks | Asteroids | 1 |
| Maze Muncher | Pac-Man | 1 |
| Hop Home | Frogger | 1 |
| Mine Finder | Minesweeper | 1 |
| Memory Match | Concentration | 1 or 2 |
| Four in a Row | Connect Four | 1 or 2 |
| Copy Cat | Simon | 1 |

Every game has Easy, Medium and Hard, shows its controls before it starts, and remembers the best
score for each level. Esc or P pauses. Sound effects and background music have separate on/off
switches at the top of the window.

## Requirements

macOS 11 or newer, Intel or Apple Silicon.

## Install

1. Download `ClassicGames-<version>.pkg` from the [Releases page](https://github.com/ghoti143/classic-games/releases).
2. Double-click the `.pkg`. It isn't signed by Apple, so macOS refuses the first time: open
   **System Settings > Privacy & Security**, scroll down and click **Open Anyway**. On macOS 14 or
   older you can instead right-click the file and choose **Open**.
3. **Classic Games** is now in Applications, for every account on the Mac.

To uninstall, drag it to the Trash.

## Build it yourself

With the Xcode Command Line Tools (`xcode-select --install`):

```
./build.sh      # build/Classic Games.app
./make-pkg.sh   # dist/ClassicGames-<version>.pkg
```

To publish a new version, change both version numbers in `Resources/Info.plist`, commit, and push a
matching tag such as `v1.0.1`. GitHub builds it, tests it on an Intel Mac and adds it to Releases.

## With Kids Time Tracker

Games pause by themselves when the tracker's screen appears, and the top-right corner is kept
clear for its floating timer.

## How it works

`Resources/web` holds the games: plain JavaScript drawn on a canvas, no libraries. Open
`index.html` in any browser to try a change. `Sources/ClassicGames/main.swift` is the Mac window
around them. To add a game, copy a file in `js/games`, and list it in `index.html`.

`node test/smoke.js` plays every game with random input (needs Playwright).
