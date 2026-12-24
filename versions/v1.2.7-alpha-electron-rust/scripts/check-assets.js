const fs = require("node:fs");
const path = require("node:path");
for (const file of ["dist/main.js", "dist/preload.js", "dist/renderer/index.html", "dist/renderer/renderer.js"]) {
  if (!fs.existsSync(path.join(__dirname, "..", file))) throw new Error(`missing build asset: ${file}`);
}
console.log("assets: PASS");
