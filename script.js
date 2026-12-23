const tabs  = [...document.querySelectorAll('nav button')];
const pages = [...document.querySelectorAll('.stage > section')];
let current = 0;
let choice = 'a';   // which gift was opened: 'a', 'b' or 'c'

/* ---------- music elements (the page keeps working even if one is missing) ---------- */
// The song clip on page 7 is ONLY ever started by the Play button.
// Background music is a separate, optional feature: false = it never plays.
const BACKGROUND_MUSIC = false;

const bgm = document.getElementById('bgm');
const clip = document.getElementById('clip');
const playBtn = document.getElementById('playBtn') || document.querySelector('.player button');   // the ▶ button
const bar = document.getElementById('bar') || document.querySelector('.player .bar');
const barFill = bar && bar.querySelector('i');
const vinyl = document.getElementById('vinyl');
const playerEl = document.querySelector('.player');
const clipStart = playerEl ? Number(playerEl.dataset.start) || 0 : 0;
const clipEnd = playerEl ? Number(playerEl.dataset.end) || 0 : 0;   // 0 = until the file ends

function show(i) {
  current = Math.max(0, Math.min(i, tabs.length - 1));
  pages.forEach(p => {
    const rightStep = Number(p.dataset.step) === current;
    const rightGift = !p.dataset.choice || p.dataset.choice === choice;
    p.classList.toggle('active', rightStep && rightGift);
  });
  tabs.forEach((t, n) => t.setAttribute('aria-selected', n === current));
  if (current !== 6 && clip) clip.pause();   // leaving the song page pauses the clip (never starts anything)
  // if the nav scrolled out of view (long pages / phones), bring it back
  const nav = document.querySelector('nav');
  if (nav.getBoundingClientRect().top < 0) nav.scrollIntoView({ block: 'start', behavior: 'smooth' });
}

// tabs jump to their own page (Message, Memories and Moments show the last opened gift)
tabs.forEach((t, i) => t.addEventListener('click', () => show(i)));
// each gift remembers its letter, then opens the Message page
document.querySelectorAll('[data-pick]').forEach(b => b.addEventListener('click', () => {
  choice = b.dataset.pick;
  show(2);
}));
// every "Next" / envelope goes to the very next page
document.querySelectorAll('[data-action="next"]').forEach(b => b.addEventListener('click', () => show(current + 1)));
document.querySelectorAll('[data-action="restart"]').forEach(b => b.addEventListener('click', () => {
  choice = 'a';
  spoils.forEach(c => { c.classList.remove('open'); c.setAttribute('aria-pressed', 'false'); });
  show(0);
}));

// honorable mentions: tap a heart card to reveal its photo (with a little heart burst)
const spoils = [...document.querySelectorAll('.spoil')];
spoils.forEach(c => c.addEventListener('click', () => {
  if (c.classList.contains('open')) return;
  c.classList.add('open');
  c.setAttribute('aria-pressed', 'true');
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2, r = 50 + Math.random() * 25;
    const h = Object.assign(document.createElement('span'), { className: 'burst', textContent: '♥' });
    h.style.setProperty('--dx', Math.cos(a) * r + 'px');
    h.style.setProperty('--dy', Math.sin(a) * r + 'px');
    c.append(h);
    setTimeout(() => h.remove(), 950);
  }
}));

/* ---------- song clip: plays ONLY when the Play button is clicked ---------- */
// if the button exists but the <audio id="clip"> tag is missing from index.html, say so instead of doing nothing
if (playBtn && !clip) playBtn.addEventListener('click', () => alert('No song is attached: add <audio id="clip" src="our-song.mp3"></audio> to index.html (just above the script tag).'));
// tells you on screen if a song file can't be found
function audioProblem(el, label) {
  el.addEventListener('error', () => alert(label + " can't load. Check that the file is in the right place and the name in index.html matches it exactly: " + el.getAttribute('src')));
}

