const tabs = [
  ['today', 'Today', '⌂'], ['habits', 'Habits', '✓'], ['explore', 'Explore', '♧'],
  ['journal', 'Journal', '▤'], ['profile', 'Profile', '♙']
];
const habits = [
  { id: 'move', name: 'Move for 30 min', note: 'Workout / Walk', category: 'Health', icon: '↟', days: [0, 1, 2, 3, 4] },
  { id: 'read', name: 'Read', note: '≥ 20 min', category: 'Mind', icon: '▤', days: [0, 1, 2, 3, 4, 5] },
  { id: 'water', name: 'Drink water', note: '8 glasses', category: 'Health', icon: '♧', days: [0, 1, 2, 4] },
  { id: 'meditate', name: 'Meditate', note: 'Take a quiet moment', category: 'Mind', icon: '✳', days: [0, 2, 4] },
  { id: 'work', name: 'Deep work', note: 'A focused work session', category: 'Productivity', icon: '▣', days: [0, 1, 2, 4, 5] }
];
const places = [
  { id: 'lake-crescent', name: 'Lake Crescent', area: 'Olympic National Park', image: 'place_lake_crescent.jpg', rating: '4.8', reviews: '1.2k', tags: ['Olympic National Park', 'Hiking', 'Nature'], detail: 'A clear glacial lake framed by forest and mountains. Walk along the shoreline, stop for a picnic, or take in the view from the water.', stats: [['Elevation', '573 ft'], ['Trail length', '2.4 mi'], ['Est. time', '1–2 hr']] },
  { id: 'cape-kiwanda', name: 'Cape Kiwanda', area: 'Oregon Coast', image: 'place_cape_kiwanda.jpg', rating: '4.7', reviews: '892', tags: ['Oregon Coast', 'Nature'], detail: 'A headland on the Oregon Coast with sandstone cliffs, a broad beach and views across the Pacific.' },
  { id: 'twin-falls', name: 'Twin Falls', area: 'Snoqualmie, WA', image: 'place_twin_falls.jpg', rating: '4.6', reviews: '640', tags: ['Hiking', 'Nature'], detail: 'A waterfall on the South Fork Snoqualmie River, reached by a trail through the forest.' },
  { id: 'mount-rainier', name: 'Mount Rainier', area: 'Pierce County, WA', image: 'place_mount_rainier.jpg', rating: '4.9', reviews: '2.3k', tags: ['Hiking', 'Nature'], detail: 'A glaciated peak surrounded by forests, meadows, and mountain lakes.' }
];
const sampleEntries = [
  { id: 'sample-1', date: '2026-01-29', title: 'A slower, calmer day', body: 'Took a long walk by the water this evening. It felt good to put the phone away and pay attention to the changing light.', image: 'journal_calmer_day.png' },
  { id: 'sample-2', date: '2026-01-26', title: 'Reading momentum', body: 'Finished the first half of the book today. Reading a few pages with my morning coffee is starting to feel like a routine.', image: 'journal_reading_momentum.png' },
  { id: 'sample-3', date: '2026-01-23', title: 'Gratitude', body: 'Thankful for good food, clear air, and time to focus. The mountain view was a reminder to slow down and look around.', image: 'journal_gratitude.png' }
];
const screenshots = [
  ['today', 'Today'], ['habits', 'Habits'], ['explore', 'Explore'],
  ['place', 'Place details'], ['journal', 'Journal'], ['profile', 'Profile']
];
const exploreNotes = {
  Reading: [['Read a few pages', 'Keep a book near your morning coffee and start with a few pages.']],
  Routines: [['Make time for a walk', 'Pick a short route that fits between two things you already do each day.']],
  Ideas: [['Write one line', 'Make a note of one detail you want to remember from today.']]
};

const view = document.querySelector('#view');
const navigation = document.querySelector('#navigation');
const dialog = document.querySelector('#dialog');
const dialogBody = document.querySelector('#dialog-body');
const status = document.querySelector('#status');
const storageKey = 'daymark.web.v1';
const sampleDate = '2026-01-29';

const state = {
  checks: Object.fromEntries(habits.map(habit => [habit.id, habit.days])),
  favorites: ['lake-crescent'], entries: sampleEntries, theme: 'light',
  name: 'Avery Cole', bio: 'A thoughtful builder of better everyday routines.'
};
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved) Object.assign(state, saved);
} catch {
  // If storage is unavailable, the sample dashboard still works for this session.
}
let habitDay = 3;
let habitFilter = 'All';
let exploreCategory = 'Places';
let exploreQuery = '';
let savedOnly = false;
let journalMonth = sampleDate.slice(0, 7);
let journalDay = sampleDate;
let journalQuery = '';
let journalSearchOpen = false;
let screenshotMode = false;
let toastTimer;

