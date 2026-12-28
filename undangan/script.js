const scene = document.getElementById('scene');
const closedEnvelope = document.getElementById('closedEnvelope');
const guestGreeting = document.getElementById('guestGreeting');
const guestGreetingName = document.getElementById('guestGreetingName');
const closeBtn = document.getElementById('closeBtn');
const cardAsset = document.getElementById('cardAsset');
const cardLightbox = document.getElementById('cardLightbox');
const cardLightboxClose = document.getElementById('cardLightboxClose');
const cardLightboxReset = document.getElementById('cardLightboxReset');
const cardLightboxImg = document.getElementById('cardLightboxImg');
const clothCanvas = document.getElementById('clothCanvas');
const vinylAsset = document.getElementById('vinylAsset');
const nowPlaying = document.getElementById('nowPlaying');
const npToggle = document.getElementById('npToggle');
const npNext = document.getElementById('npNext');
const npIcon = document.getElementById('npIcon');
const npTitle = document.getElementById('npTitle');
const htmlEl = document.documentElement;
const scrollCue = document.getElementById('scrollCue');
const countdownSection = document.getElementById('countdownSection');
const countdownTitle = document.getElementById('countdownTitle');
const countdownSubtitle = document.getElementById('countdownSubtitle');
const cdDays = document.getElementById('cdDays');
const cdHours = document.getElementById('cdHours');
const cdMinutes = document.getElementById('cdMinutes');
const cdSeconds = document.getElementById('cdSeconds');
const rsvpSection = document.getElementById('rsvpSection');
const rsvpForm = document.getElementById('rsvpForm');
const rsvpName = document.getElementById('rsvpName');
const rsvpGuestField = document.getElementById('rsvpGuestField');
const rsvpGuests = document.getElementById('rsvpGuests');
const rsvpGuestMinus = document.getElementById('rsvpGuestMinus');
const rsvpGuestPlus = document.getElementById('rsvpGuestPlus');
const rsvpWishes = document.getElementById('rsvpWishes');
const rsvpSubmit = document.getElementById('rsvpSubmit');
const rsvpFeedback = document.getElementById('rsvpFeedback');
const rsvpWishesWrap = document.getElementById('rsvpWishesWrap');
const rsvpWishesList = document.getElementById('rsvpWishesList');
const photostripAsset = document.getElementById('photostripAsset');
const polaroidOverlay = document.getElementById('polaroidOverlay');
const polaroidOverlayReset = document.getElementById('polaroidOverlayReset');
const polaroidOverlayClose = document.getElementById('polaroidOverlayClose');
const polaroidPile = document.getElementById('polaroidPile');
const polaroidLightbox = document.getElementById('polaroidLightbox');
const polaroidLightboxCounter = document.getElementById('polaroidLightboxCounter');
const polaroidLightboxClose = document.getElementById('polaroidLightboxClose');
const polaroidLightboxPrev = document.getElementById('polaroidLightboxPrev');
const polaroidLightboxNext = document.getElementById('polaroidLightboxNext');
const polaroidLightboxImg = document.getElementById('polaroidLightboxImg');

function syncOverlayLockState() {
  const anyOpen =
    cardLightbox.classList.contains('is-open') ||
    (polaroidOverlay && polaroidOverlay.classList.contains('is-open')) ||
    (polaroidLightbox && polaroidLightbox.classList.contains('is-open'));

  htmlEl.classList.toggle('is-lightbox-open', anyOpen);
  if (anyOpen) {
    scene.setAttribute('aria-hidden', 'true');
    if (countdownSection) countdownSection.setAttribute('aria-hidden', 'true');
    if (rsvpSection) rsvpSection.setAttribute('aria-hidden', 'true');
  } else {
    scene.removeAttribute('aria-hidden');
    if (countdownSection && !countdownSection.hidden) {
      countdownSection.setAttribute('aria-hidden', 'false');
    }
    if (rsvpSection && !rsvpSection.hidden) {
      rsvpSection.setAttribute('aria-hidden', 'false');
    }
  }
}

// Target hitung mundur (3 April 2027, 17:00 WIB). Ubah jam di sini jika perlu.
const WEDDING_TARGET_ISO = '2027-04-03T17:00:00+07:00';
const WEDDING_TARGET_MS = new Date(WEDDING_TARGET_ISO).getTime();

// Konfigurasi URL Web App Google Apps Script (/exec):
// 1) Utama: apps-script/api.js (window.RSVP_API_URL) — aman di file:///, Live Server, & GitHub Pages.
// 2) Cadangan HTTP/HTTPS: apps-script/API.txt (hanya terbaca jika lewat http:// atau https://).
const RSVP_API_TXT_PATH = '../apps-script/API.txt';

// 3) Fallback opsional (jika api.js dan API.txt sama-sama kosong/tidak ditemukan).
const RSVP_SCRIPT_URL = '';

// Nama default di atas amplop tertutup jika link dibuka tanpa parameter ?to=...
// (kosongkan menjadi '' bila hanya ingin menampilkan "Kepada Yth. / Bapak/ Ibu/ Saudara/ i").
const DEFAULT_GUEST_NAME = 'Tamu Undangan';

// Durasi tahap 1 (buka amplop selesai ~900ms, ditambah jeda tipis 80ms = 980ms)
const ENVELOPE_OPEN_DURATION = 980;
// Durasi seluruh animasi masuk asset selesai (orchid paling akhir: 320ms + 780ms = 1100ms)
const ASSETS_ENTRANCE_DURATION = 1120;
// Durasi menyimpan kembali asset sebelum amplop menutup (~420ms, diberi margin 440ms)
const ASSETS_HIDE_DURATION = 440;

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let openTimer = null;
let interactiveTimer = null;
let closeTimer = null;

// =====================================================================
// PEMUTAR LAGU RANDOM DARI FOLDER assets/lagu/
// Daftar lagu dibaca dari assets/lagu/lagu.js (dibuat otomatis oleh
// update-lagu.bat / update-lagu.command). Jika kosong dan dibuka lewat
// server HTTP lokal yang mengaktifkan directory listing, akan coba scan.
// =====================================================================
const AUDIO_FOLDER = 'assets/lagu/';
const AUDIO_EXT_REGEX = /\.(mp3|m4a|ogg|wav|flac|aac|webm)$/i;

let playlist = Array.isArray(window.PLAYLIST_LAGU)
  ? window.PLAYLIST_LAGU.filter((name) => typeof name === 'string' && AUDIO_EXT_REGEX.test(name))
  : [];

const audioPlayer = new Audio();
audioPlayer.preload = 'none';

let lastPlayedIndex = -1;
let currentTrack = '';
let noticeTimer = null;
let playRequestId = 0;

async function tryScanHttpDirectory() {
  if (playlist.length > 0 || !window.location.protocol.startsWith('http')) return;
  try {
    const res = await fetch(AUDIO_FOLDER);
    if (!res.ok) return;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) return;
    const html = await res.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const found = [];
    for (const anchor of doc.querySelectorAll('a[href]')) {
      const rawHref = anchor.getAttribute('href') || '';
      const cleanName = decodeURIComponent(rawHref.split('?')[0].split('#')[0]).split('/').pop();
      if (cleanName && AUDIO_EXT_REGEX.test(cleanName) && !found.includes(cleanName)) {
        found.push(cleanName);
      }
    }
    if (found.length > 0) {
      playlist = found.sort((a, b) => a.localeCompare(b));
    }
  } catch (_) {
    // Abaikan jika server tidak menyediakan directory listing
  }
}

tryScanHttpDirectory();

function formatTrackTitle(filename) {
  return filename
    .replace(/\.[^/.]+$/, '')
    .replace(/_/g, ' ')
    .trim();
}

function showStatus(text, isPlayingState, autoHideMs = 0) {
  clearTimeout(noticeTimer);
  noticeTimer = null;

  npTitle.textContent = text;
  npIcon.innerHTML = isPlayingState ? '&#9834;' : '&#10074;&#10074;';
  nowPlaying.classList.toggle('is-playing', isPlayingState);
  nowPlaying.hidden = false;

  if (autoHideMs > 0) {
    noticeTimer = setTimeout(() => {
      if (audioPlayer.paused && !currentTrack) {
        nowPlaying.hidden = true;
      }
      noticeTimer = null;
    }, autoHideMs);
  }
}

function updatePlayingUI() {
  const playing = !audioPlayer.paused && !audioPlayer.ended && Boolean(currentTrack);
  vinylAsset.classList.toggle('is-playing', playing);
  if (currentTrack) {
    showStatus(formatTrackTitle(currentTrack), playing);
  }
}

function pickRandomTrackIndex() {
  if (playlist.length === 0) return -1;
  if (playlist.length === 1) return 0;
  let idx;
  do {
    idx = Math.floor(Math.random() * playlist.length);
  } while (idx === lastPlayedIndex);
  return idx;
}

function playRandomSong() {
  if (playlist.length === 0) {
    showStatus('Folder assets/lagu masih kosong', false, 3000);
    return;
  }

  const requestId = ++playRequestId;
  const nextIdx = pickRandomTrackIndex();
  lastPlayedIndex = nextIdx;
  currentTrack = playlist[nextIdx];
  const trackToPlay = currentTrack;
  audioPlayer.src = AUDIO_FOLDER + encodeURIComponent(trackToPlay);

  const playPromise = audioPlayer.play();
  if (playPromise && typeof playPromise.then === 'function') {
    playPromise
      .then(() => {
        if (requestId !== playRequestId || !currentTrack) return;
        updatePlayingUI();
      })
      .catch((err) => {
        if (requestId !== playRequestId) return;
        vinylAsset.classList.remove('is-playing');
        if (err && err.name === 'AbortError') return;
        if (err && err.name === 'NotAllowedError') {
          showStatus('Klik vinyl untuk memutar lagu', false);
        } else {
          showStatus('Gagal memutar: ' + formatTrackTitle(trackToPlay), false, 3000);
        }
      });
  }
}

function togglePlayPause() {
  if (!currentTrack) {
    playRandomSong();
    return;
  }
  if (audioPlayer.paused) {
    const requestId = ++playRequestId;
    const playPromise = audioPlayer.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        if (requestId !== playRequestId || (err && err.name === 'AbortError')) return;
        playRandomSong();
      });
    }
  } else {
    audioPlayer.pause();
  }
}

function stopMusic() {
  playRequestId += 1;
  clearTimeout(noticeTimer);
  noticeTimer = null;
  audioPlayer.pause();
  try {
    audioPlayer.currentTime = 0;
  } catch (_) {
    // Abaikan jika metadata audio belum siap
  }
  currentTrack = '';
  vinylAsset.classList.remove('is-playing');
  nowPlaying.classList.remove('is-playing');
  nowPlaying.hidden = true;
}

audioPlayer.addEventListener('play', updatePlayingUI);
audioPlayer.addEventListener('pause', updatePlayingUI);
audioPlayer.addEventListener('ended', () => {
  // Lanjut otomatis ke lagu acak berikutnya
  if (scene.classList.contains('is-opened') && playlist.length > 0) {
    playRandomSong();
  } else {
    stopMusic();
  }
});

// Putar lagu random / stop total saat vinyl diklik (atau diketuk di HP)
function handleVinylToggle() {
  if (audioPlayer.paused) {
    playRandomSong();
  } else {
    stopMusic();
  }
}

vinylAsset.addEventListener('click', () => {
  if (!scene.classList.contains('is-assets-visible')) return;
  handleVinylToggle();
});

vinylAsset.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    if (scene.classList.contains('is-assets-visible')) {
      handleVinylToggle();
    }
  }
});

npToggle.addEventListener('click', togglePlayPause);
npNext.addEventListener('click', playRandomSong);

// =====================================================================
// HITUNG MUNDUR (COUNTDOWN) KE 3 APRIL 2027
// Tersembunyi & terkunci saat amplop tertutup; aktif setelah amplop dibuka
// =====================================================================
let countdownInterval = null;

function stopCountdownTicker() {
  if (countdownInterval !== null) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }
}

