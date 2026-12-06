// Authentication is handled by the BusConnect API. Only the JWT and public user are stored in this browser.
const AUTH_KEY = 'busConnectAuth';
const authState = () => { try { return JSON.parse(localStorage.getItem(AUTH_KEY)) || null; } catch { return null; } };
const currentUser = () => authState()?.user || null;
const authToken = () => authState()?.token || '';
const saveAuth = data => localStorage.setItem(AUTH_KEY, JSON.stringify(data));
const logout = () => { localStorage.removeItem(AUTH_KEY); };
async function authRequest(path, payload) {
  const res = await fetch((window.API_BASE || '') + '/api/auth/' + path, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
  const data = await res.json().catch(()=>({error:'SERVER_ERROR'}));
  if(!res.ok) throw data; saveAuth(data); return data.user;
}
async function register(name,email,password) { return authRequest('register',{name,email,password}); }
async function login(role,email,password) { return authRequest('login',{role,email,password}); }
