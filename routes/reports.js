const express = require('express');
const { supabase } = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const router = express.Router();

router.post('/', authenticate, async (req, res) => {
  const { targetId, targetType, reason, details } = req.body;
  if (!targetId || !targetType || !reason) return res.status(400).json({ error: 'targetId, targetType, and reason are required.' });
  const { data: dup } = await supabase.from('reports').select('id').eq('target_id', targetId).eq('reported_by', req.user.id).eq('status', 'open').maybeSingle();
  if (dup) return res.status(409).json({ error: 'You already reported this.' });
  const { data, error } = await supabase.from('reports').insert({ target_id: targetId, target_type: targetType, reason, details: details || null, reported_by: req.user.id }).select().single();
  if (error) return res.status(500).json({ error: 'Failed to submit report.' });
  // Award coins
  await supabase.from('users').select('gov_coins,total_coins_earned').eq('id', req.user.id).single().then(({ data: u }) => {
    if (u) {
      const newTotal = (u.total_coins_earned || 0) + 30;
      const rank = newTotal >= 10000 ? 'diamond' : newTotal >= 5000 ? 'gold' : newTotal >= 2000 ? 'silver' : newTotal >= 500 ? 'bronze' : 'stone';
      supabase.from('users').update({ gov_coins: (u.gov_coins || 0) + 30, total_coins_earned: newTotal, rank }).eq('id', req.user.id);
      supabase.from('coin_transactions').insert({ user_id: req.user.id, amount: 30, type: 'earn', description: 'Flagged content' });
    }
  });
  res.status(201).json({ message: 'Report submitted. +30 GovCoins earned!', reportId: data.id });
});

router.get('/', authenticate, authorize('admin'), async (req, res) => {
  const { status } = req.query;
  let query = supabase.from('reports').select('*').order('created_at', { ascending: false });
  if (status) query = query.eq('status', status);
  const { data, error } = await query;
  if (error) return res.status(500).json({ error: 'Failed to fetch reports.' });
  res.json({ total: data.length, reports: data });
});

router.put('/:id/resolve', authenticate, authorize('admin'), async (req, res) => {
  const { resolution, note } = req.body;
  if (!['resolved','dismissed'].includes(resolution)) return res.status(400).json({ error: 'Resolution must be resolved or dismissed.' });
  await supabase.from('reports').update({ status: resolution, admin_note: note || null, resolved_at: new Date().toISOString() }).eq('id', req.params.id);
  res.json({ message: `Report ${resolution}.` });
});

module.exports = router;
