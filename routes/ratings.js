const express = require("express");
const { db, uuidv4 } = require("../db");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.post("/", authenticate, (req, res) => {
  const { politicianId, score, comment, category } = req.body;

  if (!politicianId || score === undefined)
    return res.status(400).json({ error: "politicianId and score are required." });

  if (score < 1 || score > 5 || !Number.isInteger(Number(score)))
    return res.status(400).json({ error: "Score must be a whole number between 1 and 5." });

  const politician = db.politicians.find((p) => p.id === politicianId);
  if (!politician) return res.status(404).json({ error: "Politician not found." });

  const existingIndex = db.ratings.findIndex(
    (r) => r.politicianId === politicianId && r.userId === req.user.id
  );

  const rating = {
    id: existingIndex >= 0 ? db.ratings[existingIndex].id : uuidv4(),
    politicianId,
    userId: req.user.id,
    userName: req.user.name,
    score: Number(score),
    comment: comment || null,
    category: category || "overall",
    createdAt: existingIndex >= 0 ? db.ratings[existingIndex].createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (existingIndex >= 0) {
    db.ratings[existingIndex] = rating;
    return res.json({ message: "Your rating has been updated.", rating });
  }

  db.ratings.push(rating);
  res.status(201).json({ message: "Rating submitted.", rating });
});

router.get("/:politicianId", (req, res) => {
  const { politicianId } = req.params;

  const politician = db.politicians.find((p) => p.id === politicianId);
  if (!politician) return res.status(404).json({ error: "Politician not found." });

  const ratings = db.ratings.filter((r) => r.politicianId === politicianId);
  const avgScore =
    ratings.length > 0
      ? (ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length).toFixed(1)
      : null;

  const categories = ["overall", "transparency", "communityService", "leadership", "integrity"];
  const breakdown = {};
  categories.forEach((cat) => {
    const catRatings = ratings.filter((r) => r.category === cat);
    breakdown[cat] =
      catRatings.length > 0
        ? (catRatings.reduce((sum, r) => sum + r.score, 0) / catRatings.length).toFixed(1)
        : null;
  });

  res.json({
    politicianId,
    averageScore: avgScore,
    totalRatings: ratings.length,
    breakdown,
    ratings: ratings.map((r) => ({
      id: r.id,
      userName: r.userName,
      score: r.score,
      comment: r.comment,
      category: r.category,
      updatedAt: r.updatedAt,
    })),
  });
});

module.exports = router;