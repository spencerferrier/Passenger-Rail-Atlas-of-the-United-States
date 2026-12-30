# 60-second video

One trip across the atlas, 1830 to 2026, in vertical (1080 x 1920) and wide (1920 x 1080), 30 frames a second. It is drawn from the atlas's own map data.

## Change it

Everything to edit is in **`config.js`**: eras, timings, captions, camera, year counter, city names, colors and voiceover. Open `index.html` in a browser to play or scrub the result. No server is needed.

## Render it

Needs Node, Python 3 and ffmpeg.

    cd video
    npm install
    npx playwright install chromium
    npm run preview      # half size
    npm run render       # full size

Files land in `video/out`. For one format, use `node render.js --format vertical`. For still pictures, use `node render.js --stills 2,13,40`.

Each frame depends only on its time, so rendering twice on the same machine and software gives the same file.

## Voiceover

`voiceover.md` holds the timed script. It is rewritten from `config.js` on every render, so edit the words there. Put the recording at `audio/voiceover.mp3`.

## What is approximate

- Track opening years are known only by period. Inside each period, lines grow outward from track already there. The order is illustrative.
- No national record dates each closing. Closings use the spread in `ride/data`, 1920 to 2005.
- The source map ends in 1911 and lines are simplified, so the drawn track adds up to less than the mileage in the captions.
- Interstates are today's network, drawn in from 1957 to 1985 in an illustrative order.
- Routes Amtrak dropped all end in 1979. Routes it added after 1971 appear at illustrative years.
- The Union Pacific's start is estimated from its pace between Cheyenne (1867) and Promontory Summit (1869).
- The 1938 route follows the 1911 track map. Tampa to Orlando is schematic.

## Files

| File | What it does |
|---|---|
| `config.js` | Everything to edit |
| `scene.js` | Draws any moment of the video |
| `render.js` | Turns frames into MP4 |
| `index.html` | Preview player |
| `tools/build_data.py` | Makes `data.js` from the plates and `ride/data` |

If the plates change, run `python3 video/tools/build_data.py` from the top folder.
