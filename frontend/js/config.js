// ============================================================
// BusConnect frontend config  (the ONLY file you edit to deploy)
// ============================================================
// API_BASE = where the backend lives.
//   ''                       -> same site (AWS + Nginx: /api is proxied to Node)  <- production
//   'http://localhost:5000'  -> local testing with VS Code Live Server
//   'https://api.example.com'-> backend on a separate domain
//
// Auto mode below: opened from localhost / 127.0.0.1 on any port other than 5000
// (e.g. Live Server on 5500) -> use http://localhost:5000. Everywhere else -> ''.
// To force a value, replace the line with:  window.API_BASE = 'https://...';
(function () {
  const h = location.hostname;
  const isLocal = h === 'localhost' || h === '127.0.0.1' || h === '';
  window.API_BASE = isLocal && location.port !== '5000' ? 'http://localhost:5000' : '';
})();
