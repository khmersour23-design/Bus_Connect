const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const publicUser = u => ({ id: u._id, name: u.name, email: u.email, role: u.role });
const tokenFor = u => jwt.sign({ sub: u._id.toString(), role: u.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'NAME_REQUIRED' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')) return res.status(400).json({ error: 'EMAIL_INVALID' });
    if (typeof password !== 'string' || password.length < 6) return res.status(400).json({ error: 'PASSWORD_SHORT' });
    const normalized = email.trim().toLowerCase();
    if (await User.exists({ email: normalized })) return res.status(409).json({ error: 'EMAIL_USED' });
    const user = await User.create({ name: name.trim(), email: normalized, passwordHash: await bcrypt.hash(password, 12), role: 'client' });
    res.status(201).json({ token: tokenFor(user), user: publicUser(user) });
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password, role } = req.body;
    const user = await User.findOne({ email: String(email || '').trim().toLowerCase() });
    if (!user || user.role !== (role === 'admin' ? 'admin' : 'client') || !await bcrypt.compare(password || '', user.passwordHash))
      return res.status(401).json({ error: 'LOGIN_FAILED' });
    res.json({ token: tokenFor(user), user: publicUser(user) });
  } catch (e) { next(e); }
});
router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));
router.get('/users', requireAuth, requireAdmin, async (req,res,next) => { try { const users = await User.find({role:'client'}).select('name email'); res.json(users); } catch(e) { next(e); } });
module.exports = router;
