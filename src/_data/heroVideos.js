// Home page hero videos. Empty list = the original photo hero.
// Switch back to the photo any time: set "heroVideo": false in site.json.
// Videos are too big for Cloudflare Pages (25 MB per file), so they live on R2.
// For a local preview, LOCAL_MEDIA_DIR serves them from disk at /media.
const site = require("./site.json");

const R2_BASE = "https://media.jaytrainermusic.com"; // R2 bucket jay-trainer-music-media
const base = process.env.LOCAL_MEDIA_DIR ? "/media" : R2_BASE;

const videos = [
  { title: "It's Not My Cross to Bear", file: "not-my-cross-to-bear" },
  { title: "Tinseltown", file: "tinseltown" },
  // Last Days Of Summer and Only So Far go here when their videos are ready.
];

module.exports = site.heroVideo && base
  ? videos.map((v) => ({
      title: v.title,
      src: `${base}/${v.file}.mp4`,
      srcSmall: `${base}/${v.file}-720.mp4`,
      poster: `/assets/images/hero/${v.file}.jpg`,
    }))
  : [];
