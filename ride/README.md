# Ride the network

The interactive side of the Passenger Rail Atlas. Board a train from 1869, a train running today, or a line that is still only a plan, and ride it over real ground on its timetable.

## What is in it

- **103 rides.** Six past trains, six proposed lines, Brightline, and 90 trips from Amtrak's December 2026 timetable.
- **Three views.** Follow the train, sit at the window, or see the whole route on the map.
- **111 stories** pinned to places along 26 featured rides, linked back to the plates.
- **Six races** between trains of different eras.
- **Years.** The rail network from 1830 to today, then what is proposed.

Link straight to a screen: `ride/#ride=century-1938`, `ride/#race=0`, `ride/#years=1916`.

## Run it on your computer

It has to be served, not opened as a file. From the top folder of this repository:

    python3 -m http.server

Then open http://localhost:8000/ride/

There is no build step. Edit a file, reload, and the change is live.

## Where things are

| File | What it does |
|---|---|
| `index.html`, `css/style.css` | The page and its look |
| `js/main.js` | Screens, controls, camera |
| `js/trip.js` | Turns a timetable into place, speed and clock |
| `js/world.js` | The 3D map |
| `js/train.js` | Train models and smoke |
| `js/windowview.js` | The view from the seat |
| `js/audio.js` | Sound, made in the browser |
| `js/geo.js` | Map projection (same as the plates), sun and sky |
| `data/stories.json` | Stories, year captions and races, written by `tools/stories.py` |
| `data/` | Rides, stations, track by era, elevation, ground and night images |
| `tools/` | Python scripts that made the data |

**To change a story:** edit `tools/stories.py`, then run `python3 stories.py ../data` from the `tools` folder (needs `numpy` and `pyproj`).

**To add a past or proposed train:** add it to `tools/past_future.py` with its stops and times, then run `tools/build_data.py`. That script also needs the Amtrak GTFS feed and the source images, which are not stored here.

## What is real and what is not

- Times, stops and routes for today's trains are from Amtrak's timetable feed. Three errors in the feed were corrected: Vancouver, Washington; the Gulf Coast stops; and stray extra days on the Cascades, Coast Starlight and Empire Builder.
- The Gold Runner in California is missing because it is not in Amtrak's feed. Brightline times are partly estimated.
- Track opening years are known only by period, so lines appear at random years within each period.
- No national record dates when each line closed. Closings are spread from 1920 to 2005 and should not be read as the date a particular line was lost.
- Routes Amtrak dropped are all shown ending in 1979.
- Past trains use published times where they could be found and estimates between. Each ride says which.
- Proposed lines are sketched between cities and bend to stay on land. They are not engineered routes.
- Hills are drawn six times taller than life. Fine mountain texture, farm fields, and the trees and buildings by the window are illustrated.

## Sources

Amtrak GTFS timetable feed, December 22, 2026. Amtrak ridership, fiscal year 2025. Jeremy Atack, Historical Transportation of Navigable Rivers, Canals, and Railroads in the United States. U.S. DOT National Transportation Atlas Database. Natural Earth. NASA Blue Marble, night lights and topography images, by way of the three-globe project. 1869, 1935, 1937 and 1938 timetables by way of streamlinerschedules.com and american-rails.com.

## Licenses

Three.js is under the MIT License. Big Shoulders and Public Sans are under the SIL Open Font License. Their license files sit beside them. Code and content follow the licenses at the top of this repository.

Created by Spencer Ferrier