function persist() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    announce('Changes will last for this session.');
  }
}

function announce(message) {
  status.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { status.textContent = ''; }, 3500);
}

function escapeText(value) {
  return String(value).replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]
  );
}

function asDate(iso) {
  return new Date(iso + 'T12:00:00');
}

function isoDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => index === 0 ? part : String(part).padStart(2, '0')).join('-');
}

function dateLabel(date, options) {
  return date.toLocaleDateString(undefined, options);
}

function route() {
  const [tab, place] = location.hash.slice(1).split('/');
  return tabs.some(([id]) => id === tab) ? [tab, place] : ['today'];
}

function icon(symbol) {
  return `<span class="glyph" aria-hidden="true">${symbol}</span>`;
}

function action(name, label, text, type = 'icon-button', attributes = '') {
  return `<button type="button" class="${type}" data-action="${name}" aria-label="${escapeText(label)}" ${attributes}>${text}</button>`;
}

function title(text, controls = '') {
  return `<header class="page-head"><h1>${text}</h1>${controls}</header>`;
}

function stats(items) {
  return `<div class="stats">${items.map(([label, value]) =>
    `<div><strong>${value}</strong><small>${label}</small></div>`).join('')}</div>`;
}

function checked(id, day = 3) {
  return state.checks[id].includes(day);
}

function check(id, day, complete) {
  const days = state.checks[id];
  state.checks[id] = complete ? [...new Set([...days, day])] : days.filter(value => value !== day);
  persist();
}

function today() {
  const done = 6 + habits.filter(habit => checked(habit.id)).length;
  const percent = Math.round(done / 11 * 100);
  return `
    <div class="page-head"><a class="brand" style="margin:0;padding:0" href="#today"><span aria-hidden="true">☀</span> Daymark</a>
      ${action('notifications', 'Notifications', '♢')}</div>
    <header class="hero">
      <h1>Good morning,<br>Shruti</h1>
      <p>${dateLabel(asDate(sampleDate), { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</p>
      <canvas id="landscape" width="480" height="220" aria-hidden="true"></canvas>
    </header>
    <section class="section card daily" aria-label="Daily progress">
      <div class="ring" style="--progress:${percent}%"><div><strong>${percent}%</strong><small>Daily progress</small><small>${done} of 11</small></div></div>
      <dl class="metrics">
        <div class="row"><dt>${icon('✓')} Habits</dt><dd>${3 + habits.slice(0, 3).filter(habit => checked(habit.id)).length} / 6</dd></div>
        <div class="row"><dt>${icon('▤')} Reading</dt><dd>${checked('read') ? '24 min' : '0 min'}</dd></div>
        <div class="row"><dt>${icon('✎')} Journal</dt><dd>${state.entries.filter(entry => entry.date === sampleDate).length}</dd></div>
        <div class="row"><dt>${icon('♧')} Places</dt><dd>${state.favorites.length} saved</dd></div>
      </dl>
    </section>
    <section class="section" aria-labelledby="today-habits">
      <div class="row"><h2 id="today-habits">Today’s Habits</h2><a class="text-button" href="#habits">See all</a></div>
      <div class="stack">${habits.slice(0, 3).map(habit => `
        <div class="card habit"><label for="today-${habit.id}">
          <span class="badge ${habit.id === 'read' ? 'warm' : ''}" aria-hidden="true">${habit.icon}</span>
          <span><strong>${habit.name}</strong><br><small>${habit.note}</small></span>
        </label><input id="today-${habit.id}" data-habit="${habit.id}" data-day="3" type="checkbox" ${checked(habit.id) ? 'checked' : ''}></div>`).join('')}
      </div>
    </section>`;
}

