const menuEl = document.getElementById('menu');
const burgerBtn = document.querySelector('.burger');
const modalEl = document.getElementById('project-modal');
const csScrollEl = document.getElementById('cs-scroll');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function toggleMenu(open) {
  menuEl.classList.toggle('open', open);
  menuEl.setAttribute('aria-hidden', String(!open));
  burgerBtn.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
}

burgerBtn.onclick = () => toggleMenu(true);
document.querySelector('.close').onclick = () => toggleMenu(false);
menuEl.querySelectorAll('nav a').forEach(a => (a.onclick = () => toggleMenu(false)));

const io = new IntersectionObserver(
  entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// Play the silent 10s graphic design reel smoothly while in viewport (respects reduced-motion)
const reelVideo = document.getElementById('design-reel');
if (reelVideo) {
  if (reducedMotion) {
    reelVideo.pause();
  } else {
    const vio = new IntersectionObserver(
      entries => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            reelVideo.play().catch(() => {});
          } else {
            reelVideo.pause();
          }
        });
      },
      { threshold: 0.15 }
    );
    vio.observe(reelVideo);
  }
}

// === PROJECTS CMS RENDERER, LATCH-ON AUTO-SLIDE & SOFT CASE STUDY TRANSITIONS ===
let allFeatured = [];
let activeModalIndex = 0;
let isCaseStudyTransitioning = false;
const activeTimers = [];

function esc(str) {
  return String(str).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function getSlides(p) {
  return Array.isArray(p.images) && p.images.length ? p.images : [p.image];
}

function populateCaseStudy(index) {
  activeModalIndex = (index + allFeatured.length) % allFeatured.length;
  const p = allFeatured[activeModalIndex];
  const slides = getSlides(p);

  document.getElementById('pm-count').textContent = `PROJECT ${p.id} / ${String(allFeatured.length).padStart(2, '0')}`;
  document.getElementById('pm-behance').href = p.url;

  const coverImg = document.getElementById('pm-cover');
  coverImg.src = slides[0];
  coverImg.alt = p.title;
  document.getElementById('pm-title').textContent = p.title;
  document.getElementById('pm-cat').textContent = p.category;

  document.getElementById('pm-client-heading').textContent = p.client;
  document.getElementById('pm-summary').textContent = p.summary;
  document.getElementById('pm-client').textContent = p.client;
  document.getElementById('pm-cat-inline').textContent = p.category;
  document.getElementById('pm-year').textContent = p.year;
  document.getElementById('pm-deliverables').textContent = p.deliverables;
  document.getElementById('pm-num').textContent = p.id;

  const stackEl = document.getElementById('pm-gallery-stack');
  stackEl.innerHTML = slides
    .map((src, i) => `
      <figure class="cs-photo">
        <img src="${esc(src)}" alt="${esc(p.title)} — presentation ${i + 1}" loading="${i === 0 ? 'eager' : 'lazy'}">
      </figure>
    `)
    .join('');

  if (csScrollEl) csScrollEl.scrollTop = 0;
}

function openProjectModal(index) {
  if (!allFeatured.length) return;
  populateCaseStudy(index);
  modalEl.classList.add('open');
  modalEl.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

// Soft directional fade-slide transition when switching Next / Previous Project
function transitionCaseStudy(nextIndex, direction) {
  if (!allFeatured.length || isCaseStudyTransitioning) return;
  if (reducedMotion || !csScrollEl) {
    populateCaseStudy(nextIndex);
    return;
  }
  isCaseStudyTransitioning = true;
  const outClass = direction === 'prev' ? 'cs-out-prev' : 'cs-out-next';
  const enterClass = direction === 'prev' ? 'cs-enter-prev' : 'cs-enter-next';

  csScrollEl.classList.add(outClass);

  setTimeout(() => {
    populateCaseStudy(nextIndex);
    csScrollEl.classList.remove(outClass);
    csScrollEl.classList.add(enterClass);
    // Force reflow so enter transform applies before transitioning cleanly to rest
    void csScrollEl.offsetWidth;
    requestAnimationFrame(() => {
      csScrollEl.classList.remove(enterClass);
      setTimeout(() => {
        isCaseStudyTransitioning = false;
      }, 420);
    });
  }, 260);
}

function closeProjectModal() {
  modalEl.classList.remove('open');
  modalEl.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

document.getElementById('pm-close').onclick = closeProjectModal;
document.getElementById('pm-back-bottom').onclick = closeProjectModal;
document.getElementById('pm-prev').onclick = () => transitionCaseStudy(activeModalIndex - 1, 'prev');
document.getElementById('pm-next').onclick = () => transitionCaseStudy(activeModalIndex + 1, 'next');

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (modalEl.classList.contains('open')) closeProjectModal();
    if (menuEl.classList.contains('open')) toggleMenu(false);
  }
});

