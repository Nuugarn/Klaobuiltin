/**
 * gallery.js — shared gallery loader for room pages
 * Reads gallery-data.json and fills [data-gallery-root] shelves.
 *
 * Required markup on each room page:
 *   <div class="filters space-filters" data-gallery-filters>
 *     <button type="button" class="filter-btn active" data-filter="all">ทั้งหมด</button>
 *     <button type="button" class="filter-btn" data-filter="island" data-label="เคาน์เตอร์เกาะกลาง">เคาน์เตอร์เกาะกลาง</button>
 *     ...
 *   </div>
 *   <div class="gallery space-gallery" data-gallery-root data-room="kitchen"></div>
 *
 * Optional:
 *   data-skip-categories="hero"   (default: hero)
 *   data-gallery-json="gallery-data.json"
 */
(function () {
  const DEFAULT_JSON = 'gallery-data.json';
  const DEFAULT_SKIP = ['hero'];

  function labelFor(category, filterRoot) {
    if (!filterRoot) return category;
    const btn = filterRoot.querySelector('[data-filter="' + category + '"]');
    if (btn) {
      return btn.getAttribute('data-label') || btn.dataset.label ||
        (btn.dataset.label = (btn.textContent || '').replace(/\s*\(\d+\)\s*$/, '').trim()) ||
        category;
    }
    return category;
  }

  function cardHTML(item, category, label) {
    const alt = (label + ' — ' + (item.name || '')).replace(/"/g, '&quot;');
    return (
      '<button type="button" class="project" data-cat="' + category + '">' +
        '<img src="' + item.thumb + '" data-full="' + item.full + '" alt="' + alt + '" loading="lazy">' +
        '<span class="project-overlay" aria-hidden="true">' +
          '<span class="project-meta">' + label + '</span>' +
        '</span>' +
      '</button>'
    );
  }

  function bindPress(card) {
    const on = function () { card.classList.add('is-pressed'); };
    const off = function () { card.classList.remove('is-pressed'); };
    card.addEventListener('touchstart', on, { passive: true });
    card.addEventListener('touchend', off);
    card.addEventListener('touchcancel', off);
    card.addEventListener('mousedown', on);
    card.addEventListener('mouseup', off);
    card.addEventListener('mouseleave', off);
  }

  function setupFilters(filterRoot, galleryRoot) {
    if (!filterRoot) return;

    function projects() {
      return galleryRoot.querySelectorAll('.project');
    }

    const buttons = Array.from(filterRoot.querySelectorAll('.filter-btn'));
    const counts = { all: projects().length };
    projects().forEach(function (project) {
      const category = project.dataset.cat;
      counts[category] = (counts[category] || 0) + 1;
    });

    buttons.forEach(function (btn) {
      const filter = btn.dataset.filter;
      const count = counts[filter] || 0;
      btn.hidden = count === 0;
      btn.setAttribute('aria-pressed', String(filter === 'all'));
      if (!count) return;

      const label = btn.dataset.label || btn.textContent.trim();
      btn.textContent = label + ' (' + count + ')';
      btn.addEventListener('click', function () {
        buttons.forEach(function (button) {
          const selected = button === btn;
          button.classList.toggle('active', selected);
          button.setAttribute('aria-pressed', String(selected));
        });
        projects().forEach(function (project) {
          project.classList.toggle('hidden', filter !== 'all' && project.dataset.cat !== filter);
        });
      });
    });

    filterRoot.hidden = buttons.filter(function (btn) { return !btn.hidden; }).length < 3;

  }

  function setupLightbox(galleryRoot) {
    const lb = document.getElementById('lightbox');
    if (!lb || !galleryRoot) return;

    const imgEl = document.getElementById('lightboxImg');
    const countEl = document.getElementById('lightboxCount');
    const nameEl = document.getElementById('lightboxName');
    let items = [];
    let index = 0;
    let opener;
    let previousOverflow;

    function visible() {
      return Array.prototype.slice.call(
        galleryRoot.querySelectorAll('.project')
      ).filter(function (p) {
        return !p.classList.contains('hidden');
      });
    }

    function render() {
      const p = items[index];
      if (!p) return;
      const img = p.querySelector('img');
      imgEl.src = img.getAttribute('data-full') || img.src;
      imgEl.alt = img.alt;
      countEl.textContent = (index + 1) + ' / ' + items.length;
      const meta = p.querySelector('.project-meta');
      nameEl.textContent = meta ? meta.textContent.trim() : '';
    }

    galleryRoot.addEventListener('click', function (e) {
      const p = e.target.closest('.project');
      if (!p || !galleryRoot.contains(p)) return;
      items = visible();
      index = items.indexOf(p);
      if (index < 0) return;
      opener = p;
      render();
      prevBtn.disabled = nextBtn.disabled = items.length < 2;
      previousOverflow = document.body.style.overflow;
      lb.showModal();
      document.body.style.overflow = 'hidden';
    });

    const closeBtn = document.getElementById('lightboxClose');
    const prevBtn = document.getElementById('lightboxPrev');
    const nextBtn = document.getElementById('lightboxNext');
    function move(direction) {
      index = (index + direction + items.length) % items.length;
      render();
    }

    closeBtn.addEventListener('click', function () { lb.close(); });
    prevBtn.addEventListener('click', function () { move(-1); });
    nextBtn.addEventListener('click', function () { move(1); });
    lb.addEventListener('click', function (event) {
      if (event.target === lb) lb.close();
    });
    lb.addEventListener('keydown', function (event) {
      if (items.length < 2 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    });
    lb.addEventListener('close', function () {
      if (lb.open) return;
      document.body.style.overflow = previousOverflow;
      opener.focus({ preventScroll: true });
    });
  }


  function fillHero(room, roomData) {
    const heroEls = document.querySelectorAll(
      '[data-gallery-hero][data-room="' + room + '"], [data-gallery-hero]:not([data-room])'
    );
    if (!heroEls.length) return;

    const items = (roomData && roomData.hero) || [];
    const item = items[0];
    heroEls.forEach(function (el) {
      // Prefer matching data-room; skip orphan :not([data-room]) if another room is active on page
      if (el.hasAttribute('data-room') && el.getAttribute('data-room') !== room) return;
      if (!item) {
        el.hidden = true;
        el.innerHTML = '';
        return;
      }
      el.hidden = false;
      const alt = el.getAttribute('data-hero-alt') || (room + ' hero');
      // Use full image for hero banner (sharper); fall back to thumb
      const src = item.full || item.thumb;
      el.innerHTML =
        '<img class="space-view-hero" src="' + src + '" alt="' + alt.replace(/"/g, '&quot;') + '" width="1080" height="720" loading="eager">';
    });
  }

  function fillGallery(galleryRoot, roomData, filterRoot, skip) {
    const parts = [];
    const categories = Object.keys(roomData || {}).sort();
    categories.forEach(function (cat) {
      if (skip.indexOf(cat) !== -1) return;
      const items = roomData[cat] || [];
      if (!items.length) return;
      const label = labelFor(cat, filterRoot);
      items.forEach(function (item) {
        parts.push(cardHTML(item, cat, label));
      });
    });

    if (!parts.length) {
      galleryRoot.innerHTML =
        '<p class="gallery-notice">ยังไม่มีภาพเพิ่มเติมสำหรับห้องนี้ <a href="portfolio.html">ดูผลงานหมวดอื่น</a></p>';
      return;
    }

    galleryRoot.innerHTML = parts.join('\n');
    galleryRoot.querySelectorAll('.project').forEach(bindPress);
  }

  function initOne(galleryRoot) {
    const room = galleryRoot.getAttribute('data-room');
    if (!room) {
      console.warn('[gallery] missing data-room on', galleryRoot);
      return;
    }
    const jsonUrl = galleryRoot.getAttribute('data-gallery-json') || DEFAULT_JSON;
    const skipAttr = galleryRoot.getAttribute('data-skip-categories');
    const skip = skipAttr
      ? skipAttr.split(',').map(function (s) { return s.trim(); }).filter(Boolean)
      : DEFAULT_SKIP.slice();

    const filterRoot =
      document.querySelector('[data-gallery-filters][data-room="' + room + '"]') ||
      document.querySelector('[data-gallery-filters]');

    galleryRoot.innerHTML =
      '<p class="gallery-notice" role="status">กำลังโหลดรูป…</p>';

    fetch(jsonUrl, { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        const roomData = data[room] || {};
        fillHero(room, roomData);
        fillGallery(galleryRoot, roomData, filterRoot, skip);
        setupFilters(filterRoot, galleryRoot);
        setupLightbox(galleryRoot);
      })
      .catch(function (err) {
        console.error('[gallery]', err);
        galleryRoot.innerHTML =
          '<p class="gallery-notice" role="status">โหลดรูปไม่สำเร็จ ลองรีเฟรชหน้านี้อีกครั้ง</p>';
      });
  }

  function boot() {
    document.querySelectorAll('[data-gallery-root]').forEach(initOne);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
