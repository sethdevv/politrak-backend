const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const authRoutes         = require('./routes/auth');
const politicianRoutes   = require('./routes/politicians');
const contributionRoutes = require('./routes/contributions');
const ratingRoutes       = require('./routes/ratings');
const reportRoutes       = require('./routes/reports');
const postRoutes         = require('./routes/posts');

const app = express();
app.use(helmet());
app.use(cors({ origin: '*' }));
app.use(express.json());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

app.use('/api/auth',          authRoutes);
app.use('/api/politicians',   politicianRoutes);
app.use('/api/contributions', contributionRoutes);
app.use('/api/ratings',       ratingRoutes);
app.use('/api/reports',       reportRoutes);
app.use('/api/posts',         postRoutes);

app.get('/', (req, res) => res.json({
  status: 'TrakGov API is running!',
  version: '2.0.0',
  database: 'Supabase PostgreSQL',
  endpoints: [
    'POST /api/auth/register',
    'POST /api/auth/login',
    'GET  /api/auth/me',
    'GET  /api/politicians',
    'GET  /api/politicians/:id',
    'POST /api/politicians (admin)',
    'GET  /api/posts',
    'POST /api/posts (subscribed politician)',
    'POST /api/posts/:id/like',
    'GET  /api/posts/:id/comments',
    'POST /api/posts/:id/comments',
    'POST /api/ratings',
    'GET  /api/ratings/:politicianId',
    'POST /api/contributions',
    'GET  /api/contributions/pending (admin)',
    'PUT  /api/contributions/:id/approve (admin)',
    'PUT  /api/contributions/:id/reject (admin)',
    'POST /api/reports',
    'GET  /api/reports (admin)',
    'PUT  /api/reports/:id/resolve (admin)',
  ]
}));

app.use((req, res) => res.status(404).json({ error: 'Route not found.' }));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Something went wrong.' }); });

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`TrakGov API v2 running on port ${PORT} — Supabase connected`));
