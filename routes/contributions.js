const express = require("express");
const { db, uuidv4 } = require("../db");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

router.post("/", authenticate, (req, res) => {
  const { politicianId, type, content } = req.body;

  if (!politicianId || !type || !content)
    return res.status(400).json({ error: "politicianId, type, and content are required." });

  const politician = db.politicians.find((p) => p.id === politicianId);
  if (!politician) return res.status(404).json({ error: "Politician not found." });

  const validTypes = ["history", "communityImpact", "platform", "forecast", "general"];
  if (!validTypes.includes(type))
    return res.status(400).json({ error: `Type must be one of: ${validTypes.join(", ")}` });

  const contribution = {
    id: uuidv4(),
    politicianId,
    submittedBy: req.user.id,
    submitterName: req.user.name,
    type,
    content,
    status: "pending",
    adminNote: null,
    createdAt: new Date().toISOString(),
    resolvedAt: null,
  };

  db.contributions.push(contribution);
  res.status(201).json({ message: "Contribution submitted for review.", contribution });
});

router.get("/pending", authenticate, authorize("admin"), (req, res) => {
  const pending = db.contributions.filter((c) => c.status === "pending");
  res.json({ total: pending.length, contributions: pending });
});

router.get("/my", authenticate, (req, res) => {
  const mine = db.contributions.filter((c) => c.submittedBy === req.user.id);
  res.json({ total: mine.length, contributions: mine });
});

router.put("/:id/approve", authenticate, authorize("admin"), (req, res) => {
  const contribution = db.contributions.find((c) => c.id === req.params.id);
  if (!contribution) return res.status(404).json({ error: "Contribution not found." });
  if (contribution.status !== "pending")
    return res.status(400).json({ error: "Contribution has already been resolved." });

  contribution.status = "approved";
  contribution.adminNote = req.body.note || null;
  contribution.resolvedAt = new Date().toISOString();

  res.json({ message: "Contribution approved.", contribution });
});

router.put("/:id/reject", authenticate, authorize("admin"), (req, res) => {
  const contribution = db.contributions.find((c) => c.id === req.params.id);
  if (!contribution) return res.status(404).json({ error: "Contribution not found." });
  if (contribution.status !== "pending")
    return res.status(400).json({ error: "Contribution has already been resolved." });

  contribution.status = "rejected";
  contribution.adminNote = req.body.note || "Does not meet contribution guidelines.";
  contribution.resolvedAt = new Date().toISOString();

  res.json({ message: "Contribution rejected.", contribution });
});

module.exports = router;