// 01 & 02: Latch-on Auto-Slide after first hover (keeps sliding after leaving)
// + Pause immediately on manual swipe and auto-resume after 4 seconds
let pointerX = -1;
let pointerY = -1;
const sliderControllers = new WeakMap();

window.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') {
    pointerX = e.clientX;
    pointerY = e.clientY;
  }
}, { passive: true });

window.addEventListener('scroll', () => {
  if (pointerX < 0 || pointerY < 0 || modalEl.classList.contains('open') || menuEl.classList.contains('open')) return;
  const el = document.elementFromPoint(pointerX, pointerY);
  const projCard = el ? el.closest('.proj') : null;
  const slider = projCard ? projCard.querySelector('.pslider') : null;
  if (slider) {
    const ctrl = sliderControllers.get(slider);
    if (ctrl) ctrl.triggerFirstHover();
  }
}, { passive: true });

function initAutoSwipeSlider(cardEl, sliderEl, projectIndex, slideCount) {
  const track = sliderEl.querySelector('.strack');
  let cur = 0;
  let started = false; // Latches true after first hover — keeps running continuously
  let dragging = false;
  let moved = false;
  let startX = 0;
  let startY = 0;
  let dx = 0;
  let loopTimer = null;
  let resumeTimer = null;

  function go(nextIdx) {
    cur = (nextIdx + slideCount) % slideCount;
    track.style.transform = `translate3d(-${cur * 100}%,0,0)`;
  }

  function clearTimers() {
    if (loopTimer) { clearInterval(loopTimer); loopTimer = null; }
    if (resumeTimer) { clearTimeout(resumeTimer); resumeTimer = null; }
  }

  function startLoop() {
    if (reducedMotion || slideCount <= 1 || dragging || loopTimer) return;
    loopTimer = setInterval(() => {
      if (dragging || modalEl.classList.contains('open') || menuEl.classList.contains('open')) return;
      go(cur + 1);
    }, 2200);
    activeTimers.push(loopTimer);
  }

  function triggerFirstHover() {
    if (started || reducedMotion || slideCount <= 1) return;
    started = true;
    // Quick gentle first advance after 350ms, then continuous auto-slide
    resumeTimer = setTimeout(() => {
      resumeTimer = null;
      if (!dragging && !modalEl.classList.contains('open') && !menuEl.classList.contains('open')) {
        go(cur + 1);
      }
      startLoop();
    }, 350);
  }

  sliderControllers.set(sliderEl, { triggerFirstHover });
  cardEl.addEventListener('mouseenter', triggerFirstHover);

  sliderEl.addEventListener('pointerdown', e => {
    clearTimers();
    started = true;
    dragging = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    dx = 0;
    sliderEl.classList.add('dragging');
    sliderEl.setPointerCapture(e.pointerId);
  });

  sliderEl.addEventListener('pointermove', e => {
    if (!dragging) return;
    const rawX = e.clientX - startX;
    const rawY = e.clientY - startY;
    if (!moved && Math.abs(rawY) > Math.abs(rawX) && Math.abs(rawY) > 10) {
      dragging = false;
      sliderEl.classList.remove('dragging');
      go(cur);
      resumeTimer = setTimeout(() => { resumeTimer = null; startLoop(); }, 4000);
      return;
    }
    dx = rawX;
    if (Math.abs(dx) > 6) moved = true;
    const pct = (dx / sliderEl.clientWidth) * 100;
    track.style.transform = `translate3d(${-(cur * 100) + pct}%,0,0)`;
  });

  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    sliderEl.classList.remove('dragging');
    try { sliderEl.releasePointerCapture(e.pointerId); } catch (_) {}
    const threshold = Math.min(70, sliderEl.clientWidth * 0.12);
    if (dx < -threshold) {
      go(cur + 1);
    } else if (dx > threshold) {
      go(cur - 1);
    } else {
      go(cur);
    }
    // Wait 4 seconds after manual swipe, then smoothly resume auto-sliding
    clearTimers();
    resumeTimer = setTimeout(() => {
      resumeTimer = null;
      if (!dragging && !modalEl.classList.contains('open') && !menuEl.classList.contains('open')) {
        go(cur + 1);
      }
      startLoop();
    }, 4000);
  }

  sliderEl.addEventListener('pointerup', endDrag);
  sliderEl.addEventListener('pointercancel', endDrag);
}

