const $ = sel => document.querySelector(sel);
const app = $('#app');

const today = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
const addDays = (date, n) => new Date(Date.parse(date + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const weekday = date => new Date(date + 'T00:00:00Z').getUTCDay();
const money = n => '$' + n.toFixed(2);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ICONS = {
  send: '<path d="M4 4l17 8-17 8 3-8z M7 12h8"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.800 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  cal: '<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>',
  swap: '<path d="M8 20V5M4 9l4-4 4 4M16 4v15M12 15l4 4 4-4"/>',
  back: '<path d="M15 6l-7 6 7 6z" fill="currentColor"/>',
  help: '<path d="M9.5 9a2.5 2.5 0 115 .3c-.5 1.4-2.500 1.500-2.500 3.2M12 17h.01"/>',
  seater: '<path d="M7 11V6a2 2 0 012-2h6a2 2 0 012 2v5M5 10a2 2 0 012 2v2h10v-2a2 2 0 014 0v5H3v-5a2 2 0 012-2zM6 17v3M18 17v3"/>',
  sleeper: '<path d="M3 19V6M3 15h18v4M21 15v-3a3 3 0 00-3-3h-7v6"/><circle cx="7" cy="11" r="2"/>',
  driver: '<path d="M7 7l5-3 5 3-1 2H8zM9 9v2a3 3 0 006 0V9M5 21c0-4 3-6 7-6s7 2 7 6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M5 21c0-4.500 3-7 7-7s7 2.500 7 7"/>',
  bus: '<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M8 18v3M16 18v3M8.500 14.500h.01M15.500 14.500h.01"/>',
  male: '<circle cx="12" cy="5" r="2"/><path d="M9 9h6v6h-1.500v6h-3v-6H9z" fill="currentColor"/>',
  female: '<circle cx="12" cy="5" r="2"/><path d="M10 9h4l3 8h-3.500v4h-3v-4H7z" fill="currentColor"/>'
};
const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

const state = {
  locations: [],
  search: { from: '', to: '', date: today(), returnDate: '' },
  trips: [], filter: '',
  trip: null,
  form: { fullName: '', phone: '', email: '' },
  touched: {},
  passengers: [],   // [{ seat, gender }]
  booking: null,
  loading: false, failed: '', paying: false,
  sheet: null
};

const place = id => state.locations.find(l => l.id === id);
const placeName = id => pick(place(id)?.name);

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.className = 'show';
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (el.className = ''), 3500);
}
const showError = err => toast(t('errors.' + (err.error || 'SERVER_ERROR'), { seats: (err.seats || []).join(', ') }));

const langSwitch = () => `<div class="lang">${[['km', 'KH'], ['en', 'EN']].map(([code, label]) =>
  `<button data-act="lang" data-value="${code}" aria-pressed="${i18n.lang === code}">${label}</button>`).join('')}</div>`;

const navbar = () => `<nav class="nav"><div class="wrap">
  <button class="logo" data-act="home"><img class="mark" src="images/logo-mark.png" alt=""><img class="word" src="images/logo-name.png" alt="${t('appName')}"></button>
  <div class="links"><button data-act="home">${t('navHome')}</button><button data-act="routes">${t('navRoutes')}</button><button class="mine" data-act="account">${t(currentUser() ? 'dashboard' : 'login')}</button>${currentUser() ? `<button class="mine" data-act="logout">${t('logout')}</button>` : ''}<button data-act="help">${t('help')}</button></div>
  ${langSwitch()}</div></nav>`;

const header = (title, extra = '') => `<header class="top wrap">
  <button class="round" data-act="back" aria-label="${t('back')}">${icon('back')}</button>
  <h1>${title}</h1>${extra}</header>`;

const POPULAR = [['pp', 'sr', 9], ['pp', 'sv', 9], ['pp', 'bb', 9], ['rk', 'kt', 10], ['pp', 'kp', 9], ['pp', 'mk', 9]];