function updateCountdown() {
  const diffMs = WEDDING_TARGET_MS - Date.now();
  if (diffMs <= 0) {
    cdDays.textContent = '00';
    cdHours.textContent = '00';
    cdMinutes.textContent = '00';
    cdSeconds.textContent = '00';
    countdownTitle.textContent = 'THE DAY IS HERE!';
    countdownSubtitle.textContent = 'APRIL 3, 2027';
    stopCountdownTicker();
    return;
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  cdDays.textContent = days >= 100 ? String(days) : String(days).padStart(2, '0');
  cdHours.textContent = String(hours).padStart(2, '0');
  cdMinutes.textContent = String(minutes).padStart(2, '0');
  cdSeconds.textContent = String(seconds).padStart(2, '0');
  countdownTitle.textContent = 'THE COUNTDOWN IS ON!';
  countdownSubtitle.textContent = 'UNTIL APRIL 3, 2027';
}

function updateScrollCueState() {
  htmlEl.classList.toggle('is-scrolled-down', window.scrollY > 48);
}

function showCountdown() {
  countdownSection.hidden = false;
  countdownSection.setAttribute('aria-hidden', 'false');
  htmlEl.classList.add('is-scroll-unlocked');
  scrollCue.setAttribute('tabindex', '0');
  updateCountdown();
  stopCountdownTicker();
  countdownInterval = setInterval(updateCountdown, 1000);
  updateScrollCueState();

  if (rsvpSection) {
    rsvpSection.hidden = false;
    rsvpSection.setAttribute('aria-hidden', 'false');
    loadRsvpWishes();
  }

  // Trigger transisi fade-in halus setelah display: grid aktif
  void countdownSection.offsetHeight;
  countdownSection.classList.add('is-visible');
  if (rsvpSection) rsvpSection.classList.add('is-visible');
}

function hideCountdownImmediate() {
  stopCountdownTicker();
  countdownSection.classList.remove('is-visible');
  countdownSection.hidden = true;
  countdownSection.setAttribute('aria-hidden', 'true');
  if (rsvpSection) {
    rsvpSection.classList.remove('is-visible');
    rsvpSection.hidden = true;
    rsvpSection.setAttribute('aria-hidden', 'true');
  }
  scrollCue.setAttribute('tabindex', '-1');
  scrollCue.blur();
  htmlEl.classList.remove('is-scroll-unlocked', 'is-scrolled-down');
}

scrollCue.addEventListener('click', () => {
  countdownSection.scrollIntoView({
    behavior: reducedMotionQuery.matches ? 'auto' : 'smooth',
    block: 'center',
  });
});

window.addEventListener('scroll', updateScrollCueState, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !countdownSection.hidden) {
    updateCountdown();
  }
});

// =====================================================================
// ANIMASI BUKA / TUTUP AMPLOP 2 TAHAP
// =====================================================================
function clearTimers() {
  clearTimeout(openTimer);
  clearTimeout(interactiveTimer);
  clearTimeout(closeTimer);
  openTimer = null;
  interactiveTimer = null;
  closeTimer = null;
}

// =====================================================================
// NAMA PENERIMA UNDANGAN DARI URL (?to=Mas+Dodi+Mba+Ika)
// Aman di GitHub Pages, Live Server, maupun mode file:///.
// =====================================================================

function getGuestNameFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('to') || params.get('kepada') || params.get('nama') || '';
    return raw.replace(/\s+/g, ' ').trim().slice(0, 80);
  } catch (err) {
    return '';
  }
}

function applyGuestGreeting() {
  const fromUrl = getGuestNameFromUrl();
  const displayName = fromUrl || DEFAULT_GUEST_NAME;

  if (guestGreetingName) {
    guestGreetingName.textContent = displayName;
    guestGreetingName.hidden = !displayName;
  }

  // Isi otomatis kolom nama RSVP jika datang dari link personal (?to=...)
  if (fromUrl && rsvpName && !rsvpName.value.trim()) {
    rsvpName.value = fromUrl;
  }
}

applyGuestGreeting();

function openEnvelope() {
  if (scene.classList.contains('is-opened')) return;

  clearTimers();
  closedEnvelope.blur();

  // Tahap 1: buka amplop sampai penuh dulu
  scene.classList.add('is-opened');

  // Tahap 2: setelah amplop selesai terbuka, baru munculkan semua asset & countdown
  if (reducedMotionQuery.matches) {
    scene.classList.add('is-assets-visible', 'is-interactive');
    cardAsset.setAttribute('tabindex', '0');
    if (photostripAsset) photostripAsset.setAttribute('tabindex', '0');
    showCountdown();
  } else {
    openTimer = setTimeout(() => {
      scene.classList.add('is-assets-visible');
      cardAsset.setAttribute('tabindex', '0');
      if (photostripAsset) photostripAsset.setAttribute('tabindex', '0');
      showCountdown();
      openTimer = null;

      // Setelah semua asset selesai masuk, hapus delay transisi agar hover balik jadi instan
      interactiveTimer = setTimeout(() => {
        scene.classList.add('is-interactive');
        interactiveTimer = null;
      }, ASSETS_ENTRANCE_DURATION);
    }, ENVELOPE_OPEN_DURATION);
  }
}

function closeEnvelope() {
  clearTimers();
  closeCardLightbox(false);
  closePolaroidLightbox(false);
  closePolaroidOverlay(false);
  cardAsset.setAttribute('tabindex', '-1');
  if (photostripAsset) photostripAsset.setAttribute('tabindex', '-1');
  closeBtn.blur();
  stopMusic();

  // Matikan mode interaktif lebih dulu supaya timing penutupan berjalan normal
  scene.classList.remove('is-interactive');

  // Jika asset belum sempat muncul, langsung tutup amplop & kunci kembali countdown
  if (!scene.classList.contains('is-assets-visible') || reducedMotionQuery.matches) {
    window.scrollTo(0, 0);
    hideCountdownImmediate();
    scene.classList.remove('is-assets-visible');
    scene.classList.remove('is-opened');
    return;
  }

  // Mulai pudarkan countdown & RSVP, lalu gulir halus kembali ke amplop jika sedang di bawah
  stopCountdownTicker();
  countdownSection.classList.remove('is-visible');
  if (rsvpSection) rsvpSection.classList.remove('is-visible');
  scrollCue.setAttribute('tabindex', '-1');
  if (window.scrollY > 4) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Tahap 1 tutup: masukkan/sembunyikan asset dulu
  scene.classList.remove('is-assets-visible');

  // Tahap 2 tutup: sembunyikan countdown, kunci scroll, lalu lipat tutup amplopnya
  closeTimer = setTimeout(() => {
    window.scrollTo(0, 0);
    hideCountdownImmediate();
    scene.classList.remove('is-opened');
    closeTimer = null;
  }, ASSETS_HIDE_DURATION);
}

closedEnvelope.addEventListener('click', openEnvelope);
closeBtn.addEventListener('click', closeEnvelope);

