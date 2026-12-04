# Ancient Skies autopost pipeline

Matthew only does two things: **picks/approves** and **records voice**. Everything else runs here.

## The weekly loop
1. **Ideas (scheduled task)**
   - Mon–Fri around noon CT: 5–10 Short ideas built on trends, holidays and big space news.
   - Mon + Fri: also 3–5 long-form ideas.
   - Each idea is tagged **NEWS – same day** or **EVERGREEN – schedule ahead**.
2. **Matthew picks** ideas in that chat.
3. **Scripts**: written in his tone (laid-back, curious, never know-it-all).
   - Shorts use the short-form-script skill; long-form uses the ancient-skies-script skill.
   - Every script comes with a read-aloud .txt.
4. **Matthew records** and sends the voiceover.
5. **Build**:
   - Clean the audio: cut flubs and his spoken notes; pauses 0.5–1 s; never clip word ends (studio/audio/*).
   - Always add the Ancient Skies music bed under the cleaned voice: `python studio/audio/add_music.py voice.wav final_audio.wav` (add `--clips clips.json` so the music fades out around real NASA sound clips). Use `final_audio.wav` as the video's audio track.
   - Make the scene (studio/, three.js engine), send stills, render, and send the video for approval.
   - **Quality stop**: nothing goes in the queue until he says it's approved.
6. **Thumbnails**: once a batch is approved, Claude sends all its ChatGPT thumbnail prompts in one message. Matthew makes them in ChatGPT and sends the images back; each becomes `thumbnail.jpg` in its video's folder.
7. **Queue**: on approval, commit `queue/approved/<YYYY-MM-DD>-<slug>/` with `meta.json` (+ `video.mp4` for Shorts). For long-form, push the video as 95 MB pieces (`split -b 95M -d -a 2 video.mp4 parts/part`) on its own branch `media/<slug>`, a few pieces per push. Then set `parts_branch` and `sha256` in meta.json. The uploader rebuilds the video, checks it, and deletes the branch after posting. Claude sessions can't create GitHub Releases.
8. **Post**: `.github/workflows/upload.yml` runs hourly and on every approval push.
   - Posts at `post_at` to YouTube + Facebook + Instagram, records the IDs in `uploaded.json`, then moves the folder to `queue/posted/`.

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
- Everything posts Monday–Friday, between 11 AM and 6 PM CT.
- Shorts: 1–2 per day (default slots 12:00 and 17:00 CT). Evergreen Shorts go into future days.
- Big hard-hitting news is the exception: post it the same day, at the next open slot once approved.
- Long-form: at most one per day, preferably every other day so they're spaced out (default 15:00 CT).
- Check queue/approved/ for what's already booked before picking a time.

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