function drawLandscape() {
  const canvas = document.querySelector('#landscape');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  const { width, height } = canvas;
  context.scale(width / 480, height / 220);
  context.fillStyle = '#ffb66b';
  context.beginPath();
  context.arc(375, 58, 20, 0, Math.PI * 2);
  context.fill();
  const gradient = context.createLinearGradient(45, 0, 480, 0);
  gradient.addColorStop(0, '#ded3c000');
  gradient.addColorStop(1, '#adab94');
  context.fillStyle = gradient;
  context.beginPath();
  context.moveTo(0, 220);
  context.bezierCurveTo(180, 220, 215, 100, 287, 106);
  context.bezierCurveTo(330, 110, 340, 181, 480, 111);
  context.lineTo(480, 220);
  context.fill();
  const green = context.createLinearGradient(145, 0, 480, 0);
  green.addColorStop(0, '#718d6200');
  green.addColorStop(1, '#6e8a60');
  context.fillStyle = green;
  context.beginPath();
  context.moveTo(130, 220);
  context.bezierCurveTo(265, 220, 290, 155, 340, 165);
  context.bezierCurveTo(410, 183, 432, 120, 480, 93);
  context.lineTo(480, 220);
  context.fill();
}

function week(iso, selected, name, numbered = false) {
  const start = asDate(iso);
  start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  return `<div class="week" aria-label="Week of ${isoDate(start)}">${Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(date.getDate() + index);
    const value = numbered ? index : isoDate(date);
    return action(name, dateLabel(date, { dateStyle: 'full' }),
      `<small>${dateLabel(date, { weekday: 'short' })}</small><strong>${date.getDate()}</strong>`,
      'day', `data-value="${value}" aria-pressed="${selected === value}"`);
  }).join('')}</div>`;
}

function filters(items, current, name) {
  return `<div class="filters">${items.map(item => action(name, item, item, 'chip',
    `data-value="${item}" aria-pressed="${item === current}"`)).join('')}</div>`;
}

function habitScreen() {
  const count = habits.reduce((sum, habit) => sum + state.checks[habit.id].length, 0);
  const visible = habits.filter(habit => habitFilter === 'All' || habit.category === habitFilter);
  return `${title('Habits')}
    <div class="row"><h2>This week</h2><span>${Math.round(count / 35 * 100)}% · ${count}/35</span></div>
    ${week(sampleDate, habitDay, 'habit-day', true)}
    ${filters(['All', 'Health', 'Mind', 'Productivity'], habitFilter, 'habit-filter')}
    <div class="stack">${visible.map(habit => `
      <div class="card habit">
        <span class="badge" aria-hidden="true">${habit.icon}</span>
        <div class="habit-meter"><label class="row" for="habit-${habit.id}"><strong>${habit.name}</strong><small>${state.checks[habit.id].length} / 7</small></label>
          <small>${habit.category}</small><progress aria-label="${habit.name} weekly progress" max="7" value="${state.checks[habit.id].length}"></progress>
        </div>
        <input id="habit-${habit.id}" data-habit="${habit.id}" data-day="${habitDay}" type="checkbox" ${checked(habit.id, habitDay) ? 'checked' : ''}>
      </div>`).join('')}</div>`;
}

function favoriteButton(place, type = 'icon-button favorite') {
  const saved = state.favorites.includes(place.id);
  return action('favorite', `${saved ? 'Remove' : 'Save'} ${place.name}`, saved ? '♥' : '♡', type,
    `data-value="${place.id}" aria-pressed="${saved}"`);
}

function placeCard(place) {
  return `<article class="card place-card">
    <a href="#explore/${place.id}"><img src="./assets/${place.image}" alt=""><div class="place-text">
      <h3>${place.name}</h3><small>${place.area}</small>
      <p class="rating"><span aria-hidden="true">★</span> ${place.rating} (${place.reviews})</p>
    </div></a>
    ${favoriteButton(place)}
  </article>`;
}

function exploreResults() {
  const query = exploreQuery.trim().toLocaleLowerCase();
  if (exploreCategory !== 'Places') {
    const notes = exploreNotes[exploreCategory].filter(note => note.join(' ').toLocaleLowerCase().includes(query));
    return notes.length ? notes.map(([name, detail]) =>
      `<article class="card empty"><h3>${name}</h3><p>${detail}</p></article>`).join('') :
      '<p class="card empty">No results match your search.</p>';
  }
  const results = places.filter(place => (!savedOnly || state.favorites.includes(place.id))
    && [place.name, place.area, ...place.tags].join(' ').toLocaleLowerCase().includes(query));
  return `<div class="row"><h2>${savedOnly ? 'Saved Places' : 'Featured Places'}</h2>
    ${action('saved-only', savedOnly ? 'Show all places' : 'Show saved places', savedOnly ? 'All places' : 'Saved places', 'text-button', `aria-pressed="${savedOnly}"`)}
    </div>${results.length ? `<div class="place-grid">${results.map(placeCard).join('')}</div>` :
    `<p class="card empty">${query ? 'No places match your search.' : 'No saved places yet.'}</p>`}
    <a class="text-button" href="./place_photo_credits.txt">Photo credits</a>`;
}

