import {
  BRAND,
  STORY_CHAPTERS,
  OFFERINGS,
  UPHOLSTERY_PRESETS,
  FLOOR_PRESETS,
  LIGHTING_MOODS,
} from './data.js';
import { AlboeSceneController } from './scene.js';

const STORAGE_KEY = 'alboe_shortlist_v1';

const LOOKBOOK_DATA = {
  living: {
    src: 'images/alboe-living-sanctuary.jpg',
    alt: 'Sunlit living room featuring oatmeal modular sofa, terracotta and crimson cushions, sheer linen curtains, grasscloth wallpaper, and herringbone wood flooring',
    title: 'Living Sanctuary Study',
    tags: 'Sofa · Upholstery · Cushions · Curtains · Wallpaper · Flooring',
  },
  bedroom: {
    src: 'images/alboe-bedroom-retreat.jpg',
    alt: 'Serene bedroom featuring slatted walnut blinds, quilted mattress with crisp ivory cotton-linen bedding, waffle throw, wood flooring, and folded bath towels',
    title: 'Sleep & Bath Suite Study',
    tags: 'Mattress · Bed & Bath · Blinds · Flooring',
  },
  atelier: {
    src: 'images/alboe-material-atelier.jpg',
    alt: 'Overhead flatlay on limestone showing espresso and crimson upholstery fabrics, sheer curtain drape, timber blind sample, botanical wallpaper roll, quilted mattress ticking, and oak flooring plank',
    title: 'Material Palette Study',
    tags: 'Upholstery · Curtains · Blinds · Wallpapers · Mattress · Flooring',
  },
};

const CATEGORY_GROUPS = {
  living: ['sofa', 'upholstery', 'cushions'],
  surfaces: ['curtains', 'blinds', 'flooring', 'wallpapers'],
  sleep: ['mattress', 'bed-and-bath'],
};

const state = {
  activeChapterIdx: 0,
  activeFilter: 'all',
  activeUpholstery: UPHOLSTERY_PRESETS[0].id,
  activeFloor: FLOOR_PRESETS[0].id,
  activeMood: 'daylight',
  manualBeforeAfter: false,
  shortlist: loadShortlist(),
};

function loadShortlist() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return ['curtains', 'sofa'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : ['curtains', 'sofa'];
  } catch {
    return ['curtains', 'sofa'];
  }
}

function saveShortlist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.shortlist));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 2400);
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast(successMsg);
  }
}

// Initialize 3D Scene with graceful fallback
let sceneController = null;
const canvas = document.getElementById('alboe-canvas');
const fallback = document.getElementById('webgl-fallback');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (canvas) {
  try {
    sceneController = new AlboeSceneController(canvas, {
      reducedMotion: prefersReducedMotion,
    });
  } catch (err) {
    console.warn('WebGL unavailable, switching to static lookbook fallback:', err);
    canvas.hidden = true;
    if (fallback) fallback.hidden = false;
  }
}

// Navigation & Mobile Menu
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const mainNav = document.getElementById('main-nav');
if (mobileMenuBtn && mainNav) {
  mobileMenuBtn.addEventListener('click', () => {
    const open = mainNav.classList.toggle('is-open');
    mobileMenuBtn.setAttribute('aria-expanded', String(open));
  });
  mainNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('is-open');
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
    });
  });
}

document.getElementById('header-shortlist-btn')?.addEventListener('click', () => {
  document.getElementById('visit')?.scrollIntoView({ behavior: 'smooth' });
});

// Story Chapter Rail & Navigation
const storyTrack = document.getElementById('story');
const railDotsContainer = document.getElementById('rail-dots');
const railFill = document.getElementById('rail-fill');
const storyCard = document.getElementById('story-card');
const storyIndexEl = document.getElementById('story-index');
const storyEyebrowEl = document.getElementById('story-eyebrow');
const storyTitleEl = document.getElementById('story-title');
const storyBodyEl = document.getElementById('story-body');
const storyLayersEl = document.getElementById('story-layers');
const storyPrevBtn = document.getElementById('story-prev-btn');
const storyNextBtn = document.getElementById('story-next-btn');
const beforeAfterSlider = document.getElementById('before-after-slider');
const beforeAfterPct = document.getElementById('before-after-pct');