const statusBlock = () => state.loading
  ? `<p class="message">${t('loading')}</p>`
  : `<div class="message"><p>${t('errors.' + state.failed)}</p><button class="primary" data-act="reload">${t('retry')}</button></div>`;

/* ---------- Screen 1: Home ---------- */
function homeView() {
  const s = state.search;
  const placeButton = (field, ic) => `<button class="pick" data-act="places" data-value="${field}">${icon(ic)}<span>
    <small>${t(field)}</small><strong class="${s[field] ? '' : 'empty'}">${s[field] ? placeName(s[field]) : t('selectLocation')}</strong></span></button>`;
  const dateButton = (field, label) => `<button class="pick" data-act="calendar" data-value="${field}">${icon('cal')}<span>
    <small>${t(label)}</small><strong>${s[field] ? formatDate(s[field]) : t('selectDate')}</strong></span></button>`;
  return `<div class="hero"><div class="wrap">
      <div class="intro"><h1>${t('heroTitle')}</h1><p>${t('heroText')}</p></div>
      <img src="images/header.jpg" alt="Cambodia intercity bus">
    </div></div>
    <div class="wrap">
    <section class="card search">
      <div class="places">${placeButton('from', 'send')}
        <button class="swap" data-act="swap" aria-label="${t('swap')}">${icon('swap')}</button>${placeButton('to', 'pin')}</div>
      <div class="dates">${dateButton('date', 'departDate')}${dateButton('returnDate', 'returnDate')}</div>
      <button class="primary" data-act="search" ${s.from && s.to && s.date ? '' : 'disabled'}>${t('search')}</button>
    </section>
    <h2 class="section" id="routes">${t('popular')}</h2>
    <div class="routes">${POPULAR.map(([a, b, price]) => `<button class="card" data-act="popular" data-value="${a}_${b}">
      <img src="images/${a === 'rk' ? 'nightbus' : 'daybus'}.jpg" alt=""><span><b>${placeName(a)} → ${placeName(b)}</b><small>${t('fromPrice', { p: money(price) })}</small></span></button>`).join('')}</div>
    <h2 class="section">${t('whatsNew')}</h2>
    <div class="banner"><img src="images/banner.jpg" alt="Bus station in Cambodia"><div><h3>${t('promoTitle')}</h3><p>${t('promoText')}</p></div></div>
    </div>`;
}

/* ---------- Screen 2: Trip list ---------- */
function tripCard(trip) {
  const b = trip.bus;
  return `<article class="card trip">
    <div class="trip-head"><img src="${b.image}" alt="">
      <div class="info"><h3>${placeName(trip.from)} (${pick(place(trip.from).stop)})</h3>
        <p>${t(b.seatKind === 'sleeper' ? 'beds' : 'seats', { n: b.seatCount })} ${icon(b.seatKind)}${icon('male')}${icon('female')}</p></div>
      <span class="price">${money(trip.price)}</span></div>
    <div class="times">
      <div><small>${t('departure')}</small><b>${formatTime(trip.departure)}</b>
        <button class="link" data-act="point" data-value="${trip.from}" data-kind="boarding">${icon('pin')} ${t('boarding')}</button></div>
      <span>→</span>
      <div><small>${t('arrival')}</small><b>${formatTime(trip.arrival)}</b>
        <button class="link" data-act="point" data-value="${trip.to}" data-kind="dropoff">${icon('pin')} ${t('dropoff')}</button></div>
    </div>
    <button class="primary" data-act="trip" data-value="${trip.id}" ${trip.available ? '' : 'disabled'}>${t(trip.available ? 'selectSeat' : 'soldOut')}</button>
  </article>`;
}

