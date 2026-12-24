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

1. Download `ClassicGames.zip` from the [Releases page](https://github.com/ghoti143/classic-games/releases)
   and unzip it.
2. Open Terminal, type `bash ` (with a space), drag `install.sh` from the unzipped folder into the
   window, and press Return.

It installs to `/Applications`, or to `~/Applications` if you can't use an admin password. Run it
again with a newer download to upgrade; best scores are kept.

There is also a `.pkg` installer. It isn't signed by Apple, so macOS refuses the first time: open
**System Settings > Privacy & Security**, scroll down and click **Open Anyway**.

- `uninstall.sh` removes the app and asks whether to delete the scores.
- `reset.sh` clears the best scores for the account you are logged in to.

## Build it yourself

With the Xcode Command Line Tools (`xcode-select --install`):

```
./install.sh    # builds if needed, then installs
./build.sh      # build/Classic Games.app and dist/ClassicGames.zip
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
