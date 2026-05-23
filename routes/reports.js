const express = require("express");
const { db, uuidv4 } = require("../db");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

router.post("/", authenticate, (req, res) => {
  const { targetId, targetType, reason, details } = req.body;

  if (!targetId || !targetType || !reason)
    return res.status(400).json({ error: "targetId, targetType, and reason are required." });

  const validTypes = ["politician", "contribution", "rating", "comment"];
  const validReasons = ["misinformation", "outdated", "offensive", "spam", "other"];

  if (!validTypes.includes(targetType))
    return res.status(400).json({ error: `targetType must be one of: ${validTypes.join(", ")}` });

  if (!validReasons.includes(reason))
    return res.status(400).json({ error: `reason must be one of: ${validReasons.join(", ")}` });

  const duplicate = db.reports.find(
    (r) => r.targetId === targetId && r.reportedBy === req.user.id && r.status === "open"
  );
  if (duplicate)
    return res.status(409).json({ error: "You have already reported this item." });

  const report = {
    id: uuidv4(),
    targetId,
    targetType,
    reason,
    details: details || null,
    reportedBy: req.user.id,
    reporterName: req.user.name,
    status: "open",
    adminNote: null,
    createdAt: new Date().toISOString(),
    resolvedAt: null,
  };

  db.reports.push(report);
  res.status(201).json({ message: "Report submitted. Our team will review it.", reportId: report.id });
});

router.get("/", authenticate, authorize("admin"), (req, res) => {
  const { status } = req.query;
  const reports = status ? db.reports.filter((r) => r.status === status) : db.reports;
  res.json({ total: reports.length, reports });
});

router.put("/:id/resolve", authenticate, authorize("admin"), (req, res) => {
  const report = db.reports.find((r) => r.id === req.params.id);
  if (!report) return res.status(404).json({ error: "Report not found." });

  const { resolution, note } = req.body;
  if (!["resolved", "dismissed"].includes(resolution))
    return res.status(400).json({ error: "Resolution must be 'resolved' or 'dismissed'." });

  report.status = resolution;
  report.adminNote = note || null;
  report.resolvedAt = new Date().toISOString();

  res.json({ message: `Report marked as ${resolution}.`, report });
});

module.exports = router;