if (clip && playBtn) {
  audioProblem(clip, 'The song clip');
  clip.autoplay = false;   // never autoplay, whatever the HTML says
  clip.pause();

  // the button and the vinyl always mirror the REAL state of the audio
  const sync = () => {
    const playing = !clip.paused && !clip.ended;
    playBtn.textContent = playing ? '❚❚' : '▶';
    playBtn.setAttribute('aria-label', playing ? 'Pause the clip' : 'Play the clip');
    if (vinyl) vinyl.classList.toggle('paused', !playing);
  };
  ['play', 'playing', 'pause', 'ended', 'emptied', 'error'].forEach(ev => clip.addEventListener(ev, sync));

  // the one and only place the clip is started
  playBtn.addEventListener('click', () => {
    if (!clip.paused) { clip.pause(); return; }                       // Pause: stops right there
    if (clip.currentTime < clipStart || (clipEnd && clip.currentTime >= clipEnd)) clip.currentTime = clipStart;
    clip.play().catch(sync);                                          // Play: continues from where it was
  });

  clip.addEventListener('ended', () => { clip.currentTime = clipStart; sync(); });
  clip.addEventListener('timeupdate', () => {
    const end = clipEnd || clip.duration;
    if (!isFinite(end) || !barFill) return;
    barFill.style.width = Math.max(0, Math.min(100, (clip.currentTime - clipStart) / (end - clipStart) * 100)) + '%';
    if (clipEnd && clip.currentTime >= clipEnd) { clip.pause(); clip.currentTime = clipStart; }
  });
  if (bar) bar.addEventListener('click', e => {      // tap the bar to jump inside the clip (does not start playback)
    const end = clipEnd || clip.duration;
    if (!isFinite(end)) return;
    const r = bar.getBoundingClientRect();
    clip.currentTime = clipStart + (e.clientX - r.left) / r.width * (end - clipStart);
  });
  sync();
}

/* ---------- optional background music (off unless BACKGROUND_MUSIC = true) ---------- */
// Completely independent of the song clip: playing or pausing the clip never touches it.
if (bgm) {
  bgm.autoplay = false;
  bgm.volume = 0.5;
  if (!BACKGROUND_MUSIC) {
    bgm.pause(); bgm.removeAttribute('src'); bgm.removeAttribute('preload'); bgm.load();
  } else {
    audioProblem(bgm, 'The background music');
    const startBgm = () => { bgm.play().catch(() => {}); removeEventListener('click', startBgm); };
    addEventListener('click', startBgm);   // browsers only allow sound after a click
  }
}

show(0);

/* ---------- cursor effect: mouse devices only (never on phones/tablets) ---------- */
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const root = document.documentElement;
  const dot  = Object.assign(document.createElement('div'), { className: 'cursor-dot' });
  const ring = Object.assign(document.createElement('div'), { className: 'cursor-ring', innerHTML: '<i></i>' });
  document.body.append(ring, dot);
  root.classList.add('has-cursor');

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clickable = 'button, a, [role="tab"], .polaroid, .vinyl, .spoil';
  let x = -100, y = -100, rx = x, ry = y;

  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    x = e.clientX; y = e.clientY;
    dot.style.transform = `translate(${x}px,${y}px)`;
    dot.classList.add('on'); ring.classList.add('on');
    ring.classList.toggle('big', !!e.target.closest(clickable));
  });
  addEventListener('pointerdown', () => ring.classList.add('press'));
  addEventListener('pointerup',   () => ring.classList.remove('press'));
  document.addEventListener('mouseleave', () => { dot.classList.remove('on'); ring.classList.remove('on'); });

  (function loop() {
    const k = reduce ? 1 : 0.18;
    rx += (x - rx) * k; ry += (y - ry) * k;
    ring.style.transform = `translate(${rx}px,${ry}px)`;
    requestAnimationFrame(loop);
  })();
}