function renderRailDots() {
  if (!railDotsContainer) return;
  railDotsContainer.innerHTML = '';
  STORY_CHAPTERS.forEach((ch, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rail-dot-btn' + (idx === 0 ? ' is-active' : '');
    btn.textContent = ch.index;
    btn.setAttribute('aria-label', `Jump to Chapter ${ch.index}: ${ch.title}`);
    btn.addEventListener('click', () => scrollToChapter(idx));
    railDotsContainer.appendChild(btn);
  });
}

function scrollToProgress(progress) {
  if (!storyTrack) return;
  const maxScroll = Math.max(1, storyTrack.offsetHeight - window.innerHeight);
  const top = storyTrack.offsetTop + maxScroll * progress;
  window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
}

function scrollToChapter(idx) {
  const clamped = Math.max(0, Math.min(STORY_CHAPTERS.length - 1, idx));
  const ch = STORY_CHAPTERS[clamped];
  const mid = (ch.progressRange[0] + ch.progressRange[1]) * 0.5;
  state.manualBeforeAfter = false;
  sceneController?.setManualReveal(null);
  scrollToProgress(mid);
}

function updateStoryUI(idx) {
  if (idx === state.activeChapterIdx && storyLayersEl?.children.length) return;
  state.activeChapterIdx = idx;
  const ch = STORY_CHAPTERS[idx];

  if (storyIndexEl) storyIndexEl.textContent = ch.index;
  if (storyEyebrowEl) storyEyebrowEl.textContent = ch.eyebrow;
  if (storyTitleEl) storyTitleEl.textContent = ch.title;
  if (storyBodyEl) storyBodyEl.textContent = ch.body;

  if (storyLayersEl) {
    storyLayersEl.innerHTML = '';
    ch.layers.forEach((label) => {
      const chip = document.createElement('span');
      chip.className = 'layer-chip';
      chip.textContent = label;
      storyLayersEl.appendChild(chip);
    });
  }

  if (storyNextBtn) {
    if (idx === STORY_CHAPTERS.length - 1) {
      storyNextBtn.innerHTML = 'Explore 9 Offerings <span aria-hidden="true">↓</span>';
    } else {
      storyNextBtn.innerHTML = 'Next Layer <span aria-hidden="true">→</span>';
    }
  }

  if (storyPrevBtn) {
    storyPrevBtn.disabled = idx === 0;
    storyPrevBtn.style.opacity = idx === 0 ? '0.45' : '1';
  }

  railDotsContainer?.querySelectorAll('.rail-dot-btn').forEach((btn, i) => {
    btn.classList.toggle('is-active', i === idx);
  });
}

storyPrevBtn?.addEventListener('click', () => {
  scrollToChapter(state.activeChapterIdx - 1);
});

storyNextBtn?.addEventListener('click', () => {
  if (state.activeChapterIdx >= STORY_CHAPTERS.length - 1) {
    document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' });
  } else {
    scrollToChapter(state.activeChapterIdx + 1);
  }
});

let lastScrollY = window.scrollY;
function handleScroll() {
  if (!storyTrack) return;
  const trackTop = storyTrack.offsetTop;
  const maxScroll = Math.max(1, storyTrack.offsetHeight - window.innerHeight);
  const raw = (window.scrollY - trackTop) / maxScroll;
  const p = Math.max(0, Math.min(1, raw));

  // If user scrolls significantly away from the bottom reveal stage, re-enable scroll-driven layers
  if (state.manualBeforeAfter && p < 0.86 && Math.abs(window.scrollY - lastScrollY) > 6) {
    state.manualBeforeAfter = false;
    sceneController?.setManualReveal(null);
  }
  lastScrollY = window.scrollY;

  sceneController?.setScrollProgress(p);
  if (railFill) railFill.style.height = `${(p * 100).toFixed(1)}%`;

  if (!state.manualBeforeAfter && beforeAfterSlider && beforeAfterPct) {
    const pct = Math.round(Math.min(100, (p / 0.92) * 100));
    beforeAfterSlider.value = String(pct);
    beforeAfterPct.textContent = `${pct}%`;
  }

  let chapterIdx = 0;
  for (let i = 0; i < STORY_CHAPTERS.length; i++) {
    const [start, end] = STORY_CHAPTERS[i].progressRange;
    if (p >= start && (p < end || i === STORY_CHAPTERS.length - 1)) {
      chapterIdx = i;
      break;
    }
  }
  updateStoryUI(chapterIdx);
}

window.addEventListener('scroll', handleScroll, { passive: true });
window.addEventListener('resize', handleScroll);