function tripsView() {
  const s = state.search;
  const start = s.date > addDays(today(), 3) ? addDays(s.date, -3) : today();
  const days = Array.from({ length: 10 }, (_, i) => addDays(start, i));
  const list = state.trips.filter(x => !state.filter || (state.filter === 'promotion' ? x.promotion : x.bus.type === state.filter));
  const body = state.loading || state.failed ? statusBlock()
    : `<p class="count">${t('showing', { n: list.length })}</p>
       ${list.length ? list.map(tripCard).join('') : `<p class="message">${t('noTrips')}</p>`}`;
  return `${header(`${placeName(s.from)} → ${placeName(s.to)}`,
      `<button class="round" data-act="calendar" data-value="date" aria-label="${t('calendar')}">${icon('cal')}</button>`)}
    <div class="wrap"><div class="strip" id="days">${days.map(d => `<button class="day ${d === s.date ? 'on' : ''}" data-act="day" data-value="${d}">
      <small>${weekdayName(weekday(d))}</small><b>${d.slice(8)}</b></button>`).join('')}</div>
    <div class="results"><aside><h2>${t('filters')}</h2><div class="strip">${['promotion', 'minivan', 'daybus', 'nightbus'].map(f =>
      `<button class="chip" data-act="filter" data-value="${f}" aria-pressed="${state.filter === f}">${t(f)}</button>`).join('')}</div>
    </aside><div>${body}</div></div></div>`;
}

/* ---------- Screens 3, 4, 5: Seats & checkout ---------- */
function fieldError(name) {
  const v = state.form[name].trim();
  if (name === 'fullName') return v ? '' : 'NAME_REQUIRED';
  if (name === 'phone') return /^(\+855|0)[1-9]\d{7,8}$/.test(v.replace(/[\s-]/g, '')) ? '' : 'PHONE_INVALID';
  return !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'EMAIL_INVALID';
}

function missing() {
  for (const f of ['fullName', 'phone', 'email']) if (fieldError(f)) return fieldError(f);
  if (!state.passengers.length) return 'SEAT_REQUIRED';
  if (state.passengers.some(p => !p.gender)) return 'GENDER_REQUIRED';
  return '';
}

function inputField(name, label, type, placeholder, required) {
  const error = state.touched[name] ? fieldError(name) : '';
  return `<label class="field">${t(label)} ${required ? '<span class="req">*</span>' : ''}
    <input name="${name}" type="${type}" maxlength="${name === 'phone' ? 16 : 80}" value="${esc(state.form[name])}" placeholder="${placeholder}" class="${error ? 'bad' : ''}">
    <span class="err" data-err="${name}">${error ? t('errors.' + error) : ''}</span></label>`;
}

function seatButton(id) {
  if (!id) return '<span></span>';
  const taken = state.trip.occupied.find(o => o.seat === id);
  const selected = state.passengers.some(p => p.seat === id);
  return `<button class="seat ${selected ? 'sel' : ''}" data-act="seat" data-value="${id}" ${taken ? 'disabled' : ''}
    aria-pressed="${selected}" aria-label="${t('seat')} ${id}${taken ? ', ' + t('occupied') + ', ' + t(taken.gender) : ''}">
    ${icon(state.trip.bus.seatKind)}${id}${taken ? `<span class="badge ${taken.gender}">${icon(taken.gender)}</span>` : ''}</button>`;
}

function genderBlock(p, i) {
  return `<div class="who">${icon('user')} ${t('passenger', { n: i + 1 })}<em>${t('seat')} ${p ? p.seat : '—'}</em></div>
    <div class="toggle">${['male', 'female'].map(g => `<button data-act="gender" data-value="${g}" data-seat="${p?.seat || ''}"
      aria-pressed="${p?.gender === g}" ${p ? '' : 'disabled'}>${t(g)}</button>`).join('')}</div>`;
}

const total = () => state.trip.price * state.passengers.length;
const seatList = () => state.passengers.map(p => p.seat).join(', ') || t('none');

function checkoutBar() {
  return `<div class="totals"><div><small>${t('selectedSeats')}</small><b>${seatList()}</b></div>
      <div><small>${t('totalPrice')}</small><b>${money(total())}</b></div></div>
    <button class="primary" data-act="pay" ${state.trip.departed ? 'disabled' : ''}>${t('checkout')} →</button>`;
}

