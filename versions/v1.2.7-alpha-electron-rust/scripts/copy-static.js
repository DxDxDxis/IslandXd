const fs = require("node:fs");
const path = require("node:path");
const from = path.join(__dirname, "..", "src", "renderer", "index.html");
const toDir = path.join(__dirname, "..", "dist", "renderer");
fs.mkdirSync(toDir, { recursive: true });
fs.copyFileSync(from, path.join(toDir, "index.html"));
