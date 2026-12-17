# Signal Lab · ATEM Mini Pro

Open [the offline trainer](Signal%20Lab%20-%20ATEM%20Mini%20Pro.html) in Chrome. See the [instructor guide](Instructor%20Guide.md) for wiring, controls and exercises.

Use Node 24 and npm ci. Run npm run dev for development. Run npm run build to type-check and produce dist/ for static hosting and the portable HTML for file use. PDF.js and its worker are included locally.

Run npm test for the routing, panel and lesson tests. After building, run node browser.mjs with Google Chrome installed to exercise the offline file, drag-and-drop, imports, cue sequence and two-Mac practical. Screenshots are written to /tmp/atem*.png.

The routing model lives in model.ts, the 3D desk in Scene.tsx, the shared controls in panel.ts and the video compositor in media.ts. Training objectives are in training.ts. Connector geometry and packaging are adapted from the local Yamaha MG06 trainer. No backend is required.
