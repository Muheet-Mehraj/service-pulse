import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { clean } from "./metrics.mjs";

const read = (file) => readFileSync(new URL(file, import.meta.url));
const routes = new Map([
  [
    "/api/usage",
    ["application/json", JSON.stringify(clean(JSON.parse(read("usage.json"))))],
  ],
  ["/", ["text/html", read("index.html")]],
  ["/metrics.mjs", ["text/javascript", read("metrics.mjs")]],
  ["/app.mjs", ["text/javascript", read("app.mjs")]],
  ["/style.css", ["text/css", read("style.css")]],
]);
const port = Number(process.env.PORT || 3000);
createServer((req, res) => {
  const route = routes.get(req.url.split("?")[0]);
  if (!route) return res.writeHead(404).end();
  res
    .writeHead(200, { "Content-Type": route[0] + "; charset=utf-8" })
    .end(route[1]);
}).listen(port, () => console.log("http://localhost:" + port));
