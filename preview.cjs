const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = __dirname;
function createServer() {
  return http.createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(req.url.split("?")[0]);
    } catch {
      res.writeHead(400);
      res.end();
      return;
    }
    let file = path.resolve(root, "." + pathname);
    if (
      (!file.startsWith(root + path.sep) && file !== root) ||
      pathname.split("/").some((p) => p.startsWith("."))
    ) {
      res.writeHead(403);
      res.end();
      return;
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory())
      file = path.join(file, "index.html");
    if (!fs.existsSync(file)) {
      res.writeHead(404);
      res.end();
      return;
    }
    const types = {
      ".js": "text/javascript",
      ".css": "text/css",
      ".html": "text/html",
      ".png": "image/png",
      ".svg": "image/svg+xml",
    };
    res.setHeader("Content-Type", types[path.extname(file)] || "text/plain");
    res.end(fs.readFileSync(file));
  });
}
module.exports = { createServer };
if (require.main === module) {
  createServer().listen(8878, "127.0.0.1", () =>
    console.log("Local preview: http://127.0.0.1:8878/"),
  );
}