function explore() {
  return `${title('Explore')}
    <input type="search" class="search" id="explore-search" aria-label="Search Explore" placeholder="Search places, ideas, or reads" value="${escapeText(exploreQuery)}">
    ${filters(['Places', 'Reading', 'Routines', 'Ideas'], exploreCategory, 'explore-category')}
    <section class="section" id="explore-results">${exploreResults()}</section>`;
}

function placeScreen(id) {
  const place = places.find(item => item.id === id);
  if (!place) return `${title('Place unavailable')}<a href="#explore">Back to Explore</a>`;
  const saved = state.favorites.includes(id);
  return `<div class="row"><a class="text-button" href="#explore">Back to Explore</a>
    <div class="row">${favoriteButton(place, 'icon-button')}${action('share-place', 'Share place', '↗', 'icon-button', `data-value="${id}"`)}</div>
    </div>
    <img class="place-cover" src="./assets/${place.image}" alt="${place.name}">
    <h1>${place.name}</h1><p class="rating"><span aria-hidden="true">★</span> ${place.rating} (${place.reviews} reviews)</p>
    <div class="tags">${place.tags.map(tag => `<span>${tag}</span>`).join('')}</div><p>${place.detail}</p>
    ${place.stats ? stats(place.stats) : ''}
    <div class="section">${action('favorite', saved ? 'Remove from saved places' : 'Save to Places', saved ? 'Saved to Places' : 'Save to Places', 'primary', `data-value="${id}" aria-pressed="${saved}"`)}</div>`;
}

function journalResults() {
  const query = journalQuery.trim().toLocaleLowerCase();
  const visible = state.entries.filter(entry =>
    (query || entry.date.startsWith(journalMonth)) &&
    (entry.title + ' ' + entry.body).toLocaleLowerCase().includes(query)
  ).sort((first, second) => second.date.localeCompare(first.date));
  return visible.length ? visible.map(entry => `<article class="card entry">
    ${entry.image ? `<img src="./assets/${entry.image}" alt="">` : '<span class="badge" aria-hidden="true">✎</span>'}
    <button type="button" data-action="entry" data-value="${entry.id}">
      <small>${dateLabel(asDate(entry.date), { weekday: 'short', month: 'short', day: 'numeric' })}</small>
      <strong>${escapeText(entry.title)}</strong><span class="entry-preview">${escapeText(entry.body)}</span>
    </button></article>`).join('') : `<p class="card empty">${query ? 'No journal entries match your search.' : 'No entries this month.'}</p>`;
}

function journal() {
  return `${title('Journal', action('journal-search', 'Search journal', '⌕'))}
    ${journalSearchOpen ? `<input class="search" type="search" id="journal-search" aria-label="Search journal" placeholder="Search journal" value="${escapeText(journalQuery)}">` : ''}
    <div class="row month">
      ${action('month-prev', 'Previous month', '‹')}
      <input id="journal-month" aria-label="Journal month" type="month" value="${journalMonth}">
      ${action('month-next', 'Next month', '›')}
    </div>
    ${week(journalDay, journalDay, 'journal-day')}
    <div class="stack" id="journal-results">${journalResults()}</div>
    <div class="section">${action('entry', 'Add journal entry', '+ Add entry', 'primary')}</div>`;
}

function profile() {
  const completion = Math.round(habits.reduce((sum, habit) => sum + state.checks[habit.id].length, 0) / 35 * 100);
  return `${title('Profile', action('edit-profile', 'Edit profile', '✎'))}
    <div class="profile"><img src="./assets/profile_avatar.jpg" alt=""><div>
      <h2>${escapeText(state.name)}</h2><p>${escapeText(state.bio)}</p></div></div>
    ${stats([['Days active', '127'], ['Habit completion', `${completion}%`], ['Books read', '18']])}
    <section class="section"><div class="row"><h2>Settings</h2></div><div class="stack">
      ${action('edit-profile', 'Account', '<strong>Account</strong><br><small>Profile details</small>', 'card setting')}
      ${action('notifications', 'Notifications', '<strong>Notifications</strong><br><small>Daily activity</small>', 'card setting')}
      ${action('theme', 'Switch color theme', `<strong>Appearance</strong><br><small>${state.theme === 'dark' ? 'Dark' : 'Light'} theme · Switch theme</small>`, 'card setting')}
      ${action('export', 'Back up your data', '<strong>Data &amp; Backup</strong><br><small>Download your browser data</small>', 'card setting')}
      ${action('screens', 'About Daymark and Android screenshots', '<strong>About Daymark</strong><br><small>View the original Android screenshots</small>', 'card setting')}
    </div></section>`;
}

