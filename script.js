/* ============================================================
   TREE SERVICE TEMPLATE — script.js
   Modules: config, nav, modal, lightbox, file upload, reveal
   ============================================================ */

(function () {
  'use strict';

  /* ── CONFIG INJECTION ────────────────────────────────────── */
  if (window.applyConfig) applyConfig();

  /* ── LUCIDE INIT ─────────────────────────────────────────── */
  if (window.lucide) lucide.createIcons();

  /* ── FOOTER YEAR ─────────────────────────────────────────── */
  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ── SCROLL LOCK UTILITY ─────────────────────────────────── */
  const scrollLock   = () => document.body.classList.add('modal-open');
  const scrollUnlock = () => {
    if (!anyOverlayOpen()) document.body.classList.remove('modal-open');
  };
  const anyOverlayOpen = () =>
    modal.overlay.classList.contains('open') ||
    document.getElementById('lightbox').classList.contains('open') ||
    document.getElementById('menu-overlay').classList.contains('open');

  /* ══════════════════════════════════════════════════════════
     NAV / MOBILE MENU
  ══════════════════════════════════════════════════════════ */
  const nav = {
    el:        document.getElementById('nav'),
    hamburger: document.querySelector('.hamburger'),
    overlay:   document.getElementById('menu-overlay'),

    init() {
      this.hamburger.addEventListener('click', () => this.toggle());

      this.overlay.querySelectorAll('a, button').forEach(el =>
        el.addEventListener('click', () => this.close())
      );

      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && this.overlay.classList.contains('open')) this.close();
      });
    },

    toggle() {
      this.overlay.classList.contains('open') ? this.close() : this.open();
    },

    open() {
      this.overlay.classList.add('open');
      this.overlay.setAttribute('aria-hidden', 'false');
      this.hamburger.classList.add('active');
      this.hamburger.setAttribute('aria-expanded', 'true');
      this.hamburger.setAttribute('aria-label', 'Close menu');
      scrollLock();
    },

    close() {
      this.overlay.classList.remove('open');
      this.overlay.setAttribute('aria-hidden', 'true');
      this.hamburger.classList.remove('active');
      this.hamburger.setAttribute('aria-expanded', 'false');
      this.hamburger.setAttribute('aria-label', 'Open menu');
      scrollUnlock();
    }
  };

  /* ══════════════════════════════════════════════════════════
     SHARED FIELD VALIDATION
  ══════════════════════════════════════════════════════════ */
  function validateField(input) {
    const errorEl = input.closest('.form-field')?.querySelector('.field-error');
    let msg = '';
    if (input.required && !input.value.trim()) {
      msg = 'This field is required.';
    } else if (input.type === 'tel' && input.value && !/^[\d\s\-\+\(\)]{7,}$/.test(input.value)) {
      msg = 'Please enter a valid phone number.';
    } else if (input.type === 'email' && input.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value)) {
      msg = 'Please enter a valid email address.';
    }
    input.classList.toggle('error', !!msg);
    if (errorEl) errorEl.textContent = msg;
    return !msg;
  }

  // Blur validation for all form inputs
  document.querySelectorAll('.estimate-form input, .estimate-form select, .quote-form input, .quote-form select').forEach(input => {
    input.addEventListener('blur', () => validateField(input));
  });

  /* ══════════════════════════════════════════════════════════
     MODAL
  ══════════════════════════════════════════════════════════ */
  const modal = {
    overlay: document.getElementById('estimateModal'),
    closeBtn: document.getElementById('modalClose'),
    form:    document.getElementById('estimateForm'),

    init() {
      document.querySelectorAll('.js-modal-trigger').forEach(btn =>
        btn.addEventListener('click', () => this.open())
      );

      this.closeBtn.addEventListener('click', () => this.close());

      this.overlay.addEventListener('click', e => {
        if (e.target === this.overlay) this.close();
      });

      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && this.overlay.classList.contains('open')) this.close();
      });

      this.form.addEventListener('submit', e => {
        const inputs = this.form.querySelectorAll('input[required]');
        let valid = true;
        inputs.forEach(input => { if (!validateField(input)) valid = false; });
        if (!valid) {
          e.preventDefault();
          const firstErr = this.form.querySelector('.error');
          if (firstErr) firstErr.focus();
        }
      });
    },

    open() {
      nav.close();
      this.overlay.classList.add('open');
      this.overlay.setAttribute('aria-hidden', 'false');
      scrollLock();
      const first = this.form.querySelector('input');
      if (first) setTimeout(() => first.focus(), 220);
    },

    close() {
      this.overlay.classList.remove('open');
      this.overlay.setAttribute('aria-hidden', 'true');
      scrollUnlock();
    }
  };

  /* ══════════════════════════════════════════════════════════
     INLINE QUOTE FORM
  ══════════════════════════════════════════════════════════ */
  const quoteFormEl = document.getElementById('quoteForm');
  if (quoteFormEl) {
    quoteFormEl.addEventListener('submit', e => {
      const inputs = quoteFormEl.querySelectorAll('input[required]');
      let valid = true;
      inputs.forEach(input => { if (!validateField(input)) valid = false; });
      if (!valid) {
        e.preventDefault();
        const firstErr = quoteFormEl.querySelector('.error');
        if (firstErr) firstErr.focus();
      }
    });
  }

  /* ══════════════════════════════════════════════════════════
     FILE UPLOAD WITH DRAG/DROP + PREVIEW
  ══════════════════════════════════════════════════════════ */
  function initFileUpload() {
    const dropZone = document.getElementById('fileDropZone');
    const fileInput = document.getElementById('q-photos');
    const preview   = document.getElementById('filePreview');
    if (!dropZone || !fileInput) return;

    dropZone.addEventListener('dragover', e => {
      e.preventDefault();
      dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', e => {
      if (!dropZone.contains(e.relatedTarget)) dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', e => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
      try {
        const dt = new DataTransfer();
        Array.from(e.dataTransfer.files).forEach(f => dt.items.add(f));
        fileInput.files = dt.files;
      } catch (_) {}
      renderPreviews(e.dataTransfer.files);
    });

    fileInput.addEventListener('change', () => renderPreviews(fileInput.files));

    function renderPreviews(files) {
      preview.innerHTML = '';
      if (!files || files.length === 0) return;
      Array.from(files).slice(0, 8).forEach(file => {
        if (!file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = ev => {
          const img = Object.assign(document.createElement('img'), {
            src: ev.target.result,
            alt: file.name,
            className: 'file-thumb',
          });
          preview.appendChild(img);
        };
        reader.readAsDataURL(file);
      });
    }
  }

  /* ══════════════════════════════════════════════════════════
     BEFORE / AFTER SLIDER
  ══════════════════════════════════════════════════════════ */
  function initBeforeAfter() {
    document.querySelectorAll('.ba-compare').forEach(compare => {
      const range = compare.querySelector('.ba-range');
      if (!range) return;

      const setPosition = value => {
        compare.style.setProperty('--ba-position', `${value}%`);
      };

      setPosition(range.value || 50);
      range.addEventListener('input', () => setPosition(range.value));
      range.addEventListener('change', () => setPosition(range.value));
    });
  }

  /* ══════════════════════════════════════════════════════════
     GALLERY LIGHTBOX
  ══════════════════════════════════════════════════════════ */
  const lightbox = {
    overlay:   document.getElementById('lightbox'),
    imgEl:     document.getElementById('lightboxImg'),
    captionEl: document.getElementById('lightboxCaption'),
    closeBtn:  document.getElementById('lightboxClose'),
    prevBtn:   document.getElementById('lightboxPrev'),
    nextBtn:   document.getElementById('lightboxNext'),
    items:     [],
    current:   0,
    startX:    0,

    init() {
      document.querySelectorAll('.gallery-item').forEach((item, i) => {
        this.items.push({
          src:     item.querySelector('img').src,
          alt:     item.querySelector('img').alt,
          caption: item.querySelector('.gallery-caption')?.textContent || ''
        });
        item.addEventListener('click', () => this.open(i));
        item.setAttribute('tabindex', '0');
        item.setAttribute('role', 'button');
        item.setAttribute('aria-label', `View ${item.querySelector('.gallery-caption')?.textContent || 'image'}`);
        item.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.open(i); }
        });
      });

      this.closeBtn.addEventListener('click', () => this.close());
      this.prevBtn.addEventListener('click',  () => this.prev());
      this.nextBtn.addEventListener('click',  () => this.next());

      this.overlay.addEventListener('click', e => {
        if (e.target === this.overlay) this.close();
      });

      document.addEventListener('keydown', e => {
        if (!this.overlay.classList.contains('open')) return;
        if (e.key === 'Escape')     this.close();
        if (e.key === 'ArrowLeft')  this.prev();
        if (e.key === 'ArrowRight') this.next();
      });

      this.overlay.addEventListener('pointerdown', e => { this.startX = e.clientX; });
      this.overlay.addEventListener('pointerup',   e => {
        const dx = e.clientX - this.startX;
        if (Math.abs(dx) > 50) dx < 0 ? this.next() : this.prev();
      });
    },

    open(index) {
      this.current = index;
      this.render();
      this.overlay.classList.add('open');
      this.overlay.setAttribute('aria-hidden', 'false');
      scrollLock();
    },

    close() {
      this.overlay.classList.remove('open');
      this.overlay.setAttribute('aria-hidden', 'true');
      scrollUnlock();
    },

    prev() {
      this.current = (this.current - 1 + this.items.length) % this.items.length;
      this.render();
    },

    next() {
      this.current = (this.current + 1) % this.items.length;
      this.render();
    },

    render() {
      const item = this.items[this.current];
      this.imgEl.src = item.src;
      this.imgEl.alt = item.alt;
      this.captionEl.textContent = `${item.caption}  (${this.current + 1} / ${this.items.length})`;
    }
  };

  /* ══════════════════════════════════════════════════════════
     GALLERY HOVER PARALLAX
  ══════════════════════════════════════════════════════════ */
  function initParallax() {
    const mq = window.matchMedia('(hover: hover)');
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!mq.matches || rm.matches) return;

    document.querySelectorAll('.gallery-item').forEach(card => {
      card.addEventListener('mousemove', e => {
        const r  = card.getBoundingClientRect();
        const x  = ((e.clientX - r.left) / r.width  - 0.5) * 2;
        const y  = ((e.clientY - r.top)  / r.height - 0.5) * 2;
        const rX = Math.max(-8, Math.min(8, y * -8));
        const rY = Math.max(-8, Math.min(8, x *  8));
        card.style.transform = `perspective(800px) rotateX(${rX}deg) rotateY(${rY}deg)`;
      });
      card.addEventListener('mouseleave', () => { card.style.transform = ''; });
    });
  }

  /* ══════════════════════════════════════════════════════════
     SCROLL REVEAL
  ══════════════════════════════════════════════════════════ */
  function initReveal() {
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (rm.matches) return;

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    document.querySelectorAll('.reveal-section, .reveal-item').forEach(el =>
      observer.observe(el)
    );
  }

  /* ── INIT ALL ────────────────────────────────────────────── */
  nav.init();
  modal.init();
  lightbox.init();
  initFileUpload();
  initBeforeAfter();
  initParallax();
  initReveal();

})();