// =====================================================================
// SIMULASI KAIN ORGANZA INTERAKTIF (CANVAS 2D MULTI-FACE VERLET CLOTH)
// Aman dibuka offline / file:/// karena hanya memakai drawImage & source-in.
// =====================================================================
const organzaCloth = (() => {
  const ctx = clothCanvas.getContext('2d');
  const shadowCanvas = document.createElement('canvas');
  const shadowCtx = shadowCanvas.getContext('2d');
  const SHADOW_SCALE = 0.25;

  // Offscreen textures (dibangun sekali dari card.png yang sudah di-crop tipis)
  const texCanvas = document.createElement('canvas');
  const shadeDarkCanvas = document.createElement('canvas');
  const shadeLightCanvas = document.createElement('canvas');
  let texW = 0;
  let texH = 0;
  let texturesReady = false;

  // State viewport & mesh
  let vw = 0;
  let vh = 0;
  let dpr = 1;
  let cols = 13;
  let rows = 17;
  let verts = [];
  let constraints = [];
  let tris = [];
  let sortedTris = [];
  let cardAspect = 1514 / 2067;

  // State interaksi & animasi
  let isActive = false;
  let rafId = null;
  let dragIdx = -1;
  let activePointerId = null;
  let grabOffX = 0;
  let grabOffY = 0;
  let pointerX = 0;
  let pointerY = 0;
  let dragLiftTarget = 95;
  let liftCounter = 0;
  let currentLiftOrder = 0;
  let hasMoved = false;
  let backdropDown = null;
  let isResetting = false;
  let resetStart = 0;
  let resetFrom = [];
  const RESET_DURATION = 480;

  // Arah cahaya halus dari kiri-atas (relatif terhadap posisi datar 0,0,1)
  const LIGHT_X = -0.28;
  const LIGHT_Y = -0.34;
  const LIGHT_Z = 0.9;
  const LIGHT_LEN = Math.hypot(LIGHT_X, LIGHT_Y, LIGHT_Z);
  const LX = LIGHT_X / LIGHT_LEN;
  const LY = LIGHT_Y / LIGHT_LEN;
  const LZ = LIGHT_Z / LIGHT_LEN;

  function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val;
  }

  function buildTextures(img) {
    if (texturesReady || !img.naturalWidth || !img.naturalHeight) return;

    // Area aktif card.png (1662x2496 -> 1514x2067 dengan margin aman 16px di luar renda)
    const isStandardCard = img.naturalWidth === 1662 && img.naturalHeight === 2496;
    const sx = isStandardCard ? 70 : 0;
    const sy = isStandardCard ? 248 : 0;
    const sw = isStandardCard ? 1514 : img.naturalWidth;
    const sh = isStandardCard ? 2067 : img.naturalHeight;
    cardAspect = sw / sh;

    const maxTexH = window.innerWidth < 640 ? 920 : 1160;
    texH = Math.min(maxTexH, sh);
    texW = Math.round(texH * cardAspect);

    texCanvas.width = texW;
    texCanvas.height = texH;
    const tCtx = texCanvas.getContext('2d');
    tCtx.clearRect(0, 0, texW, texH);
    tCtx.drawImage(img, sx, sy, sw, sh, 0, 0, texW, texH);

    // Mask gelap & terang mengikuti kontur renda/transparansi organza persis
    shadeDarkCanvas.width = texW;
    shadeDarkCanvas.height = texH;
    const dCtx = shadeDarkCanvas.getContext('2d');
    dCtx.clearRect(0, 0, texW, texH);
    dCtx.drawImage(texCanvas, 0, 0);
    dCtx.globalCompositeOperation = 'source-in';
    dCtx.fillStyle = '#1d0b15';
    dCtx.fillRect(0, 0, texW, texH);
    dCtx.globalCompositeOperation = 'source-over';

    shadeLightCanvas.width = texW;
    shadeLightCanvas.height = texH;
    const lCtx = shadeLightCanvas.getContext('2d');
    lCtx.clearRect(0, 0, texW, texH);
    lCtx.drawImage(texCanvas, 0, 0);
    lCtx.globalCompositeOperation = 'source-in';
    lCtx.fillStyle = '#fff6fa';
    lCtx.fillRect(0, 0, texW, texH);
    lCtx.globalCompositeOperation = 'source-over';

    texturesReady = true;
    cardLightbox.classList.add('is-cloth-ready');
    if (isActive) {
      resize();
      buildMesh(true);
      scheduleLoop();
    }
  }

  function initTextures() {
    if (cardLightboxImg.complete && cardLightboxImg.naturalWidth > 0) {
      buildTextures(cardLightboxImg);
    } else {
      cardLightboxImg.addEventListener('load', () => buildTextures(cardLightboxImg), { once: true });
    }
  }

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    clothCanvas.width = Math.max(1, Math.round(vw * dpr));
    clothCanvas.height = Math.max(1, Math.round(vh * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    shadowCanvas.width = Math.max(1, Math.round(vw * SHADOW_SCALE));
    shadowCanvas.height = Math.max(1, Math.round(vh * SHADOW_SCALE));
  }

  function getRestRect() {
    const safeW = Math.min(vw * 0.88, vh * 0.86 * cardAspect);
    const safeH = safeW / cardAspect;
    return {
      left: (vw - safeW) * 0.5,
      top: (vh - safeH) * 0.5,
      width: safeW,
      height: safeH,
    };
  }

  function idx(c, r) {
    return r * cols + c;
  }

  function buildMesh(resetPositions) {
    if (!texturesReady || !vw || !vh) return;

    const targetCols = vw < 640 ? 11 : 13;
    const targetRows = vw < 640 ? 14 : 17;
    const gridChanged = targetCols !== cols || targetRows !== rows || verts.length === 0;
    cols = targetCols;
    rows = targetRows;

    const rect = getRestRect();

    if (resetPositions || gridChanged) {
      verts = [];
      for (let r = 0; r < rows; r++) {
        const vNorm = r / (rows - 1);
        for (let c = 0; c < cols; c++) {
          const uNorm = c / (cols - 1);
          const rx = rect.left + uNorm * rect.width;
          const ry = rect.top + vNorm * rect.height;
          verts.push({
            x: rx,
            y: ry,
            z: 0,
            ox: rx,
            oy: ry,
            oz: 0,
            rx,
            ry,
            u: uNorm * texW,
            v: vNorm * texH,
            sx: rx,
            sy: ry,
            order: 0,
            restZ: 0,
          });
        }
      }

      constraints = [];
      const addConstraint = (i, j, k) => {
        const a = verts[i];
        const b = verts[j];
        constraints.push({
          i,
          j,
          rest: Math.hypot(b.rx - a.rx, b.ry - a.ry),
          k,
        });
      };

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (c + 1 < cols) addConstraint(idx(c, r), idx(c + 1, r), 0.96);
          if (r + 1 < rows) addConstraint(idx(c, r), idx(c, r + 1), 0.96);
          if (c + 1 < cols && r + 1 < rows) {
            addConstraint(idx(c, r), idx(c + 1, r + 1), 0.85);
            addConstraint(idx(c + 1, r), idx(c, r + 1), 0.85);
          }
          // Bend constraints lembut agar kain bisa dilipat tegas tapi tetap melengkung halus
          if (c + 2 < cols) addConstraint(idx(c, r), idx(c + 2, r), 0.22);
          if (r + 2 < rows) addConstraint(idx(c, r), idx(c, r + 2), 0.22);
        }
      }

      tris = [];
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols - 1; c++) {
          const i00 = idx(c, r);
          const i10 = idx(c + 1, r);
          const i01 = idx(c, r + 1);
          const i11 = idx(c + 1, r + 1);
          // Diagonal selang-seling agar kerutan tidak condong ke satu arah
          if ((r + c) % 2 === 0) {
            tris.push({ i0: i00, i1: i10, i2: i01, z: 0, back: false, nx: 0, ny: 0, nz: 1, avgZ: 0 });
            tris.push({ i0: i10, i1: i11, i2: i01, z: 0, back: false, nx: 0, ny: 0, nz: 1, avgZ: 0 });
          } else {
            tris.push({ i0: i00, i1: i10, i2: i11, z: 0, back: false, nx: 0, ny: 0, nz: 1, avgZ: 0 });
            tris.push({ i0: i00, i1: i11, i2: i01, z: 0, back: false, nx: 0, ny: 0, nz: 1, avgZ: 0 });
          }
        }
      }
      sortedTris = tris.slice();
      hasMoved = false;
      isResetting = false;
      dragIdx = -1;
      liftCounter = 0;
      currentLiftOrder = 0;
      cardLightbox.classList.remove('has-cloth-moved');
    } else {
      // Update target rest coordinates saja jika layar di-resize saat kain sedang terlipat
      for (let r = 0; r < rows; r++) {
        const vNorm = r / (rows - 1);
        for (let c = 0; c < cols; c++) {
          const uNorm = c / (cols - 1);
          const p = verts[idx(c, r)];
          p.rx = rect.left + uNorm * rect.width;
          p.ry = rect.top + vNorm * rect.height;
        }
      }
      for (const ct of constraints) {
        const a = verts[ct.i];
        const b = verts[ct.j];
        ct.rest = Math.hypot(b.rx - a.rx, b.ry - a.ry);
      }
    }

    projectVerts();
  }

  function projectVerts() {
    const cx = vw * 0.5;
    const cy = vh * 0.5;
    const focal = Math.max(920, Math.min(vw, vh) * 1.45);
    for (let i = 0; i < verts.length; i++) {
      const p = verts[i];
      const scale = focal / Math.max(220, focal - p.z);
      p.sx = cx + (p.x - cx) * scale;
      p.sy = cy + (p.y - cy) * scale;
    }
  }

  function pointInTri(px, py, x0, y0, x1, y1, x2, y2) {
    const d1 = (px - x1) * (y0 - y1) - (x0 - x1) * (py - y1);
    const d2 = (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2);
    const d3 = (px - x0) * (y2 - y0) - (x2 - x0) * (py - y0);
    const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
    const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
    return !(hasNeg && hasPos);
  }

  function pickVertex(px, py) {
    // Cek dari depan ke belakang agar lipatan di atas selalu tertangkap lebih dulu
    for (let i = sortedTris.length - 1; i >= 0; i--) {
      const t = sortedTris[i];
      const a = verts[t.i0];
      const b = verts[t.i1];
      const c = verts[t.i2];
      if (pointInTri(px, py, a.sx, a.sy, b.sx, b.sy, c.sx, c.sy)) {
        const da = Math.hypot(px - a.sx, py - a.sy);
        const db = Math.hypot(px - b.sx, py - b.sy);
        const dc = Math.hypot(px - c.sx, py - c.sy);
        if (da <= db && da <= dc) return t.i0;
        return db <= dc ? t.i1 : t.i2;
      }
    }

    // Fallback ramah di luar tepi renda (radius 30px)
    let bestIdx = -1;
    let bestDist = 30;
    for (let i = 0; i < verts.length; i++) {
      const p = verts[i];
      const d = Math.hypot(px - p.sx, py - p.sy);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function stepPhysics(now) {
    if (isResetting) {
      if (reducedMotionQuery.matches) {
        buildMesh(true);
        return false;
      }
      const rawT = clamp((now - resetStart) / RESET_DURATION, 0, 1);
      const ease = 1 - Math.pow(1 - rawT, 3);
      for (let i = 0; i < verts.length; i++) {
        const p = verts[i];
        const f = resetFrom[i];
        p.x = f.x + (p.rx - f.x) * ease;
        p.y = f.y + (p.ry - f.y) * ease;
        p.z = f.z * (1 - ease);
        p.ox = p.x;
        p.oy = p.y;
        p.oz = p.z;
        p.restZ = 0;
        p.order = f.order * (1 - ease);
      }
      if (rawT >= 1) {
        isResetting = false;
        hasMoved = false;
        liftCounter = 0;
        currentLiftOrder = 0;
        cardLightbox.classList.remove('has-cloth-moved');
      }
      projectVerts();
      return rawT < 1;
    }

    const dragging = dragIdx >= 0;
    let energy = 0;

    for (let i = 0; i < verts.length; i++) {
      if (dragging && i === dragIdx) continue;
      const p = verts[i];
      // Gesekan meja membuat sisi kain yang diam tertahan sehingga sudut yang ditarik melipat dulu
      const onTable = p.z < 14;
      const damp = onTable ? 0.72 : 0.9;
      const vx = (p.x - p.ox) * damp;
      const vy = (p.y - p.oy) * damp;
      const vz = (p.z - p.oz) * 0.85;
      p.ox = p.x;
      p.oy = p.y;
      p.oz = p.z;
      p.x += vx;
      p.y += vy;
      // Turun lembut ke alas/restZ setelah dilepas
      p.z += vz + (p.restZ - p.z) * 0.04;
      energy += Math.abs(vx) + Math.abs(vy) + Math.abs(vz) + Math.abs(p.restZ - p.z) * 0.25;
    }

    const tx = clamp(pointerX + grabOffX, 18, vw - 18);
    const ty = clamp(pointerY + grabOffY, 18, vh - 18);

    if (dragging) {
      const p = verts[dragIdx];
      p.ox = p.x;
      p.oy = p.y;
      p.oz = p.z;
      p.x = tx;
      p.y = ty;
      p.z += (dragLiftTarget - p.z) * 0.34;
      p.order = currentLiftOrder;
      energy += 1;
    }

    const iterations = 8;
    for (let iter = 0; iter < iterations; iter++) {
      for (let m = 0; m < constraints.length; m++) {
        const ct = constraints[m];
        const a = verts[ct.i];
        const b = verts[ct.j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < 1e-4) continue;
        const diff = ((dist - ct.rest) / dist) * ct.k;
        const wa = dragging && ct.i === dragIdx ? 0 : a.z < 4 ? 0.32 : 1;
        const wb = dragging && ct.j === dragIdx ? 0 : b.z < 4 ? 0.32 : 1;
        const wsum = wa + wb;
        if (wsum < 1e-5) continue;
        const fa = wa / wsum;
        const fb = wb / wsum;
        a.x += dx * diff * fa;
        a.y += dy * diff * fa;
        a.z += dz * diff * fa;
        b.x -= dx * diff * fb;
        b.y -= dy * diff * fb;
        b.z -= dz * diff * fb;
      }

      for (let i = 0; i < verts.length; i++) {
        const p = verts[i];
        if (p.z < 0) p.z = 0;
        if (dragging && p.z > 12 && p.order < currentLiftOrder) {
          p.order = currentLiftOrder;
        }
      }
      if (dragging) {
        verts[dragIdx].x = tx;
        verts[dragIdx].y = ty;
      }
    }

    projectVerts();

    // Update elevasi istirahat tipis: lipatan terbalik sedikit mengembang (4px),
    // bagian yang sudah dibuka rata kembali turun ke 0px.
    if (dragging) {
      for (let i = 0; i < verts.length; i++) {
        verts[i].restZ = 0;
      }
      for (let i = 0; i < tris.length; i++) {
        const t = tris[i];
        const a = verts[t.i0];
        const b = verts[t.i1];
        const c = verts[t.i2];
        const cross2 = (b.sx - a.sx) * (c.sy - a.sy) - (b.sy - a.sy) * (c.sx - a.sx);
        if (cross2 < 0) {
          a.restZ = 4;
          b.restZ = 4;
          c.restZ = 4;
        }
      }
    }

    return dragging || energy > 0.08;
  }

  function render() {
    if (!texturesReady || !vw || !vh) return;

    ctx.clearRect(0, 0, vw, vh);
    shadowCtx.clearRect(0, 0, shadowCanvas.width, shadowCanvas.height);

    let maxZ = 0;
    // Hitung normal 3D, orientasi sisi depan/belakang, dan urutan kedalaman
    for (let i = 0; i < tris.length; i++) {
      const t = tris[i];
      const a = verts[t.i0];
      const b = verts[t.i1];
      const c = verts[t.i2];

      const avgZ = (a.z + b.z + c.z) / 3;
      const avgOrder = (a.order + b.order + c.order) / 3;
      if (avgZ > maxZ) maxZ = avgZ;

      const cross2 = (b.sx - a.sx) * (c.sy - a.sy) - (b.sy - a.sy) * (c.sx - a.sx);
      t.back = cross2 < 0;
      t.avgZ = avgZ;
      // Urutan gambar: tinggi Z dominan, lalu order lipatan terakhir & back-face mencegah z-fighting
      t.z = avgZ + avgOrder * 0.08 + (t.back ? 0.5 : 0);

      // Normal 3D untuk pencahayaan lipatan kain organza
      const ux = b.x - a.x;
      const uy = b.y - a.y;
      const uz = b.z - a.z;
      const vx = c.x - a.x;
      const vy = c.y - a.y;
      const vz = c.z - a.z;
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;
      if (nz < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      t.nx = nx;
      t.ny = ny;
      t.nz = nz;
    }

    sortedTris.sort((p, q) => p.z - q.z);

    // 1. Pass bayangan lembut di buffer 0.25x (bilinear blur otomatis, tanpa celah segitiga)
    const S = SHADOW_SCALE;
    for (let i = 0; i < sortedTris.length; i++) {
      const t = sortedTris[i];
      const p0 = verts[t.i0];
      const p1 = verts[t.i1];
      const p2 = verts[t.i2];
      const u0 = p0.u, v0 = p0.v, u1 = p1.u, v1 = p1.v, u2 = p2.u, v2 = p2.v;
      const denom = u0 * (v1 - v2) + u1 * (v2 - v0) + u2 * (v0 - v1);
      if (Math.abs(denom) < 1e-3) continue;

      const x0 = p0.sx, y0 = p0.sy, x1 = p1.sx, y1 = p1.sy, x2 = p2.sx, y2 = p2.sy;
      const a = (x0 * (v1 - v2) + x1 * (v2 - v0) + x2 * (v0 - v1)) / denom;
      const b = (y0 * (v1 - v2) + y1 * (v2 - v0) + y2 * (v0 - v1)) / denom;
      const c = (x0 * (u2 - u1) + x1 * (u0 - u2) + x2 * (u1 - u0)) / denom;
      const d = (y0 * (u2 - u1) + y1 * (u0 - u2) + y2 * (u1 - u0)) / denom;
      const e = (x0 * (u1 * v2 - u2 * v1) + x1 * (u2 * v0 - u0 * v2) + x2 * (u0 * v1 - u1 * v0)) / denom;
      const f = (y0 * (u1 * v2 - u2 * v1) + y1 * (u2 * v0 - u0 * v2) + y2 * (u0 * v1 - u1 * v0)) / denom;

      const offX = 4 + t.avgZ * 0.16;
      const offY = 10 + t.avgZ * 0.24;
      const sx0 = (x0 + offX) * S, sy0 = (y0 + offY) * S;
      const sx1 = (x1 + offX) * S, sy1 = (y1 + offY) * S;
      const sx2 = (x2 + offX) * S, sy2 = (y2 + offY) * S;
      const scx = (sx0 + sx1 + sx2) / 3;
      const scy = (sy0 + sy1 + sy2) / 3;
      const sExp = 0.8;
      const se = (vx, vy) => {
        const dl = Math.hypot(vx - scx, vy - scy) || 1;
        return [vx + ((vx - scx) / dl) * sExp, vy + ((vy - scy) / dl) * sExp];
      };
      const [e0x, e0y] = se(sx0, sy0);
      const [e1x, e1y] = se(sx1, sy1);
      const [e2x, e2y] = se(sx2, sy2);

      const bx = clamp(Math.floor(Math.min(u0, u1, u2)) - 2, 0, texW);
      const by = clamp(Math.floor(Math.min(v0, v1, v2)) - 2, 0, texH);
      const bw = clamp(Math.ceil(Math.max(u0, u1, u2)) + 2 - bx, 1, texW - bx);
      const bh = clamp(Math.ceil(Math.max(v0, v1, v2)) + 2 - by, 1, texH - by);

      shadowCtx.save();
      shadowCtx.beginPath();
      shadowCtx.moveTo(e0x, e0y);
      shadowCtx.lineTo(e1x, e1y);
      shadowCtx.lineTo(e2x, e2y);
      shadowCtx.closePath();
      shadowCtx.clip();
      shadowCtx.transform(a * S, b * S, c * S, d * S, (e + offX) * S, (f + offY) * S);
      shadowCtx.drawImage(shadeDarkCanvas, bx, by, bw, bh, bx, by, bw, bh);
      shadowCtx.restore();
    }

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = clamp(0.2 + maxZ * 0.001, 0.2, 0.3);
    ctx.drawImage(shadowCanvas, 0, 0, vw, vh);
    ctx.restore();

    // 2. Pass kain organza per-face (front & back face, shading kontur lipatan)
    for (let i = 0; i < sortedTris.length; i++) {
      const t = sortedTris[i];
      const p0 = verts[t.i0];
      const p1 = verts[t.i1];
      const p2 = verts[t.i2];
      const u0 = p0.u, v0 = p0.v, u1 = p1.u, v1 = p1.v, u2 = p2.u, v2 = p2.v;
      const denom = u0 * (v1 - v2) + u1 * (v2 - v0) + u2 * (v0 - v1);
      if (Math.abs(denom) < 1e-3) continue;

      const x0 = p0.sx, y0 = p0.sy, x1 = p1.sx, y1 = p1.sy, x2 = p2.sx, y2 = p2.sy;
      const a = (x0 * (v1 - v2) + x1 * (v2 - v0) + x2 * (v0 - v1)) / denom;
      const b = (y0 * (v1 - v2) + y1 * (v2 - v0) + y2 * (v0 - v1)) / denom;
      const c = (x0 * (u2 - u1) + x1 * (u0 - u2) + x2 * (u1 - u0)) / denom;
      const d = (y0 * (u2 - u1) + y1 * (u0 - u2) + y2 * (u1 - u0)) / denom;
      const e = (x0 * (u1 * v2 - u2 * v1) + x1 * (u2 * v0 - u0 * v2) + x2 * (u0 * v1 - u1 * v0)) / denom;
      const f = (y0 * (u1 * v2 - u2 * v1) + y1 * (u2 * v0 - u0 * v2) + y2 * (u0 * v1 - u1 * v0)) / denom;

      // Perlebar clip sangat tipis (0.45px dari titik tengah) agar tidak ada garis retak antar face
      const mcx = (x0 + x1 + x2) / 3;
      const mcy = (y0 + y1 + y2) / 3;
      const exp = 0.45;
      const ex = (vx, vy) => {
        const dl = Math.hypot(vx - mcx, vy - mcy) || 1;
        return vx + ((vx - mcx) / dl) * exp;
      };
      const ey = (vx, vy) => {
        const dl = Math.hypot(vx - mcx, vy - mcy) || 1;
        return vy + ((vy - mcy) / dl) * exp;
      };

      const bx = clamp(Math.floor(Math.min(u0, u1, u2)) - 2, 0, texW);
      const by = clamp(Math.floor(Math.min(v0, v1, v2)) - 2, 0, texH);
      const bw = clamp(Math.ceil(Math.max(u0, u1, u2)) + 2 - bx, 1, texW - bx);
      const bh = clamp(Math.ceil(Math.max(v0, v1, v2)) + 2 - by, 1, texH - by);

      // Delta pencahayaan terhadap normal datar (0,0,1) agar saat datar warna 100% asli
      const dot = t.nx * LX + t.ny * LY + t.nz * LZ;
      const tiltDelta = dot - LZ;
      const backDim = t.back ? 0.1 : 0;
      const darkAlpha = clamp((tiltDelta < 0 ? -tiltDelta * 0.62 : 0) + (1 - t.nz) * 0.24 + backDim, 0, 0.44);
      const lightAlpha = clamp(tiltDelta > 0.01 ? tiltDelta * 0.95 : 0, 0, 0.26);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(ex(x0, y0), ey(x0, y0));
      ctx.lineTo(ex(x1, y1), ey(x1, y1));
      ctx.lineTo(ex(x2, y2), ey(x2, y2));
      ctx.closePath();
      ctx.clip();
      ctx.transform(a, b, c, d, e, f);
      ctx.drawImage(texCanvas, bx, by, bw, bh, bx, by, bw, bh);
      if (darkAlpha > 0.008) {
        ctx.globalAlpha = darkAlpha;
        ctx.drawImage(shadeDarkCanvas, bx, by, bw, bh, bx, by, bw, bh);
      }
      if (lightAlpha > 0.008) {
        ctx.globalAlpha = lightAlpha;
        ctx.drawImage(shadeLightCanvas, bx, by, bw, bh, bx, by, bw, bh);
      }
      ctx.restore();
    }
  }

  function tick(now) {
    if (!isActive) {
      rafId = null;
      return;
    }
    const stillMoving = stepPhysics(now);
    render();
    if (stillMoving) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  function scheduleLoop() {
    if (!isActive || rafId !== null) return;
    rafId = requestAnimationFrame(tick);
  }

  function resetCloth() {
    if (!texturesReady || !verts.length) return;
    dragIdx = -1;
    activePointerId = null;
    clothCanvas.style.cursor = 'zoom-out';

    if (reducedMotionQuery.matches) {
      buildMesh(true);
      scheduleLoop();
      return;
    }
    resetFrom = verts.map((p) => ({ x: p.x, y: p.y, z: p.z, order: p.order }));
    resetStart = performance.now();
    isResetting = true;
    scheduleLoop();
  }

  // Event pointer (mouse & sentuh HP menyatu mulus)
  clothCanvas.addEventListener('pointerdown', (e) => {
    if (!isActive || !texturesReady) return;
    const px = e.clientX;
    const py = e.clientY;
    const hit = pickVertex(px, py);

    if (hit < 0) {
      backdropDown = { x: px, y: py, id: e.pointerId };
      return;
    }

    e.preventDefault();
    backdropDown = null;
    isResetting = false;
    dragIdx = hit;
    activePointerId = e.pointerId;
    pointerX = px;
    pointerY = py;
    grabOffX = verts[hit].sx - px;
    grabOffY = verts[hit].sy - py;

    // Angkat sudut lebih tinggi agar mudah melipat; tengah lebih lembut agar nyaman digeser
    const rect = getRestRect();
    const nx = (verts[hit].rx - (rect.left + rect.width * 0.5)) / (rect.width * 0.5);
    const ny = (verts[hit].ry - (rect.top + rect.height * 0.5)) / (rect.height * 0.5);
    const edgeFactor = clamp(Math.hypot(nx, ny), 0, 1.3);
    dragLiftTarget = 62 + edgeFactor * 44;

    liftCounter += 1;
    currentLiftOrder = liftCounter;
    verts[hit].order = currentLiftOrder;

    if (!hasMoved) {
      hasMoved = true;
      cardLightbox.classList.add('has-cloth-moved');
    }

    clothCanvas.style.cursor = 'grabbing';
    try {
      clothCanvas.setPointerCapture(e.pointerId);
    } catch (_) {
      // Abaikan pada browser lama
    }
    scheduleLoop();
  });

  clothCanvas.addEventListener('pointermove', (e) => {
    if (!isActive || !texturesReady) return;
    pointerX = e.clientX;
    pointerY = e.clientY;

    if (dragIdx >= 0 && e.pointerId === activePointerId) {
      e.preventDefault();
      scheduleLoop();
      return;
    }

    if (e.pointerType === 'mouse') {
      const hoverHit = pickVertex(e.clientX, e.clientY);
      clothCanvas.style.cursor = hoverHit >= 0 ? 'grab' : 'zoom-out';
    }
  });

  function endDrag(e) {
    if (dragIdx >= 0 && (e.pointerId === activePointerId || e.type === 'pointercancel')) {
      dragIdx = -1;
      activePointerId = null;
      clothCanvas.style.cursor = e.pointerType === 'mouse' && pickVertex(e.clientX, e.clientY) >= 0 ? 'grab' : 'zoom-out';
      scheduleLoop();
      return;
    }

    if (backdropDown && e.pointerId === backdropDown.id) {
      const dist = Math.hypot(e.clientX - backdropDown.x, e.clientY - backdropDown.y);
      backdropDown = null;
      if (dist < 6 && e.type === 'pointerup') {
        closeCardLightbox(true);
      }
    }
  }

  clothCanvas.addEventListener('pointerup', endDrag);
  clothCanvas.addEventListener('pointercancel', endDrag);

  clothCanvas.addEventListener('dblclick', (e) => {
    if (!isActive || !hasMoved) return;
    e.preventDefault();
    resetCloth();
  });

  window.addEventListener('resize', () => {
    if (!isActive) return;
    resize();
    buildMesh(!hasMoved);
    scheduleLoop();
  });

  initTextures();

  return {
    activate() {
      isActive = true;
      initTextures();
      resize();
      buildMesh(true);
      scheduleLoop();
    },
    deactivate() {
      isActive = false;
      dragIdx = -1;
      activePointerId = null;
      backdropDown = null;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    reset: resetCloth,
    hasMoved: () => hasMoved,
  };
})();

// =====================================================================
// TAMPILAN FULL-SCREEN KARTU UNDANGAN (LIGHTBOX)
// =====================================================================
function openCardLightbox() {
  if (!scene.classList.contains('is-assets-visible')) return;
  if (cardLightbox.classList.contains('is-open')) return;
  if (polaroidOverlay && polaroidOverlay.classList.contains('is-open')) return;

  cardLightbox.classList.add('is-open');
  cardLightbox.setAttribute('aria-hidden', 'false');
  syncOverlayLockState();
  organzaCloth.activate();
  cardLightboxClose.focus({ preventScroll: true });
}

function closeCardLightbox(restoreFocus = true) {
  if (!cardLightbox.classList.contains('is-open')) return;

  organzaCloth.deactivate();
  cardLightbox.classList.remove('is-open', 'has-cloth-moved');
  cardLightbox.setAttribute('aria-hidden', 'true');
  syncOverlayLockState();

  if (restoreFocus && scene.classList.contains('is-assets-visible')) {
    cardAsset.focus({ preventScroll: true });
  }
}

cardAsset.addEventListener('click', openCardLightbox);
cardAsset.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openCardLightbox();
  }
});

