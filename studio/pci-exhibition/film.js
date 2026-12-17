// PCI Cables: From Dankuni to the Grid. Pure function of time: window.seek(t) paints frame t (lib/motion.js).
// The 3D film is src/exhibition.ts (bundled to lib/exhibition.js); this file adds the captions and the loop blend.
import * as M from './lib/motion.js';
import { createExhibitionFilm, loadEarthAssets } from './lib/exhibition.js';

const { W, H } = M;
const S = {};

M.film({
  samples: 1,
  fonts: [M.font(100, 700, 'Display'), M.font(40, 500, 'UI')],
  async init() {
    S.canvas = document.createElement('canvas');
    const earth = await loadEarthAssets('assets/earth');
    S.film = createExhibitionFilm(S.canvas, W, H, earth);
  },
  draw(ctx, u, t) {
    S.film.setTime(t);
    ctx.drawImage(S.canvas, 0, 0);
  },
});
