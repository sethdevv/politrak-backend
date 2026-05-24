// ============================================================
// db.js — Supabase PostgreSQL database (replaces in-memory db)
// ============================================================
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// Helper: generate hash ID like #TG-8821-4490
function generateHashId() {
  const a = Math.floor(1000 + Math.random() * 9000);
  const b = Math.floor(1000 + Math.random() * 9000);
  return `TG-${a}-${b}`;
}

// Helper: compute rank from total coins
function computeRank(totalCoins) {
  if (totalCoins >= 10000) return 'diamond';
  if (totalCoins >= 5000)  return 'gold';
  if (totalCoins >= 2000)  return 'silver';
  if (totalCoins >= 500)   return 'bronze';
  return 'stone';
}

module.exports = { supabase, generateHashId, computeRank };
