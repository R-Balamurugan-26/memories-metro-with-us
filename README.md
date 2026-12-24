# 2026 Memories Metro

A cinematic 3D night metro that holds a year of memories. Touch the train, fly in through the windshield, and walk four decorated coaches. Polaroids hang from fairy lights, four for every month of 2026, and each one can hold a photo or a video. Bala and Gayathri greet you, walk along and play-fight on the way.

**Live:** https://r-balamurugan-26.github.io/memories-metro-with-us/

## Moving around
- Drag to look. W A S D, scroll or the on-screen joystick to walk. Tap the floor to step forward.
- Stand still and Bala and Gayathri play: they chase each other through the train, race, play hide and seek and catch, dance, and fool around. Tap either of them to start the next one.
- Tap a polaroid to open it, a balloon to bump it, a lantern to dim the lights.
- **Cinema ride** walks the whole train for you.

## Adding photos and videos
**Anyone can make it theirs:** press **Upload** to hang photos and videos and to play your own song. Uploads stay in that browser, on that device. **Save my train** puts everything into one file; whoever you send it to opens it with **Open a saved train**.

**For every visitor:** put the files in a `photos` folder and list them in `data/memories.json`:

```json
{
  "m01-0": { "k": "photo", "src": "photos/jan-1.jpg", "thumb": "photos/jan-1.jpg", "w": 1200, "h": 1600, "cap": "Pongal" },
  "m05-2": { "k": "video", "src": "photos/may.mp4", "thumb": "photos/may.jpg", "w": 1080, "h": 1920, "cap": "Trip" }
}
```

The key is the month (`m01` to `m12`) and the polaroid (`0` to `3`). `w` and `h` are the size in pixels.

## Running it on a computer
There is no build step. In this folder run `python3 -m http.server 8000` and open http://localhost:8000.

## Credits
three.js (MIT). Passengers are based on MakeHuman (CC0). The opening film and the two characters were made with Google Flow. The built-in piano is generated in the browser. "The Metro Proposal" belongs to its rights holders and is used here under licence; it is not free to reuse.