function render({ moveFocus = false } = {}) {
  const [tab, place] = route();
  const focused = view.contains(document.activeElement) ? document.activeElement : null;
  const focusId = focused?.id;
  const focusAction = focused?.dataset.action;
  const focusValue = focused?.dataset.value;
  document.documentElement.dataset.theme = state.theme;
  navigation.innerHTML = tabs.map(([id, label, symbol]) =>
    `<a href="#${id}" ${tab === id ? 'aria-current="page"' : ''}>${icon(symbol)}${label}</a>`).join('');
  const page = { today, habits: habitScreen, explore, journal, profile }[tab];
  view.innerHTML = tab === 'explore' && place ? placeScreen(place) : page();
  if (tab === 'today') drawLandscape();
  if (moveFocus) {
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
  } else if (focusId) {
    document.getElementById(focusId)?.focus({ preventScroll: true });
  } else if (focusAction) {
    Array.from(view.querySelectorAll('button[data-action]')).find(button =>
      button.dataset.action === focusAction && button.dataset.value === focusValue)?.focus({ preventScroll: true });
  }
}

function openDialog(heading, content) {
  document.querySelector('#dialog-title').textContent = heading;
  dialogBody.innerHTML = content;
  if (!dialog.open) dialog.showModal();
}

function showScreenshots() {
  screenshotMode = false;
  openDialog('Daymark for Android', `
    <p>Original screenshots of the Jetpack Compose app.</p>
    <div class="gallery">${screenshots.map(([id, label]) => action('screenshot', `Open ${label} screenshot`,
      `<img loading="lazy" src="./screens/${id}.png" alt="">${label}`, 'card', `data-value="${id}"`)).join('')}</div>
    <a href="https://github.com/Shruti2208/Daymark-compose-ui">View source on GitHub</a>`);
}

function showScreenshot(id) {
  const match = screenshots.find(([key]) => key === id);
  if (!match) return;
  screenshotMode = true;
  openDialog(match[1], `<img class="dialog-image" src="./screens/${id}.png" alt="Original Daymark ${match[1]} screen on Android">
    ${action('screens', 'Back to screenshots', 'Back to screenshots', 'text-button')}`);
  dialogBody.querySelector('button').focus();
}

function editEntry(id) {
  const entry = state.entries.find(item => item.id === id);
  openDialog(entry ? 'Edit entry' : 'Add journal entry', `
    <form id="entry-form" class="stack" data-value="${entry?.id ?? ''}">
      <label class="field">Date<input name="date" type="date" required value="${entry?.date ?? journalDay}"></label>
      <label class="field">Title<input name="title" required maxlength="100" value="${escapeText(entry?.title ?? '')}"></label>
      <label class="field">Entry<textarea name="body" rows="5" maxlength="5000" required>${escapeText(entry?.body ?? '')}</textarea></label>
      <div class="row"><button class="primary">Save entry</button>
        ${entry ? action('delete-entry', 'Delete entry', 'Delete', 'text-button', `data-value="${entry.id}"`) : ''}</div>
    </form>`);
}

function changeMonth(month) {
  journalMonth = month;
  journalDay = month === sampleDate.slice(0, 7) ? sampleDate : month + '-01';
}

function moveMonth(step) {
  const date = asDate(journalMonth + '-01');
  date.setMonth(date.getMonth() + step);
  changeMonth(isoDate(date).slice(0, 7));
}

async function sharePlace(id) {
  const place = places.find(item => item.id === id);
  try {
    if (navigator.share) await navigator.share({ title: place.name, url: location.href });
    else {
      await navigator.clipboard.writeText(location.href);
      announce('Place link copied.');
    }
  } catch (error) {
    if (error.name !== 'AbortError') openDialog('Share place', `<label class="field">Place link<input readonly value="${escapeText(location.href)}"></label>`);
  }
}