cardLightboxReset.addEventListener('click', () => organzaCloth.reset());
cardLightboxClose.addEventListener('click', () => closeCardLightbox(true));
cardLightbox.addEventListener('click', (e) => {
  if (e.target === cardLightbox) {
    closeCardLightbox(true);
  }
});

document.addEventListener('keydown', (e) => {
  if (!cardLightbox.classList.contains('is-open')) return;
  if (e.key === 'Escape') {
    closeCardLightbox(true);
  } else if ((e.key === 'r' || e.key === 'R') && organzaCloth.hasMoved()) {
    organzaCloth.reset();
  }
});

// =====================================================================
// POLAROID COLLAGE PILE (32 aset PNG polaroid portrait langsung)
// Daftar file dibaca dari assets/polaroid/polaroid.js (aman offline / file:///)
// atau directory listing saat dibuka lewat server HTTP / localhost.
// =====================================================================
const POLAROID_FOLDER = 'assets/polaroid/';
const POLAROID_FALLBACK_FOLDERS = ['assets/polaroid/polaroid/'];
const POLAROID_EXT_REGEX = /\.(jpe?g|png|webp|gif|avif)$/i;
const DEFAULT_POLAROID_LIST = Array.from(
  { length: 32 },
  (_, i) => `${String(i + 1).padStart(2, '0')}.png`
);
let activePolaroidFolder = POLAROID_FOLDER;
let polaroidLoadedCount = 0;

