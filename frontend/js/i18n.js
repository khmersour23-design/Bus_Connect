// Language switch: texts come from js/lang.js
const i18n = {
  lang: 'km',
  texts: {},

  load() {
    this.texts = LANG;
    let saved = null;
    try { saved = localStorage.getItem('busConnectLang'); } catch {}
    this.set(saved === 'en' ? 'en' : 'km');
  },

  set(lang) {
    this.lang = lang;
    document.documentElement.lang = lang;
    try { localStorage.setItem('busConnectLang', lang); } catch {}
  }
};

function t(key, vars = {}) {
  const dict = i18n.texts[i18n.lang] || {};
  const text = key.split('.').reduce((o, k) => o && o[k], dict) ?? key;
  return String(text).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? '');
}

// Pick the current language from a {km, en} object (locations, buses)
const pick = obj => (obj ? obj[i18n.lang] : '');

function formatDate(date) {
  const [y, m, d] = date.split('-').map(Number);
  return `${d} ${i18n.texts[i18n.lang].months[m - 1]} ${y}`;
}
const monthName = i => i18n.texts[i18n.lang].months[i];
const weekdayName = i => i18n.texts[i18n.lang].weekdays[i];

function formatTime(time) {
  const [h, m] = time.split(':').map(Number);
  const khmer = h < 4 ? 'យប់' : h < 12 ? 'ព្រឹក' : h === 12 ? 'ថ្ងៃត្រង់' : h < 18 ? 'រសៀល' : 'យប់';
  const suffix = i18n.lang === 'km' ? khmer : (h < 12 ? 'AM' : 'PM');
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${suffix}`;
}
