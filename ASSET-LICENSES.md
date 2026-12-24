# Asset and runtime notices

| Asset | Origin and terms |
| --- | --- |
| Turkey mesh and quad-style contour cage, preview and shaders | Original project artwork. Recreate the GLB and PNG fallback with `node scripts/generate-turkey.mjs`. See `src/turkey` for camera projection and renderer. |
| Pitblu Christmas wordmark, snowflake, icons, fairy-light vectors, HUD and charts | Original work for this Pitblu project, using the Pitblu name supplied by the project owner. Editable graphics and generation code are under `public/assets`, `scripts` and `src`. |
| Evergreen, holly, berries, frost and snow cutouts | Original generated artwork for this project. Retained source PNGs, prompts and generation details are in `artwork/christmas`. |
| Chakra Petch and Exo 2 | SIL Open Font License 1.1. The font files are bundled locally through Fontsource. Exact notices are kept in `public/licenses`. |
| Three.js, React, React DOM | MIT-licensed runtime libraries. Notices are kept in `public/licenses`. |
| Optional private Node.js binary on the Pi | Official Node.js ARM64 distribution. Its upstream LICENSE is installed next to the private runtime by `deploy/install-runtime.sh`. |

The user-supplied screenshot was used as a visual reference. The dashboard builds its own assets and does not bundle that screenshot.