function exportData() {
  const file = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'daymark-backup.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const actions = {
  'habit-day': value => { habitDay = Number(value); render(); },
  'habit-filter': value => { habitFilter = value; render(); },
  'explore-category': value => { exploreCategory = value; render(); },
  'saved-only': () => { savedOnly = !savedOnly; render(); },
  favorite: value => {
    const saved = state.favorites.includes(value);
    state.favorites = saved ? state.favorites.filter(id => id !== value) : [...state.favorites, value];
    persist();
    render();
    announce(saved ? 'Removed from saved places.' : 'Saved to Places.');
  },
  'share-place': sharePlace,
  'journal-search': () => {
    journalSearchOpen = !journalSearchOpen;
    journalQuery = '';
    render();
    document.querySelector('#journal-search')?.focus();
  },
  'month-prev': () => { moveMonth(-1); render(); },
  'month-next': () => { moveMonth(1); render(); },
  'journal-day': value => { journalDay = value; journalMonth = value.slice(0, 7); render(); },
  entry: editEntry,
  'delete-entry': value => {
    openDialog('Delete this entry?', `<div class="row">${action('entry', 'Keep editing', 'Keep entry', 'secondary', `data-value="${value}"`)}
      ${action('confirm-delete-entry', 'Confirm delete entry', 'Delete entry', 'primary', `data-value="${value}"`)}</div>`);
  },
  'confirm-delete-entry': value => {
    state.entries = state.entries.filter(entry => entry.id !== value);
    persist();
    dialog.close();
    render();
    announce('Journal entry deleted.');
  },
  'edit-profile': () => openDialog('Edit profile', `
    <form id="profile-form" class="stack">
      <label class="field">Name<input name="name" required maxlength="80" value="${escapeText(state.name)}"></label>
      <label class="field">Bio<textarea name="bio" rows="3" maxlength="280">${escapeText(state.bio)}</textarea></label>
      <div><button class="primary">Save profile</button></div>
    </form>`),
  notifications: () => {
    const remaining = habits.slice(0, 3).filter(habit => !checked(habit.id));
    openDialog('Daily activity', remaining.length ? `
      <p>${remaining.length} habit${remaining.length === 1 ? '' : 's'} left on your Today list.</p>
      <ul>${remaining.map(habit => `<li>${habit.name}</li>`).join('')}</ul>` : '<p>Today’s habits are complete.</p>');
  },
  theme: () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    persist();
    render();
  },
  export: exportData,
  screens: showScreenshots,
  screenshot: showScreenshot
};

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (button) actions[button.dataset.action]?.(button.dataset.value);
});
document.querySelector('#close-dialog').addEventListener('click', () => {
  if (screenshotMode) showScreenshots();
  else dialog.close();
});
dialog.addEventListener('close', () => { screenshotMode = false; });

view.addEventListener('input', event => {
  if (event.target.id === 'explore-search') {
    exploreQuery = event.target.value;
    document.querySelector('#explore-results').innerHTML = exploreResults();
  }
  if (event.target.id === 'journal-search') {
    journalQuery = event.target.value;
    document.querySelector('#journal-results').innerHTML = journalResults();
  }
});

view.addEventListener('change', event => {
  const input = event.target;
  if (input.dataset.habit) {
    check(input.dataset.habit, Number(input.dataset.day), input.checked);
    render();
  }
  if (input.id === 'journal-month' && input.value) {
    changeMonth(input.value);
    render();
  }
});

dialog.addEventListener('submit', event => {
  const form = event.target;
  event.preventDefault();
  const fields = new FormData(form);
  if (form.id === 'entry-form') {
    const title = fields.get('title').trim();
    const body = fields.get('body').trim();
    if (!title || !body) {
      announce('Enter a title and journal text.');
      return;
    }
    const date = fields.get('date');
    const existing = state.entries.find(entry => entry.id === form.dataset.value);
    const entry = { ...existing, id: existing?.id ?? crypto.randomUUID(), title, body, date };
    state.entries = [...state.entries.filter(item => item.id !== entry.id), entry];
    journalDay = date;
    journalMonth = date.slice(0, 7);
    journalQuery = '';
  } else if (form.id === 'profile-form') {
    const name = fields.get('name').trim();
    if (!name) {
      announce('Enter a profile name.');
      return;
    }
    state.name = name;
    state.bio = fields.get('bio').trim();
  } else return;
  persist();
  dialog.close();
  render();
  announce('Changes saved.');
});

window.addEventListener('hashchange', () => {
  if (dialog.open) dialog.close();
  render({ moveFocus: true });
});
render();
