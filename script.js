const box = document.getElementById('songs');
document.getElementById('year').textContent = new Date().getFullYear();

const preview = id => `https://drive.google.com/file/d/${id}/preview`;

async function loadSongs() {
  let songs = [];
  try {
    songs = await (await fetch('songs.json')).json();
  } catch (e) {
    box.innerHTML = '<p class="empty">Could not load songs.json.</p>';
    return;
  }
  if (!songs.length) { document.getElementById('empty').hidden = false; return; }

  songs.forEach(s => {
    const card = document.createElement('article');
    card.className = 'song';

    const head = document.createElement('div');
    head.className = 'song-head';
    const cover = document.createElement('div');
    cover.className = 'cover';
    if (s.cover) cover.style.backgroundImage = `url("${s.cover}")`;
    else cover.textContent = (s.title || '?').charAt(0).toUpperCase();
    const info = document.createElement('div');
    const h = document.createElement('h3');
    h.textContent = s.title || 'Untitled';
    const meta = document.createElement('p');
    meta.className = 'song-meta';
    meta.textContent = [s.album, s.year].filter(Boolean).join(', ');
    info.append(h, meta);
    head.append(cover, info);
    card.append(head);

    if (s.driveId && !s.driveId.includes('PASTE')) {
      const f = document.createElement('iframe');
      f.src = preview(s.driveId);
      f.loading = 'lazy';
      f.allow = 'autoplay';
      f.title = `Play ${s.title}`;
      card.append(f);
    } else {
      const n = document.createElement('p');
      n.className = 'song-note';
      n.textContent = 'Add this song\'s Google Drive file ID in songs.json to enable playback.';
      card.append(n);
    }
    box.append(card);
  });
}

// Highlight the nav link for the section in view
const links = [...document.querySelectorAll('.nav-link')];
const sections = links.map(a => document.querySelector(a.getAttribute('href')));
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach(s => s && io.observe(s));

loadSongs();
