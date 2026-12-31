import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync("index.html","utf8");
const lessonsPage=readFileSync("lessons.html","utf8"),pathPage=readFileSync("learning-path.html","utf8"),aboutPage=readFileSync("about.html","utf8");
const labPage=readFileSync("lab.html","utf8"),labApp=readFileSync("lab.js","utf8"),toolsPage=readFileSync("tools.html","utf8"),toolsApp=readFileSync("tools.js","utf8"),nav=readFileSync("nav.js","utf8"),app=readFileSync("site.js","utf8"),css=readFileSync("styles.css","utf8");
const labCss=readFileSync("lab-upgrade.css","utf8"),prep=readFileSync("scripts/prepare-pages.mjs","utf8");
const librarySource=readFileSync("lessons.js","utf8"),context={window:{}};
vm.runInNewContext(librarySource,context);const lessons=context.window.SQL_LESSONS;
assert.match(html,/<title>Query School/);assert.match(html,/id="home"/);
assert.match(labPage,/id="sqlEditor"/);assert.match(labPage,/id="runQuery"/);assert.match(labPage,/id="challenges"/);
assert.match(labPage,/id="challengeSelect"/);assert.match(labPage,/id="addQueryTab"/);assert.match(labPage,/id="downloadCsv"/);assert.match(labPage,/id="databaseTables"/);assert.match(labPage,/18 TABLES/);assert.match(labPage,/id="importCsvFile"/);assert.match(labPage,/id="exportDatabase"/);assert.match(labPage,/id="importWorkspaceFile"/);assert.match(labPage,/id="exportWorkspace"/);assert.match(labPage,/id="addQueryTab"/);assert.match(labPage,/id="downloadCsv"/);assert.match(labPage,/id="databaseTables"/);assert.match(labPage,/id="dialects"/);assert.match(labPage,/MySQL/);assert.match(labPage,/PostgreSQL/);
for(const table of ["students","courses","enrollments","departments","employees","customers","products","order_items","patients","doctors","appointments","library_books","library_members","borrowings","restaurant_menu","restaurant_orders"])assert.ok(labApp.includes("CREATE TABLE "+table),`missing sample table: ${table}`);
for(const token of ["WITH city_scores","RANK() OVER","PARTITION BY","LEFT JOIN","HAVING","CASE WHEN","sameResult"])assert.ok(labApp.includes(token),`missing practice feature: ${token}`);
assert.equal((labApp.match(/title:"/g)||[]).length,12,"twelve guided challenges should exist");
assert.match(prep,/lab-upgrade\.css/);assert.match(labPage,/lab-upgrade\.css/);
assert.match(toolsPage,/SQL formatter/);assert.match(toolsPage,/CSV preview/);assert.match(toolsPage,/JSON to table/);assert.match(toolsApp,/function parseCsv/);assert.match(toolsApp,/CREATE TABLE/);assert.match(labApp,/querySchoolEditorTabs/);assert.match(labApp,/querySchoolSolvedChallenges/);assert.match(labApp,/query-school-backup\.sqlite/);assert.match(labApp,/query-school-workspace/);
for(const page of [html,lessonsPage,pathPage,aboutPage,labPage,toolsPage]){
 assert.match(page,/href="\.\/"[^>]*aria-label="Query School home"/);
 assert.match(page,/href="lessons\.html"/);assert.match(page,/href="learning-path\.html"/);assert.match(page,/href="about\.html"/);assert.match(page,/href="lab\.html"/);assert.match(page,/href="tools\.html"/);assert.match(page,/manifest\.webmanifest/);assert.match(page,/nav\.js/);
}
assert.ok(nav.includes("menuToggle")&&nav.includes("primaryNav")&&nav.includes("serviceWorker"));
assert.match(lessonsPage,/No lessons published yet/);assert.match(pathPage,/added manually/);
for(const feature of ["renderTabs","switchTab","formatSql","downloadResultsCsv","refreshDatabaseExplorer","querySchoolQueryHistory","querySchoolSavedSnippets"])assert.ok(labApp.includes(feature),`missing SQL Lab tool: ${feature}`);
for(const feature of ["renderTabs","switchTab","formatSql","downloadResultsCsv","refreshDatabaseExplorer","querySchoolQueryHistory","querySchoolSavedSnippets"])assert.ok(labApp.includes(feature),`missing SQL Lab tool: ${feature}`);
assert.ok(Array.isArray(lessons)&&lessons.length===3,"the three manually authored SQL lessons should be published");
assert.deepEqual(Array.from(lessons,lesson=>lesson.id),["introduction-to-sql","where-constraints-pt-1","select-queries-101"]);
assert.match(librarySource,/BETWEEN 2000 AND 2010/);
assert.match(librarySource,/John Lasseter/);
assert.match(librarySource,/SELECT title, director/);
assert.match(librarySource,/Budget Dragon/);
assert.ok(labApp.includes("CREATE TABLE movies"),"movies practice table should be available in SQL Lab");
for(const feature of ["renderFilters","renderLessons","openLesson","data-complete-lesson","data-copy-code","data-reveal-answer"])assert.ok(app.includes(feature));
assert.ok(app.includes("localStorage")&&app.includes("querySchoolCompletedLessons"));
assert.ok(css.includes("@media(max-width:720px)")&&css.includes("@media(max-width:380px)")&&css.includes("prefers-reduced-motion"));
assert.ok(labCss.includes("@media(max-width:760px)")&&labCss.includes("@media(max-width:430px)"));
console.log("Query School site and upgraded SQL Lab checks passed.");
