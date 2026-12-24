const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const source = path.join(root, "out");
const destination = path.join(root, "docs");

if (!fs.existsSync(source)) {
  throw new Error("Static export not found. Run the Next.js build first.");
}

fs.rmSync(destination, { recursive: true, force: true });
fs.cpSync(source, destination, { recursive: true });
fs.writeFileSync(path.join(destination, ".nojekyll"), "");