// Studio HUD Controls
function renderStudioHUD() {
  const upholsteryContainer = document.getElementById('upholstery-swatches');
  if (upholsteryContainer) {
    upholsteryContainer.innerHTML = '';
    UPHOLSTERY_PRESETS.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn' + (preset.id === state.activeUpholstery ? ' is-active' : '');
      btn.style.background = preset.sofaHex;
      btn.title = preset.name;
      btn.setAttribute('aria-label', `Upholstery preset: ${preset.name}`);
      btn.addEventListener('click', () => {
        state.activeUpholstery = preset.id;
        sceneController?.applyUpholsteryPreset(preset.id);
        renderStudioHUD();
        updateBriefPreview();
      });
      upholsteryContainer.appendChild(btn);
    });
  }

  const floorContainer = document.getElementById('floor-swatches');
  if (floorContainer) {
    floorContainer.innerHTML = '';
    FLOOR_PRESETS.forEach((floor) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn' + (floor.id === state.activeFloor ? ' is-active' : '');
      btn.style.background = floor.base;
      btn.title = floor.name;
      btn.setAttribute('aria-label', `Flooring preset: ${floor.name}`);
      btn.addEventListener('click', () => {
        state.activeFloor = floor.id;
        sceneController?.applyFloorPreset(floor.id);
        renderStudioHUD();
        updateBriefPreview();
      });
      floorContainer.appendChild(btn);
    });
  }

  const moodContainer = document.getElementById('mood-buttons');
  if (moodContainer) {
    moodContainer.innerHTML = '';
    LIGHTING_MOODS.forEach((mood) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mood-btn' + (mood.id === state.activeMood ? ' is-active' : '');
      btn.textContent = mood.name.split(' ')[0];
      btn.title = mood.name;
      btn.addEventListener('click', () => {
        state.activeMood = mood.id;
        sceneController?.setLightingMood(mood.id);
        renderStudioHUD();
      });
      moodContainer.appendChild(btn);
    });
  }
}

document.getElementById('blinds-slider')?.addEventListener('input', (e) => {
  const val = Number(e.target.value) / 100;
  sceneController?.setBlindsTilt(val);
});

beforeAfterSlider?.addEventListener('input', (e) => {
  const val = Number(e.target.value);
  state.manualBeforeAfter = true;
  if (beforeAfterPct) beforeAfterPct.textContent = `${val}%`;
  sceneController?.setManualReveal(val / 100);
});

document.getElementById('reset-orbit-btn')?.addEventListener('click', () => {
  sceneController?.resetOrbit();
  showToast('3D camera angle reset');
});

// Offerings Grid + Shortlist
function toggleShortlist(id) {
  const idx = state.shortlist.indexOf(id);
  if (idx >= 0) {
    state.shortlist.splice(idx, 1);
  } else {
    state.shortlist.push(id);
  }
  saveShortlist();
  renderOfferings();
  renderPlannerChips();
  updateBriefPreview();
}

function renderOfferings() {
  const grid = document.getElementById('offerings-grid');
  if (!grid) return;

  const visible = OFFERINGS.filter((item) => {
    if (state.activeFilter === 'all') return true;
    return CATEGORY_GROUPS[state.activeFilter]?.includes(item.id);
  });

  grid.innerHTML = '';
  visible.forEach((item) => {
    const isSaved = state.shortlist.includes(item.id);
    const card = document.createElement('article');
    card.className = 'offering-card';

    card.innerHTML = `
      <div class="offering-top">
        <div class="offering-swatch" style="background:${item.swatchColor}; --accent-swatch:${item.accentColor};"></div>
        <span class="offering-zone">${item.zone}</span>
      </div>
      <div>
        <h3 class="offering-title">${item.title}</h3>
        <p class="offering-summary">${item.summary}</p>
      </div>
      <ul class="offering-list">
        ${item.highlights.map((h) => `<li>${h}</li>`).join('')}
      </ul>
      <div class="offering-actions">
        <button type="button" class="card-action-btn preview-3d-btn">Preview in 3D</button>
        <button type="button" class="card-action-btn shortlist-toggle-btn ${isSaved ? 'is-shortlisted' : ''}">
          ${isSaved ? '✓ Shortlisted' : '+ Shortlist'}
        </button>
      </div>
    `;

    card.querySelector('.preview-3d-btn')?.addEventListener('click', () => {
      state.manualBeforeAfter = false;
      sceneController?.setManualReveal(null);
      scrollToProgress(item.chapterTarget);
    });

    card.querySelector('.shortlist-toggle-btn')?.addEventListener('click', () => {
      toggleShortlist(item.id);
    });

    grid.appendChild(card);
  });

  const headerCount = document.getElementById('header-shortlist-count');
  if (headerCount) headerCount.textContent = String(state.shortlist.length);
}

