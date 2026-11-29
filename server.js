const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/government", (req, res) => {
  const archiveDir = path.join(__dirname, "data", "government");

  try {
    const years = fs.readdirSync(archiveDir)
      .filter(file => /^20(19|2[0-6])\.json$/.test(file))
      .map(file => Number(file.replace(".json", "")))
      .sort((a, b) => a - b);

    res.json({ years });
  } catch (error) {
    res.status(500).json({ error: "Could not list government archives." });
  }
});

app.get("/api/government/:year", (req, res) => {
  const year = req.params.year;

  if (!/^20(19|2[0-6])$/.test(year)) {
    return res.status(400).json({ error: "Invalid archive year." });
  }

  const filePath = path.join(__dirname, "data", "government", `${year}.json`);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "Archive for this year is not available yet." });
  }

  try {
    const archive = JSON.parse(fs.readFileSync(filePath, "utf8"));
    res.json(archive);
  } catch (error) {
    res.status(500).json({ error: "Could not read the government archive." });
  }
});

app.get("/api/policies", (req, res) => {
  const filePath = path.join(__dirname, "data", "policies", "index.json");

  try {
    const policies = JSON.parse(fs.readFileSync(filePath, "utf8"));
    res.json(policies);
  } catch (error) {
    res.status(500).json({ error: "Could not read policy records." });
  }
});

app.get("/api/leadership", (req, res) => {
  const filePath = path.join(__dirname, "data", "leadership", "index.json");

  try {
    const leadership = JSON.parse(fs.readFileSync(filePath, "utf8"));
    res.json(leadership);
  } catch (error) {
    res.status(500).json({ error: "Could not read leadership profiles." });
  }
});

app.get("/api/history", (req, res) => {
  const filePath = path.join(__dirname, "data", "history", "index.json");

  try {
    const history = JSON.parse(fs.readFileSync(filePath, "utf8"));
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: "Could not read history records." });
  }
});
app.get("/api/health", (req, res) => {
  res.json({
    app: "BAUCHI DEVELOPMENT & LEADERSHIP",
    status: "running"
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`BAUCHI DEVELOPMENT & LEADERSHIP running on port ${PORT}`);
});
