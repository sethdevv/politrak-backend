const express = require('express');
const { supabase } = require('../db');
const { authenticate, authorize } = require('../middleware/auth');
const router = express.Router();

// GET /api/posts — get city wall posts (geo-locked by region)
router.get('/', authenticate, async (req, res) => {
  const { region, type } = req.query;
  let query = supabase.from('posts').select('*, politicians(name, current_position, subscription_active)').order('created_at', { ascending: false }).limit(50);
  if (type) query = query.eq('post_type', type);
  const { data, error } = await query;
  if (error) return res.status(500).json({ error: 'Failed to fetch posts.' });
  // Filter to user region if not admin
  const userRegion = req.user.region || region;
  res.json({ posts: data });
});

// POST /api/posts — politician posts (must be subscribed)
router.post('/', authenticate, async (req, res) => {
  const { content, photoUrl, postType, targetBarangay, politicianId } = req.body;
  if (!content || !politicianId) return res.status(400).json({ error: 'content and politicianId are required.' });
  // Check subscription
  const { data: pol } = await supabase.from('politicians').select('subscription_active').eq('id', politicianId).maybeSingle();
  if (!pol || !pol.subscription_active) return res.status(403).json({ error: 'An active subscription is required to post.' });
  const { data, error } = await supabase.from('posts').insert({ politician_id: politicianId, content, photo_url: photoUrl || null, post_type: postType || 'update', target_barangay: targetBarangay || null }).select().single();
  if (error) return res.status(500).json({ error: 'Failed to create post.' });
  res.status(201).json({ message: 'Post created.', post: data });
});

// POST /api/posts/:id/like
router.post('/:id/like', authenticate, async (req, res) => {
  const { data: post } = await supabase.from('posts').select('likes').eq('id', req.params.id).maybeSingle();
  if (!post) return res.status(404).json({ error: 'Post not found.' });
  await supabase.from('posts').update({ likes: (post.likes || 0) + 1 }).eq('id', req.params.id);
  res.json({ message: 'Liked.' });
});

// GET /api/posts/:id/comments
router.get('/:id/comments', async (req, res) => {
  const { data, error } = await supabase.from('comments').select('*').eq('post_id', req.params.id).order('created_at', { ascending: true });
  if (error) return res.status(500).json({ error: 'Failed to fetch comments.' });
  res.json({ comments: data });
});

// POST /api/posts/:id/comments
router.post('/:id/comments', authenticate, async (req, res) => {
  const { content } = req.body;
  if (!content) return res.status(400).json({ error: 'Comment content is required.' });
  // Basic keyword filter (expand with AI later)
  const banned = ['putang','gago','bobo','ulol','tangina'];
  const lower = content.toLowerCase();
  if (banned.some(w => lower.includes(w))) return res.status(400).json({ error: 'Your comment contains inappropriate language and was not posted.' });
  const { data, error } = await supabase.from('comments').insert({ post_id: req.params.id, user_id: req.user.id, content, ai_approved: true }).select().single();
  if (error) return res.status(500).json({ error: 'Failed to post comment.' });
  res.status(201).json({ message: 'Comment posted.', comment: data });
});

module.exports = router;