function seatsView() {
  const trip = state.trip;
  const head = header(t('checkoutTitle'), `<button class="round" data-act="help" aria-label="${t('help')}">${icon('help')}</button>`);
  if (state.loading || state.failed || !trip) return head + statusBlock();
  return `${head}<div class="wrap checkout"><div>
    <section class="card summary"><h2>${icon('bus')} ${t('summary')}</h2>
      ${inputField('fullName', 'fullName', 'text', t('namePlaceholder'), true)}
      ${inputField('phone', 'phone', 'tel', '012 345 678', true)}
      ${inputField('email', 'email', 'email', 'example@email.com', false)}
      <div class="route"><div class="ends"><span>${placeName(trip.from)}</span><span>→</span><span>${placeName(trip.to)}</span></div>
        <p>${formatDate(trip.date)} · ${formatTime(trip.departure)}</p><p>${pick(trip.bus.name)} · ${t(trip.bus.type)}</p></div>
    </section></div><div>
    <section class="card">
      <div class="legend"><span><i></i>${t('available')}</span><span><i class="s">✓</i>${t('selected')}</span><span><i class="o">×</i>${t('occupied')}</span></div>
      <div class="legend kinds"><span>${icon('seater')}${t('seater')}</span><span>${icon('sleeper')}${t('sleeper')}</span></div>
    </section>
    <section class="card map"><div class="driver" title="${t('driver')}">${icon('driver')}</div><hr>
      <div class="grid">${trip.layout.flat().map(seatButton).join('')}</div></section></div><div class="side">
    <section class="card" id="gender"><h2>${t('selectGender')}</h2>
      ${state.passengers.length ? state.passengers.map(genderBlock).join('') : genderBlock(null, 0)}
      <p class="note">${t('genderNote')}</p></section>
    <footer class="bar" id="bar">${checkoutBar()}</footer></div></div>`;
}

/* ---------- Confirmation ---------- */
function confirmView() {
  const b = state.booking;
  const row = (k, v) => `<dt>${t(k)}</dt><dd>${v}</dd>`;
  return `${header(t('appName'))}
    <div class="narrow"><section class="card done"><div class="tick ${b.status}">${b.status === 'cancelled' ? '×' : '✓'}</div><h2 style="justify-content:center">${t(b.status === 'cancelled' ? 'cancelledTitle' : 'confirmed')}</h2>
      <div class="code">${t('bookingCode')}<b>${b.code}</b></div>
      <dl>${row('fullName', esc(b.fullName))}${row('phone', esc(b.phone))}
        ${row('from', placeName(b.trip.from))}${row('to', placeName(b.trip.to))}
        ${row('departDate', formatDate(b.trip.date))}${row('departure', formatTime(b.trip.departure))}
        ${row('selectedSeats', b.passengers.map(p => `${p.seat} (${t(p.gender)})`).join('<br>'))}
        ${row('totalPrice', money(b.total))}${row('status', t(b.status))}</dl>
    </section>
    <div class="card">${b.status !== 'cancelled' && state.search.returnDate && b.trip.from === state.search.from
      ? `<button class="primary" data-act="return">${t('bookReturn')}</button>` : ''}
      ${cancelButton(b)}
      <button class="secondary" data-act="bookings">${t('navBookings')}</button>
      <button class="secondary" data-act="home">${t('home')}</button></div></div>`;
}