// 32-card messy pile layout sesuai Asset 172.svg (viewBox 1802.17 x 2037.01)
// x, y = titik tengah (%), r = rotasi (deg), z = urutan tumpukan (1-32), file = nama PNG pasangan
const POLAROID_LAYOUT = [
  { id:  1, file: '06.png', x:  86.09, y:  33.65, r:  113.64, z:  1 },
  { id:  2, file: '12.png', x:  83.27, y:  21.99, r:   82.47, z:  2 },
  { id:  3, file: '07.png', x:  24.34, y:  12.44, r:  -25.27, z:  3 },
  { id:  4, file: '16.png', x:  24.92, y:  60.49, r:   85.52, z:  4 },
  { id:  5, file: '11.png', x:  39.34, y:  78.98, r:   44.70, z:  5 },
  { id:  6, file: '10.png', x:  47.49, y:  91.16, r:  -88.78, z:  6 },
  { id:  7, file: '02.png', x:  14.11, y:  39.74, r: -120.37, z:  7 },
  { id:  8, file: '17.png', x:  23.25, y:  21.96, r:  -97.59, z:  8 },
  { id:  9, file: '04.png', x:  40.65, y:  60.56, r:    0.00, z:  9 },
  { id: 10, file: '32.png', x:  57.62, y:  55.93, r:  -97.64, z: 10 },
  { id: 11, file: '31.png', x:  51.46, y:  14.19, r:  -90.02, z: 11 },
  { id: 12, file: '05.png', x:  35.53, y:  15.24, r:    0.00, z: 12 },
  { id: 13, file: '30.png', x:  59.19, y:  21.33, r:  -75.78, z: 13 },
  { id: 14, file: '29.png', x:  57.42, y:  34.56, r:   84.02, z: 14 },
  { id: 15, file: '28.png', x:  61.83, y:  69.24, r:  -77.70, z: 15 },
  { id: 16, file: '13.png', x:  68.43, y:  88.88, r:  175.77, z: 16 },
  { id: 17, file: '27.png', x:  55.45, y:  81.41, r: -102.38, z: 17 },
  { id: 18, file: '26.png', x:  71.18, y:  70.82, r:   11.49, z: 18 },
  { id: 19, file: '15.png', x:  86.90, y:  67.05, r:  -16.06, z: 19 },
  { id: 20, file: '25.png', x:  80.36, y:  80.09, r:   37.60, z: 20 },
  { id: 21, file: '24.png', x:  21.00, y:  71.98, r: -114.49, z: 21 },
  { id: 22, file: '23.png', x:  76.55, y:  56.72, r:  -68.72, z: 22 },
  { id: 23, file: '22.png', x:  72.40, y:  29.74, r:    2.37, z: 23 },
  { id: 24, file: '21.png', x:  22.65, y:  51.35, r:  -91.90, z: 24 },
  { id: 25, file: '20.png', x:  59.29, y:  45.24, r:  -77.13, z: 25 },
  { id: 26, file: '03.png', x:  28.59, y:  28.34, r:  -83.66, z: 26 },
  { id: 27, file: '19.png', x:  81.48, y:  46.35, r:  -98.85, z: 27 },
  { id: 28, file: '18.png', x:  45.99, y:  29.72, r:   -9.74, z: 28 },
  { id: 29, file: '01.png', x:  25.01, y:  37.52, r:    0.00, z: 29 },
  { id: 30, file: '14.png', x:  27.83, y:  84.38, r:   37.74, z: 30 },
  { id: 31, file: '09.png', x:  38.90, y:  44.63, r:   -4.87, z: 31 },
  { id: 32, file: '08.png', x:  70.95, y:  10.62, r:  -94.85, z: 32 },
];

let polaroidPhotos = [];
let polaroidBuilt = false;
let currentPolaroidIndex = -1;
let lastPolaroidTrigger = null;
let polaroidTouchStartX = null;

// Single-face rigid polaroid drag & reset state
const POLAROID_DRAG_THRESHOLD = 5;
const polaroidCardStates = new Map();
const polaroidReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let polaroidZCounter = 33;
let hasPolaroidMoved = false;
let activePolaroidDrag = null;
let suppressPolaroidClickCard = null;
let suppressPolaroidClickTimer = null;
let suppressPolaroidBackdropUntil = 0;
let polaroidBackdropClickTimer = null;
let polaroidResetTimer = null;
let polaroidCloseResetTimer = null;

