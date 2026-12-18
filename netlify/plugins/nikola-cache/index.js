// Keeps Nikola's generated responsive images and its doit state between
// Netlify builds, so `nikola build` only regenerates images whose source
// changed. doit compares MD5s when mtimes differ (fresh clone), so a restored
// .doit.db stays valid; a missing target always forces a rebuild.
// Measured 2026-12-17 on grayson: image step 861 s cold, 0 image tasks
// with this cache restored.
const fs = require('fs');

const IMAGES = 'output/images';

// doit's dbm backend writes .doit.db alone or with suffixed companions,
// depending on the dbm module Python finds.
const DOIT_DB = ['.doit.db', '.doit.db.db', '.doit.db.dir', '.doit.db.dat', '.doit.db.bak'];

module.exports = {
  // Restore by copy: if this build fails, the cache stays intact.
  async onPreBuild({ utils }) {
    fs.mkdirSync('output', { recursive: true });
    const restored = [];
    for (const p of [IMAGES, ...DOIT_DB]) {
      if (await utils.cache.restore(p)) restored.push(p);
    }
    console.log(`nikola-cache: restored ${restored.length ? restored.join(', ') : 'nothing (cold build)'}`);
  },

  // Save by copy after the build command succeeded (onPostBuild does not run
  // after a failed build). Copy, not move: output/ is deployed after this step.
  async onPostBuild({ utils }) {
    const saved = [];
    for (const p of [IMAGES, ...DOIT_DB]) {
      if (fs.existsSync(p) && (await utils.cache.save(p))) saved.push(p);
    }
    console.log(`nikola-cache: saved ${saved.join(', ')}`);
  },
};
