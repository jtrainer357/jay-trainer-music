/**
 * Home hero video: plays the clips in data-videos one after another, muted by default.
 * Arrows and dots jump between clips. Turning the sound on pauses the site's music
 * player, and the music player starting mutes the video, so the two never overlap.
 */
(function () {
  const small = window.matchMedia('(max-width: 900px)');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s) => document.querySelector(s);

  function showSound(on) {
    const btn = $('[data-hero="sound"]');
    if (!btn) return;
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on');
  }

  function init() {
    const video = $('.hero-video');
    if (!video || video.dataset.ready) return;
    video.dataset.ready = '1';

    const list = JSON.parse(video.dataset.videos);
    const pauseBtn = $('[data-hero="pause"]');
    const dots = document.querySelectorAll('[data-hero-go]');
    let i = 0;

    const showPaused = (paused) => {
      pauseBtn.classList.toggle('is-on', paused);
      pauseBtn.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
    };
    const load = (n) => {
      i = (n + list.length) % list.length;
      video.poster = list[i].poster;
      video.src = small.matches ? list[i].srcSmall : list[i].src;
      dots.forEach((d, k) => k === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current'));
    };
    const go = (n) => {
      video.classList.add('is-fading');
      setTimeout(() => { load(n); video.play().catch(() => showPaused(true)); }, 600);
    };

    video.addEventListener('ended', () => go(i + 1));
    video.addEventListener('playing', () => { video.classList.remove('is-fading'); showPaused(false); });
    video.addEventListener('pause', () => { if (!video.ended) showPaused(true); });

    pauseBtn.addEventListener('click', () => {
      if (video.paused) video.play().catch(() => {});
      else video.pause();
    });
    $('[data-hero="prev"]').addEventListener('click', () => go(i - 1));
    $('[data-hero="next"]').addEventListener('click', () => go(i + 1));
    dots.forEach((d) => d.addEventListener('click', () => go(+d.dataset.heroGo)));
    $('[data-hero="sound"]').addEventListener('click', () => {
      const on = video.muted;
      video.muted = !on;
      showSound(on);
      if (on) {
        document.dispatchEvent(new Event('hero-video-sound'));
        if (video.paused) video.play().catch(() => {});
      }
    });

    load(0);
    if (calm.matches || (navigator.connection && navigator.connection.saveData)) {
      video.preload = 'none';
      showPaused(true);
    } else {
      video.play().catch(() => showPaused(true));
    }
  }

  document.addEventListener('site-audio-play', () => {
    const video = $('.hero-video');
    if (video && !video.muted) { video.muted = true; showSound(false); }
  });

  window.initHeroVideo = init;
  init();
})();