function clampPolaroidVal(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function applyPolaroidState(st, tiltDeg = 0) {
  st.el.style.setProperty('--x', `${st.x.toFixed(2)}%`);
  st.el.style.setProperty('--y', `${st.y.toFixed(2)}%`);
  st.el.style.setProperty('--r', `${st.r.toFixed(2)}deg`);
  st.el.style.setProperty('--z', String(st.z));
  st.el.style.setProperty('--drag-tilt', `${tiltDeg.toFixed(2)}deg`);
}

function getPolaroidViewportBoundsPct(pileRect) {
  if (!pileRect || pileRect.width <= 0 || pileRect.height <= 0) {
    return { minX: 4, maxX: 96, minY: 4, maxY: 96 };
  }
  const padX = Math.min(48, Math.max(24, window.innerWidth * 0.04));
  const padY = Math.min(54, Math.max(28, window.innerHeight * 0.05));
  return {
    minX: ((padX - pileRect.left) / pileRect.width) * 100,
    maxX: ((window.innerWidth - padX - pileRect.left) / pileRect.width) * 100,
    minY: ((padY - pileRect.top) / pileRect.height) * 100,
    maxY: ((window.innerHeight - padY - pileRect.top) / pileRect.height) * 100,
  };
}

function normalizePolaroidZ() {
  const ordered = Array.from(polaroidCardStates.values()).sort((a, b) => a.z - b.z);
  ordered.forEach((item, idx) => {
    item.z = idx + 1;
    item.el.style.setProperty('--z', String(item.z));
  });
  polaroidZCounter = ordered.length + 1;
}

function bringPolaroidToFront(st) {
  if (polaroidZCounter > 1400) {
    normalizePolaroidZ();
  }
  st.z = polaroidZCounter;
  polaroidZCounter += 1;
  st.el.style.setProperty('--z', String(st.z));
}

function markPolaroidMoved() {
  if (hasPolaroidMoved) return;
  hasPolaroidMoved = true;
  if (polaroidOverlay) {
    polaroidOverlay.classList.add('has-polaroid-moved');
  }
}

function stopPolaroidCoast(st) {
  if (st.rafId) {
    cancelAnimationFrame(st.rafId);
    st.rafId = 0;
  }
  st.vx = 0;
  st.vy = 0;
  st.vr = 0;
  st.el.classList.remove('is-coasting');
}

function clearPolaroidResetClasses() {
  if (polaroidResetTimer) {
    clearTimeout(polaroidResetTimer);
    polaroidResetTimer = null;
  }
  polaroidCardStates.forEach((st) => st.el.classList.remove('is-resetting'));
}

function startPolaroidCoast(st, vxPctPerMs, vyPctPerMs, vrDegPerMs) {
  stopPolaroidCoast(st);
  if (polaroidReducedMotion.matches || !polaroidPile) return;
  const speed = Math.hypot(vxPctPerMs, vyPctPerMs);
  if (speed < 0.015 && Math.abs(vrDegPerMs) < 0.004) return;

  st.vx = clampPolaroidVal(vxPctPerMs, -0.35, 0.35);
  st.vy = clampPolaroidVal(vyPctPerMs, -0.35, 0.35);
  st.vr = clampPolaroidVal(vrDegPerMs, -0.22, 0.22);
  st.el.classList.add('is-coasting');

  let lastTs = performance.now();
  const pileRect = polaroidPile.getBoundingClientRect();
  const bounds = getPolaroidViewportBoundsPct(pileRect);

  const step = (ts) => {
    const dt = Math.min(40, Math.max(1, ts - lastTs));
    lastTs = ts;

    st.x += st.vx * dt;
    st.y += st.vy * dt;
    st.r += st.vr * dt;

    if (st.x < bounds.minX) {
      st.x = bounds.minX;
      st.vx = Math.abs(st.vx) * 0.35;
    } else if (st.x > bounds.maxX) {
      st.x = bounds.maxX;
      st.vx = -Math.abs(st.vx) * 0.35;
    }
    if (st.y < bounds.minY) {
      st.y = bounds.minY;
      st.vy = Math.abs(st.vy) * 0.35;
    } else if (st.y > bounds.maxY) {
      st.y = bounds.maxY;
      st.vy = -Math.abs(st.vy) * 0.35;
    }

    const posDecay = Math.pow(0.89, dt / 16.67);
    const rotDecay = Math.pow(0.86, dt / 16.67);
    st.vx *= posDecay;
    st.vy *= posDecay;
    st.vr *= rotDecay;

    applyPolaroidState(st, 0);

    if (Math.hypot(st.vx, st.vy) < 0.004 && Math.abs(st.vr) < 0.002) {
      stopPolaroidCoast(st);
      return;
    }
    st.rafId = requestAnimationFrame(step);
  };

  st.rafId = requestAnimationFrame(step);
}

function resetPolaroidPile(instant = false) {
  if (polaroidCloseResetTimer) {
    clearTimeout(polaroidCloseResetTimer);
    polaroidCloseResetTimer = null;
  }
  if (polaroidBackdropClickTimer) {
    clearTimeout(polaroidBackdropClickTimer);
    polaroidBackdropClickTimer = null;
  }
  if (polaroidResetTimer) {
    clearTimeout(polaroidResetTimer);
    polaroidResetTimer = null;
  }
  if (activePolaroidDrag) {
    const d = activePolaroidDrag;
    activePolaroidDrag = null;
    try { d.st.el.releasePointerCapture(d.pointerId); } catch (_) {}
    d.st.el.classList.remove('is-dragging');
  }
  if (polaroidPile) {
    polaroidPile.classList.remove('is-dragging-active');
  }

  hasPolaroidMoved = false;
  if (polaroidOverlay) {
    polaroidOverlay.classList.remove('has-polaroid-moved');
  }

  let maxOrigZ = 0;
  polaroidCardStates.forEach((st) => {
    stopPolaroidCoast(st);
    st.el.classList.remove('is-dragging', 'is-coasting');
    if (st.origZ > maxOrigZ) maxOrigZ = st.origZ;
  });
  polaroidZCounter = maxOrigZ + 1;

  const animate = !instant && !polaroidReducedMotion.matches && polaroidPile;
  if (animate) {
    polaroidCardStates.forEach((st) => st.el.classList.add('is-resetting'));
    void polaroidPile.offsetWidth;
  } else {
    polaroidCardStates.forEach((st) => st.el.classList.remove('is-resetting'));
  }

  polaroidCardStates.forEach((st) => {
    st.x = st.origX;
    st.y = st.origY;
    st.r = st.origR;
    st.z = st.origZ;
    applyPolaroidState(st, 0);
  });

  if (animate) {
    polaroidResetTimer = setTimeout(() => {
      polaroidResetTimer = null;
      polaroidCardStates.forEach((st) => st.el.classList.remove('is-resetting'));
    }, 620);
  }
}

function attachPolaroidInteractions(card, st, photoIdx) {
  card.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!card.classList.contains('is-clickable')) return;
    if (polaroidLightbox && polaroidLightbox.classList.contains('is-open')) return;
    if (!polaroidPile || activePolaroidDrag) return;

    const pileRect = polaroidPile.getBoundingClientRect();
    if (pileRect.width <= 0 || pileRect.height <= 0) return;

    const cardRect = card.getBoundingClientRect();
    const leverX = clampPolaroidVal((e.clientX - (cardRect.left + cardRect.width * 0.5)) / Math.max(1, cardRect.width * 0.5), -1, 1);
    const leverY = clampPolaroidVal((e.clientY - (cardRect.top + cardRect.height * 0.5)) / Math.max(1, cardRect.height * 0.5), -1, 1);

    stopPolaroidCoast(st);
    const now = performance.now();
    activePolaroidDrag = {
      st,
      pointerId: e.pointerId,
      pileRect,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: st.x,
      startY: st.y,
      startR: st.r,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      leverX,
      leverY,
      tilt: 0,
      moved: false,
      samples: [{ x: e.clientX, y: e.clientY, t: now }],
    };

    try {
      card.setPointerCapture(e.pointerId);
    } catch (_) {
      // Abaikan pada browser lama
    }
  });

  card.addEventListener('pointermove', (e) => {
    const drag = activePolaroidDrag;
    if (!drag || drag.st !== st || e.pointerId !== drag.pointerId) return;

    const dxTotal = e.clientX - drag.startClientX;
    const dyTotal = e.clientY - drag.startClientY;

    if (!drag.moved) {
      if (Math.hypot(dxTotal, dyTotal) <= POLAROID_DRAG_THRESHOLD) return;
      drag.moved = true;
      clearPolaroidResetClasses();
      card.classList.add('is-dragging');
      if (polaroidPile) polaroidPile.classList.add('is-dragging-active');
      bringPolaroidToFront(st);
      markPolaroidMoved();
    }

    e.preventDefault();
    const bounds = getPolaroidViewportBoundsPct(drag.pileRect);
    st.x = clampPolaroidVal(
      drag.startX + (dxTotal / drag.pileRect.width) * 100,
      bounds.minX,
      bounds.maxX
    );
    st.y = clampPolaroidVal(
      drag.startY + (dyTotal / drag.pileRect.height) * 100,
      bounds.minY,
      bounds.maxY
    );

    const stepDx = e.clientX - drag.lastClientX;
    const stepDy = e.clientY - drag.lastClientY;
    drag.lastClientX = e.clientX;
    drag.lastClientY = e.clientY;

    // Gentle rigid-card twist proportional to where you grabbed the card
    const torque = (drag.leverX * stepDy - drag.leverY * stepDx) * 0.085;
    st.r += clampPolaroidVal(torque, -1.8, 1.8);

    // Subtle lag tilt while moving horizontally
    const targetTilt = clampPolaroidVal(stepDx * 0.42, -9, 9);
    drag.tilt = drag.tilt * 0.65 + targetTilt * 0.35;

    applyPolaroidState(st, drag.tilt);

    const now = performance.now();
    drag.samples.push({ x: e.clientX, y: e.clientY, t: now });
    while (drag.samples.length > 2 && now - drag.samples[0].t > 100) {
      drag.samples.shift();
    }
  });

  const endDrag = (e) => {
    const drag = activePolaroidDrag;
    if (!drag || drag.st !== st || e.pointerId !== drag.pointerId) return;
    activePolaroidDrag = null;

    try {
      if (card.hasPointerCapture && card.hasPointerCapture(e.pointerId)) {
        card.releasePointerCapture(e.pointerId);
      }
    } catch (_) {}

    card.classList.remove('is-dragging');
    if (polaroidPile) polaroidPile.classList.remove('is-dragging-active');

    if (!drag.moved) {
      applyPolaroidState(st, 0);
      return;
    }

    suppressPolaroidClickCard = card;
    if (suppressPolaroidClickTimer) clearTimeout(suppressPolaroidClickTimer);
    suppressPolaroidClickTimer = setTimeout(() => {
      if (suppressPolaroidClickCard === card) suppressPolaroidClickCard = null;
      suppressPolaroidClickTimer = null;
    }, 80);
    suppressPolaroidBackdropUntil = performance.now() + 260;

    let vxPctPerMs = 0;
    let vyPctPerMs = 0;
    let vrDegPerMs = 0;
    const now = performance.now();
    const samples = drag.samples;
    if (e.type === 'pointerup' && samples.length >= 2) {
      const oldest = samples[0];
      const newest = samples[samples.length - 1];
      const dt = newest.t - oldest.t;
      if (dt >= 12 && now - newest.t <= 65) {
        const vxPx = (newest.x - oldest.x) / dt;
        const vyPx = (newest.y - oldest.y) / dt;
        vxPctPerMs = (vxPx / drag.pileRect.width) * 100;
        vyPctPerMs = (vyPx / drag.pileRect.height) * 100;
        vrDegPerMs = (drag.leverX * vyPx - drag.leverY * vxPx) * 0.095;
      }
    }

    applyPolaroidState(st, 0);
    startPolaroidCoast(st, vxPctPerMs, vyPctPerMs, vrDegPerMs);
  };

  card.addEventListener('pointerup', endDrag);
  card.addEventListener('pointercancel', endDrag);
  card.addEventListener('lostpointercapture', endDrag);

  card.addEventListener('click', (e) => {
    if (suppressPolaroidClickCard === card) {
      suppressPolaroidClickCard = null;
      if (suppressPolaroidClickTimer) {
        clearTimeout(suppressPolaroidClickTimer);
        suppressPolaroidClickTimer = null;
      }
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (!card.classList.contains('is-clickable')) return;
    openPolaroidLightbox(photoIdx, card);
  });
}

function sanitizePolaroidFiles(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const clean = item.trim().replace(/^\.\//, '').split(/[\\/]/).pop();
    if (!clean || !POLAROID_EXT_REGEX.test(clean)) continue;
    if (seen.has(clean.toLowerCase())) continue;
    seen.add(clean.toLowerCase());
    out.push(clean);
  }
  return out;
}

function getPolaroidSrc(filename, folder = activePolaroidFolder) {
  return folder + encodeURIComponent(filename);
}

async function loadPolaroidList() {
  const fromManifest = sanitizePolaroidFiles(window.POLAROID_LIST);
  if (fromManifest.length > 0) return fromManifest;

  if (!window.location.protocol.startsWith('http')) return [];

  try {
    const res = await fetch(POLAROID_FOLDER, { cache: 'no-store' });
    if (!res.ok) return [];
    const text = await res.text();
    const doc = new DOMParser().parseFromString(text, 'text/html');
    const links = Array.from(doc.querySelectorAll('a[href]')).map((a) => {
      try {
        return decodeURIComponent(a.getAttribute('href') || '');
      } catch {
        return a.getAttribute('href') || '';
      }
    });
    return sanitizePolaroidFiles(links);
  } catch {
    return [];
  }
}

function assignPhotosToSlots(photos, slotCount) {
  if (!photos.length) return [];
  const lowerIdx = new Map(photos.map((name, i) => [name.toLowerCase(), i]));
  const allMatched =
    POLAROID_LAYOUT.length >= slotCount &&
    POLAROID_LAYOUT.slice(0, slotCount).every(
      (slot) => slot.file && lowerIdx.has(slot.file.toLowerCase())
    );
  if (allMatched) {
    return POLAROID_LAYOUT.slice(0, slotCount).map((slot) =>
      lowerIdx.get(slot.file.toLowerCase())
    );
  }
  if (photos.length >= slotCount) {
    return Array.from({ length: slotCount }, (_, i) => i);
  }
  const step = photos.length > 1 ? 1 : 0;
  return Array.from({ length: slotCount }, (_, i) =>
    step ? (i * 7 + Math.floor(i / photos.length)) % photos.length : 0
  );
}

function showPolaroidStatus(firstFile) {
  if (!polaroidPile || polaroidPile.querySelector('.polaroid-status')) return;
  const wrap = document.createElement('div');
  wrap.className = 'polaroid-status';
  wrap.setAttribute('role', 'status');

  const box = document.createElement('div');
  box.className = 'polaroid-status-box';

  const msg = document.createElement('p');
  msg.textContent = 'Foto polaroid belum terbaca. Pastikan 01.png sampai 32.png diekstrak langsung ke folder:';

  const code = document.createElement('code');
  code.textContent = `undangan/${POLAROID_FOLDER}${firstFile || '01.png'}`;

  box.appendChild(msg);
  box.appendChild(code);
  wrap.appendChild(box);
  polaroidPile.appendChild(wrap);
}

function renderPolaroidPile(photos) {
  if (!polaroidPile) return;
  polaroidCardStates.forEach((st) => stopPolaroidCoast(st));
  polaroidCardStates.clear();
  hasPolaroidMoved = false;
  polaroidZCounter = POLAROID_LAYOUT.length + 1;
  if (polaroidOverlay) polaroidOverlay.classList.remove('has-polaroid-moved');
  polaroidPhotos = photos;
  polaroidPile.innerHTML = '';
  polaroidLoadedCount = 0;

  if (!photos.length) {
    showPolaroidStatus('01.png');
    return;
  }

  const slotToPhotoIdx = assignPhotosToSlots(photos, POLAROID_LAYOUT.length);
  const totalSlots = POLAROID_LAYOUT.length;
  let failedCount = 0;
  const frag = document.createDocumentFragment();

  POLAROID_LAYOUT.forEach((slot, idx) => {
    const photoIdx = slotToPhotoIdx[idx];
    const filename = photos[photoIdx];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'polaroid-card is-clickable';
    card.style.setProperty('--x', `${slot.x}%`);
    card.style.setProperty('--y', `${slot.y}%`);
    card.style.setProperty('--r', `${slot.r}deg`);
    card.style.setProperty('--z', String(slot.z));
    card.style.setProperty('--drag-tilt', '0deg');
    card.dataset.slotId = String(slot.id);
    card.dataset.photoIndex = String(photoIdx);
    card.setAttribute('aria-label', `Drag to scatter or click to view polaroid ${photoIdx + 1} of ${photos.length}`);

    const cardState = {
      el: card,
      origX: slot.x,
      origY: slot.y,
      origR: slot.r,
      origZ: slot.z,
      x: slot.x,
      y: slot.y,
      r: slot.r,
      z: slot.z,
      vx: 0,
      vy: 0,
      vr: 0,
      rafId: 0,
    };
    polaroidCardStates.set(slot.id, cardState);
    attachPolaroidInteractions(card, cardState, photoIdx);

    const img = document.createElement('img');
    img.alt = `Khairy and Indah polaroid ${photoIdx + 1}`;
    img.draggable = false;

    const foldersToTry = [POLAROID_FOLDER, ...POLAROID_FALLBACK_FOLDERS];
    let attemptIdx = 0;

    img.addEventListener('load', () => {
      polaroidLoadedCount += 1;
      activePolaroidFolder = foldersToTry[attemptIdx] || POLAROID_FOLDER;
      const oldStatus = polaroidPile.querySelector('.polaroid-status');
      if (oldStatus) oldStatus.remove();
    });

    img.addEventListener('error', () => {
      attemptIdx += 1;
      if (attemptIdx < foldersToTry.length) {
        img.src = getPolaroidSrc(filename, foldersToTry[attemptIdx]);
        return;
      }
      img.remove();
      card.classList.remove('is-clickable');
      card.setAttribute('aria-disabled', 'true');
      card.setAttribute('tabindex', '-1');
      failedCount += 1;
      if (polaroidLoadedCount === 0 && failedCount >= totalSlots) {
        polaroidBuilt = false;
        showPolaroidStatus(photos[0]);
      }
    });

    img.src = getPolaroidSrc(filename, foldersToTry[0]);
    card.appendChild(img);
    frag.appendChild(card);
  });

  polaroidPile.appendChild(frag);
}

