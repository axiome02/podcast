# Wavecast

**Wavecast is a free, open-source podcast studio that runs in your browser.**
Drop your audio, edit it, pick a visual style you can reuse for every episode,
and export a video ready for YouTube, Instagram, TikTok or LinkedIn.

🇫🇷 [Lire en français](README.fr.md)

![Wavecast editor](docs/screenshot-app.png)

## How it works: 3 steps

1. **Import:** drop an audio file (MP3, WAV, M4A, OGG, FLAC…), or try the demo sound.
2. **Edit the audio:**
   - select a part of the waveform to **delete it**, **keep only it**, add a **fade in/out** or change its **volume**
   - **normalize** the volume of the whole episode
   - **shorten silences** automatically (removes dead air)
   - **undo / redo** any step, then **download the edited audio** as WAV
3. **Design the visual and export:**
   - choose a **format**: square 1:1, vertical 9:16 or horizontal 16:9
   - choose a **style**: background, animated visualization (bars, mirrored bars, wave, circle), colors, font, cover image, progress bar
   - **save your style** to reuse it for every episode, or **export it as a `.json` file** to share it
   - **export the video** (MP4 or WebM, depending on the browser) or a **PNG image**

<p>
  <img src="docs/example-landscape.png" width="48%" alt="Landscape example with bars" />
  <img src="docs/example-wave.png" width="30%" alt="Square example with a wave" />
</p>

**Privacy:** everything happens on your computer. Your audio is never uploaded anywhere.

## Getting started

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev        # opens the app at http://localhost:5173
```

Other commands:

| Command | What it does |
| --- | --- |
| `npm test` | Runs the unit tests (Vitest) |
| `npm run build` | Builds the static site into `dist/` |
| `npm run preview` | Serves the built site locally |

The built site is fully static: you can host `dist/` anywhere. The included
GitHub Action publishes it to **GitHub Pages** automatically (see below).

## Reusable styles

A **style** describes how your episodes look, not what they say: the title and
subtitle belong to each episode, everything else belongs to the style. A style
is a plain JSON file:

```json
{
  "wavecastStyle": {
    "version": 1,
    "name": "Midnight",
    "format": "square",
    "background": { "type": "linear", "color1": "#1e1b4b", "color2": "#7c3aed", "angle": 135 },
    "waveform": { "type": "bars", "color": "#ffffff", "bars": 48, "sensitivity": 1, "smoothing": 0.6 },
    "text": { "color": "#ffffff", "font": "sans" },
    "image": { "src": null, "shape": "rounded" },
    "progress": { "show": true, "color": "#ffffff" }
  }
}
```

- Saved styles live in your browser (`localStorage`) and are listed under **My styles**.
- The cover image is embedded in the style (resized), so a style file is self-contained.
- Imported files are validated: unknown or invalid values fall back to the defaults.

## Project structure

The code is plain JavaScript (ES modules) with no UI framework, so it is easy to read.

```
index.html              The page: the 3 steps and all the controls
src/
  main.js               Connects the interface to the modules below
  i18n.js               Translations (English, French)
  styles.css            All the styling
  audio/
    clip.js             Audio as plain arrays: { sampleRate, channels }
    edit.js             Editing: cut, trim, gain, fade, normalize, remove silences
    history.js          Undo / redo (stores operations, not audio copies)
    analysis.js         Waveform peaks, silence detection, frequency spectrum
    fft.js              Small Fast Fourier Transform
    player.js           Playback with the Web Audio API
    wav.js              WAV export
    demo.js             Generated demo sound
  visual/
    styles.js           Style format, built-in styles, validation
    preset-store.js     Saving styles in the browser, JSON import/export
    renderer.js         Draws one frame (preview, PNG and every video frame)
  export/
    video.js            Records the canvas + audio into a video (MediaRecorder)
  ui/
    waveform-editor.js  The interactive waveform (seek, select)
    time.js             Time formatting and parsing
tests/                  Unit tests for the audio, style and helper modules
```

**Key ideas**

- **Edits are operations.** Every edit is a small object such as
  `{ type: 'cut', start: 12.5, end: 14 }`. The edited audio is the original audio
  with the list of operations applied, which makes undo/redo simple and memory-friendly.
- **One renderer for everything.** `drawFrame()` in `renderer.js` draws the preview,
  the PNG and every video frame, so what you see is what you export.
- **Pure functions where possible.** The audio and style modules do not touch the
  DOM and are unit-tested in Node.

## Limitations

- The video export runs in **real time** (a 10-minute episode takes 10 minutes) and
  the tab must stay visible during the export.
- The output format depends on the browser: recent Chrome/Edge produce **MP4**,
  Firefox produces **WebM**. To convert a WebM file:
  `ffmpeg -i episode.webm -c:v libx264 -c:a aac episode.mp4`
- Long episodes use a lot of memory, because the audio is kept uncompressed while
  you edit (about 10 MB per minute in stereo).

## Roadmap ideas

Contributions are welcome! Some ideas:

- [ ] Zoom on the waveform for precise editing
- [ ] Subtitles / captions from a transcript (SRT import)
- [ ] Faster-than-real-time export with WebCodecs
- [ ] Intro/outro music and jingles
- [ ] Loudness normalization to podcast standards (-16 LUFS)
- [ ] More visualizations and layouts, custom fonts
- [ ] Save/load whole projects (audio + edits + style)
- [ ] More languages

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). In short: fork, `npm install`,
`npm run dev`, make your change, add tests where it makes sense, `npm test`, open a pull request.

## License

[MIT](LICENSE): free to use, modify and share.