document.querySelectorAll('.filter-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('is-active'));
    chip.classList.add('is-active');
    state.activeFilter = chip.dataset.filter || 'all';
    renderOfferings();
  });
});

// Lookbook Tabs
const lookImg = document.getElementById('lookbook-img');
const lookTitle = document.getElementById('lookbook-cap-title');
const lookTags = document.getElementById('lookbook-cap-tags');

document.querySelectorAll('.lookbook-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    const key = tab.dataset.look;
    const data = LOOKBOOK_DATA[key];
    if (!data || !lookImg) return;

    document.querySelectorAll('.lookbook-tab').forEach((t) => t.classList.remove('is-active'));
    tab.classList.add('is-active');

    lookImg.style.opacity = '0.35';
    setTimeout(() => {
      lookImg.src = data.src;
      lookImg.alt = data.alt;
      if (lookTitle) lookTitle.textContent = data.title;
      if (lookTags) lookTags.textContent = data.tags;
      lookImg.style.opacity = '1';
    }, 140);
  });
});

// Showroom Visit Planner & Address Copy
function renderPlannerChips() {
  const container = document.getElementById('planner-chips');
  const countEl = document.getElementById('planner-count');
  if (countEl) countEl.textContent = String(state.shortlist.length);
  if (!container) return;

  container.innerHTML = '';
  OFFERINGS.forEach((item) => {
    const selected = state.shortlist.includes(item.id);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'planner-chip' + (selected ? ' is-selected' : '');
    btn.textContent = selected ? `✓ ${item.title}` : item.title;
    btn.addEventListener('click', () => toggleShortlist(item.id));
    container.appendChild(btn);
  });
}

function buildBriefText() {
  const upholstery = UPHOLSTERY_PRESETS.find((u) => u.id === state.activeUpholstery)?.name || 'Oatmeal Bouclé';
  const floor = FLOOR_PRESETS.find((f) => f.id === state.activeFloor)?.name || 'Warm Honey Oak';
  const selectedNames = OFFERINGS.filter((o) => state.shortlist.includes(o.id)).map((o) => o.title);
  const focus = document.getElementById('space-focus')?.value || 'Living & Bedroom';
  const name = document.getElementById('visitor-name')?.value.trim();
  const notes = document.getElementById('visitor-notes')?.value.trim();

  const lines = [
    `ALBOE — Showroom Swatch Brief`,
    `Showroom: ${BRAND.address}`,
    name ? `Visitor: ${name}` : null,
    `Space Focus: ${focus}`,
    `3D Palette: ${upholstery} · ${floor}`,
    `Categories (${selectedNames.length}): ${selectedNames.length ? selectedNames.join(', ') : 'General exploration'}`,
    notes ? `Notes: ${notes}` : null,
  ].filter(Boolean);

  return lines.join('\n');
}

function updateBriefPreview() {
  const upholstery = UPHOLSTERY_PRESETS.find((u) => u.id === state.activeUpholstery)?.name || 'Oatmeal Bouclé';
  const floor = FLOOR_PRESETS.find((f) => f.id === state.activeFloor)?.name || 'Warm Honey Oak';
  const summaryPill = document.getElementById('palette-summary-pill');
  if (summaryPill) summaryPill.textContent = `${upholstery} · ${floor}`;

  const preview = document.getElementById('brief-preview');
  if (preview) preview.textContent = buildBriefText();
}

document.getElementById('space-focus')?.addEventListener('change', updateBriefPreview);
document.getElementById('visitor-name')?.addEventListener('input', updateBriefPreview);
document.getElementById('visitor-notes')?.addEventListener('input', updateBriefPreview);

document.getElementById('copy-address-btn')?.addEventListener('click', () => {
  copyText(BRAND.address, 'Showroom address copied to clipboard');
});

document.getElementById('copy-brief-btn')?.addEventListener('click', () => {
  copyText(buildBriefText(), 'Showroom brief copied — ready to share or bring along!');
});

document.getElementById('print-brief-btn')?.addEventListener('click', () => {
  window.print();
});

// Boot initial UI
renderRailDots();
renderStudioHUD();
renderOfferings();
renderPlannerChips();
updateStoryUI(0);
updateBriefPreview();
handleScroll();