function renderFeatured(list) {
  while (activeTimers.length) clearInterval(activeTimers.pop());
  const container = document.getElementById('featured-projects');
  container.innerHTML = list.map((p, idx) => {
    const slides = getSlides(p);
    return `
      <article class="proj reveal in" data-project-index="${idx}">
        <div class="pslider" role="region" aria-roledescription="carousel" aria-label="${esc(p.title)} gallery — hover to start auto-sliding or drag to swipe">
          <div class="strack">
            ${slides.map((src, si) => `<div class="sslide"><img src="${esc(src)}" alt="${esc(p.title)} — view ${si + 1}" loading="${idx < 2 && si === 0 ? 'eager' : 'lazy'}" draggable="false"></div>`).join('')}
          </div>
        </div>
        <div class="prow">
          <span class="pn">${esc(p.id)}</span>
          <h3>${esc(p.title)}</h3>
          <button class="vbtn" type="button" data-open-project="${idx}">VIEW PROJECT <i>&rarr;</i></button>
        </div>
      </article>
    `;
  }).join('');

  container.querySelectorAll('.proj').forEach((card, idx) => {
    const slider = card.querySelector('.pslider');
    const slides = getSlides(list[idx]);
    if (slider) initAutoSwipeSlider(card, slider, idx, slides.length);
  });

  container.querySelectorAll('[data-open-project]').forEach(btn => {
    btn.onclick = () => openProjectModal(Number(btn.dataset.openProject));
  });
}

function renderCMS(data) {
  if (data.site) {
    const s = data.site;
    const setTxt = (id, val) => { const el = document.getElementById(id); if (el && val) el.textContent = val; };
    setTxt('cms-intro', s.introHeadline);
    setTxt('cms-contact-heading', s.contactHeading);
    setTxt('cms-footer', s.footer);
  }

  allFeatured = (data.featured || []).filter(p => p.status !== 'draft');

  const mq = document.getElementById('menu-marquee');
  if (mq && allFeatured.length) {
    const links = allFeatured
      .map(p => `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.title)}</a> <b>&bull;</b> `)
      .join('');
    mq.innerHTML = links + links;
  }

  renderFeatured(allFeatured);
}

// Render immediately from local mirror (works over file:// without CORS), then refresh from projects.json over HTTP(S)
if (window.HS_PROJECTS_CMS) {
  renderCMS(window.HS_PROJECTS_CMS);
}
if (location.protocol !== 'file:') {
  fetch('projects.json')
    .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
    .then(renderCMS)
    .catch(err => console.warn('Using bundled CMS data:', err));
}

// === 01: CURSOR-SNAPPING METALLIC SHINE ON HERO "HS DESIGNS" ===
document.querySelectorAll('.shine-text').forEach(el => {
  const grad = el.querySelector('#hero-shine-grad');
  const updateShine = e => {
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
    if (grad && r.width > 0 && r.height > 0) {
      grad.setAttribute('cx', ((x / r.width) * 559).toFixed(1));
      grad.setAttribute('cy', ((y / r.height) * 368).toFixed(1));
    }
  };
  el.addEventListener('pointerenter', e => {
    updateShine(e);
    el.classList.add('shining');
  });
  el.addEventListener('pointermove', updateShine);
  el.addEventListener('pointerleave', () => {
    el.classList.remove('shining');
  });
});

// === 02A: FAST GLIDING DESKTOP SCROLL MOMENTUM ===
(() => {
  if (reducedMotion) return;
  let targetY = window.scrollY;
  let smoothY = window.scrollY;
  let wheelRaf = null;
  let lastWheelTs = performance.now();
  let lastInputTs = 0;
  let streak = 0;

  function maxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function stepWheel(now) {
    wheelRaf = null;
    const dt = Math.min(0.05, Math.max(0.004, (now - lastWheelTs) / 1000));
    lastWheelTs = now;

    // Fluid, fast-gliding exponential follow
    const alpha = 1 - Math.exp(-11.5 * dt);
    smoothY += (targetY - smoothY) * alpha;

    if (Math.abs(targetY - smoothY) < 0.8) {
      smoothY = targetY;
      window.scrollTo({ top: smoothY, behavior: 'instant' });
      return;
    }
    window.scrollTo({ top: smoothY, behavior: 'instant' });
    wheelRaf = requestAnimationFrame(stepWheel);
  }

  window.addEventListener(
    'wheel',
    e => {
      if (e.ctrlKey || modalEl.classList.contains('open') || menuEl.classList.contains('open')) return;
      if (window.innerWidth <= 900) return;
      e.preventDefault();
      const now = performance.now();
      if (!wheelRaf) {
        smoothY = window.scrollY;
        targetY = window.scrollY;
        lastWheelTs = now;
      }
      // Build momentum on consecutive rapid wheel flicks so scrolling runs effortlessly through the page
      streak = now - lastInputTs < 180 ? Math.min(streak + 1, 6) : 0;
      lastInputTs = now;
      const multiplier = 3.2 + streak * 0.25; // 3.2x base -> up to 4.7x on rapid flicks

      const delta = e.deltaMode === 1 ? e.deltaY * 36 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
      targetY = Math.max(0, Math.min(maxScroll(), targetY + delta * multiplier));
      if (!wheelRaf) wheelRaf = requestAnimationFrame(stepWheel);
    },
    { passive: false }
  );

  // Sync if user clicks anchor links, scrollbar, or uses keyboard navigation
  window.addEventListener('scroll', () => {
    if (!wheelRaf) {
      smoothY = window.scrollY;
      targetY = window.scrollY;
    }
  }, { passive: true });
})();

