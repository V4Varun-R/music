const audio = document.getElementById('audio');
const $ = id => document.getElementById(id);
const listEl = $('list'), playBtn = $('play'), seek = $('seek'), disc = $('disc');
let tracks = [], index = 0;

const driveUrls = id => [
  `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`,
  `https://drive.google.com/uc?export=download&id=${id}`
];
let attempt = 0, wantPlay = false;
const drivePreview = id => `https://drive.google.com/file/d/${id}/preview`;
const srcFor = t => t.driveId ? driveUrls(t.driveId)[0] : t.url;

function hideFallback() { $('fallback').hidden = true; $('driveFrame').src = 'about:blank'; }
function showFallback(t) {
  if (!t.driveId) return;
  $('driveFrame').src = drivePreview(t.driveId);
  $('fallback').hidden = false;
}

const fmt = s => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';

async function init() {
  try {
    const res = await fetch('songs.json');
    tracks = await res.json();
  } catch (e) {
    $('nowTitle').textContent = 'Could not load songs.json';
    return;
  }
  if (!tracks.length) {
    $('empty').hidden = false;
    $('nowTitle').textContent = 'Nothing here yet';
    return;
  }
  renderList();
  load(0);
}

function renderList() {
  listEl.innerHTML = '';
  tracks.forEach((t, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.className = 'track';
    b.innerHTML = '<span class="t-title"></span><span class="t-meta"></span>';
    b.querySelector('.t-title').textContent = t.title;
    b.querySelector('.t-meta').textContent = t.year || '';
    b.addEventListener('click', () => { load(i); play(); });
    li.appendChild(b);
    listEl.appendChild(li);
  });
}

function load(i) {
  index = (i + tracks.length) % tracks.length;
  const t = tracks[index];
  hideFallback();
  attempt = 0; wantPlay = false;
  audio.src = srcFor(t);
  $('nowTitle').textContent = t.title;
  $('nowMeta').textContent = [t.album, t.year].filter(Boolean).join(', ');
  $('discLabel').style.backgroundImage = t.cover ? `url("${t.cover}")` : '';
  document.querySelectorAll('.track').forEach((el, n) => el.classList.toggle('active', n === index));
  seek.value = 0; $('cur').textContent = '0:00'; $('dur').textContent = '0:00';
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.title, album: t.album || '', artwork: t.cover ? [{ src: t.cover }] : []
    });
  }
}

function play() { wantPlay = true; audio.play().catch(() => {}); }
function toggle() { audio.paused ? play() : audio.pause(); }

playBtn.addEventListener('click', toggle);
$('next').addEventListener('click', () => { load(index + 1); play(); });
$('prev').addEventListener('click', () => {
  if (audio.currentTime > 3) audio.currentTime = 0; else { load(index - 1); play(); }
});

audio.addEventListener('play', () => { playBtn.textContent = 'Pause'; playBtn.setAttribute('aria-label', 'Pause'); disc.classList.add('spin'); });
audio.addEventListener('pause', () => { playBtn.textContent = 'Play'; playBtn.setAttribute('aria-label', 'Play'); disc.classList.remove('spin'); });
audio.addEventListener('ended', () => { load(index + 1); play(); });
audio.addEventListener('loadedmetadata', () => { $('dur').textContent = fmt(audio.duration); });
audio.addEventListener('timeupdate', () => {
  if (audio.duration) seek.value = (audio.currentTime / audio.duration) * 100;
  $('cur').textContent = fmt(audio.currentTime);
});
audio.addEventListener('error', () => {
  const t = tracks[index];
  if (t && t.driveId && attempt < driveUrls(t.driveId).length - 1) {
    attempt++;
    audio.src = driveUrls(t.driveId)[attempt];
    if (wantPlay) play();
  } else if (t && t.driveId) {
    $('nowMeta').textContent = 'Playing through the Google Drive player.';
    showFallback(t);
  } else {
    $('nowMeta').textContent = 'This track failed to load. Check its URL in songs.json.';
  }
});
seek.addEventListener('input', () => { if (audio.duration) audio.currentTime = (seek.value / 100) * audio.duration; });

document.addEventListener('keydown', e => {
  if (e.code === 'Space' && !['INPUT', 'BUTTON'].includes(document.activeElement.tagName)) { e.preventDefault(); toggle(); }
});

if ('mediaSession' in navigator) {
  navigator.mediaSession.setActionHandler('nexttrack', () => { load(index + 1); play(); });
  navigator.mediaSession.setActionHandler('previoustrack', () => { load(index - 1); play(); });
}

init();
