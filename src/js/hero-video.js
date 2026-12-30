/**
 * Home hero video: plays the clips in data-videos one after another, muted by default.
 * Turning the sound on pauses the site's music player, and the music player starting
 * mutes the video, so the two never play over each other.
 */
(function () {
  const small = window.matchMedia('(max-width: 900px)');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  function showSound(on) {
    const btn = document.querySelector('[data-hero="sound"]');
    if (!btn) return;
    btn.textContent = on ? 'Sound off' : 'Sound on';
    btn.setAttribute('aria-pressed', on);
  }

  function init() {
    const video = document.querySelector('.hero-video');
    if (!video || video.dataset.ready) return;
    video.dataset.ready = '1';

    const list = JSON.parse(video.dataset.videos);
    const pauseBtn = document.querySelector('[data-hero="pause"]');
    let i = 0;

    const load = (n) => {
      i = n % list.length;
      video.poster = list[i].poster;
      video.src = small.matches ? list[i].srcSmall : list[i].src;
    };
    const showPaused = (paused) => {
      pauseBtn.textContent = paused ? 'Play' : 'Pause';
      pauseBtn.setAttribute('aria-pressed', paused);
    };

    video.addEventListener('ended', () => {
      video.classList.add('is-fading');
      setTimeout(() => { load(i + 1); video.play().catch(() => showPaused(true)); }, 600);
    });
    video.addEventListener('playing', () => { video.classList.remove('is-fading'); showPaused(false); });
    video.addEventListener('pause', () => { if (!video.ended) showPaused(true); });

    pauseBtn.addEventListener('click', () => {
      if (video.paused) video.play().catch(() => {});
      else video.pause();
    });
    document.querySelector('[data-hero="sound"]').addEventListener('click', () => {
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
    const video = document.querySelector('.hero-video');
    if (video && !video.muted) { video.muted = true; showSound(false); }
  });

  window.initHeroVideo = init;
  init();
})();
