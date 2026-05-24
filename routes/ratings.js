const express = require('express');
const { supabase } = require('../db');
const { authenticate } = require('../middleware/auth');
const router = express.Router();

async function addCoins(userId, amount, description) {
  await supabase.rpc('add_coins', { user_id: userId, amount, description }).catch(() => {
    supabase.from('coin_transactions').insert({ user_id: userId, amount, type: 'earn', description });
    supabase.from('users').select('gov_coins, total_coins_earned').eq('id', userId).single().then(({ data }) => {
      if (data) {
        const newTotal = (data.total_coins_earned || 0) + amount;
        const rank = newTotal >= 10000 ? 'diamond' : newTotal >= 5000 ? 'gold' : newTotal >= 2000 ? 'silver' : newTotal >= 500 ? 'bronze' : 'stone';
        supabase.from('users').update({ gov_coins: (data.gov_coins || 0) + amount, total_coins_earned: newTotal, rank }).eq('id', userId);
      }
    });
  });
}

router.post('/', authenticate, async (req, res) => {
  const { politicianId, score, comment, category } = req.body;
  if (!politicianId || score === undefined) return res.status(400).json({ error: 'politicianId and score are required.' });
  if (score < 1 || score > 5) return res.status(400).json({ error: 'Score must be 1–5.' });
  const { data: existing } = await supabase.from('ratings').select('id').eq('politician_id', politicianId).eq('user_id', req.user.id).eq('category', category || 'overall').maybeSingle();
  let result;
  if (existing) {
    const { data } = await supabase.from('ratings').update({ score: Number(score), comment: comment || null, updated_at: new Date().toISOString() }).eq('id', existing.id).select().single();
    result = data;
    res.json({ message: 'Rating updated.', rating: result });
  } else {
    const { data } = await supabase.from('ratings').insert({ politician_id: politicianId, user_id: req.user.id, score: Number(score), comment: comment || null, category: category || 'overall' }).select().single();
    result = data;
    await addCoins(req.user.id, 50, 'Rated a politician');
    res.status(201).json({ message: 'Rating submitted. +50 GovCoins earned!', rating: result });
  }
});

router.get('/:politicianId', async (req, res) => {
  const { data: ratings, error } = await supabase.from('ratings').select('*').eq('politician_id', req.params.politicianId);
  if (error) return res.status(500).json({ error: 'Failed to fetch ratings.' });
  const avg = ratings.length > 0 ? (ratings.reduce((s, r) => s + r.score, 0) / ratings.length).toFixed(1) : null;
  const cats = ['overall','transparency','communityService','leadership','integrity'];
  const breakdown = {};
  cats.forEach(cat => {
    const cr = ratings.filter(r => r.category === cat);
    breakdown[cat] = cr.length > 0 ? (cr.reduce((s, r) => s + r.score, 0) / cr.length).toFixed(1) : null;
  });
  res.json({ politicianId: req.params.politicianId, averageScore: avg, totalRatings: ratings.length, breakdown, ratings });
});

module.exports = router;
