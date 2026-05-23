const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const authRoutes = require("./routes/auth");
const politicianRoutes = require("./routes/politicians");
const contributionRoutes = require("./routes/contributions");
const ratingRoutes = require("./routes/ratings");
const reportRoutes = require("./routes/reports");

const app = express();

app.use(helmet());
app.use(cors({ origin: "*" }));
app.use(express.json());

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use(limiter);

app.use("/api/auth", authRoutes);
app.use("/api/politicians", politicianRoutes);
app.use("/api/contributions", contributionRoutes);
app.use("/api/ratings", ratingRoutes);
app.use("/api/reports", reportRoutes);

app.get("/", (req, res) => {
  res.json({ status: "PoliTrak API is running!", version: "1.0.0" });
});

app.use((req, res) => res.status(404).json({ error: "Route not found" }));
app.use((err, req, res, next) => res.status(500).json({ error: "Something went wrong." }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`PoliTrak server running on port ${PORT}`));