# MOUTHFEEL

**You are the tongue in a stranger's mouth, and he will not stop eating.**

Play it: https://yoshik08.github.io/wander/

![A rush in full swing](docs/screenshots/rush.png)

Lick food. Wipe it on teeth. Be elsewhere when they shut.

| | move | flick |
|---|---|---|
| Phone | drag anywhere with one thumb, lift to snap home | swipe and stop |
| Mouse | the tongue follows the pointer | click |
| Keyboard | arrows or WASD | Space |
| Gamepad | left stick | A |

![On a phone: a quiet start, a rush, and the calm after it](docs/screenshots/phone.png)

White edges hurt. Teeth that turn lime and grow orange spikes are about to shut. Gold is dinner. Whatever you swallow changes the rules. `Esc` pauses, `M` mutes.

The game moves and flashes a lot. The title screen has a Calm switch.

## Run it

```
npm ci
npm run dev      # then open http://localhost:5173/wander/
npm run verify   # the full check against the production build
```

Node 22.18 or newer. Everything is drawn and played in code: no image or audio files.

Design: [DESIGN.md](DESIGN.md). Credits: [CREDITS.md](CREDITS.md). Hidden things are spoiled in one file only, and its first line warns you.
The previous game at this address, MEADOW, lives on the [`meadow`](https://github.com/yoshik08/wander/tree/meadow) branch.