async function initPolaroidPile() {
  if (polaroidBuilt && polaroidLoadedCount > 0) return;
  if (polaroidBuilt && polaroidPile && polaroidPile.querySelector('.polaroid-card img')) return;
  polaroidBuilt = true;

  const fromManifest = sanitizePolaroidFiles(window.POLAROID_LIST);
  if (fromManifest.length > 0) {
    renderPolaroidPile(fromManifest);
    return;
  }

  const discovered = await loadPolaroidList();
  if (discovered.length > 0) {
    renderPolaroidPile(discovered);
    return;
  }

  // Fallback jika polaroid.js belum tertimpa / masih kosong / dibuka lewat file:///
  renderPolaroidPile(DEFAULT_POLAROID_LIST);
}

function openPolaroidOverlay() {
  if (!polaroidOverlay || !scene.classList.contains('is-assets-visible')) return;
  if (polaroidOverlay.classList.contains('is-open')) return;
  if (cardLightbox.classList.contains('is-open')) return;

  if (polaroidCloseResetTimer) {
    clearTimeout(polaroidCloseResetTimer);
    polaroidCloseResetTimer = null;
  }
  initPolaroidPile();
  polaroidOverlay.classList.add('is-open');
  polaroidOverlay.setAttribute('aria-hidden', 'false');
  syncOverlayLockState();
  if (polaroidOverlayClose) {
    polaroidOverlayClose.focus({ preventScroll: true });
  }
}

function closePolaroidOverlay(restoreFocus = true) {
  if (!polaroidOverlay || !polaroidOverlay.classList.contains('is-open')) return;

  if (polaroidBackdropClickTimer) {
    clearTimeout(polaroidBackdropClickTimer);
    polaroidBackdropClickTimer = null;
  }
  polaroidOverlay.classList.remove('is-open', 'has-polaroid-moved');
  polaroidOverlay.setAttribute('aria-hidden', 'true');
  syncOverlayLockState();

  if (polaroidCloseResetTimer) clearTimeout(polaroidCloseResetTimer);
  polaroidCloseResetTimer = setTimeout(() => {
    polaroidCloseResetTimer = null;
    if (!polaroidOverlay.classList.contains('is-open')) {
      resetPolaroidPile(true);
    }
  }, 340);

  if (restoreFocus && photostripAsset && scene.classList.contains('is-assets-visible')) {
    photostripAsset.focus({ preventScroll: true });
  }
}

if (photostripAsset && polaroidOverlay) {
  photostripAsset.addEventListener('click', openPolaroidOverlay);
  photostripAsset.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openPolaroidOverlay();
    }
  });

  if (polaroidOverlayReset) {
    polaroidOverlayReset.addEventListener('click', () => resetPolaroidPile(false));
  }

  if (polaroidOverlayClose) {
    polaroidOverlayClose.addEventListener('click', () => closePolaroidOverlay(true));
  }

  // Klik area plum kosong menutup overlay (atau tunggu sebentar bila sedang teracak agar dobel klik bisa merapikan)
  polaroidOverlay.addEventListener('click', (e) => {
    if (
      e.target.closest('.polaroid-card') ||
      e.target.closest('.polaroid-overlay-close') ||
      e.target.closest('.polaroid-overlay-reset') ||
      e.target.closest('.polaroid-status-box')
    ) {
      return;
    }
    if (performance.now() < suppressPolaroidBackdropUntil) return;

    if (!hasPolaroidMoved) {
      closePolaroidOverlay(true);
      return;
    }

    if (polaroidBackdropClickTimer) {
      clearTimeout(polaroidBackdropClickTimer);
      polaroidBackdropClickTimer = null;
      return;
    }
    polaroidBackdropClickTimer = setTimeout(() => {
      polaroidBackdropClickTimer = null;
      closePolaroidOverlay(true);
    }, 240);
  });

  // Dobel klik area plum kosong merapikan kembali tumpukan polaroid
  polaroidOverlay.addEventListener('dblclick', (e) => {
    if (!hasPolaroidMoved) return;
    if (
      e.target.closest('.polaroid-card') ||
      e.target.closest('.polaroid-overlay-close') ||
      e.target.closest('.polaroid-overlay-reset') ||
      e.target.closest('.polaroid-status-box')
    ) {
      return;
    }
    if (polaroidBackdropClickTimer) {
      clearTimeout(polaroidBackdropClickTimer);
      polaroidBackdropClickTimer = null;
    }
    e.preventDefault();
    resetPolaroidPile(false);
  });

  // Esc menutup overlay; R merapikan tumpukan saat sudah digeser
  document.addEventListener('keydown', (e) => {
    if (!polaroidOverlay.classList.contains('is-open')) return;
    if (polaroidLightbox && polaroidLightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      closePolaroidOverlay(true);
    } else if ((e.key === 'r' || e.key === 'R') && hasPolaroidMoved) {
      resetPolaroidPile(false);
    }
  });

  // Pastikan kartu yang sudah diacak tetap terjangkau saat ukuran layar / orientasi berubah
  window.addEventListener('resize', () => {
    if (!polaroidOverlay.classList.contains('is-open') || !hasPolaroidMoved || !polaroidPile) return;
    const pileRect = polaroidPile.getBoundingClientRect();
    if (pileRect.width <= 0 || pileRect.height <= 0) return;
    const bounds = getPolaroidViewportBoundsPct(pileRect);
    polaroidCardStates.forEach((st) => {
      stopPolaroidCoast(st);
      const nx = clampPolaroidVal(st.x, bounds.minX, bounds.maxX);
      const ny = clampPolaroidVal(st.y, bounds.minY, bounds.maxY);
      if (nx !== st.x || ny !== st.y) {
        st.x = nx;
        st.y = ny;
        applyPolaroidState(st, 0);
      }
    });
  });
}

function updatePolaroidLightboxView() {
  if (!polaroidPhotos.length || currentPolaroidIndex < 0) return;
  const total = polaroidPhotos.length;
  const safeIdx = ((currentPolaroidIndex % total) + total) % total;
  currentPolaroidIndex = safeIdx;

  polaroidLightboxImg.src = getPolaroidSrc(polaroidPhotos[safeIdx]);
  polaroidLightboxImg.alt = `Khairy and Indah photo ${safeIdx + 1} of ${total}`;
  polaroidLightboxCounter.textContent = `${safeIdx + 1} / ${total}`;

  const showNav = total > 1;
  polaroidLightboxPrev.hidden = !showNav;
  polaroidLightboxNext.hidden = !showNav;
}

function openPolaroidLightbox(index, triggerEl = null) {
  if (!polaroidPhotos.length || !polaroidLightbox) return;
  lastPolaroidTrigger = triggerEl || document.activeElement;
  currentPolaroidIndex = index;
  updatePolaroidLightboxView();

  polaroidLightbox.classList.add('is-open');
  polaroidLightbox.setAttribute('aria-hidden', 'false');
  syncOverlayLockState();
  polaroidLightboxClose.focus({ preventScroll: true });
}

function closePolaroidLightbox(restoreFocus = true) {
  if (!polaroidLightbox || !polaroidLightbox.classList.contains('is-open')) return;
  polaroidLightbox.classList.remove('is-open');
  polaroidLightbox.setAttribute('aria-hidden', 'true');
  syncOverlayLockState();

  if (restoreFocus && lastPolaroidTrigger && typeof lastPolaroidTrigger.focus === 'function') {
    lastPolaroidTrigger.focus({ preventScroll: true });
  }
  lastPolaroidTrigger = null;
}

function stepPolaroidLightbox(delta) {
  if (polaroidPhotos.length < 2) return;
  currentPolaroidIndex += delta;
  updatePolaroidLightboxView();
}

