/* ── TOPBAR: Accesos dropdown ─────────────────────────────── */
(function () {
  const accesosWrap = document.getElementById('topbar-accesos');
  const accesosBtn  = accesosWrap?.querySelector('.topbar__accesos-btn');
  const accesosMenu = document.getElementById('accesos-menu');

  accesosBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = !accesosMenu.hidden;
    accesosMenu.hidden = isOpen;
    accesosBtn.setAttribute('aria-expanded', String(!isOpen));
  });

  document.addEventListener('click', (e) => {
    if (!accesosWrap?.contains(e.target)) {
      if (accesosMenu) accesosMenu.hidden = true;
      accesosBtn?.setAttribute('aria-expanded', 'false');
    }
  });
})();

/* ── MOBILE NAV ────────────────────────────────────────────── */
(function () {
  const navToggle  = document.getElementById('nav-toggle');
  const mobileNav  = document.getElementById('mobile-nav');
  const closeBtn   = document.getElementById('mobile-nav-close');
  const backdrop   = document.getElementById('mobile-nav-backdrop');

  function openNav() {
    mobileNav.hidden = false;
    document.body.style.overflow = 'hidden';
    navToggle?.setAttribute('aria-expanded', 'true');
    closeBtn?.focus();
  }

  function closeNav() {
    mobileNav.hidden = true;
    document.body.style.overflow = '';
    navToggle?.setAttribute('aria-expanded', 'false');
  }

  navToggle?.addEventListener('click', openNav);
  closeBtn?.addEventListener('click', closeNav);
  backdrop?.addEventListener('click', closeNav);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !mobileNav?.hidden) closeNav();
  });
})();

/* ── PRODUCT SEARCH AUTOCOMPLETE ──────────────────────────── */
(function () {
  const API = 'https://andes-safety.com/wp-json/wp/v2/search';

  function buildSearchUI(inputEl, dropdownEl, searchBtnEl) {
    if (!inputEl || !dropdownEl) return;

    let timer;

    function openDropdown(html) {
      dropdownEl.innerHTML = html;
      dropdownEl.hidden = false;
      inputEl.setAttribute('aria-expanded', 'true');
    }

    function closeDropdown() {
      dropdownEl.hidden = true;
      dropdownEl.innerHTML = '';
      inputEl.setAttribute('aria-expanded', 'false');
    }

    function fetchResults(query) {
      if (query.length < 2) { closeDropdown(); return; }

      openDropdown('<li class="search-loading">Buscando…</li>');

      const url = `${API}?search=${encodeURIComponent(query)}&type=post&subtype=product&per_page=6`;

      fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error('Network error');
          return res.json();
        })
        .then((data) => {
          if (!Array.isArray(data) || data.length === 0) {
            openDropdown('<li class="search-empty">Sin resultados para "' + query + '"</li>');
            return;
          }
          const items = data
            .map((item) => `<li role="option"><a href="${item.url}">${item.title}</a></li>`)
            .join('');
          openDropdown(items);
        })
        .catch(() => {
          closeDropdown();
        });
    }

    inputEl.addEventListener('input', (e) => {
      clearTimeout(timer);
      const q = e.target.value.trim();
      if (q.length < 2) { closeDropdown(); return; }
      timer = setTimeout(() => fetchResults(q), 300);
    });

    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeDropdown(); inputEl.blur(); }
      if (e.key === 'Enter') {
        const q = inputEl.value.trim();
        if (q) {
          window.location.href = `https://andes-safety.com/?s=${encodeURIComponent(q)}&post_type=product`;
        }
      }
      if (e.key === 'ArrowDown') {
        const first = dropdownEl.querySelector('a');
        if (first) { e.preventDefault(); first.focus(); }
      }
    });

    dropdownEl.addEventListener('keydown', (e) => {
      const links = [...dropdownEl.querySelectorAll('a')];
      const idx = links.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' && idx < links.length - 1) { e.preventDefault(); links[idx + 1].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); idx > 0 ? links[idx - 1].focus() : inputEl.focus(); }
      if (e.key === 'Escape') { closeDropdown(); inputEl.focus(); }
    });

    searchBtnEl?.addEventListener('click', () => {
      const q = inputEl.value.trim();
      if (q) window.location.href = `https://andes-safety.com/?s=${encodeURIComponent(q)}&post_type=product`;
    });

    document.addEventListener('click', (e) => {
      if (!inputEl.closest('.search-wrap, .mobile-nav__search')?.contains(e.target) &&
          !dropdownEl.contains(e.target)) {
        closeDropdown();
      }
    });
  }

  /* Desktop search */
  buildSearchUI(
    document.getElementById('search-input'),
    document.getElementById('search-dropdown'),
    document.getElementById('search-btn')
  );

  /* Mobile search */
  buildSearchUI(
    document.getElementById('mobile-search-input'),
    document.getElementById('mobile-search-dropdown'),
    document.getElementById('mobile-search-btn')
  );

  /* Mobile search btn → full search page */
  document.getElementById('mobile-search-btn')?.addEventListener('click', () => {
    const q = document.getElementById('mobile-search-input')?.value.trim();
    if (q) window.location.href = `https://andes-safety.com/?s=${encodeURIComponent(q)}&post_type=product`;
  });
})();

/* ── STATS COUNTER ─────────────────────────────────────────── */
(function () {
  const counters = document.querySelectorAll('[data-count]');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const target = Number(el.dataset.count || 0);
      const duration = 1200;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        el.textContent = Math.floor(progress * target).toLocaleString('es-PE') + '+';
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      observer.unobserve(el);
    });
  }, { threshold: 0.4 });

  counters.forEach((c) => observer.observe(c));
})();

/* ── CATEGORY FILTER ───────────────────────────────────────── */
(function () {
  const searchInput = document.getElementById('cat-search-input');
  const clearBtn    = document.getElementById('cat-search-clear');
  const cards       = document.querySelectorAll('.cat-card');
  const emptyMsg    = document.getElementById('cat-empty');
  const emptyTerm   = document.getElementById('cat-empty-term');

  function filter(term) {
    let visible = 0;
    cards.forEach((card) => {
      const text = (card.dataset.title + ' ' + card.textContent).toLowerCase();
      const match = !term || text.includes(term);
      card.classList.toggle('is-hidden', !match);
      if (match) visible++;
    });
    if (emptyMsg) {
      emptyMsg.hidden = visible > 0;
      if (emptyTerm) emptyTerm.textContent = searchInput?.value.trim() || '';
    }
    if (clearBtn) clearBtn.hidden = !term;
  }

  searchInput?.addEventListener('input', (e) => {
    filter(e.target.value.trim().toLowerCase());
  });

  clearBtn?.addEventListener('click', () => {
    if (searchInput) { searchInput.value = ''; searchInput.focus(); }
    filter('');
  });
})();