// === 02B: FASTER, SNAPPY BIG.dk VELOCITY SCROLL ZOOM-OUT ===
(() => {
  const stageEl = document.getElementById('projects-stage');
  const scalerEl = document.getElementById('featured-projects');
  if (!stageEl || !scalerEl || reducedMotion) return;

  const REST_SCALE = 1.0;
  const MIN_SCALE = 0.90;
  let currentScale = REST_SCALE;
  let scaleVel = 0;
  let currentOrigin = 0;
  let originInitialized = false;
  let smoothedSpeed = 0;
  let lastY = window.scrollY;
  let lastTs = performance.now();
  let rafId = null;

  function getTargetOriginPct() {
    const rect = stageEl.getBoundingClientRect();
    if (rect.height <= 0) return 0;
    const mid = window.innerHeight * 0.5 - rect.top;
    return (Math.max(0, Math.min(rect.height, mid)) / rect.height) * 100;
  }

  function tick(now) {
    rafId = null;
    if (window.innerWidth <= 900 || modalEl.classList.contains('open') || menuEl.classList.contains('open')) {
      currentScale = REST_SCALE;
      scaleVel = 0;
      smoothedSpeed = 0;
      originInitialized = false;
      scalerEl.style.transform = '';
      return;
    }

    const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
    lastTs = now;

    const y = window.scrollY;
    const frameSpeed = Math.min(4800, Math.abs(y - lastY) / dt);
    lastY = y;

    // Fast responsive rise & snappy decay
    const speedAlpha = frameSpeed > smoothedSpeed
      ? 1 - Math.exp(-18 * dt)
      : 1 - Math.exp(-9 * dt);
    smoothedSpeed += (frameSpeed - smoothedSpeed) * speedAlpha;
    if (smoothedSpeed < 5) smoothedSpeed = 0;

    const rect = stageEl.getBoundingClientRect();
    const inView = rect.bottom > 0 && rect.top < window.innerHeight;

    const norm = inView ? Math.min(1, smoothedSpeed / 2600) : 0;
    const curved = 1 - Math.pow(1 - norm, 1.7);
    const targetScale = REST_SCALE - (REST_SCALE - MIN_SCALE) * curved;

    // Snappy critically-damped spring (~0.6s settle, zero overshoot)
    const omega = targetScale < currentScale ? 14 : 8.5;
    const force = (targetScale - currentScale) * omega * omega;
    const damping = -2 * omega * scaleVel;
    scaleVel += (force + damping) * dt;
    currentScale += scaleVel * dt;

    const targetOrigin = getTargetOriginPct();
    if (!originInitialized) {
      currentOrigin = targetOrigin;
      originInitialized = true;
    } else {
      const originAlpha = 1 - Math.exp(-18 * dt);
      currentOrigin += (targetOrigin - currentOrigin) * originAlpha;
    }

    const settled =
      smoothedSpeed === 0 &&
      Math.abs(REST_SCALE - currentScale) < 0.0005 &&
      Math.abs(scaleVel) < 0.0008;

    if (settled) {
      currentScale = REST_SCALE;
      scaleVel = 0;
      originInitialized = false;
      scalerEl.style.transform = '';
      return;
    }

    scalerEl.style.transformOrigin = `50% ${currentOrigin.toFixed(3)}% 0px`;
    scalerEl.style.transform = `translate3d(0,0,0) scale(${currentScale.toFixed(5)})`;

    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener(
    'scroll',
    () => {
      if (window.innerWidth <= 900) return;
      if (!rafId) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    },
    { passive: true }
  );

  window.addEventListener('resize', () => {
    if (window.innerWidth <= 900) {
      currentScale = REST_SCALE;
      scaleVel = 0;
      smoothedSpeed = 0;
      originInitialized = false;
      scalerEl.style.transform = '';
    }
  });
})();