/* ---------- Bottom sheets ---------- */
function sheetView() {
  const sh = state.sheet;
  if (!sh) return '';
  let title = '', body = '';
  if (sh.type === 'places') {
    title = t(sh.field);
    const other = state.search[sh.field === 'from' ? 'to' : 'from'];
    body = `<input class="find" id="find" placeholder="${t('searchProvince')}" aria-label="${t('searchProvince')}">` + state.locations.map(l => `<button class="option" data-act="choose" data-value="${l.id}" data-name="${l.name.km} ${l.name.en.toLowerCase()}" ${l.id === other ? 'disabled' : ''}>${pick(l.name)}</button>`).join('');
  } else if (sh.type === 'calendar') {
    title = t(sh.field === 'date' ? 'departDate' : 'returnDate');
    const [y, m] = sh.month.split('-').map(Number);
    const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const min = sh.field === 'date' ? today() : state.search.date;
    const max = addDays(today(), 29);
    let cells = Array.from({ length: 7 }, (_, i) => `<small>${weekdayName(i)}</small>`).join('');
    cells += '<span></span>'.repeat(weekday(sh.month + '-01'));
    for (let d = 1; d <= count; d++) {
      const date = `${sh.month}-${String(d).padStart(2, '0')}`;
      cells += `<button data-act="date" data-value="${date}" class="${state.search[sh.field] === date ? 'on' : ''}" ${date < min || date > max ? 'disabled' : ''}>${d}</button>`;
    }
    body = `<div class="month"><button class="round" data-act="month" data-value="-1" aria-label="${t('prevMonth')}">‹</button>
      <b>${monthName(m - 1)} ${y}</b><button class="round" data-act="month" data-value="1" aria-label="${t('nextMonth')}">›</button></div>
      <div class="cal">${cells}</div>
      ${sh.field === 'returnDate' ? `<button class="secondary" data-act="date" data-value="">${t('clearDate')}</button>` : ''}`;
  } else if (sh.type === 'success') {
    title = t('successTitle');
    body = `<div class="done"><div class="tick">✓</div><p style="margin-bottom:18px">${t('successText', { code: state.booking.code })}</p>
      <button class="primary" data-act="close">${t('ok')}</button></div>`;
  } else if (sh.type === 'cancel') {
    title = t('cancelBooking');
    body = `<p style="margin-bottom:18px">${t('cancelAsk', { code: sh.code })}</p>
      <button class="primary red" data-act="doCancel" data-value="${sh.code}">${t('yesCancel')}</button>
      <button class="secondary" data-act="close">${t('keep')}</button>`;
  } else if (sh.type === 'point') {
    title = t(sh.kind);
    body = `<p><b>${placeName(sh.id)}</b></p><p>${pick(place(sh.id)?.stop)}</p>`;
  } else if (sh.type === 'help') {
    title = t('help');
    body = `<p>${t('helpText')}</p>`;
  } else if (sh.type === 'pay') {
    title = t('payTitle');
    body = `<dl>${`<dt>${t('selectedSeats')}</dt><dd>${seatList()}</dd><dt>${t('totalPrice')}</dt><dd>${money(total())}</dd>`}</dl>
      <p class="note" style="margin:14px 0">${t('payNote')}</p>
      <button class="primary" data-act="confirm" ${state.paying ? 'disabled' : ''}>${t(state.paying ? 'processing' : 'payNow')}</button>`;
  }
  return `<div class="overlay" data-act="close"><div class="panel" role="dialog" aria-modal="true" aria-label="${title}">
    <header><h2>${title}</h2><button class="round" data-act="close" aria-label="${t('close')}">×</button></header>${body}</div></div>`;
}

/* ---------- Pages ---------- */
const route = () => {
  const query = new URLSearchParams(location.search);
  return { name: document.body.dataset.page, id: query.get('id'), query };
};

const searchQuery = extra => new URLSearchParams({ ...state.search, ...extra }).toString();
const tripsUrl = () => 'trips.html?' + searchQuery({ filter: state.filter });
const go = url => { location.href = url; };

const cancelButton = b => (b.status !== 'cancelled' && !b.trip.departed
  ? `<button class="danger" data-act="askCancel" data-value="${b.code}">${t('cancelBooking')}</button>` : '');

function render() {
  const { name } = route();
  const strip = $('#days')?.scrollLeft;
  const views = { home: homeView, trips: tripsView, seats: seatsView, confirm: confirmView, login: loginView, client: clientView, admin: adminView };
  // The login page has no header or footer, only the language switch
  app.innerHTML = name === 'login'
    ? `<div class="login-lang">${langSwitch()}</div><div class="page login-page">${loginView()}</div>`
    : navbar() + `<div class="page">${views[name]()}</div>
      <footer class="foot"><b>${t('appName')}</b><span>${t('footer')}</span></footer>`;
  $('#sheet').innerHTML = sheetView();
  if (strip !== undefined && $('#days')) $('#days').scrollLeft = strip;
  document.title = t('appName');
}

