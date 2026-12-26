# Ghareeb Field AR

Field AR is a standalone sales presentation tool. The website entry is `/field/`. The iPhone target embeds the same editor and catalog with ARKit world tracking. It works without a server once built.

## On an iPhone

1. On a Mac with Xcode, open `FieldAR.xcodeproj` with the accompanying `Web` folder. If working from a Git checkout, build that folder first using the instructions below.
2. Select FieldAR under Signing & Capabilities, choose your development team and a unique bundle identifier, select a connected ARKit iPhone running iOS 16 or later, and press Run. Allow camera access.
3. Move slowly over a textured area of level ground. Once the hint changes, use **Tap** for corners or **Draw** for a continuous line. Start within 10 metres. All subsequent points use the first ground plane. Keep the ground visible and avoid tables, slopes, reflective floors and moving objects.
4. Use **Move** to drag a post base. Tap the length to adjust runs. **Gate** places a 4 ft walk gate or a 10 ft double gate at the line. Tap an existing opening to remove it. The style tile changes the fence while retaining its path. Use the gate icon for swing and the eye for a clean presentation.
5. Save the current line under the project menu. Only one layout is stored locally. To reposition it, use **AR → Place this layout**. Tap the new origin, then tap along the first run. Tracking interruptions require a new placement.

## Customer walkthrough

- To square a return, add two posts in Tap mode and turn on **90° snap**. Only turns within five degrees that need less than eight inches of correction snap. Draw mode keeps freehand corners.
- In the view menu, **Place on a yard photo** keeps the current layout. Set the first post, then tap down the first run to set direction. Hold and drag the second point for a preview. **Reposition in this view** repeats placement. Use the sun direction and exposure sliders to match the yard.
- Tap the eye, then **Compare**. Slide left or right over the yard to reveal the fence. Tap the style name to change materials. The camera button captures the current split or full image with controls hidden. On iPhone choose **Share picture** to open the system share sheet. The device processes one local frame on request, with the same camera transform used for the fence. Sharing requires an explicit choice.

The browser demo opens on a sample yard. Tap **Sample yard → Plan view**, then **… → New fence line** for an empty plan. A yard photo or stationary camera can also serve as the background. Adjust the horizon, field of view and camera height to match. Safari uses **AR → Prepare layout for AR** to export a complete model for Quick Look. Safari cannot provide this app's live ARKit editing. No camera image or location is sent to a server by the editor.

## Rebuild from the website repository

From the repo root with Node 22+ and esbuild on PATH, run the commands below. The packager fetches only public viewer dependencies using the same redirect manifest as the site tests. To reuse downloaded fixtures, pass the directory containing `gfs/` as a positional argument. A prepared package already includes Web.

```sh
npm ci
npm run build
node ios/FieldAR/package.mjs
npm ci --prefix tools/e2e-site
tools/e2e-site/node_modules/.bin/playwright install webkit
node ios/FieldAR/verify.mjs
npm test
```

## Before customer use

This is a development build. Test on site with a tape-marked 12 ft line, a right-angle return and a 4 ft gate. Compare endpoints and base heights when walking around, after rotating the phone and when resuming. Check camera denial, scanning grass, bright sun, interruption, gate swing clearance and long-run performance on the oldest target iPhone. The WebKit check injects simulated poses and blocks network traffic. It cannot verify the Apple build, camera calibration, real-world drift, occlusion or frame rate. No terrain-following or real-object occlusion. Verify all dimensions separately. The editor supports one continuous path up to 400 ft and 48 control points.

This target is for local device development. Distribution still requires a signing team, release assets, physical device validation and a separate distribution decision.
