const express = require("express");
const { db, uuidv4 } = require("../db");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

/**
 * GET all politicians (with filters + ratings)
 */
router.get("/", (req, res) => {
  const { search, party, region, status } = req.query;
  let results = db.politicians;

  if (search) {
    const q = search.toLowerCase();
    results = results.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.currentPosition.toLowerCase().includes(q) ||
        p.region.toLowerCase().includes(q)
    );
  }

  if (party) {
    results = results.filter(
      (p) => p.party.toLowerCase() === party.toLowerCase()
    );
  }

  if (region) {
    results = results.filter(
      (p) => p.region.toLowerCase() === region.toLowerCase()
    );
  }

  if (status) {
    results = results.filter((p) => p.status === status);
  }

  const enriched = results.map((p) => {
    const politicianRatings = db.ratings.filter(
      (r) => r.politicianId === p.id
    );

    const avgRating =
      politicianRatings.length > 0
        ? (
            politicianRatings.reduce((sum, r) => sum + r.score, 0) /
            politicianRatings.length
          ).toFixed(1)
        : null;

    return {
      ...p,
      averageRating: avgRating,
      totalRatings: politicianRatings.length,
    };
  });

  res.json({
    total: enriched.length,
    politicians: enriched,
  });
});

/**
 * GET politician by ID
 */
router.get("/:id", (req, res) => {
  const politician = db.politicians.find((p) => p.id === req.params.id);

  if (!politician) {
    return res.status(404).json({ error: "Politician not found." });
  }

  const ratings = db.ratings.filter(
    (r) => r.politicianId === politician.id
  );

  const avgRating =
    ratings.length > 0
      ? (
          ratings.reduce((sum, r) => sum + r.score, 0) /
          ratings.length
        ).toFixed(1)
      : null;

  res.json({
    ...politician,
    averageRating: avgRating,
    ratings,
  });
});

module.exports = router;