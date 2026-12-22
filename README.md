# Desk dashboard, featuring Ajk

I saw an old Samsung Galaxy A54 lying around and wanted to put it to good use. I also wanted something on my desk that shows me the few things I actually look for during the day. So I wiped the phone, turned it sideways and built this for it.

![Sunny day: Ajk chasing his orange ball](docs/sun.png)

## Why these things

- **The time**, big enough to read from across the room.
- **A new Spanish word every 20 minutes**, because I'm learning Spanish. 3,000 everyday words, verbs and phrases with the English next to them, so it takes six weeks before anything repeats.
- **The weather**, because I go into the office and want to know what I'm walking into. It shows what it's like now, plus the next 12 hours with the chance of rain.
- **My Claude usage**, both the 5-hour and the weekly limit.
- **An alarm I can't cheat.** It rings on workdays, and stops when the front camera has seen me raise both arms over my head five times. There's no snooze. A stop button only appears if the camera is broken. Ajk hops and barks for every raise, and the dashboard keeps a streak of the days I got up. The video never leaves the phone.

![The alarm: three arm raises left, Ajk cheering](docs/alarm.png)

## Ajk

The fun part is my dog. Ajk is a Rottweiler with a cropped tail and a steel chain, and he lives at the bottom of the screen in pixel art.

The background is the real weather outside, and what he does depends on it:

| Outside | Ajk |
| --- | --- |
| Sun or clouds | Strolls across the field, runs, plays fetch with himself, lies down with his tongue out |
| Rain or storm | Sleeps in his doghouse |
| Snow | Visits the snowman, plays, warms up inside |
| Fog | Wanders around, naps |

Most of the time he just rests. When a new Spanish word comes in, he runs over and barks at it, and now and then he barks at the alarm too. If one of my Claude limits reaches 90%, he goes over to it and growls.

![Rain: Ajk asleep in his doghouse](docs/rain.png)
![Snow: Ajk with the snowman](docs/snow.png)
![Claude usage at 93%: Ajk growling at it](docs/growl.png)

From 20:00 to 06:00 everything goes dark. Ajk runs home and sleeps in his doghouse until morning, with little Z's floating up. After 23:00 the screen dims further, and from midnight until the alarm it's black except for a big, faint, reddish clock, so the OLED can rest. A tap brings everything back for a minute.

![Night: Ajk asleep under a crescent moon](docs/night.png)
![After midnight: only a faint clock](docs/black.png)

These were taken on the phone, with sample weather and usage numbers.

The thinking behind it is in the [product requirements document](docs/PRD.md).

## How it works

- **The app** is a small native Android shell around a web page. The page, the drawings and the word list are plain JavaScript with no framework. Ajk is drawn in code, so there are no image files.
- **The weather** comes from [Open-Meteo](https://open-meteo.com), which needs no account. The location is rounded to about 1 km before it's sent.
- **The arm raises** are counted on the phone with [MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) pose detection.
- **The Claude usage** comes from a small Python server on my Mac, which asks Claude Code for `/usage` every few minutes. It also opens the dashboard when I plug the phone in.

| Path | What's there |
| --- | --- |
| `app/assets/` | The page: `dog.js` draws Ajk, `scene.js` runs his day, `forecast.js`, `words.js`, `raises.js` and `ring.js` for the alarm |
| `app/src/` | The Android side: alarm, sound, location |
| `mac/` | The usage server |
| `test/` | Tests, run the `.js` ones with `node`; `AlarmTest.java` covers which day the alarm rings |

## Building it

It's made for one phone and one Mac, so expect to adjust things. There's no Gradle; `build.sh` calls the Android tools directly. It expects these in `.toolchain/`:

- `jdk/`: a JDK 17 for macOS
- `sdk/`: the Android SDK with `platform-tools`, `build-tools/35.0.0` and `platforms/android-35`
- `pose/`: MediaPipe's `pose_landmarker_lite` model as `pose.task`, and the `@mediapipe/tasks-vision` 1.5.0 package in `pkg/`

Then, with USB debugging on:

```bash
./build.sh
./install.sh
```

For the usage panel, put the phone's serial number (from `adb devices`) in a file called `.phone`, then run `./autostart.sh`. The phone and the Mac need to be on the same Wi-Fi.
