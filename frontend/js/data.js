// Sample data and booking rules, all inside the browser (no server)
const loc = (id, km, en, stopKm, stopEn) => ({ id, name: { km, en }, stop: { km: stopKm, en: stopEn } });
// All 25 capital city and provinces of Cambodia
const LOCATIONS = [
  loc('pp', 'ភ្នំពេញ', 'Phnom Penh', 'ក្រុងភ្នំពេញ', 'Phnom Penh City'),
  loc('bm', 'បន្ទាយមានជ័យ', 'Banteay Meanchey', 'ក្រុងសិរីសោភ័ណ', 'Serei Saophoan City'),
  loc('bb', 'បាត់ដំបង', 'Battambang', 'ក្រុងបាត់ដំបង', 'Battambang City'),
  loc('kc', 'កំពង់ចាម', 'Kampong Cham', 'ក្រុងកំពង់ចាម', 'Kampong Cham City'),
  loc('kn', 'កំពង់ឆ្នាំង', 'Kampong Chhnang', 'ក្រុងកំពង់ឆ្នាំង', 'Kampong Chhnang City'),
  loc('ks', 'កំពង់ស្ពឺ', 'Kampong Speu', 'ក្រុងច្បារមន', 'Chbar Mon City'),
  loc('km', 'កំពង់ធំ', 'Kampong Thom', 'ក្រុងស្ទឹងសែន', 'Stung Saen City'),
  loc('kp', 'កំពត', 'Kampot', 'ក្រុងកំពត', 'Kampot City'),
  loc('kd', 'កណ្ដាល', 'Kandal', 'ក្រុងតាខ្មៅ', 'Ta Khmau City'),
  loc('ke', 'កែប', 'Kep', 'ក្រុងកែប', 'Kep City'),
  loc('kk', 'កោះកុង', 'Koh Kong', 'ក្រុងខេមរភូមិន្ទ', 'Khemarak Phoumin City'),
  loc('kt', 'ក្រចេះ', 'Kratie', 'ក្រុងក្រចេះ', 'Kratie City'),
  loc('mk', 'មណ្ឌលគិរី', 'Mondulkiri', 'ក្រុងសែនមនោរម្យ', 'Sen Monorom City'),
  loc('om', 'ឧត្ដរមានជ័យ', 'Oddar Meanchey', 'ក្រុងសំរោង', 'Samraong City'),
  loc('pl', 'ប៉ៃលិន', 'Pailin', 'ក្រុងប៉ៃលិន', 'Pailin City'),
  loc('sv', 'ព្រះសីហនុ', 'Preah Sihanouk', 'ក្រុងព្រះសីហនុ', 'Sihanoukville'),
  loc('ph', 'ព្រះវិហារ', 'Preah Vihear', 'ក្រុងព្រះវិហារ', 'Preah Vihear City'),
  loc('pv', 'ព្រៃវែង', 'Prey Veng', 'ក្រុងព្រៃវែង', 'Prey Veng City'),
  loc('ps', 'ពោធិ៍សាត់', 'Pursat', 'ក្រុងពោធិ៍សាត់', 'Pursat City'),
  loc('rk', 'រតនគិរី', 'Ratanakiri', 'ក្រុងបានលុង', 'Banlung City'),
  loc('sr', 'សៀមរាប', 'Siem Reap', 'ក្រុងសៀមរាប', 'Siem Reap City'),
  loc('st', 'ស្ទឹងត្រែង', 'Stung Treng', 'ក្រុងស្ទឹងត្រែង', 'Stung Treng City'),
  loc('sg', 'ស្វាយរៀង', 'Svay Rieng', 'ក្រុងស្វាយរៀង', 'Svay Rieng City'),
  loc('tk', 'តាកែវ', 'Takeo', 'ក្រុងដូនកែវ', 'Doun Kaev City'),
  loc('tm', 'ត្បូងឃ្មុំ', 'Tboung Khmum', 'ក្រុងសួង', 'Suong City')
];

const makeBus = (km, en, type, seatKind, seatCount) =>
  ({ name: { km, en }, type, seatKind, seatCount, image: `images/${type}.svg` });
const BUSES = {
  van: makeBus('រថយន្តតូច', 'Mini Van', 'minivan', 'seater', 15),
  day: makeBus('ឡានក្រុងពេលថ្ងៃ', 'Day Bus', 'daybus', 'seater', 33),
  night10: makeBus('ឡានក្រុងពេលយប់', 'Night Bus', 'nightbus', 'sleeper', 10),
  night12: makeBus('ឡានក្រុងពេលយប់', 'Night Bus', 'nightbus', 'sleeper', 12)
};

// [bus, departure, arrival, price, promotion]
const NIGHT = [['night10', '20:00', '00:00', 10, false], ['night12', '20:30', '00:30', 10, true]];
const ALL_DAY = [['van', '07:30', '12:00', 12, false], ['day', '13:00', '18:30', 9, true], ...NIGHT];
const scheduleFor = (from, to) => ([from, to].sort().join() === 'kt,rk' ? NIGHT : ALL_DAY);

const SEAT_ROWS = [[0, 0, 1, 1], [1, 1, 1, 0], [1, 1, 0, 1], [1, 1, 0, 1], [1, 1, 1, 1]];
function seatLayout(count) {
  const rows = [];
  for (let r = 0, n = 0; n < count; r++) {
    rows.push(SEAT_ROWS[r % SEAT_ROWS.length].map(c => (c && n < count ? 'A' + ++n : null)));
  }
  return rows;
}

// All trip and booking operations are served by the Node.js API.
async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body) headers['Content-Type'] = 'application/json';
  if (authToken()) headers.Authorization = 'Bearer ' + authToken();
  const response = await fetch((window.API_BASE || '') + path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw data.error ? data : { error: 'SERVER_ERROR' };
  return data;
}
async function savedBookings() { return api('/api/bookings'); }
async function findBooking(code) { try { return await api('/api/bookings/' + encodeURIComponent(code)); } catch { return null; } }
async function cancelBooking(code) { return api('/api/bookings/' + encodeURIComponent(code) + '/cancel', { method:'PATCH' }); }
const cambodiaNow = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString();
