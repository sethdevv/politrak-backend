const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { supabase, generateHashId } = require('../db');
const { JWT_SECRET, authenticate } = require('../middleware/auth');
const router = express.Router();

router.post('/register', async (req, res) => {
  const { email, password, region, role } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  const { data: existing } = await supabase.from('users').select('id').eq('email', email.toLowerCase()).maybeSingle();
  if (existing) return res.status(409).json({ error: 'An account with this email already exists.' });
  const passwordHash = await bcrypt.hash(password, 10);
  const { data: user, error } = await supabase.from('users').insert({
    hash_id: generateHashId(), email: email.toLowerCase(), password_hash: passwordHash,
    role: role === 'politician' ? 'politician' : 'voter', region: region || null
  }).select().single();
  if (error) return res.status(500).json({ error: 'Failed to create account.' });
  const token = jwt.sign({ id: user.id, hashId: user.hash_id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({ message: 'Account created.', token, user: { id: user.id, hashId: user.hash_id, role: user.role, rank: user.rank, govCoins: user.gov_coins } });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });
  const { data: user } = await supabase.from('users').select('*').eq('email', email.toLowerCase()).maybeSingle();
  if (!user) return res.status(401).json({ error: 'Invalid email or password.' });
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(401).json({ error: 'Invalid email or password.' });
  const token = jwt.sign({ id: user.id, hashId: user.hash_id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ message: 'Login successful.', token, user: { id: user.id, hashId: user.hash_id, role: user.role, rank: user.rank, govCoins: user.gov_coins } });
});

router.get('/me', authenticate, async (req, res) => {
  const { data: user } = await supabase.from('users').select('*').eq('id', req.user.id).maybeSingle();
  if (!user) return res.status(404).json({ error: 'User not found.' });
  res.json({ id: user.id, hashId: user.hash_id, email: user.email, role: user.role, rank: user.rank, govCoins: user.gov_coins, region: user.region, verified: user.verified });
});

module.exports = router;
