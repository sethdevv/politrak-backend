const express = require('express');
const { supabase } = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const router = express.Router();

router.get('/', async (req, res) => {
  const { search, party, region, status } = req.query;
  let query = supabase.from('politicians').select('*');
  if (region) query = query.eq('region', region);
  if (status) query = query.eq('status', status);
  if (party) query = query.eq('party', party);
  const { data, error } = await query;
  if (error) return res.status(500).json({ error: 'Failed to fetch politicians.' });
  let results = data;
  if (search) {
    const q = search.toLowerCase();
    results = results.filter(p => p.name.toLowerCase().includes(q) || p.current_position.toLowerCase().includes(q) || p.region.toLowerCase().includes(q));
  }
  res.json({ total: results.length, politicians: results });
});

router.get('/:id', async (req, res) => {
  const { data: politician, error } = await supabase.from('politicians').select('*').eq('id', req.params.id).maybeSingle();
  if (error || !politician) return res.status(404).json({ error: 'Politician not found.' });
  const { data: ratings } = await supabase.from('ratings').select('score').eq('politician_id', req.params.id);
  const avg = ratings && ratings.length > 0 ? (ratings.reduce((s, r) => s + r.score, 0) / ratings.length).toFixed(1) : null;
  res.json({ ...politician, averageRating: avg, totalRatings: ratings ? ratings.length : 0 });
});

router.post('/', authenticate, authorize('admin'), async (req, res) => {
  const { name, party, region, current_position, status, eligibility, history, community_impact, platforms, forecast, contact, photo } = req.body;
  if (!name || !region || !current_position) return res.status(400).json({ error: 'Name, region, and position are required.' });
  const { data, error } = await supabase.from('politicians').insert({
    name, party, region, current_position, status: status || 'active',
    eligibility: eligibility || {}, history: history || [], community_impact: community_impact || [],
    platforms: platforms || [], forecast: forecast || {}, contact: contact || {}, photo: photo || null,
    created_by: req.user.id
  }).select().single();
  if (error) return res.status(500).json({ error: 'Failed to create politician.' });
  res.status(201).json({ message: 'Politician created.', politician: data });
});

router.put('/:id', authenticate, authorize('admin'), async (req, res) => {
  const { data, error } = await supabase.from('politicians').update({ ...req.body, updated_at: new Date().toISOString() }).eq('id', req.params.id).select().single();
  if (error) return res.status(500).json({ error: 'Failed to update politician.' });
  res.json({ message: 'Politician updated.', politician: data });
});

router.delete('/:id', authenticate, authorize('admin'), async (req, res) => {
  const { error } = await supabase.from('politicians').delete().eq('id', req.params.id);
  if (error) return res.status(500).json({ error: 'Failed to delete politician.' });
  res.json({ message: 'Politician deleted.' });
});

module.exports = router;
