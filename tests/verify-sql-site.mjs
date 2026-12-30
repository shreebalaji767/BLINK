import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync("index.html", "utf8");
const lessonsPage = readFileSync("lessons.html", "utf8");
const pathPage = readFileSync("learning-path.html", "utf8");
const aboutPage = readFileSync("about.html", "utf8");
const labPage = readFileSync("lab.html", "utf8");
const labApp = readFileSync("lab.js", "utf8");
const nav = readFileSync("nav.js", "utf8");
const app = readFileSync("site.js", "utf8");
const css = readFileSync("styles.css", "utf8");
const librarySource = readFileSync("lessons.js", "utf8");
const context = { window: {} };
vm.runInNewContext(librarySource, context);
const lessons = context.window.SQL_LESSONS;

assert.match(html, /<title>Query School/);
assert.match(html, /id="home"/);
assert.match(html, /href="learning-path\.html"/);
assert.match(html, /href="lessons\.html"/);
assert.match(lessonsPage, /id="lessonGrid"/);
assert.match(pathPage, /path-section/);
assert.match(aboutPage, /about-section/);
assert.match(labPage, /id="sqlEditor"/);
assert.match(labPage, /id="runQuery"/);
assert.match(labPage, /sql-wasm\.js/);
assert.ok(labApp.includes("new SQL.Database") && labApp.includes("db.exec(query)"), "SQL lab must execute queries in SQLite");
assert.ok(labApp.includes("Ctrl") || labPage.includes("Ctrl"), "SQL lab keyboard shortcut must be documented");
for (const page of [html, lessonsPage, pathPage, aboutPage, labPage]) {
  assert.match(page, /href="\.\/"[^>]*aria-label="Query School home"/);
  assert.match(page, /href="lessons\.html"/);
  assert.match(page, /href="learning-path\.html"/);
  assert.match(page, /href="about\.html"/);
  assert.match(page, /href="lab\.html"/);
  assert.match(page, /nav\.js/);
}
assert.ok(nav.includes("menuToggle") && nav.includes("primaryNav"), "shared page navigation must work");
assert.match(html, /public\/favicon\.svg/);
assert.match(lessonsPage, /src="lessons\.js"/);
assert.match(lessonsPage, /src="site\.js"/);
assert.ok(!html.includes("app-social-requests.js"), "old NPC social app must not load");
assert.ok(Array.isArray(lessons) && lessons.length >= 6, "starter SQL lesson library must exist");
assert.equal(new Set(lessons.map((lesson) => lesson.id)).size, lessons.length, "lesson IDs must be unique");
for (const lesson of lessons) {
  assert.ok(lesson.title && lesson.category && lesson.summary, "each lesson needs a title, category, and summary");
  assert.ok(Array.isArray(lesson.sections) && lesson.sections.length, "each lesson needs teaching sections");
  assert.ok(lesson.challenge?.question && lesson.challenge?.answer, "each lesson needs a practice question and answer");
}
for (const feature of ["renderFilters", "renderLessons", "openLesson", "data-complete-lesson", "data-copy-code", "data-reveal-answer"]) {
  assert.ok(app.includes(feature), `missing learning feature: ${feature}`);
}
assert.ok(app.includes("localStorage") && app.includes("querySchoolCompletedLessons"), "lesson progress must persist locally");
assert.ok(css.includes("@media(max-width:720px)") && css.includes("@media(max-width:380px)"), "responsive breakpoints are required");
assert.ok(css.includes("prefers-reduced-motion"), "reduced-motion support is required");
console.log("Query School content, interaction, accessibility, and responsive checks passed.");