let requestNo = 0;
async function load(task) {
  const n = ++requestNo;
  state.loading = true;
  state.failed = '';
  render();
  try {
    const apply = await task();
    if (n !== requestNo) return;
    apply();
  } catch (err) {
    if (n !== requestNo) return;
    state.failed = err.error || 'SERVER_ERROR';
  }
  state.loading = false;
  render();
}

async function openPage() {
  const r = route();
  const q = Object.fromEntries(r.query);
  state.sheet = null;
  if (place(q.from) && place(q.to) && q.date) {
    state.search = { from: q.from, to: q.to, date: q.date, returnDate: q.returnDate || '' };
    state.filter = q.filter || '';
  }
  const user = currentUser();
  if (r.name === 'login' && user) return location.replace(dashboardUrl(user));
  // The app opens on the login page
  if (!user && r.name !== 'login') {
    const next = r.name === 'trips' || r.name === 'seats' ? '?' + new URLSearchParams({ next: r.name + '.html' + location.search }) : '';
    return location.replace('login.html' + next);
  }
  if (r.name === 'client' || r.name === 'admin') {
    if (!user) return location.replace('login.html');
    if (user.role !== r.name) return location.replace(dashboardUrl(user));
    try {
      dashboardBookings = await api('/api/bookings');
      dashboardUsers = user.role === 'admin' ? await api('/api/auth/users') : [];
    } catch (err) { dashboardBookings = []; dashboardUsers = []; }
  }
  if (r.name === 'trips') {
    if (!place(q.from) || !place(q.to) || !q.date) return location.replace('index.html');
    return load(async () => {
      const trips = await api('/api/trips?' + new URLSearchParams({ from: q.from, to: q.to, date: q.date }));
      return () => (state.trips = trips);
    });
  }
  if (r.name === 'seats') {
    return load(async () => {
      const trip = await api('/api/trips/' + encodeURIComponent(r.id));
      return () => {
        state.trip = trip;
        restoreDraft(trip);
      };
    });
  }
  if (r.name === 'confirm') {
    try { state.booking = await findBooking(q.code); } catch { state.booking = null; }
    // Only the owner or the admin can open a ticket
    if (!user) return location.replace('login.html');
    if (!state.booking || (user.role !== 'admin' && state.booking.userEmail !== user.email)) return location.replace(dashboardUrl(user));
    if (q.new) {
      state.sheet = { type: 'success' };
      r.query.delete('new');
      try { history.replaceState(null, '', 'success.html?' + r.query); } catch {}
    }
  }
  render();
  if (location.hash === '#routes') $('#routes')?.scrollIntoView();
}

async function confirmBooking() {
  if (state.paying || missing()) return;
  state.paying = true;
  render();
  const tripId = state.trip.id;
  try {
    const booking = await api('/api/bookings', {
      method: 'POST',
      body: JSON.stringify({ tripId, ...state.form, passengers: state.passengers, userEmail: currentUser().email })
    });
    saveDraft(null);
    location.replace('success.html?' + searchQuery({ code: booking.code, new: 1 }));
  } catch (err) {
    state.paying = false;
    state.sheet = null;
    if (err.error === 'SEAT_TAKEN') {
      state.passengers = state.passengers.filter(p => !err.seats.includes(p.seat));
      try { state.trip = await api('/api/trips/' + tripId); } catch {}
    }
    render();
    showError(err);
  }
}

// Keep the form while the user goes to the login page
function saveDraft(draft) {
  try { sessionStorage.setItem('busConnectDraft', JSON.stringify(draft)); } catch {}
}
function restoreDraft(trip) {
  let draft = null;
  try { draft = JSON.parse(sessionStorage.getItem('busConnectDraft')); } catch {}
  if (draft?.tripId === trip.id) {
    state.form = draft.form;
    state.passengers = draft.passengers.filter(p => !trip.occupied.some(o => o.seat === p.seat));
  }
  const user = currentUser();
  if (user?.role === 'client') {
    state.form.fullName ||= user.name;
    state.form.email ||= user.email;
  }
}

