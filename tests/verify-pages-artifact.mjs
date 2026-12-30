import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";

const required = [
  "dist/index.html", "dist/styles.css", "dist/lessons.js", "dist/site.js",
  "dist/public/favicon.svg", "dist/robots.txt", "dist/sitemap.xml",
  "dist/.nojekyll", "dist/googlec50a5bcbd00591da.html",
];
for (const file of required) {
  assert.ok(existsSync(file), `deployment artifact is missing ${file}`);
  if (!file.endsWith(".nojekyll")) assert.ok(statSync(file).size > 0, `deployment artifact is empty: ${file}`);
}
const html = readFileSync("dist/index.html", "utf8");
assert.match(html, /href="styles\.css"/);
assert.match(html, /src="lessons\.js"/);
assert.match(html, /src="site\.js"/);
assert.match(html, /href="public\/favicon\.svg"/);
assert.match(html, /id="home"/);
assert.match(html, /id="lessons"/);
assert.match(html, /id="learning-path"/);
const robots = readFileSync("dist/robots.txt", "utf8");
assert.match(robots, /Allow: \/\n/);
assert.match(robots, /https:\/\/shreebalaji767\.github\.io\/BLINK\/sitemap\.xml/);
assert.ok(readFileSync("dist/sitemap.xml", "utf8").includes("https://shreebalaji767.github.io/BLINK/"));
for (const excluded of ["package.json", ".env.example", "app", "components", "supabase", "computer", "app-social-requests.js", "app.js"]) {
  assert.ok(!existsSync(`dist/${excluded}`), `unrelated or legacy source must not be published: ${excluded}`);
}
console.log("Query School production Pages artifact checks passed.");
