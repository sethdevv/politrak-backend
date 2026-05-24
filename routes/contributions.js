const express = require('express');
const { supabase } = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const router = express.Router();

router.post('/', authenticate, async (req, res) => {
  const { politicianId, type, content, source } = req.body;
  if (!politicianId || !type || !content) return res.status(400).json({ error: 'politicianId, type, and content are required.' });
  const { data, error } = await supabase.from('contributions').insert({ politician_id: politicianId, submitted_by: req.user.id, type, content, source: source || null }).select().single();
  if (error) return res.status(500).json({ error: 'Failed to submit contribution.' });
  res.status(201).json({ message: 'Contribution submitted for review.', contribution: data });
});

router.get('/pending', authenticate, authorize('admin'), async (req, res) => {
  const { data, error } = await supabase.from('contributions').select('*, politicians(name)').eq('status', 'pending').order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: 'Failed to fetch contributions.' });
  res.json({ total: data.length, contributions: data });
});

router.get('/my', authenticate, async (req, res) => {
  const { data, error } = await supabase.from('contributions').select('*').eq('submitted_by', req.user.id).order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: 'Failed to fetch contributions.' });
  res.json({ total: data.length, contributions: data });
});

router.put('/:id/approve', authenticate, authorize('admin'), async (req, res) => {
  const { data: contrib } = await supabase.from('contributions').select('*').eq('id', req.params.id).maybeSingle();
  if (!contrib) return res.status(404).json({ error: 'Contribution not found.' });
  if (contrib.status !== 'pending') return res.status(400).json({ error: 'Already resolved.' });
  await supabase.from('contributions').update({ status: 'approved', admin_note: req.body.note || null, resolved_at: new Date().toISOString() }).eq('id', req.params.id);
  // Award coins to submitter
  if (contrib.submitted_by) {
    await supabase.from('users').select('gov_coins,total_coins_earned').eq('id', contrib.submitted_by).single().then(({ data: u }) => {
      if (u) {
        const newTotal = (u.total_coins_earned || 0) + 80;
        const rank = newTotal >= 10000 ? 'diamond' : newTotal >= 5000 ? 'gold' : newTotal >= 2000 ? 'silver' : newTotal >= 500 ? 'bronze' : 'stone';
        supabase.from('users').update({ gov_coins: (u.gov_coins || 0) + 80, total_coins_earned: newTotal, rank }).eq('id', contrib.submitted_by);
        supabase.from('coin_transactions').insert({ user_id: contrib.submitted_by, amount: 80, type: 'earn', description: 'Contribution approved' });
      }
    });
  }
  res.json({ message: 'Contribution approved. Submitter awarded +80 GovCoins.' });
});

router.put('/:id/reject', authenticate, authorize('admin'), async (req, res) => {
  const { data: contrib } = await supabase.from('contributions').select('*').eq('id', req.params.id).maybeSingle();
  if (!contrib) return res.status(404).json({ error: 'Contribution not found.' });
  await supabase.from('contributions').update({ status: 'rejected', admin_note: req.body.note || 'Does not meet guidelines.', resolved_at: new Date().toISOString() }).eq('id', req.params.id);
  res.json({ message: 'Contribution rejected.' });
});

module.exports = router;