if (polaroidLightbox) {
  polaroidLightboxClose.addEventListener('click', () => closePolaroidLightbox(true));
  polaroidLightboxPrev.addEventListener('click', () => stepPolaroidLightbox(-1));
  polaroidLightboxNext.addEventListener('click', () => stepPolaroidLightbox(1));
  polaroidLightbox.addEventListener('click', (e) => {
    if (e.target === polaroidLightbox) {
      closePolaroidLightbox(true);
    }
  });
  polaroidLightbox.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      polaroidTouchStartX = e.touches[0].clientX;
    }
  }, { passive: true });
  polaroidLightbox.addEventListener('touchend', (e) => {
    if (polaroidTouchStartX === null || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - polaroidTouchStartX;
    polaroidTouchStartX = null;
    if (Math.abs(dx) > 48) {
      stepPolaroidLightbox(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  document.addEventListener('keydown', (e) => {
    if (!polaroidLightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') {
      closePolaroidLightbox(true);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepPolaroidLightbox(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepPolaroidLightbox(1);
    }
  });
}


// =====================================================================
// RSVP FORM & WISHES (di bawah Countdown, aktif setelah amplop dibuka)
// URL Web App Google Apps Script dibaca otomatis dari apps-script/api.js
// (lalu cadangan apps-script/API.txt di http/https, atau RSVP_SCRIPT_URL).
// Respons JSON divalidasi ketat (ok === true) agar error
// Apps Script atau halaman login tidak dianggap terkirim.
// =====================================================================
const RSVP_STORAGE_KEY = 'khairy_indah_rsvp_entries';
const RSVP_MIN_GUESTS = 1;
const RSVP_MAX_GUESTS = 20;

let rsvpLastPresentGuests = 1;
let rsvpRemoteLoaded = false;
let rsvpCachedEntries = [];
let rsvpUrlPromise = null;
let rsvpFileProtocolNoticed = false;

function extractRsvpApiUrl(rawText) {
  if (!rawText) return '';
  const cleaned = String(rawText).replace(/^\uFEFF/, '');
  const lines = cleaned.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;

    // Izinkan format URL langsung maupun "API_URL=https://..." / "URL: https://..."
    let candidate = line.replace(/^[A-Za-z0-9_\-\s]*[=:]\s*(?=https?:\/\/)/i, '').trim();
    candidate = candidate.replace(/^['"]+|['"]+$/g, '').trim();

    if (!/^https:\/\/\S+$/i.test(candidate)) continue;
    if (/(PASTE_|YOUR_|XXXX|CONTOH|DISINI|EXAMPLE)/i.test(candidate)) continue;

    if (/\/dev(?:[?#]|$)/i.test(candidate)) {
      console.warn('RSVP API URL berakhiran /dev. Gunakan URL deployment /exec agar bisa diakses tamu.');
    }
    return candidate;
  }

  return '';
}

async function resolveRsvpScriptUrl() {
  // 1) Prioritas utama: window.RSVP_API_URL dari ../apps-script/api.js (jalan di file:/// & web).
  const apiJsRaw = typeof window.RSVP_API_URL === 'string' ? window.RSVP_API_URL : '';
  const fromApiJs = extractRsvpApiUrl(apiJsRaw);
  if (fromApiJs) return fromApiJs;

  const fallback = extractRsvpApiUrl(RSVP_SCRIPT_URL);
  const isHttp = window.location.protocol === 'http:' || window.location.protocol === 'https:';

  if (!isHttp) {
    if (!fallback && !rsvpFileProtocolNoticed) {
      rsvpFileProtocolNoticed = true;
      console.warn(
        'RSVP belum tersambung ke Google Sheets: isi window.RSVP_API_URL di apps-script/api.js '
        + '(mode file:/// tidak bisa membaca apps-script/API.txt karena batasan CORS browser).'
      );
    }
    return fallback;
  }

  // 2) Cadangan untuk http/https: baca ../apps-script/API.txt jika api.js belum diisi.
  if (!rsvpUrlPromise) {
    rsvpUrlPromise = (async () => {
      try {
        const sep = RSVP_API_TXT_PATH.includes('?') ? '&' : '?';
        const res = await fetch(`${RSVP_API_TXT_PATH}${sep}t=${Date.now()}`, {
          method: 'GET',
          cache: 'no-store',
        });
        if (res.ok) {
          const text = await res.text();
          const parsedUrl = extractRsvpApiUrl(text);
          if (parsedUrl) return parsedUrl;
        } else {
          console.warn(`Gagal membaca ${RSVP_API_TXT_PATH} (HTTP ${res.status}). Pastikan folder apps-script/ ikut di-upload.`);
        }
      } catch (err) {
        console.warn(`Gagal memuat ${RSVP_API_TXT_PATH}:`, err);
      }
      if (!fallback) {
        console.warn('RSVP belum tersambung ke Google Sheets: isi apps-script/api.js atau apps-script/API.txt.');
      }
      return fallback;
    })();
  }

  return rsvpUrlPromise;
}

function clampRsvpGuests(value) {
  const num = parseInt(String(value).trim(), 10);
  if (Number.isNaN(num)) return RSVP_MIN_GUESTS;
  return Math.max(RSVP_MIN_GUESTS, Math.min(RSVP_MAX_GUESTS, num));
}

function getSelectedAttendance() {
  if (!rsvpForm) return '';
  const checked = rsvpForm.querySelector('input[name="attendance"]:checked');
  return checked ? checked.value : '';
}

function syncRsvpGuestAvailability() {
  if (!rsvpGuestField || !rsvpGuests || !rsvpGuestMinus || !rsvpGuestPlus) return;
  const attendance = getSelectedAttendance();
  const isAbsent = attendance === 'Absent';

  if (isAbsent) {
    if (!rsvpGuests.disabled) {
      rsvpLastPresentGuests = clampRsvpGuests(rsvpGuests.value);
    }
    rsvpGuests.value = '0';
    rsvpGuests.disabled = true;
    rsvpGuestMinus.disabled = true;
    rsvpGuestPlus.disabled = true;
    rsvpGuestField.classList.add('is-disabled');
  } else {
    if (rsvpGuests.disabled || rsvpGuests.value === '0') {
      rsvpGuests.value = String(clampRsvpGuests(rsvpLastPresentGuests));
    }
    rsvpGuests.disabled = false;
    rsvpGuestMinus.disabled = false;
    rsvpGuestPlus.disabled = false;
    rsvpGuestField.classList.remove('is-disabled');
  }
}

function autoResizeRsvpTextarea() {
  if (!rsvpWishes) return;
  rsvpWishes.style.height = 'auto';
  rsvpWishes.style.height = `${Math.min(168, Math.max(38, rsvpWishes.scrollHeight))}px`;
}

function setRsvpFeedback(message, isError = false) {
  if (!rsvpFeedback) return;
  if (!message) {
    rsvpFeedback.hidden = true;
    rsvpFeedback.textContent = '';
    rsvpFeedback.classList.remove('is-error');
    return;
  }
  rsvpFeedback.textContent = message;
  rsvpFeedback.classList.toggle('is-error', isError);
  rsvpFeedback.hidden = false;
}

function readLocalRsvpEntries() {
  try {
    const raw = window.localStorage.getItem(RSVP_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalRsvpEntry(entry) {
  const list = readLocalRsvpEntries();
  list.unshift(entry);
  const trimmed = list.slice(0, 100);
  try {
    window.localStorage.setItem(RSVP_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Abaikan jika penyimpanan browser dibatasi (private mode / kuota penuh)
  }
  return trimmed;
}

function parseJsonSafely(rawText) {
  if (!rawText) return null;
  try {
    return JSON.parse(rawText);
  } catch {
    return null;
  }
}

function renderRsvpWishes(entries) {
  if (!rsvpWishesWrap || !rsvpWishesList) return;
  const visible = (Array.isArray(entries) ? entries : []).filter(
    (item) => item && typeof item.name === 'string' && item.wishes && String(item.wishes).trim()
  );

  rsvpWishesList.innerHTML = '';
  if (!visible.length) {
    rsvpWishesWrap.hidden = true;
    return;
  }

  const frag = document.createDocumentFragment();
  visible.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'rsvp-wish-item';

    const head = document.createElement('div');
    head.className = 'rsvp-wish-head';

    const nameEl = document.createElement('span');
    nameEl.className = 'rsvp-wish-name';
    nameEl.textContent = item.name.trim();

    head.appendChild(nameEl);

    if (item.attendance === 'Present' || item.attendance === 'Absent') {
      const badge = document.createElement('span');
      badge.className = 'rsvp-wish-badge';
      badge.textContent = item.attendance;
      head.appendChild(badge);
    }

    const msg = document.createElement('p');
    msg.className = 'rsvp-wish-text';
    msg.textContent = String(item.wishes).trim();

    li.appendChild(head);
    li.appendChild(msg);
    frag.appendChild(li);
  });

  rsvpWishesList.appendChild(frag);
  rsvpWishesWrap.hidden = false;
}

async function loadRsvpWishes(forceRefresh = false) {
  if (!rsvpWishesWrap || !rsvpWishesList) return;
  const scriptUrl = await resolveRsvpScriptUrl();

  if (!scriptUrl) {
    rsvpCachedEntries = readLocalRsvpEntries();
    renderRsvpWishes(rsvpCachedEntries);
    return;
  }

  if (rsvpRemoteLoaded && !forceRefresh) {
    renderRsvpWishes(rsvpCachedEntries);
    return;
  }

  const sep = scriptUrl.includes('?') ? '&' : '?';
  const url = `${scriptUrl}${sep}t=${Date.now()}`;

  try {
    const res = await fetch(url, { method: 'GET', redirect: 'follow' });
    const rawText = await res.text();
    const data = parseJsonSafely(rawText);

    if (!res.ok || !data || data.ok === false) {
      throw new Error((data && data.error) || 'Invalid response from RSVP sheet');
    }

    const list = Array.isArray(data)
      ? data
      : Array.isArray(data.entries)
        ? data.entries
        : Array.isArray(data.wishes)
          ? data.wishes
          : null;

    if (list) {
      rsvpRemoteLoaded = true;
      rsvpCachedEntries = list;
      renderRsvpWishes(list);
      return;
    }
  } catch (err) {
    console.warn('Gagal memuat ucapan dari Google Sheets:', err);
  }

  if (!rsvpRemoteLoaded && !rsvpCachedEntries.length) {
    rsvpCachedEntries = readLocalRsvpEntries();
  }
  renderRsvpWishes(rsvpCachedEntries);
}

if (rsvpForm) {
  rsvpForm.querySelectorAll('input[name="attendance"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      syncRsvpGuestAvailability();
      setRsvpFeedback('');
    });
  });

  if (rsvpGuestMinus && rsvpGuests) {
    rsvpGuestMinus.addEventListener('click', () => {
      if (rsvpGuests.disabled) return;
      const next = clampRsvpGuests(Number(rsvpGuests.value) - 1);
      rsvpGuests.value = String(next);
      rsvpLastPresentGuests = next;
    });
  }

  if (rsvpGuestPlus && rsvpGuests) {
    rsvpGuestPlus.addEventListener('click', () => {
      if (rsvpGuests.disabled) return;
      const next = clampRsvpGuests(Number(rsvpGuests.value) + 1);
      rsvpGuests.value = String(next);
      rsvpLastPresentGuests = next;
    });
  }

  if (rsvpGuests) {
    rsvpGuests.addEventListener('blur', () => {
      if (rsvpGuests.disabled) return;
      const next = clampRsvpGuests(rsvpGuests.value);
      rsvpGuests.value = String(next);
      rsvpLastPresentGuests = next;
    });
  }

  if (rsvpWishes) {
    rsvpWishes.addEventListener('input', autoResizeRsvpTextarea);
    autoResizeRsvpTextarea();
  }

  rsvpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = rsvpName ? rsvpName.value.trim() : '';
    const attendance = getSelectedAttendance();
    const wishes = rsvpWishes ? rsvpWishes.value.trim() : '';

    if (!name) {
      setRsvpFeedback('Please enter your name.', true);
      if (rsvpName) rsvpName.focus();
      return;
    }

    if (!attendance) {
      setRsvpFeedback('Please let us know if you will be joining us.', true);
      const firstRadio = rsvpForm.querySelector('input[name="attendance"]');
      if (firstRadio) firstRadio.focus();
      return;
    }

    const guests = attendance === 'Present'
      ? clampRsvpGuests(rsvpGuests ? rsvpGuests.value : 1)
      : 0;

    if (attendance === 'Present' && rsvpGuests) {
      rsvpGuests.value = String(guests);
      rsvpLastPresentGuests = guests;
    }

    const entry = {
      name,
      attendance,
      guests,
      wishes,
      timestamp: new Date().toISOString(),
    };

    if (rsvpSubmit) {
      rsvpSubmit.disabled = true;
      rsvpSubmit.textContent = 'Sending...';
    }
    setRsvpFeedback('');

    const scriptUrl = await resolveRsvpScriptUrl();

    let sentRemote = false;
    let savedEntry = entry;
    let serverError = '';

    if (scriptUrl) {
      try {
        const res = await fetch(scriptUrl, {
          method: 'POST',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(entry),
        });
        const rawText = await res.text();
        const result = parseJsonSafely(rawText);

        if (res.ok && result && result.ok === true) {
          sentRemote = true;
          if (result.entry && typeof result.entry === 'object') {
            savedEntry = result.entry;
          }
        } else {
          serverError = (result && result.error) || (res.ok ? 'Respons bukan JSON valid (pastikan akses Web App diset Anyone)' : `HTTP ${res.status}`);
        }
      } catch (err) {
        sentRemote = false;
        serverError = err && err.message ? err.message : 'Network error';
      }
    }

    if (sentRemote) {
      rsvpCachedEntries = [savedEntry, ...rsvpCachedEntries].slice(0, 100);
      renderRsvpWishes(rsvpCachedEntries);
      if (!rsvpRemoteLoaded) {
        loadRsvpWishes(true);
      }
    } else {
      const localList = saveLocalRsvpEntry(entry);
      if (!rsvpRemoteLoaded) {
        rsvpCachedEntries = localList;
      } else {
        rsvpCachedEntries = [entry, ...rsvpCachedEntries].slice(0, 100);
      }
      renderRsvpWishes(rsvpCachedEntries);
    }

    if (rsvpSubmit) {
      rsvpSubmit.disabled = false;
      rsvpSubmit.textContent = 'Send RSVP';
    }

    rsvpForm.reset();
    rsvpLastPresentGuests = 1;
    if (rsvpGuests) rsvpGuests.value = '1';
    syncRsvpGuestAvailability();
    autoResizeRsvpTextarea();

    if (!scriptUrl) {
      console.warn('RSVP tidak dikirim ke Google Sheets karena URL /exec belum terbaca dari apps-script/api.js atau API.txt.');
      setRsvpFeedback(
        `Thank you, ${name}. Saved on this device only (Google Sheets URL not loaded).`,
        true
      );
    } else if (!sentRemote) {
      console.warn('RSVP gagal terkirim ke Google Sheets:', serverError);
      setRsvpFeedback(
        `Thank you, ${name}. Saved on this device (could not sync to Google Sheets).`,
        true
      );
    } else {
      setRsvpFeedback(`Thank you, ${name}! Your RSVP has been received.`);
    }
  });
}
