# Ancient Skies autopost pipeline

Matthew only does two things: **picks/approves** and **records voice for long-form** (Shorts use his cloned voice since Dec 28, 2026). Everything else runs here.

## The weekly loop
1. **Ideas (scheduled task)**
   - Mon–Fri around noon CT: 5–10 Short ideas built on trends, holidays and big space news.
   - Mon + Fri: also 3–5 long-form ideas.
   - Each idea is tagged **NEWS – same day** or **EVERGREEN – schedule ahead**.
   - **Never recycle a topic (Matthew, Dec 14, 2026).** Before suggesting anything, check every title in queue/posted/, queue/approved/, the "Pending voiceovers" list below and the scene/timing names in studio/timing/ and studio/scenes/, and drop any idea whose subject was already covered (e.g. Star of Bethlehem, Christmas Eve supermoon, Geminids, Roman first images are done). If an idea only partly overlaps, say so in the pitch. **The rule applies within each format only (Matthew, Dec 15, 2026):** no repeat Short of a Short topic, and no repeat long-form of a long-form topic. Turning a Short topic into a long-form (or a long-form topic into a Short) is fine; just note in the pitch which video it builds on.
2. **Matthew picks** ideas in that chat.
3. **Scripts**: written in his tone (laid-back, curious, never know-it-all).
   - Shorts use the short-form-script skill; long-form uses the ancient-skies-script skill.
   - Every script comes with a read-aloud .txt.
