/**
 * Newsletter: ConvertKit form submission via serverless proxy.
 * Delegated on document so forms inside soft-navigated <main> content work too.
 */
(function () {
  // Save link tags (utm_*) on landing, so a signup on a later page still credits
  // the link that brought the visitor. Kept for this browser tab only.
  const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  try {
    const params = new URLSearchParams(window.location.search);
    if (UTM_KEYS.some((k) => params.get(k))) {
      const tags = {};
      UTM_KEYS.forEach((k) => { if (params.get(k)) tags[k] = params.get(k); });
      sessionStorage.setItem('jtm-utm', JSON.stringify(tags));
    }
  } catch (_) { /* storage blocked: signups still work, just untagged */ }

  document.addEventListener('submit', async (e) => {
    const form = e.target.closest('.newsletter-form');
    if (!form) return;
    e.preventDefault();

    const statusEl = form.querySelector('.newsletter-status');
    const submitBtn = form.querySelector('.newsletter-btn');
    const originalLabel = submitBtn.textContent;
    const firstName = (form.querySelector('[name="firstName"]')?.value || '').trim();
    const email = form.querySelector('[name="email"]').value.trim();

    if (!email) return;

    submitBtn.textContent = 'Sending...';
    submitBtn.disabled = true;
    statusEl.textContent = '';
    statusEl.className = 'newsletter-status';

    try {
      const endpoint = form.dataset.action || '/api/newsletter-subscribe';
      const payload = { firstName, email };
      const pittsburgh = form.querySelector('[name="pittsburgh"]:checked');
      if (pittsburgh) payload.pittsburgh = pittsburgh.value;
      try { Object.assign(payload, JSON.parse(sessionStorage.getItem('jtm-utm') || '{}')); } catch (_) {}
      // Optional: route this signup to a specific Kit form (e.g. a lead magnet).
      if (form.dataset.form) payload.form = form.dataset.form;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Something went wrong');

      // Optional: swap the form for a confirmation panel.
      const done = form.dataset.done && document.getElementById(form.dataset.done);
      if (done) {
        form.hidden = true;
        done.hidden = false;
        done.focus();
        return;
      }
      statusEl.textContent = form.dataset.success || 'You\'re in. Welcome to the fold.';
      statusEl.classList.add('newsletter-success');
      form.reset();
    } catch (err) {
      statusEl.textContent = 'Something went wrong. Try again?';
      statusEl.classList.add('newsletter-error');
    } finally {
      submitBtn.textContent = originalLabel;
      submitBtn.disabled = false;
    }
  });
})();
