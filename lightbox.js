(() => {
  function initGalleryAndLightbox() {
    let activeGroup = null;
    let activeIndex = 0;
    let activeOnChange = null;

    // Create shared lightbox overlay
    const overlay = document.createElement('div');
    overlay.className = 'lightbox-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML = `
      <button class="lightbox-close" type="button" aria-label="Close image">×</button>
      <button class="lightbox-nav lightbox-prev" type="button" aria-label="Previous image" hidden>‹</button>
      <img class="lightbox-image" alt="">
      <button class="lightbox-nav lightbox-next" type="button" aria-label="Next image" hidden>›</button>
      <div class="lightbox-caption" aria-live="polite"></div>
    `;
    document.body.appendChild(overlay);

    const overlayImage = overlay.querySelector('.lightbox-image');
    const overlayCaption = overlay.querySelector('.lightbox-caption');
    const closeButton = overlay.querySelector('.lightbox-close');
    const prevButton = overlay.querySelector('.lightbox-prev');
    const nextButton = overlay.querySelector('.lightbox-next');

    function renderLightboxSlide() {
      if (!activeGroup || !activeGroup.length) return;
      const item = activeGroup[activeIndex];
      overlayImage.src = item.src;
      overlayImage.alt = item.alt || '';
      const counter = activeGroup.length > 1 ? ` (${activeIndex + 1} / ${activeGroup.length})` : '';
      overlayCaption.textContent = (item.alt || '') + counter;
      const hasMultiple = activeGroup.length > 1;
      prevButton.hidden = !hasMultiple;
      nextButton.hidden = !hasMultiple;
      if (activeOnChange) {
        activeOnChange(activeIndex);
      }
    }

    function openLightbox(items, startIndex = 0, onChange = null) {
      activeGroup = items;
      activeIndex = startIndex;
      activeOnChange = onChange;
      renderLightboxSlide();
      overlay.classList.add('open');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.classList.add('lightbox-open');
      closeButton.focus();
    }

    function closeLightbox() {
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('lightbox-open');
      overlayImage.removeAttribute('src');
      activeGroup = null;
      activeOnChange = null;
    }

    function stepLightbox(delta) {
      if (!activeGroup || activeGroup.length <= 1) return;
      activeIndex = (activeIndex + delta + activeGroup.length) % activeGroup.length;
      renderLightboxSlide();
    }

    closeButton.addEventListener('click', closeLightbox);
    prevButton.addEventListener('click', () => stepLightbox(-1));
    nextButton.addEventListener('click', () => stepLightbox(1));

    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) {
        closeLightbox();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (!overlay.classList.contains('open')) return;
      if (event.key === 'Escape') {
        closeLightbox();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepLightbox(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepLightbox(1);
      }
    });

    // Initialize carousels
    const carousels = Array.from(document.querySelectorAll('[data-carousel]'));
    carousels.forEach((container) => {
      const sourceImgs = Array.from(container.querySelectorAll('img'));
      if (sourceImgs.length < 2) return;

      const items = sourceImgs.map((img) => ({
        src: img.getAttribute('src'),
        alt: img.getAttribute('alt') || ''
      }));

      let current = 0;

      const widget = document.createElement('div');
      widget.className = 'carousel-widget';
      widget.setAttribute('tabindex', '0');
      widget.setAttribute('role', 'region');
      widget.setAttribute('aria-roledescription', 'carousel');
      widget.setAttribute('aria-label', `Photo gallery (${items.length} photos)`);

      const stage = document.createElement('div');
      stage.className = 'carousel-stage';

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'carousel-btn carousel-btn-prev';
      prevBtn.setAttribute('aria-label', 'Previous photo');
      prevBtn.textContent = '‹';

      const mainImg = document.createElement('img');
      mainImg.className = 'carousel-main-img';
      mainImg.loading = 'lazy';
      mainImg.setAttribute('role', 'button');
      mainImg.setAttribute('tabindex', '0');

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'carousel-btn carousel-btn-next';
      nextBtn.setAttribute('aria-label', 'Next photo');
      nextBtn.textContent = '›';

      stage.appendChild(prevBtn);
      stage.appendChild(mainImg);
      stage.appendChild(nextBtn);

      const meta = document.createElement('div');
      meta.className = 'carousel-meta';
      const counterEl = document.createElement('span');
      counterEl.className = 'carousel-counter';
      const hintEl = document.createElement('span');
      hintEl.className = 'carousel-hint';
      hintEl.textContent = 'Click photo to enlarge';
      meta.appendChild(counterEl);
      meta.appendChild(hintEl);

      const thumbsWrap = document.createElement('div');
      thumbsWrap.className = 'carousel-thumbs';

      const thumbButtons = items.map((item, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'carousel-thumb';
        btn.setAttribute('aria-label', `Show photo ${idx + 1} of ${items.length}`);
        const tImg = document.createElement('img');
        tImg.src = item.src;
        tImg.alt = '';
        tImg.loading = 'lazy';
        tImg.decoding = 'async';
        btn.appendChild(tImg);
        btn.addEventListener('click', () => goTo(idx));
        thumbsWrap.appendChild(btn);
        return btn;
      });

      widget.appendChild(stage);
      widget.appendChild(meta);
      widget.appendChild(thumbsWrap);

      function goTo(index, shouldScrollThumb = true) {
        current = (index + items.length) % items.length;
        const item = items[current];
        mainImg.src = item.src;
        mainImg.alt = item.alt;
        mainImg.setAttribute('aria-label', item.alt ? `View full-size image: ${item.alt}` : 'View full-size image');
        counterEl.textContent = `${current + 1} / ${items.length}`;

        thumbButtons.forEach((btn, idx) => {
          btn.classList.toggle('active', idx === current);
          btn.setAttribute('aria-current', idx === current ? 'true' : 'false');
        });

        if (shouldScrollThumb) {
          const activeThumb = thumbButtons[current];
          const targetLeft = activeThumb.offsetLeft - thumbsWrap.clientWidth / 2 + activeThumb.clientWidth / 2;
          thumbsWrap.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
        }

        // Preload adjacent slides
        const nextItem = items[(current + 1) % items.length];
        const prevItem = items[(current - 1 + items.length) % items.length];
        [nextItem, prevItem].forEach((neighbor) => {
          const pre = new Image();
          pre.src = neighbor.src;
        });
      }

      prevBtn.addEventListener('click', () => goTo(current - 1));
      nextBtn.addEventListener('click', () => goTo(current + 1));

      mainImg.addEventListener('click', () => {
        openLightbox(items, current, (newIdx) => goTo(newIdx));
      });
      mainImg.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openLightbox(items, current, (newIdx) => goTo(newIdx));
        }
      });

      widget.addEventListener('keydown', (event) => {
        if (overlay.classList.contains('open')) return;
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          goTo(current - 1);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          goTo(current + 1);
        }
      });

      // Touch swipe support
      let touchStartX = null;
      let touchStartY = null;
      stage.addEventListener('touchstart', (event) => {
        if (event.touches.length !== 1) return;
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
      }, { passive: true });

      stage.addEventListener('touchend', (event) => {
        if (touchStartX === null || event.changedTouches.length !== 1) return;
        const dx = event.changedTouches[0].clientX - touchStartX;
        const dy = event.changedTouches[0].clientY - touchStartY;
        touchStartX = null;
        touchStartY = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          goTo(dx < 0 ? current + 1 : current - 1);
        }
      }, { passive: true });

      container.replaceWith(widget);
      goTo(0, false);
    });

    // Attach lightbox to remaining standalone images (outside carousels)
    const standaloneImages = Array.from(
      document.querySelectorAll('main img, .gallery img, .lead-image')
    ).filter((img) => !img.closest('.lightbox-overlay') && !img.closest('.carousel-widget'));

    standaloneImages.forEach((img) => {
      img.classList.add('lightbox-target');
      img.setAttribute('tabindex', '0');
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', img.alt ? `View full-size image: ${img.alt}` : 'View full-size image');

      const openSingle = () => {
        const twoUp = img.closest('.gallery.two-up');
        if (twoUp) {
          const siblings = Array.from(twoUp.querySelectorAll('img'));
          const items = siblings.map((s) => ({ src: s.currentSrc || s.src, alt: s.alt || '' }));
          openLightbox(items, siblings.indexOf(img));
        } else {
          openLightbox([{ src: img.currentSrc || img.src, alt: img.alt || '' }], 0);
        }
      };

      img.addEventListener('click', openSingle);
      img.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openSingle();
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGalleryAndLightbox);
  } else {
    initGalleryAndLightbox();
  }
})();
