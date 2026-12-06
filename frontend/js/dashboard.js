// Login page, client dashboard and admin dashboard
const authForm = { role: 'client', mode: 'login', auth_name: '', auth_email: '', auth_password: '', error: '' };

let dashboardBookings = [];
let dashboardUsers = [];
const allBookings = () => dashboardBookings;
const dashboardUrl = user => (user.role === 'admin' ? 'admin.html' : 'client.html');
const seatText = b => b.passengers.map(p => p.seat).join(', ');

function loginView() {
  const f = authForm;
  const register = f.role === 'client' && f.mode === 'register';
  const tab = (act, value, current, label) =>
    `<button type="button" data-act="${act}" data-value="${value}" aria-pressed="${current === value}">${t(label)}</button>`;
  const input = (name, label, type, auto) => `<label class="field">${t(label)}
    <input name="${name}" type="${type}" autocomplete="${auto}" value="${esc(f[name])}" required></label>`;
  return `<div class="narrow auth"><form class="card" id="authForm" novalidate>
    <img src="images/logo-full.png" alt="${t('appName')}"><h2>${t(register ? 'register' : 'login')}</h2>
    <div class="toggle">${tab('role', 'client', f.role, 'client')}${tab('role', 'admin', f.role, 'admin')}</div>
    ${register ? input('auth_name', 'fullName', 'text', 'name') : ''}
    ${input('auth_email', 'email', 'email', 'username')}
    ${input('auth_password', 'password', 'password', register ? 'new-password' : 'current-password')}
    <p class="err" role="alert">${f.error ? t('errors.' + f.error) : ''}</p>
    <button class="primary" type="submit">${t(register ? 'register' : 'login')}</button>
    ${f.role === 'client'
      ? `<button type="button" class="secondary" data-act="mode">${t(register ? 'haveAccount' : 'noAccount')}</button>` : ''}
  </form>
  </div>`;
}

const stats = items => `<div class="stats">${items.map(([label, value]) =>
  `<div class="card"><small>${t(label)}</small><b>${value}</b></div>`).join('')}</div>`;

function summary(list) {
  const paid = list.filter(b => b.status !== 'cancelled');
  return {
    total: list.length,
    upcoming: paid.filter(b => !b.trip.departed).length,
    cancelled: list.length - paid.length,
    money: money(paid.reduce((sum, b) => sum + b.total, 0))
  };
}

const statusTag = b => `<em class="tag ${b.status}">${t(b.status)}</em>`;

function dashHead(title, user) {
  return `<div class="dash-head"><div><h1>${t(title)}</h1><p class="note">${esc(user.name)} · ${esc(user.email)}</p></div>
    <button class="danger" data-act="logout">${t('logout')}</button></div>`;
}

function clientView() {
  const user = currentUser();
  const list = allBookings().filter(b => b.userEmail === user.email);
  const s = summary(list);
  return `<div class="wrap">${dashHead('clientDash', user)}
    ${stats([['totalBookings', s.total], ['upcoming', s.upcoming], ['cancelledCount', s.cancelled], ['spent', s.money]])}
    <div class="dash-title"><h2>${t('navBookings')}</h2><button class="primary small" data-act="home">+ ${t('newBooking')}</button></div>
    ${list.length ? `<div class="tickets">${list.map(b => `<section class="card ticket">
      <div class="row"><b>${b.code}</b>${statusTag(b)}</div>
      <p><b>${placeName(b.trip.from)} → ${placeName(b.trip.to)}</b></p>
      <p class="note">${formatDate(b.trip.date)} · ${formatTime(b.trip.departure)} · ${t('seat')} ${seatText(b)} · ${money(b.total)}</p>
      <div class="row"><a href="success.html?code=${b.code}">${t('view')}</a>${cancelButton(b)}</div></section>`).join('')}</div>`
      : `<p class="card message">${t('noBookings')}</p>`}</div>`;
}

function table(heads, rows, empty) {
  if (!rows.length) return `<p class="card message">${t(empty)}</p>`;
  return `<div class="card table"><table><thead><tr>${heads.map(h => `<th>${h ? t(h) : ''}</th>`).join('')}</tr></thead>
    <tbody>${rows.join('')}</tbody></table></div>`;
}

function adminView() {
  const list = allBookings();
  const s = summary(list);
  const users = dashboardUsers;
  const bookingRows = list.map(b => `<tr class="searchable" data-text="${esc([b.code, b.fullName, b.phone, b.userEmail].join(' ').toLowerCase())}">
    <td><a href="success.html?code=${b.code}">${b.code}</a></td><td>${esc(b.fullName)}<br><small>${esc(b.phone)}</small></td>
    <td>${placeName(b.trip.from)} → ${placeName(b.trip.to)}</td><td>${formatDate(b.trip.date)}<br><small>${formatTime(b.trip.departure)}</small></td>
    <td>${seatText(b)}</td><td>${money(b.total)}</td><td>${statusTag(b)}</td><td>${cancelButton(b)}</td></tr>`);
  const userRows = users.map(u => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td>
    <td>${list.filter(b => b.userEmail === u.email).length}</td></tr>`);
  return `<div class="wrap">${dashHead('adminDash', currentUser())}
    ${stats([['totalBookings', s.total], ['revenue', s.money], ['cancelledCount', s.cancelled], ['totalClients', users.length]])}
    <div class="dash-title"><h2>${t('allBookings')}</h2><input class="find" id="adminFind" placeholder="${t('searchBooking')}" aria-label="${t('searchBooking')}"></div>
    ${table(['bookingCode', 'fullName', 'route', 'departDate', 'seat', 'totalPrice', 'status', ''], bookingRows, 'noData')}
    <div class="dash-title"><h2>${t('clientList')}</h2></div>
    ${table(['fullName', 'email', 'totalBookings'], userRows, 'noData')}</div>`;
}
