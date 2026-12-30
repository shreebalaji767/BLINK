import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";

const required = [
  "dist/index.html", "dist/lessons.html", "dist/learning-path.html", "dist/about.html", "dist/lab.html", "dist/lab.js", "dist/nav.js", "dist/styles.css", "dist/lessons.js", "dist/site.js",
  "dist/public/favicon.svg", "dist/robots.txt", "dist/sitemap.xml",
  "dist/.nojekyll", "dist/googlec50a5bcbd00591da.html",
];
for (const file of required) {
  assert.ok(existsSync(file), `deployment artifact is missing ${file}`);
  if (!file.endsWith(".nojekyll")) assert.ok(statSync(file).size > 0, `deployment artifact is empty: ${file}`);
}
const html = readFileSync("dist/index.html", "utf8");
assert.match(html, /href="styles\.css"/);
assert.match(html, /href="public\/favicon\.svg"/);
assert.match(html, /id="home"/);
assert.match(html, /href="lessons\.html"/);
for (const page of ["lessons.html", "learning-path.html", "lab.html", "about.html"]) {
  const pageHtml = readFileSync(`dist/${page}`, "utf8");
  assert.match(pageHtml, /href="\.\/"[^>]*aria-label="Query School home"/);
  assert.match(pageHtml, /href="styles\.css"/);
}
const lessonsHtml = readFileSync("dist/lessons.html", "utf8");
assert.match(lessonsHtml, /id="lessonGrid"/);
assert.match(lessonsHtml, /src="lessons\.js"/);
assert.match(lessonsHtml, /src="site\.js"/);
assert.match(readFileSync("dist/learning-path.html", "utf8"), /path-section/);
assert.match(readFileSync("dist/about.html", "utf8"), /about-section/);
assert.match(readFileSync("dist/lab.html", "utf8"), /id="sqlEditor"/);
assert.ok(readFileSync("dist/lab.js", "utf8").includes("db.exec(query)"));
const robots = readFileSync("dist/robots.txt", "utf8");
assert.match(robots, /Allow: \/\n/);
assert.match(robots, /https:\/\/shreebalaji767\.github\.io\/BLINK\/sitemap\.xml/);
const sitemap = readFileSync("dist/sitemap.xml", "utf8");
for (const page of ["", "lessons.html", "learning-path.html", "lab.html", "about.html"]) {
  assert.ok(sitemap.includes(`https://shreebalaji767.github.io/BLINK/${page}`), `sitemap is missing ${page || "home"}`);
}
for (const excluded of ["package.json", ".env.example", "app", "components", "supabase", "computer", "app-social-requests.js", "app.js"]) {
  assert.ok(!existsSync(`dist/${excluded}`), `unrelated or legacy source must not be published: ${excluded}`);
}
console.log("Query School production Pages artifact checks passed.");