const openCalendar = field => {
  const current = state.search[field] || state.search.date;
  state.sheet = { type: 'calendar', field, month: current.slice(0, 7) };
};

const actions = {
  lang: v => i18n.set(v),
  back: () => {
    const { name } = route();
    if (name === 'seats' && state.search.from) go(tripsUrl()); else go('index.html');
    return false;
  },
  home: () => { go('index.html'); return false; },
  bookings: () => { actions.account(); return false; },
  account: () => { const user = currentUser(); go(user ? dashboardUrl(user) : 'login.html'); return false; },
  logout: () => { logout(); saveDraft(null); go('login.html'); return false; },
  role: value => { authForm.role = value; authForm.mode = 'login'; authForm.error = ''; },
  mode: () => { authForm.mode = authForm.mode === 'login' ? 'register' : 'login'; authForm.error = ''; },
  askCancel: code => (state.sheet = { type: 'cancel', code }),
  doCancel: async code => {
    state.sheet = null;
    try {
      await cancelBooking(code);
      if (route().name === 'confirm') state.booking = await findBooking(code);
      if (route().name === 'client' || route().name === 'admin') dashboardBookings = await api('/api/bookings');
      toast(t('cancelDone'));
    } catch (err) { showError(err); }
    render();
  },
  routes: () => {
    if (route().name !== 'home') { go('index.html#routes'); return false; }
    $('#routes').scrollIntoView({ behavior: 'smooth' });
    return false;
  },
  popular: value => {
    const [from, to] = value.split('_');
    state.search = { from, to, date: addDays(today(), 1), returnDate: '' };
    state.filter = '';
    go(tripsUrl());
    return false;
  },
  places: field => (state.sheet = { type: 'places', field }),
  choose: id => { state.search[state.sheet.field] = id; state.sheet = null; },
  swap: () => { const s = state.search; [s.from, s.to] = [s.to, s.from]; },
  calendar: openCalendar,
  month: step => {
    const [y, m] = state.sheet.month.split('-').map(Number);
    state.sheet.month = new Date(Date.UTC(y, m - 1 + Number(step), 1)).toISOString().slice(0, 7);
  },
  date: value => {
    const s = state.search;
    s[state.sheet.field] = value;
    if (s.returnDate && s.returnDate < s.date) s.returnDate = '';
    state.sheet = null;
    if (route().name === 'trips') { go(tripsUrl()); return false; }
  },
  search: () => { state.filter = ''; go(tripsUrl()); return false; },
  day: date => {
    state.search.date = date;
    if (state.search.returnDate && state.search.returnDate < date) state.search.returnDate = '';
    go(tripsUrl());
    return false;
  },
  filter: f => (state.filter = state.filter === f ? '' : f),
  point: (id, el) => (state.sheet = { type: 'point', id, kind: el.dataset.kind }),
  trip: id => { go('seats.html?' + searchQuery({ id })); return false; },
  help: () => (state.sheet = { type: 'help' }),
  seat: id => {
    const i = state.passengers.findIndex(p => p.seat === id);
    if (i >= 0) state.passengers.splice(i, 1);
    else if (state.passengers.length >= 6) { toast(t('errors.TOO_MANY_SEATS')); }
    else state.passengers.push({ seat: id, gender: '' });
  },
  gender: (g, el) => { const p = state.passengers.find(x => x.seat === el.dataset.seat); if (p) p.gender = g; },
  pay: () => {
    const m = missing();
    if (!m) {
      if (currentUser()) { state.sheet = { type: 'pay' }; return; }
      saveDraft({ tripId: state.trip.id, form: state.form, passengers: state.passengers });
      go('login.html?' + new URLSearchParams({ next: 'seats.html' + location.search }));
      return false;
    }
    state.touched = { fullName: true, phone: true, email: true };
    toast(t('errors.' + m));
    const bad = ['fullName', 'phone', 'email'].find(fieldError);
    render();
    (bad ? $(`[name=${bad}]`) : $(m === 'SEAT_REQUIRED' ? '.map' : '#gender')).scrollIntoView({ block: 'center' });
    return false;
  },
  confirm: () => { confirmBooking(); return false; },
  close: () => { if (!state.paying) state.sheet = null; },
  return: () => {
    const s = state.search;
    state.search = { from: s.to, to: s.from, date: s.returnDate, returnDate: '' };
    state.filter = '';
    go(tripsUrl());
    return false;
  },
  reload: () => { openPage(); return false; }
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  // Clicks inside the panel must not close the sheet
  if (el.classList.contains('overlay') && e.target !== el) return;
  if (actions[el.dataset.act](el.dataset.value, el) !== false) render();
});