4. **Voice**: Matthew records long-form and sends it. Shorts use his cloned voice (see Audio below).
5. **Build**:
   - Clean the audio: cut flubs and his spoken notes; keep ad-libs; best full take of repeated lines; pauses max ~0.3 s; never clip word ends (studio/audio/*).
   - Always add the Ancient Skies music bed under the cleaned voice: `python studio/audio/add_music.py voice.wav final_audio.wav` (add `--clips clips.json` so the music fades out around real NASA sound clips). Use `final_audio.wav` as the video's audio track.
   - Make the scene (studio/, three.js engine), send stills, render, and send the video for approval.
   - **Quality stop**: nothing goes in the queue until he says it's approved.
6. **Thumbnails** (Matthew, Dec 15, 2026: thumbnails are made in **Google Gemini** from now on, not ChatGPT): once a batch is approved, Claude sends all its Gemini thumbnail prompts in one message. Matthew makes them in Gemini and sends the images back; each becomes `thumbnail.jpg` in its video's folder.
7. **Queue**: on approval, commit `queue/approved/<YYYY-MM-DD>-<slug>/` with `meta.json` (+ `video.mp4` for Shorts). For long-form, push the video as 95 MB pieces (`split -b 95M -d -a 2 video.mp4 parts/part`) on its own branch `media/<slug>`, a few pieces per push. Then set `parts_branch` and `sha256` in meta.json. The uploader rebuilds the video, checks it, and deletes the branch after posting. Claude sessions can't create GitHub Releases.
8. **Post**: `.github/workflows/upload.yml` starts on every approval push, then waits for each video's `post_at` itself (`tools/upload_loop.py`), handing over to a fresh run before GitHub's 6-hour limit. A half-hourly schedule restarts it if the chain ever stops.
   - Posts at `post_at` to YouTube + Facebook + Instagram, records the IDs in `uploaded.json`, then moves the folder to `queue/posted/`.

## Video defaults (apply to EVERY video unless Matthew says otherwise)
**Model to use (Matthew, Dec 23, 2026)**
- Use **Claude Opus 5.6** (`claude-opus-5-6`) for all Ancient Skies pipeline work from now on: ideas, scripts, scenes, review and packaging. If a session is running on another model, tell him in one line before building.

**Script**
- Hook grabs attention in the first second but is strictly true: no clickbait. It sounds human (no AI-ish phrasing), makes a promise the script pays off, and never confuses anyone. No flat label-style openers.
- Laid-back, curious tone, like talking with a friend; never know-it-all.
- Advertiser-friendly and politically neutral. Avoid baby/pregnant/birth framing ("young star", not "baby star").
- Every script comes with a plain read-aloud .txt (only the words he says).
- Shorts ALWAYS end with a one-line call to action (Matthew, Dec 9, 2026). Make it specific to the video, not generic (e.g. "Follow, and I'll let you know the second we find out.").
- Humor (Matthew, Dec 9, 2026): a savage, edgy but never cancelable joke in the hook works well on an educational channel. Use it on a script or two per batch only where it fits naturally; never force it.

**Blender (required)**
- **Every scene is completely modeled (Matthew, Dec 23, 2026: "I want all scenes to be completely modeled moving forward")**. This applies to every scene of every Short and long-form, every time.
  - Real photos and footage can stay real pictures, same as before (Matthew, Dec 23, 2026: "anything with real pictures can stay as real pictures"). Everything else is a 3D model.
  - Tools: `studio/bl_kit.py` (Blender helpers), `studio/scenes/short_kit.js` + `orbit_kit.js` (scene helpers), `studio/finish_short.py` (joins chunks, adds click/whooshes, levels sound, keeps the file under GitHub's 100 MB limit), `studio/flash_scan.py` (finds black-box and white-flash frames; run it on every finished video, contact sheets miss single frames).
  - Everything in the shot is a finished 3D model: the main subject, the supporting objects and the surroundings (ground, terrain, buildings, spacecraft, planets).
  - No flat cut-outs, picture cards standing in for objects, bare placeholder shapes, half-built props or empty backdrops.
  - Before sending stills, check every scene for anything not modeled, and finish it first.
  - Real photos (see the Real images rule) and on-screen text, captions and cards still work as before; a photo never replaces modeling a scene.
- Build every scene in the Blender workspace: models, materials, lighting and scene layout are made in Blender (`pip install bpy --break-system-packages`, then follow `studio/blender_assets.py`, which builds detailed props with real PBR materials and exports GLBs). NASA 3D models are loaded and lit there too.
- Rendering:
  - Shorts: built in Blender, rendered with the browser renderer (studio/render.py), as Matthew chose on Nov 12, 2026.
  - Long-form: build the usual way (Blender-built models + the browser renderer via the cloud render workflow, like the Roman / Space Station / Longest Night long-forms). Matthew, Dec 16, 2026: "Whatever is usually done for long forms is okay", as long as they match the Shorts' video quality. No need to ask first.
- Never fall back to a simpler 2D/flat or low-detail pipeline without asking him first.
- Quality bar: every scene must look at least as good as the What If Shorts #14–#18 quality pass and "The Real Sounds of Space". Real example frames from "The Real Sounds of Space" are in `studio/reference/`: open them and compare your stills side by side before sending anything (lighting, detail, labels, caption size and position, logo placement). If a shot looks flat, plasticky, low-poly or empty, fix it before sending stills. Sending him weak stills is worse than taking longer.

**Visuals**
- Matthew, Dec 4, 2026: he loves the visuals and editing of the Dec 4 Shorts batch (closest/heaviest black hole, quasar, Geminids, Titan drone). Keep that exact visual and editing style; don't change how the visuals are done.
- Keep his original Ancient Skies style (the ZackDFilms look was scrapped). Use the established studio pipeline in this repo; never switch to a different pipeline (e.g. a 2D/Python compositor) without asking him first.
- "High high quality" by default: surface detail (normal/bump relief), sharp high-res textures, realistic reflections on metal/glass/visors, sparkle and atmosphere/fog where it fits, detailed models, smooth edges.
- Use real NASA 3D models (NASA 3D Resources on GitHub) whenever one exists; otherwise code a detailed, high-quality model, never low-poly.
- Pick the camera angle that makes the shot best: the object's own POV, a first-person ground view when that's the golden shot, or another angle when it's stronger. Nothing floats: plant models on the ground.
- Real photos whenever the script says what something really looks like, with a small credit and a slow push-in (see Real images rule). Never present an AI-made image as real.
- People in scenes: every figure unique (different shirt colours, hairstyles, hair colours), realistic movement (actually walking, not static), no facial hair on figures with female hair. Reuse his rigged astronaut ("astronaut" by Antropik) for spacesuits and the PS1-style character (vinrax, plus the female version) for casual clothes; ask him to attach them if they're not in studio/assets.
- If a better source asset is needed (e.g. a higher-res texture) and it can't be fetched, ask him to download/attach it.

**Branding**
- Logo: `studio/brand/logo_mark_transparent.png` (white glowing mark, transparent) for on-video use, and `studio/brand/logo_full_space_bg.jpg` (mark on the starry purple background) for cards and end screens. Use only these; never redraw or alter the logo.

**On-screen text**
- Captions a bit smaller and never cut off by the screen edges. In 16:9 videos, captions sit centered, not tucked in a bottom corner.
- Follow card: a Follow button only (no Subscribe), text "Follow for more space videos", appears at exactly 5 seconds, confetti burst when Follow is clicked, never covers text or anything important.

**Audio**
- **Voice (Matthew, Dec 28, 2026): Shorts use a clone of his own voice; long-form always uses his real recorded voice.**
  - Shorts no longer wait for a voiceover. Flow: he picks ideas, Claude writes the script, makes the cloned voice, builds the video and sends it for approval. **He still personally approves every Short before it's queued or posted (repeated by him Dec 28, 2026). Never auto-post a cloned-voice video, whatever the deadline.** He approved the sound of the clone Dec 28.
  - Build it only from his own recordings, and use it only on his own channels. Re-transcribe every clip and check each word, number and name against the script; regenerate any line that is off.
  - YouTube lists cloning your own voice for voiceovers as something you don't have to disclose (support.google.com/youtube/answer/14328491, checked Dec 28, 2026). Keep each Short's script and scenes original, so nothing looks mass-produced.
- Ancient Skies music bed under every voiceover (studio/audio/add_music.py), faded out around real sound clips.
- Use sound effects where they fit, from his Matty Sound Effects pack in `studio/sfx/`. `studio/sfx/index.json` lists every file plus suggested uses (caption pop-up whoosh, correct ding, incorrect, Fahh meme, cinematic hit, suspense, glitch and so on). Keep them subtle under the voice and don't overuse them.
  - Swoosh sound effect (Matthew, Dec 7, 2026, final): ONLY when a boxed title/label pops up (the hook title box at the start and the boxed info labels like "The original wings · launched from 2000"). No swoosh on scene changes, big headline text, captions, small pointer labels or the Follow card, and no other random sound effects.
  - Vine boom (Matthew, Dec 9, 2026): `studio/sfx/single/Vine boom.wav` (from his screen recording) is the meme hit he asks for after a savage joke/punchline; use it only where he asks.
  - Sound files (Matthew, Dec 8, 2026): always use his whoosh `studio/sfx/single/Whoosh (Matthew).wav` for every swoosh (not the old caption pop-up whoosh), and play his `studio/sfx/single/Mouse click.wav` at the very start (0.0 s) of every video.
- Voice cleanup: follow his spoken notes, never clip word endings.
  - Pauses between lines (breaths, transitions) are at most ~0.3 s (Matthew, Dec 4, 2026): run `python studio/audio/max_pause.py in.wav out.wav map.json` on the cleaned voice, then retime words with `studio/audio/retime.py`.
  - Keep his ad-libs unless he says in a voice note not to.
  - When he repeats a line, keep the best, most complete take and cut every other take.
  - Mistakes and spoken notes (Matthew, Dec 8, 2026, ESPECIALLY for long-form): before building, listen through the whole transcript for every place he restarts.
    - If he starts a sentence, gets cut off or stumbles, and then says it again, REMOVE the first (broken) take completely and keep only the clean repeat. This includes half-sentences, false starts and stutters ("it's it's it's").
    - "Claude, scratch that last part" (or similar notes to Claude) means: cut the note itself AND the part right before it that he's scratching, back to the start of that sentence/take.
    - Never leave a doubled line, a cut-off word or one of his notes in the final audio. Re-transcribe the cleaned audio and check it against the script before building.
  - Two checks after every voice cleanup (Matthew, Dec 10, 2026): (1) listen/scan every cut join for leftover fragments or noise from removed takes (energy islands next to a join) and remove them; (2) never trim a pause in the middle of a spoken date or number (e.g. "February 19th, 2027" lost its "twenty"), so re-transcribe and confirm every number and date is complete.

**Review and delivery**
- Cloud renders (.github/workflows/render.yml) can leave single-frame black tiles (often dim, in night scenes). Before sending any cloud-rendered video, run `python3 studio/scan_glitches.py video.mp4` on the whole file. Replace each flagged frame with the average of its two neighbouring cloud frames. Never swap in locally rendered frames: local and cloud renders differ slightly, so a swapped frame shows as a one-frame flicker in night skies. Scan again until only natural torch/lamp flicker is left. Send Matthew the whole fixed video, not just clips.
- Cloud render chunks over 100 MB are silently dropped: GitHub refuses the push but the job still shows green. Detailed real-photo shots (e.g. a galactic-center pan) at 1080p can pass 100 MB per 25 s chunk. After every run, count the chunks on render/<scene>. Re-render any missing ones as 5 s chunks: chunk=5, and only = the 5 s indices that cover the same seconds.
- No dark strip or shading band behind big text (Matthew, Dec 9, 2026), in Shorts and long-form alike. Big headline text relies on its own outline and glow. Never draw a dark gradient band across photos or scenes.
- Send stills before the full render, then the finished video for his approval. Nothing is queued without his OK.
- Big files too large for chat: if his PC is connected, also deliver to Videos\Ancient Skies Renders, split into pieces under 400 MB plus a JOIN-FULL-VIDEO.bat.
- Packaging with every video: YouTube title, long description (~500 characters) and hashtags, Facebook/Instagram Reels caption and hashtags (no TikTok). Long-form descriptions always include "My website: https://www.ancientskies.org/" and the Audible link https://amzn.to/4r41CtB as this evergreen line, word for word, with no price or end date so it never goes out of date: "🎧 Love listening to space stories? Check out Audible and grab the current deal for new members: https://amzn.to/4r41CtB (affiliate link)". Shorts never mention Audible.
- Spoken Audible reads in long-form scripts must be evergreen too (Dec 21, 2026): never say a price, number of months or end date out loud, because the video outlives the deal. Say something like "Audible has a deal for new members right now, the link's in the description." Pinned comments can carry the current deal, since they're easy to edit.
- Current Audible deal (Matthew, Dec 21, 2026): 4 months of Audible Standard for $0.99/month plus a $20 Audible bonus; auto-renews at $8.99/month after 4 months; offer ends Jan 3, 2027. A weekly scheduled check compares the live offer at https://amzn.to/4r41CtB with this line.
- Long-form descriptions also always include chapter timestamps (Matthew, Dec 9, 2026). Put a "Chapters:" list right after the opening paragraph. It starts at 0:00, has at least 3 chapters each 10+ seconds long, and takes its times from the final caption timing. To change a video that is already on YouTube (description, chapters), push queue/updates/<name>.json with {"video_id", "description"}. The Update YouTube videos workflow applies it and logs the result in queue/updates/done/. {"video_id", "captions": true} saves YouTube's captions to queue/updates/captions/. To change text across every video at once (e.g. a new Audible deal), push {"replace_all": {"only_if_contains": "amzn.to/4r41CtB", "find_regex": "<regex for the old deal text>", "replace": "<new text>", "dry_run": true}}: the dry run lists each before/after in queue/updates/done/; after Matthew approves, push it again with "dry_run": false.
- Thumbnails: batch of Google Gemini prompts after approval (see the loop above). Gemini replaced ChatGPT for thumbnails on Dec 15, 2026.
- Never use his last name anywhere. Never mention Grand Theft Matty or Planet Multiverse.

## Real images rule
- When the script says what something really looks like, show a real photo on screen, not just the model.
  - Examples: "this is what it looks like right now", "here's a real image of…", "this is the actual photo".
- Use real NASA, ESA, JWST, Hubble or observatory images that are free to use.
- Show a small credit on screen while the photo is up (e.g. "Image: NASA/JPL-Caltech").
- Give each photo a slow push-in so the shot stays alive.
- The shell can't reach NASA or ESA.
  - Use the repo's media fetcher (works from any session): push `requests/<id>.json` containing `{"urls": [...]}` and/or `{"nasa_search": "Dimorphos", "count": 5}`. About a minute later, `git pull`; the files plus an index.json (titles, credits, source pages) are in `media/fetched/<id>/`. Only NASA, ESA, Webb/Hubble, JPL and similar space-agency sites are allowed. Delete the folder once the video is done.
  - If that fails, use the built-in browser on Matthew's PC, or ask him to download the exact image and give him the link.
- Never invent or AI-generate an image and present it as real.

## Schedule rules
Matthew, Dec 7, 2026:
- Everything posts Monday–Saturday, between 12 PM and 6 PM CT (Saturdays confirmed again by Matthew, Dec 9, 2026). No Sunday posts.
- Maximum 2 uploads per day in total (Shorts and long-form combined), and the two are spaced well apart (default slots 12:00 and 17:00 CT).
- Evergreen videos can be spread out into future days; big hard-hitting news goes the same day at the next open slot once approved.
- Long-form: at most one per day, preferably every other day so they're spaced out; it takes one of the day's two slots.
- Check queue/approved/ for what's already booked before picking a time.
- **Standing override for news (Matthew, Dec 28, 2026):** when something newsworthy needs to go out and the day is already full, add it as a 3rd post that day, or move an already queued evergreen video to a later open slot. No need to ask first; tell him what moved. This only covers scheduling: he still approves every video (and its thumbnail) before it is queued. Never move a date-tied video (holiday, sky event) past its date.
- One-off exception (Matthew, Dec 10, 2026): Thu Dec 10 has 3 posts (Webb moons at 15:30 CT).
- One-off exception (Matthew, Dec 15, 2026): Tue Dec 15 has 3 posts; Starship Flight 16 goes out at 14:30 CT, the day before its NET Dec 16 launch.
- One-off exception (Matthew, Dec 23, 2026): Thu Dec 24 has 3 posts; Apollo 8 Earthrise goes out at 17:00 CT.
- One-off exception (Matthew, Dec 9, 2026): Fri Dec 11 may have 3 posts; The Star From Project Hail Mary Is Real goes out Fri Dec 11 at 17:00 CT (movie re-release day).
- Long-form slots (Matthew, Dec 8, 2026): Wed 12/9 15:00 Roman (queued), Fri 12/11 15:00 The Star of Bethlehem (queued), Mon 12/14 15:00 The Space Station's Final Chapter (waiting on voiceover).

## meta.json
```json
{
  "kind": "short",
  "post_at": "2026-12-08T18:00:00Z",
  "title": "…",
  "description": "… (long, ~500 chars; long-form adds website + Audible links)",
  "tags": ["space", "astronomy"],
  "reel_caption": "… #space #astronomy",
  "platforms": ["youtube", "facebook", "instagram"],
  "video": "video.mp4",
  "thumbnail": "thumbnail.jpg"
}
```

For long-form, replace `"video"` with:

```json
"parts_branch": "media/slug", "sha256": "<sha256 of the full mp4>"
```

## Toolkit
- `studio/engine16.js`: 16:9 long-form engine.
- `studio/engine.js`: 9:16 Shorts engine.
- `studio/render.py`: Playwright frame renderer (WIDE=1 for 16:9).
- `studio/scenes/`: past scenes to reuse.
- `studio/assets/`: NASA 3D models.
- `studio/tex/`: planet textures.
- `studio/audio/`: voiceover cleanup, clip spacing and the music bed (from The Real Sounds of Space).
- `tools/upload.py`: the poster.
- `tools/check_connections.py`: read-only check of every connection.
- `tools/connect_youtube.py`: one-time YouTube sign-in through a GitHub issue.

## Pending voiceovers (check on EVERY scheduled run)
Every scheduled idea run must open with a short reminder listing any picked scripts below whose voiceover hasn't come in yet (long-form and Shorts), including on Mondays and Fridays, until each one is submitted. When a voiceover arrives, move it to "Received". Keep this list current.

Scripts sent Dec 4, 2026 (all in the Dec 4 idea chat):
- Long-form: none waiting. SCRAPPED by Matthew Dec 28, 2026 (don't remind, don't pitch again unless he asks): The Milky Way's Sleeping Black Holes, The Monsters at the Dawn of Time, Titan: The Moon NASA Is Sending a Drone To.
- Shorts, waiting for voiceover:
  - (none)

Scripts sent Dec 7, 2026 (all in the Dec 7 idea chat):
- Long-form, waiting for voiceover:
  - The Space Station's Final Chapter (received; queued Mon Dec 14 15:00 CT as "NASA Is Going to Crash the Space Station")
  - Roman: The Telescope That Will Map a Billion Galaxies (long-form; voiceover received, approved and queued for Wed Dec 9 15:00 CT)
- Shorts, waiting for voiceover: none

Scripts sent Dec 9, 2026 (all in the Dec 8 idea chat):
- Shorts, waiting for voiceover: none (all three received Dec 9)

Scripts sent Dec 9, 2026 (Dec 9 idea chat):
- Shorts, waiting for voiceover: none (all six received Dec 9, recorded before the CTA lines were added; fine per Matthew)

Scripts sent Dec 14, 2026 (Dec 11 idea chat, picked Mon Dec 14):
- Shorts, waiting for voiceover: none (all five received Dec 16, see Received)
- Long-form, waiting for voiceover (scripts sent Dec 14 as docs + .txt):
  - The Longest Night: received Dec 16 (see Received)
  - Voyager: received Dec 16 (see Received)
  - What NASA Is Really Building at the Moon's South Pole: SCRAPPED by Matthew Dec 28, 2026 (don't remind)
- Tentative Short slots (confirm at queue time): Algol + Jupiter Fri 12/18, Saturn Sat 12/19, Ursids Mon 12/21 17:00, Europa Clipper Tue 12/22 12:00.
- Matthew (Dec 16) decided to keep the Dec 4 long-form backlog; **reversed Dec 28: all four waiting long-forms are scrapped.**

Scripts sent Dec 14, 2026 (Dec 14 idea chat):
- Shorts, waiting for voiceover: none (all four received Dec 15, see Received)
- Geminids "tonight" Short: on hold (overlaps the Dec 9 Geminids Short and today already has 2 posts); only if Matthew says go.

Scripts sent Dec 15, 2026 (Dec 15 idea chat, picked Tue Dec 15):
- Shorts, waiting for voiceover:
  - Planet X2: received Dec 16 (see Received)
  - Hubble flags: received Dec 16 (see Received)
  - Two Giant Black Holes, Only 570 Light-Years Apart (suggested Tue 12/29 12:00) (received Dec 16)
  - There's a Reindeer in the Night Sky (suggested Fri 12/25 12:00; must post by Christmas) (received Dec 16)
  - Earth Is Closest to the Sun in January (suggested Wed 12/30 12:00; perihelion Jan 2, 8:33 PM CT) (received Dec 16)
  - The Galaxy That Quit Making Stars (slot open) (received Dec 16)
- Dec 16: Matthew asked again for every voiceover still to record, ranked. All 9 waiting Shorts were rewritten fresh (the Dec 15 .txt files weren't reachable) and re-sent as numbered .txt files; record from the Dec 16 versions. The 4 waiting long-forms are in his Docs. Priority order sent: Ursids, Jupiter shadows, Reindeer, Moon's South Pole (long-form; its Audible deal ends Dec 28), Algol, Europa Clipper, Perihelion, Saturn vs Hubble, Black hole pair, Dead galaxy, then the Dec 4 long-form backlog.
- Dec 15: Matthew asked for every still-unrecorded script to be re-sent. The 6 long-form docs were exported to .txt and re-sent. The 5 Dec 14 Shorts were rewritten fresh and re-sent, because the Dec 14 chat's .txt files weren't reachable; record from the Dec 15 versions.

- Received (being built):
  - Dec 23: voiceovers in for all six Dec 23 Shorts (Apollo 8, New Year's 185 miles, Bennu, Hubble falling, Solar wind, Alaknanda). Videos finished and sent the same day. **All six APPROVED Dec 23, and he OK'd Apollo 8 as a 3rd post Thu 12/24 17:00. Gemini thumbnails in and all six QUEUED (CT): Apollo 8 Thu 12/24 17:00 (3-post exception) · New Year's Thu 12/31 17:00 · Bennu Fri 1/1 12:00 · Hubble Mon 1/4 12:00 · Solar wind Tue 1/5 12:00 · Alaknanda Wed 1/6 12:00.** Titles/descriptions/captions: `studio/scripts/2026-12-23/posting_text.txt`. Rendered chunks are on the `render/<scene>` branches (scenes apollo8, newyear, bennu, hubble, solarwind, alaknanda); rebuild with `studio/finish_short.py` (New Year's chunk 8 and Hubble chunks 1, 2, 3, 4, 8 must be re-rendered from main first, the branch copies are older).
  - Dec 17: all 9 Dec 16 Shorts APPROVED with Gemini thumbnails and QUEUED (CT): Ursids Mon 12/21 17:00 · Jupiter shadows Tue 12/22 12:00 · Reindeer Fri 12/25 12:00 · Europa Clipper Mon 12/28 12:00 · Saturn vs Hubble Mon 12/28 17:00 · Black hole pair Tue 12/29 12:00 · Dead galaxy Tue 12/29 17:00 · Perihelion Wed 12/30 12:00 · Algol Thu 12/31 12:00. Fri 12/25 17:00 held for Planet Parade. (bh_pair.js shader fixed Dec 17: unclamped pow() made NaN black tiles under bloom; both bh_pair and dead_galaxy re-rendered clean.)
  - Dec 16 (00:17 CT): voiceovers for Planet X2 (Short), Why Hubble Can't See the Flag on the Moon (Short; Matthew skipped the outro CTA line on purpose and asked for a "Source: trust me bro" joke with the vine boom), The Longest Night (long-form, must post before Mon 12/21) and Voyager (long-form). Building now.
  - Dec 16: all four APPROVED by Matthew. Voyager queued Thu 12/24 15:00 CT (parts on media/voyager). Longest Night queued Sat 12/19 15:00 CT (Matthew OK'd Saturday). Planet X2 queued Fri 12/18 12:00 CT, Hubble flags Fri 12/18 17:00 CT. All with Gemini thumbnails.
  - Dec 14 picks (voiceovers Dec 15, approved + Gemini thumbnails in): Starship Flight 16 queued Tue 12/15 14:30 CT (3-post exception) · SETI 2 trillion stars Wed 12/23 12:00 · Mira storm Wed 12/23 17:00 · Earth's quasi-moon Thu 12/24 12:00
  - Dec 9 batch 2 Shorts (approved, thumbnails in): IMAP filament (Tue 12/15 17:00), Moon house (Wed 12/16 12:00), Mars brighter (Wed 12/16 17:00), Supernova 1987A (Thu 12/17 17:00), Christmas Tree Cluster (Mon 12/21 12:00) queued · Webb moons (NEWS) queued Thu 12/10 15:30 CT as a one-off 3rd post that day (Matthew, Dec 10)
  - Dec 9 Shorts: The Star From Project Hail Mary Is Real (queued Fri 12/11 17:00, 3-post exception) · Andromeda Is Bigger Than the Full Moon (queued Thu 12/17 12:00, spaced from How Far Can Your Eyes See) · This Planet Is About to Vanish (queued Tue 12/15 12:00)
  - Gaia Found a Real Planet With Two Suns (Short, queued Mon Dec 14, 12 PM CT)
  - Dec 7 Shorts (approved and queued with thumbnails): Orion Nebula (Thu 12/10 17:00), Starlink (Fri 12/11 12:00), Space Station solar wing (Sat 12/12 12:00), How Far Can Your Eyes See (Sat 12/12 17:00), Moon Meets Mars and Jupiter (Tue 12/22 17:00)
  - NASA's Newest Telescope Just Opened Its Eyes (Roman Short; approved and queued for Dec 8 17:00 CT)
  - The Star of Bethlehem: What Astronomers Think It Really Was (long-form, queued for Fri Dec 11, 3 PM CT)
  - The Closest Black Hole to Earth Just Changed
  - NASA Is Sending a Drone to Titan
  - The Closest Full Moon Since 2018 Is on Christmas Eve
  - The Most Distant Quasar Ever Found
  - The Heaviest Star Black Hole in Our Galaxy Was Asleep
  - The Best Meteor Shower of 2026 Comes From a Rock, Not a Comet
  - The Shortest Day of the Year Isn't the Coldest. Here's Why

Scripts sent Dec 16, 2026 (Dec 16 idea chat):
- Matthew, Dec 28, 2026: keep only "2026 in Space in 50 Seconds" and "Does It Lightning on Venus?" (both rewritten, see Dec 28 below). SCRAPPED (don't remind, don't pitch again unless he asks): NASA Just Made a Star Disappear, Even Hubble Can't See Through This Cloud, Life on Another Planet Could Be a False Alarm, The Planet Parade After Christmas, Starship Just Moved to Florida, Atomic Clocks Could Hear Black Holes Collide.
- Dec 16: the 9 older waiting Short scripts were rewritten and re-sent as .txt (earlier .txt files unreachable); Matthew recorded from the Dec 16 versions.

Scripts sent Dec 23, 2026 (Dec 23 idea chat; .txt copies saved in `studio/scripts/2026-12-23/`, so re-send those instead of rewriting):
- Shorts, waiting for voiceover: none (all six received Dec 23, see Received). All queued at these times (CT):
  - Apollo 8 Earthrise Thu 12/24 17:00 (3rd post that day, OK'd by him Dec 23) · New Year's 185 miles Thu 12/31 17:00 · Bennu Fri 1/1 12:00 · Hubble Mon 1/4 12:00 · Solar wind Tue 1/5 12:00 · Alaknanda Wed 1/6 12:00
- Wed 12/30 17:00 is kept open for "2026 in Space in 50 Seconds".

Scripts sent Dec 28, 2026 (Dec 28 idea chat; .txt copies in `studio/scripts/2026-12-28/`, long-form with headings in its `long/` folder; re-send those instead of rewriting):
- Shorts, NO voiceover needed from Matthew (cloned voice, Dec 28; don't put these in the voiceover reminder). Waiting to be built, suggested slots, CT:
  - The Space Station Is Running on One Cooling Loop: APPROVED, thumbnail in, QUEUED Tue 12/29 12:00 CT (Black Hole Pair moved from that slot to Thu 1/7 12:00 CT)
  - 2026 in Space: APPROVED, thumbnail in, QUEUED Wed 12/30 17:00 CT
  - Voyager 1 Went Silent for 35 Days: APPROVED by Matthew Dec 31, thumbnail in, QUEUED Thu 12/31 14:30 CT (3rd post that day, news override)
  - Quadrantids / Deleted Constellation: video finished Dec 31, staged in queue/pending/quadrantids/, WAITING FOR MATTHEW'S APPROVAL + Gemini thumbnail; when both are in, move to queue/approved/2027-01-01-quadrantids (planned Fri 1/1 17:00 CT, backup Sat 1/2 17:00; must post before Sun 1/3 night)
  - That Bright Light Before Sunrise (Venus): video finished Dec 31, staged in queue/pending/venus-before-sunrise/, WAITING FOR MATTHEW'S APPROVAL + Gemini thumbnail; when both are in, move to queue/approved/2027-01-02-venus-before-sunrise (planned Sat 1/2 12:00 CT; must post before Sun 1/3 morning)
  - NASA Rolled Out a Moon Rocket With No Top (Tue 1/5 17:00; must post before the Jan 6 tanking test)
  - The Astronaut Covered in Frozen Ammonia (Wed 1/6 17:00)
  - The Moon Has Been Keeping a Diary of Exploding Stars (Mon 1/11 17:00)
  - This Tiny Animal Could Last 1,000 Years on Mars (Thu 1/7 17:00)
  - A Company Wants to Sell Sunlight at Night (Fri 1/8 12:00)
  - Does It Lightning on Venus? (Mon 1/11 12:00)
- Long-form, waiting for voiceover (suggested slots, CT):
  - Everything Happening in Space in 2027 (Mon 1/4 15:00)
  - SpaceX Finally Caught the Whole Rocket. Now What? (Fri 1/8 15:00)
  - The Moon Is Hiding Our History (Tue 1/12 15:00)
  - The Eclipse of the Century Is Coming in 2027 (Fri 1/15 15:00)

## X (Twitter) news posts — @AncientSkies X account (Matthew, Dec 12, 2026)
- **News only**: no replies to other accounts, no auto-engagement. Real news always comes first.
- **Slow hours** (Matthew, Dec 12, 2026): no generic fun facts (people have seen them all). Instead offer any mix of: **On this day in space history** (a specific, lesser-known event on today's date, year in the text; several posts are fine if the date has several good events), **deep-cut facts** (things even space fans don't know), and **rare archive footage** (rarely seen NASA film/video clips, trimmed to 20–60 s, credited "🎥 NASA"). Same two-source fact check as news. To find archive video, put `https://images-api.nasa.gov/search?media_type=video&q=<terms>` in a requests/<id>.json `urls` list (one search per file, since every search saves as `search`), then fetch `https://images-api.nasa.gov/asset/<nasa_id>` and a `~small`/`~mobile` MP4 under 60 MB.
- **Scheduled tasks** (Matthew, Dec 12, 2026): never delete or disable scheduled tasks or reminders (that needs his manual approval). Let an unneeded reminder fire and do nothing.
- Route: unofficial `twikit` (X's website API, no paid key). Matthew chose this knowing X may lock/suspend accounts that use unofficial tools. Signs in with his browser cookies in the `X_AUTH_TOKEN` and `X_CT0` repo secrets (he adds those himself; never put them in a file).
- Safety limits in `tools/x_post.py`: one post per run, 15+ min apart (Matthew lowered it from 30 on Dec 12, 2026). No daily cap (Matthew, Dec 15, 2026: "you can go over 10 posts a day, I don't care"; it was 12). Don't change the gap without asking him.
- Timing (Dec 12, 2026): GitHub's cron for x-post.yml proved unreliable (never fired on day one), so after every poster run `x-post.yml` starts `x-post-timer.yml`, which sleeps until the next approved post is due (and 15+ min after the last) and then starts the poster again. Posts with an `error.txt` are left for a person. The cron stays as a backup, and the hourly run also starts the poster by hand if anything approved is overdue.
- Queue: `x/approved/<YYYY-MM-DD>-<slug>/post.json` (+ `image.jpg`). Fields: `text` (no hashtags, no links), optional `image`, `image_alt`, `reply_text` (source link posted as a reply under our post: required on every post, Matthew, Dec 12, 2026), `post_at` (ISO UTC). `.github/workflows/x-post.yml` posts it and moves the folder to `x/posted/` with `posted.json`. Failures leave `error.txt` in the folder.
- **Every X post is a small story thread (Matthew, Dec 30, 2026: "let's start doing that for all posts moving forward")**, all under our own post, posted by `tools/x_post.py` 40–80 s apart:
  1. `text` = the hook, with the image or clip. No question here.
  2. `thread[0]` = why it matters: one fact most people don't know.
  3. `thread[1]` = a comparison people can picture (add a second free-to-use picture as `image` + `image_alt` when a good one exists), ending on an easy, non-political question ("Would you go?").
  4. `reply_text` = the source link, always last (only place a link goes).
  - Each part under 280 characters, no hashtags, no links in 1–3, no "1/4" numbering, nothing repeated between parts. Same two-source fact check, tone and wording rules for every part. If there isn't enough true, interesting material for a part, leave that part out; never pad.
  - A failed part never re-posts the main post: the reason is saved in posted.json as `thread_error`.
- **Facebook: we comment on our own post too (Matthew, Dec 30, 2026)**: `fb_comments` in post.json = 2 short comments, posted by `tools/meta_post.py` under the Facebook post: (1) an extra fact that isn't in the caption, (2) an easy question to get people talking. No links. Needs the `pages_manage_engagement` permission on the Page token (the "Check connections" action prints whether it's there); failures are saved as `fb_comment_error`.
- Instagram stays as it is (the carousel already tells the story).
- Images: only free-to-use space-agency images (NASA, ESA, ESA/Webb, ESA/Hubble, ESO, NOIRLab, JPL, JAXA) fetched with the media fetcher (requests/<id>.json). Credit them in the post text ("Image: NASA/JPL-Caltech"). Never news-site or agency-wire photos.
- **Every post needs a relevant picture** (Matthew, Dec 18, 2026: Instagram can't do text posts, and a text-only carousel looks empty). For history/On This Day posts, public-domain U.S. government photos (U.S. Air Force af.mil, Army, Navy, Space Force, DVIDS, National Archives, NOAA) are also allowed, credited (e.g. "📷 U.S. Air Force"); the media fetcher accepts those sites. If no fitting image exists, pick a different topic. Text-only stays a last resort (Facebook then gets a plain text post).
- Clips/GIFs (Matthew, Dec 12, 2026): when the news has a short official clip or animation (launch footage, rover clips, telescope zoom-ins), use it instead of a still. Same allowed space-agency sources, fetched the same way. Trim/convert with ffmpeg to MP4 H.264 + AAC, max 2:20, max 1280×720, under 50 MB (`video`), or a GIF under 15 MB (`gif`), and credit it like an image. Never clips from news sites, TV broadcasts or other creators.
- Facts: every news fact confirmed against at least two sources before it's offered. Neutral, non-political, no baby/birth framing.
- Hourly run (scheduled task): offers 1–3 stories (or slow-hour posts, above) with their image; anything Matthew doesn't answer within about an hour is approved automatically.
- Posting errors (Matthew, Dec 15, 2026; 226 since Dec 14): when a post fails or X returns an error (226 "looks automated", 344 daily limit, empty result, anything), don't hold it: try again 10 minutes later. `tools/x_post.py` does this itself (sets `post_at` +10 min, up to 3 retries tracked in `retries`, last error in `last_error`, then leaves `error.txt` for a person). If an hourly run finds an `error.txt`, delete it and set `post_at` 10 min ahead (auth/login errors still also need Matthew to refresh his cookies).
- X web rebuild (Dec 15, 2026): X moved x.com to a new "x-web" build and twikit's ondemand.s lookup broke ("Couldn't get KEY_BYTE indices"). `tools/x_twikit_patch.py` now reads the key-byte indices from the dynamic chunk that builds `x-client-transaction-id` (entry-client → startup-dynamic → `import(...).then(e=>e.default())`) and only uses the SVG loading-animation frames. `X diag` (x-diag.yml + tools/x_diag.py) tests it with one read-only profile lookup (Matthew approved using the X secrets for it). If X changes its site again, start there.
- **Facebook + Instagram cross-posting (Matthew, Dec 18, 2026)**: every X news post also goes to the Ancient Skies Facebook Page and Instagram, right after it posts on X (`tools/meta_post.py`, a step in x-post.yml; same `FB_PAGE_TOKEN` / `FB_PAGE_ID` / `IG_USER_ID` secrets as the Shorts uploader). X itself stays as is (plain agency image/clip; Matthew: "keep X as is").
  - Facebook: the branded 16:9 card (`fb_card.jpg`) as a photo post, caption = the X text. **No links and no source comment** (Facebook limits link posts on his Page). **Posts with no image/clip go to Facebook as a plain text post, not a text-only card** (Matthew, Dec 18, 2026). Instagram still gets the carousel (it needs a picture).
  - Instagram: the branded 4:5 carousel (`ig_1..4.jpg`: hook, THE DETAILS, ONE MORE THING, YOUR TURN question + follow), caption = the X text + `#space #astronomy #spacenews`.
  - Clip posts: **about 1 news Reel a day** (Matthew, Dec 18, 2026): the first clip post of the day (CT) goes out as an Instagram Reel + Facebook video; later clip posts that day get the card/carousel made from `card_image` (a still frame).
  - Cards are drawn by `tools/x_cards.py` (Poppins/Inter fonts in tools/fonts, white logo mark, dusk navy-to-purple wash over the blurred photo, periwinkle accent, photo always shown whole). Photo panel takes the picture's own shape, so wide/tall photos get no black or blurred bars (Matthew, Dec 18, 2026: didn't like how wide pics cropped); only panoramas wider than 2.4:1 are trimmed slightly at the sides. Facebook card photo up to 880x780 px of the 1600x900 card (Matthew, Dec 18, 2026: "a bit bigger"). Matthew likes these cards (Dec 18, 2026).
  - Every post.json gets a `card` block written by the hourly run: `tag` (SPACE NEWS / ON THIS DAY / DEEP CUT / ARCHIVE FOOTAGE / LAUNCH…), `headline` (punchy, ~8–14 words, not the X text), `highlight` (1–2 words from the headline in the accent color), `slides` (2 short texts, 2–4 sentences each, same fact-check rules), `question` (an easy, non-political question people can answer in the comments). Clip posts also get `card_image` (a good still frame saved in the folder).
  - Settings in `x/meta_config.json` (`enabled`, per-platform switches, `reels_per_day`, hashtags). Results go into each `x/posted/<slug>/posted.json` (`facebook`, `instagram`, `meta_errors`, `meta_tries`, up to 3 tries); Reel count in `x/meta_state.json`.
- If a post fails with an auth/login error, his cookies expired or X logged him out: ask him to copy fresh `auth_token` and `ct0` cookies into the secrets.

## TikTok (own developer app "Ancient Skies Autopost", Dec 15, 2026)
- Code: `tools/tiktok.py` (API helpers), `tools/connect_tiktok.py` + **Connect TikTok** workflow (sign-in, saves `TIKTOK_REFRESH_TOKEN`), `tools/tiktok_test.py` + **TikTok test post** workflow (inbox draft or private Only-me post).
- Secrets Matthew adds himself: `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET` (Sandbox keys while testing, Production keys after TikTok approves). Never read or paste the secret in chat.
- Once `TIKTOK_REFRESH_TOKEN` exists, every Short also goes to TikTok at its `post_at` (repo variable `TIKTOK_SHORTS=off` pauses it; `"no_tiktok": true` in meta.json skips one).
- `TIKTOK_MODE` variable: `inbox` (default) = draft in the TikTok app inbox, caption posted on the "TikTok drafts" GitHub issue so it's emailed to him; `direct` = straight to the profile (only after TikTok's audit; before that TikTok forces Only-me).
- Captions: `tiktok_caption` in meta.json, else `reel_caption` with #reels/#shorts dropped and max 5 hashtags.
- Refresh tokens rotate; the uploader saves the new one with GH_PAT automatically.
