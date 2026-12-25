# Wire Garden - 3D study

A standalone, buildless Three.js viewer of the wire and recycled-glass sculpture installation, with the revised interlocking wooden table base. All required browser assets are included. The site renders in real time using WebGL, with pre-rendered views for browsers without WebGL.

## Publish on GitHub Pages

1. Create a public GitHub repository.
2. Extract this archive, then upload **all contents** to the repository root. `index.html` must be directly in the root, beside `scene.js`, `vendor/`, `views/`, and `wire-garden.glb`. Do not upload the ZIP itself or nest the files inside another folder.
3. Make sure `.nojekyll` and `.gitignore` are included. These hidden files may need to be shown in your file manager.
4. In the repository's **Settings > Pages**, under **Build and deployment**, choose **Deploy from a branch**, select **main** and **/ (root)**, then save.
5. GitHub will display the published URL. On a project repository it will normally be `https://USERNAME.github.io/REPOSITORY/`.

No npm installation, build step, external CDN or server-side code is needed.

Include `wire-detail.js` beside `scene.js` when publishing. It adds deterministic, uneven bends to the existing wire tubes once at load time, with pinned endpoints and branch roots. Glass, foil, table geometry, and materials are unchanged; the original GLB is preserved.

The WebGL scene places the installation in a minimal plaster and limestone gallery, built in `gallery.js` with small procedural textures. Include `gallery.js` beside `scene.js` when publishing. The room uses inward-facing surfaces so walls do not block the artwork when orbiting outside them. A cursor-following warm spotlight and restrained ambient fill illuminate the installation, with real shadows from the opaque parts of the model. Glass stays transmissive rather than casting opaque shadows. Mouse or pen movement smoothly moves the overhead light in camera-relative directions; leaving the canvas returns it to its original position. Touch gestures keep their existing camera behavior. The 2048px shadow map updates while the light moves and is reused once it settles. The original artwork and camera controls are preserved. Browsers without WebGL continue to use the original pre-rendered views.

The included Three.js distribution is licensed under the MIT license (see `vendor/LICENSE`). This license does not apply to the artwork or the reconstructed 3D model.