// Update only the error text and bottom bar while typing, so the input keeps focus
document.addEventListener('input', e => {
  if (e.target.id === 'find') {
    const word = e.target.value.trim().toLowerCase();
    document.querySelectorAll('.option').forEach(o => (o.hidden = !o.dataset.name.includes(word)));
    return;
  }
  if (e.target.id === 'adminFind') {
    const word = e.target.value.trim().toLowerCase();
    document.querySelectorAll('.searchable').forEach(row => (row.hidden = !row.dataset.text.includes(word)));
    return;
  }
  const name = e.target.name;
  if (name?.startsWith('auth_')) { authForm[name] = e.target.value; return; }
  if (!(name in state.form)) return;
  state.form[name] = e.target.value;
  if (state.touched[name]) showFieldError(e.target);
  $('#bar').innerHTML = checkoutBar();
});
document.addEventListener('focusout', e => {
  const name = e.target.name;
  if (!(name in state.form) || !e.target.isConnected) return;
  state.touched[name] = true;
  showFieldError(e.target);
});
function showFieldError(input) {
  const error = fieldError(input.name);
  input.classList.toggle('bad', !!error);
  const out = $(`[data-err="${input.name}"]`);
  if (out) out.textContent = error ? t('errors.' + error) : '';
}
// After login: continue where the user was going, or open their dashboard
function enter(user) {
  const next = route().query.get('next') || '';
  go(/^(trips|seats)\.html\?/.test(next) ? next : dashboardUrl(user));
}

document.addEventListener('submit', async e => {
  if (e.target.id !== 'authForm') return;
  e.preventDefault();
  const f = authForm;
  try {
    const user = f.role === 'client' && f.mode === 'register'
      ? await register(f.auth_name, f.auth_email, f.auth_password)
      : await login(f.role, f.auth_email, f.auth_password);
    enter(user);
  } catch (err) {
    f.error = err.error || 'SERVER_ERROR';
    render();
  }
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && state.sheet && !state.paying) { state.sheet = null; render(); }
});

(async function start() {
  i18n.load();
  try {
    state.locations = await api('/api/locations');
  } catch (err) {
    // Backend not reachable: show a clear message instead of a blank page
    const base = window.API_BASE || location.origin;
    document.body.insertAdjacentHTML('afterbegin', `<div style="max-width:560px;margin:60px auto;padding:24px;font-family:sans-serif;border:1px solid #f5c2c7;background:#fff5f5;border-radius:12px;line-height:1.6">
      <h2 style="margin-top:0">Cannot reach the BusConnect API</h2>
      <p>The page could not load data from <b>${esc(base)}/api/locations</b>.</p>
      <ol><li>Start the backend: <code>cd backend &amp;&amp; npm install &amp;&amp; npm start</code></li>
      <li>Check <code>backend/.env</code> (MONGODB_URI, JWT_SECRET)</li>
      <li>Check <code>frontend/js/config.js</code> (API_BASE)</li></ol>
      <button id="apiRetry" style="padding:8px 16px">Retry</button></div>`);
    document.getElementById('apiRetry').addEventListener('click', () => location.reload());
    console.error('API error:', err);
    return;
  }
  // Reload when returning with the browser Back button, so seats stay up to date
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  openPage();
})();
