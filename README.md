# AutoClipping OS — Starter

A from-scratch, static video trimming app. It runs in a modern browser and uses FFmpeg.wasm to export MP4 clips on the user's device.

## Included in this build
- Upload a video from your device
- Preview and set clip start/end times
- Export a new MP4
- No added watermark, subscription UI, login, account system, or artificial clip quota
- Responsive layout and basic PWA support

## Important limits
This is a genuine local-processing starter, not unlimited cloud processing. The browser, phone memory, available storage, supported input codecs, and device speed determine which videos can be processed. Large videos can fail on phones. The FFmpeg engine is downloaded from a public CDN on first use, so internet access is needed to load it.

This version does **not** yet include AI scene selection, speaker detection, captions, social-media reframing, or automatic highlight ranking. Those need a separate implementation and, for many AI models, compute resources. No paid service is required for this manual clipping MVP.

## Deploy on GitHub Pages
1. Create a new GitHub repository.
2. Upload all files in this folder to the repository root.
3. Open **Settings → Pages**.
4. Under Build and deployment, choose **Deploy from a branch**.
5. Select `main` and `/ (root)`, then Save.
6. Open the published Pages URL. Use HTTPS; browser video APIs and service workers work best on HTTPS.

## Run locally
Serve this folder from a local web server. ES modules and service workers may not work when opening `index.html` directly as a `file://` URL.

## Use
1. Select a video you own or have permission to edit.
2. Set start/end seconds, or use the preview buttons to set them.
3. Tap **Load export engine** if it is not already loading.
4. Tap **Export MP4**, then Download MP4.

## Licensing
This starter is original application code. FFmpeg.wasm and FFmpeg are third-party projects with their own licenses. Review their licenses and notices before redistributing a bundled or modified build.
