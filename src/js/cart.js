/**
 * Cart — localStorage-based cart with Stripe Checkout integration
 */
(function () {
  const STORAGE_KEY = 'jaytrainer_cart';
  const FULL_DISCOGRAPHY_PRICE_ID = 'price_1TbO6VEOkdyXiRRFQIt1Naie';
  // The pre-Printful poster and shirt; the server refuses them (functions/api/create-checkout-session.js).
  const RETIRED_PRICE_IDS = ['price_1TbO6UEOkdyXiRRF5ltDX7zV', 'price_1TbO6VEOkdyXiRRFLlIK8ABn'];
  const MAX_QTY = 10; // matches the server cap in functions/api/create-checkout-session.js

  const esc = (value = '') => String(value).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  const switchFormat = sw => (sw.querySelector('.format-switch-track').getAttribute('aria-checked') === 'true' ? 'wav' : 'mp3');
  const setSwitch = (sw, format) => {
    sw.querySelector('.format-switch-track').setAttribute('aria-checked', String(format === 'wav'));
    sw.querySelectorAll('.format-switch-label').forEach(b => b.classList.toggle('is-active', b.dataset.format === format));
  };

  class Cart {
    constructor() {
      this.items = this.load();
      this.lastFocus = null;
      this.updateBadge();
      this.bindEvents();
    }

    load() {
      try {
        return (JSON.parse(localStorage.getItem(STORAGE_KEY)) || []).filter(item => !RETIRED_PRICE_IDS.includes(item.priceId)).map(item => (
          item.priceId === FULL_DISCOGRAPHY_PRICE_ID
            ? { ...item, displayPrice: '$99' }
            : item
        ));
      } catch {
        return [];
      }
    }

    save() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items));
      this.updateBadge();
    }

    clear() {
      this.items = [];
      this.save();
    }

    getOptionsKey(options = {}) {
      return Object.keys(options)
        .sort()
        .map(key => `${key}:${options[key]}`)
        .join('|');
    }

    formatOptions(options = {}) {
      return Object.entries(options)
        .filter(([, value]) => value)
        .map(([key, value]) => `${key.charAt(0).toUpperCase()}${key.slice(1)}: ${value}`)
        .join(' · ');
    }

    add(item) {
      // Match on priceId + format + options to allow separate variants in the cart.
      const optionKey = this.getOptionsKey(item.options);
      const existing = this.items.find(i => (
        i.priceId === item.priceId &&
        i.format === item.format &&
        this.getOptionsKey(i.options) === optionKey
      ));
      if (existing) {
        // A download is one per order; merch can stack.
        existing.quantity = item.type !== 'physical' ? 1 : Math.min(existing.quantity + 1, MAX_QTY);
        existing.name = item.name;
        existing.displayPrice = item.displayPrice;
        existing.image = item.image;
        existing.type = item.type;
        existing.options = item.options;
      } else {
        this.items.push({ ...item, quantity: 1 });
      }
      this.save();
      this.openDrawer();
    }

    // Lines are addressed by index: two shirt sizes share one priceId.
    remove(index) {
      this.items.splice(index, 1);
      this.save();
      this.renderDrawer();
    }

    updateQuantity(index, delta) {
      const item = this.items[index];
      if (!item) return;
      const quantity = item.quantity + delta;
      if (quantity <= 0) {
        this.remove(index);
        return;
      }
      item.quantity = Math.min(quantity, MAX_QTY);
      this.save();
      this.renderDrawer();
    }

    getTotal() {
      return this.items.reduce((sum, item) => {
        const price = parseFloat(String(item.displayPrice).replace(/[^0-9.]/g, '')) || 0;
        return sum + price * item.quantity;
      }, 0);
    }

    get count() {
      return this.items.reduce((sum, item) => sum + item.quantity, 0);
    }

    updateBadge() {
      const badge = document.getElementById('cartBadge');
      if (!badge) return;
      const count = this.count;
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
      const link = document.getElementById('cartIconLink');
      if (link) link.setAttribute('aria-label', count ? `Shopping cart, ${count} item${count > 1 ? 's' : ''}` : 'Shopping cart');
    }

    setMessage(text) {
      const el = document.getElementById('cartDrawerMessage');
      if (!el) return;
      el.textContent = text || '';
      el.hidden = !text;
    }

    renderDrawer() {
      const itemsEl = document.getElementById('cartDrawerItems');
      const emptyEl = document.getElementById('cartDrawerEmpty');
      const footerEl = document.getElementById('cartDrawerFooter');
      const totalEl = document.getElementById('cartDrawerTotal');

      if (!itemsEl) return;

      if (this.items.length === 0) {
        itemsEl.style.display = 'none';
        emptyEl.style.display = 'flex';
        footerEl.style.display = 'none';
        return;
      }

      emptyEl.style.display = 'none';
      itemsEl.style.display = 'block';
      footerEl.style.display = 'block';

      itemsEl.innerHTML = this.items.map((item, idx) => {
        const options = this.formatOptions(item.options);
        const format = item.type === 'music' && item.format ? ` <span class="cart-item-format">${esc(item.format.toUpperCase())}</span>` : '';
        // Downloads (albums and the discography) are one per order, so they get no quantity stepper.
        const qty = item.type !== 'physical'
          ? ''
          : `<div class="cart-item-qty">
              <button class="cart-qty-btn" type="button" data-qty-index="${idx}" data-delta="-1" aria-label="One fewer ${esc(item.name)}">&minus;</button>
              <span aria-live="polite">Qty ${item.quantity}</span>
              <button class="cart-qty-btn" type="button" data-qty-index="${idx}" data-delta="1" aria-label="One more ${esc(item.name)}"${item.quantity >= MAX_QTY ? ' disabled' : ''}>+</button>
            </div>`;
        return `
        <div class="cart-item">
          <img src="${esc(item.image)}" alt="" class="cart-item-img">
          <div class="cart-item-details">
            <div class="cart-item-name">${esc(item.name)}${format}</div>
            ${options ? `<div class="cart-item-options">${esc(options)}</div>` : ''}
            <div class="cart-item-price">${esc(item.displayPrice)}</div>
            ${qty}
          </div>
          <button class="cart-item-remove" type="button" data-remove-index="${idx}" aria-label="Remove ${esc(item.name)}">&times;</button>
        </div>
      `;
      }).join('');

      totalEl.textContent = '$' + this.getTotal().toFixed(2);
    }

    openDrawer() {
      const drawer = document.getElementById('cartDrawer');
      const overlay = document.getElementById('cartOverlay');
      if (!drawer) return;
      this.setMessage('');
      this.renderDrawer();
      this.lastFocus = document.activeElement;
      drawer.classList.add('active');
      overlay.classList.add('active');
      drawer.setAttribute('aria-hidden', 'false');
      drawer.inert = false;
      document.getElementById('cartDrawerClose')?.focus();
    }

    closeDrawer() {
      const drawer = document.getElementById('cartDrawer');
      const overlay = document.getElementById('cartOverlay');
      if (!drawer || !drawer.classList.contains('active')) return;
      drawer.classList.remove('active');
      overlay.classList.remove('active');
      drawer.setAttribute('aria-hidden', 'true');
      drawer.inert = true;
      if (this.lastFocus && document.contains(this.lastFocus)) this.lastFocus.focus();
    }

    resetCheckoutButton() {
      const checkoutBtn = document.getElementById('cartCheckoutBtn');
      if (!checkoutBtn) return;
      checkoutBtn.textContent = 'Checkout';
      checkoutBtn.disabled = false;
    }

    async checkout() {
      if (!this.items.length) return;
      const checkoutBtn = document.getElementById('cartCheckoutBtn');
      checkoutBtn.textContent = 'Opening secure checkout...';
      checkoutBtn.disabled = true;
      this.setMessage('');

      try {
        const res = await fetch('/api/create-checkout-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            returnPath: window.location.pathname,
            items: this.items.map(i => ({
              priceId: i.priceId,
              quantity: i.quantity,
              format: i.type === 'music' ? (i.format || 'mp3') : undefined,
              options: i.options || undefined,
              type: i.type,
              name: i.name
            }))
          })
        });

        const data = await res.json();
        if (data.url) {
          window.location.href = data.url;
        } else {
          throw new Error(data.error || 'Checkout failed');
        }
      } catch (err) {
        this.resetCheckoutButton();
        this.setMessage('Checkout could not open. Please try again in a moment.');
      }
    }

    bindEvents() {
      document.addEventListener('click', (e) => {
        // MP3/WAV switch (album pages and the download page): click a label or the track.
        const sw = e.target.closest('.format-switch');
        if (sw) {
          const label = e.target.closest('.format-switch-label');
          if (label || e.target.closest('.format-switch-track')) {
            const format = label ? label.dataset.format : (switchFormat(sw) === 'wav' ? 'mp3' : 'wav');
            setSwitch(sw, format);
            sw.dispatchEvent(new CustomEvent('formatchange', { detail: format }));
          }
          return;
        }

        // Drawer line controls
        const qtyBtn = e.target.closest('[data-qty-index]');
        if (qtyBtn) {
          const { qtyIndex, delta } = qtyBtn.dataset;
          this.updateQuantity(parseInt(qtyIndex, 10), parseInt(delta, 10));
          // The list re-renders; keep keyboard focus on the same stepper (or the close button if the line is gone).
          (document.querySelector(`[data-qty-index="${qtyIndex}"][data-delta="${delta}"]:not([disabled])`)
            || document.getElementById('cartDrawerClose'))?.focus();
          return;
        }
        const removeBtn = e.target.closest('[data-remove-index]');
        if (removeBtn) {
          this.remove(parseInt(removeBtn.dataset.removeIndex, 10));
          return;
        }

        // Add to cart buttons
        const btn = e.target.closest('.add-to-cart-btn');
        if (!btn) return;
        e.preventDefault();
        if (!btn.dataset.price) return;
        const merchItem = btn.closest('.merch-item');
        const optionControls = merchItem ? [...merchItem.querySelectorAll('[data-option-name]')] : [];
        const options = optionControls.reduce((selected, control) => {
          selected[control.dataset.optionName] = control.value;
          return selected;
        }, {});
        const missingOptions = optionControls.filter(control => !control.value);
        const note = merchItem?.querySelector('.merch-option-note');
        if (missingOptions.length) {
          if (note) {
            note.textContent = `Pick a ${missingOptions.map(c => c.dataset.optionName).join(' and ')} first.`;
            note.hidden = false;
          }
          missingOptions[0].focus();
          return;
        }
        if (note) note.hidden = true;
        // Music purchases use the selected audio format; merch should not inherit an album format label.
        const formatSelector = document.getElementById('formatSelector');
        const activeFormat = formatSelector
          ? switchFormat(formatSelector)
          : (btn.dataset.type === 'music' ? 'mp3' : '');
        this.add({
          name: btn.dataset.name,
          priceId: btn.dataset.price,
          displayPrice: btn.dataset.displayPrice || btn.textContent.replace(/[^$0-9.]/g, ''),
          image: btn.dataset.image,
          type: btn.dataset.type,
          format: btn.dataset.type === 'music' ? activeFormat : '',
          options
        });
      });

      // Cart icon opens drawer
      const cartIconLink = document.getElementById('cartIconLink');
      if (cartIconLink) {
        cartIconLink.addEventListener('click', (e) => {
          e.preventDefault();
          this.openDrawer();
        });
      }

      // Close drawer
      const closeBtn = document.getElementById('cartDrawerClose');
      const overlay = document.getElementById('cartOverlay');
      if (closeBtn) closeBtn.addEventListener('click', () => this.closeDrawer());
      if (overlay) overlay.addEventListener('click', () => this.closeDrawer());
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') this.closeDrawer();
      });

      // Checkout
      const checkoutBtn = document.getElementById('cartCheckoutBtn');
      if (checkoutBtn) {
        checkoutBtn.addEventListener('click', () => this.checkout());
      }

      // Coming back from Stripe with the browser's Back button restores a frozen page.
      window.addEventListener('pageshow', (e) => {
        if (e.persisted) {
          this.items = this.load();
          this.updateBadge();
          this.resetCheckoutButton();
        }
      });
    }
  }

  // Thank-you page: the server checks the order with Stripe and returns fresh signed download links.
  async function loadDownloads(sessionId) {
    const band = document.getElementById('dlBand');
    if (!sessionId || !band) return;
    const $ = id => document.getElementById(id);
    const lede = $('dlLede');
    const fmtSize = mb => (mb >= 1000 ? `${(mb / 1000).toFixed(1)} GB` : `${mb} MB`);
    try {
      const res = await fetch(`/api/downloads?session_id=${encodeURIComponent(sessionId)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'failed');
      if (data.status === 'pending') {
        lede.textContent = 'Your payment is still processing. Refresh this page in a minute and your downloads will be here.';
        return;
      }
      if (!data.releases.length) return;
      const list = $('successDownloadList');
      list.innerHTML = data.releases.map(r => `
        <li class="dl-row">
          <img src="${esc(r.cover)}" alt="" width="88" height="88" loading="lazy">
          <div><h3>${esc(r.title)}</h3><p>${esc(r.artist)} &middot; ${esc(r.year)} &middot; ${r.tracks} track${r.tracks === 1 ? '' : 's'}</p></div>
          <span class="dl-size" data-mp3="${fmtSize(r.size.mp3)}" data-wav="${fmtSize(r.size.wav)}"></span>
          <a class="dl-button" data-title="${esc(r.title)}" data-mp3="${esc(r.mp3)}" data-wav="${esc(r.wav)}" download>Download</a>
        </li>`).join('');
      // One MP3/WAV switch for the whole list, starting on the format picked at checkout.
      const sw = $('successFormat');
      const setFormat = format => {
        setSwitch(sw, format);
        list.querySelectorAll('.dl-size').forEach(el => { el.textContent = el.dataset[format]; });
        list.querySelectorAll('.dl-button').forEach(a => {
          a.href = a.dataset[format];
          a.setAttribute('aria-label', `Download ${a.dataset.title} (${format.toUpperCase()})`);
        });
      };
      sw.addEventListener('formatchange', e => setFormat(e.detail));
      setFormat(data.preferred === 'wav' ? 'wav' : 'mp3');
      $('dlTitle').innerHTML = 'Your music<br>is ready.';
      lede.textContent = 'Thank you for supporting independent music from Pittsburgh. Pick a format and grab your records.';
      $('dlShipNote').hidden = !data.ships;
      ['successFormat', 'dlNotes', 'successDownloads'].forEach(id => { $(id).hidden = false; });
      band.classList.add('has-downloads');
    } catch {
      lede.textContent = 'Your order went through, but your downloads did not load. Refresh this page, or reach out on the contact page and Jay will sort it out.';
    }
  }

  // Initialize
  window.cart = new Cart();

  const params = new URLSearchParams(window.location.search);
  if (window.location.pathname.startsWith('/cart/success')) {
    // Paid: empty the cart so nobody buys the same thing twice, then show any downloads.
    window.cart.clear();
    loadDownloads(params.get('session_id'));
  } else if (params.get('cart') === 'open' || window.location.pathname === '/cart/') {
    // Cancelled at Stripe, or the no-JS cart link: show the cart right away.
    window.cart.openDrawer();
    if (params.has('cart')) {
      params.delete('cart');
      const query = params.toString();
      history.replaceState(history.state, '', window.location.pathname + (query ? `?${query}` : '') + window.location.hash);
    }
  }
})();
