(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const editor = $("#sqlEditor");
  const runButton = $("#runQuery");
  const results = $("#queryResults");
  const status = $("#engineStatus");
  const meta = $("#resultMeta");
  const lineNumbers = $("#lineNumbers");
  let db = null;
  let SQL = null;
  const sampleSetup = [
    "CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL, score INTEGER NOT NULL);",
    "INSERT INTO students (name, city, score) VALUES ('Aarav Sharma','Delhi',92),('Mia Patel','Mumbai',88),('Kabir Singh','Delhi',76),('Anaya Rao','Bengaluru',95),('Ishaan Mehta','Pune',81),('Sara Khan','Mumbai',89),('Dev Nair','Kochi',72),('Riya Das','Kolkata',97);",
    "CREATE TABLE courses (id INTEGER PRIMARY KEY, course_name TEXT NOT NULL, instructor TEXT NOT NULL);",
    "INSERT INTO courses (course_name, instructor) VALUES ('SQL Basics','Alex Morgan'),('Data Analysis','Jamie Lee'),('Database Design','Taylor Kim'),('Python for Data','Jordan Reed');",
    "CREATE TABLE enrollments (id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL, course_id INTEGER NOT NULL, grade TEXT NOT NULL, FOREIGN KEY(student_id) REFERENCES students(id), FOREIGN KEY(course_id) REFERENCES courses(id));",
    "INSERT INTO enrollments (student_id, course_id, grade) VALUES (1,1,'A'),(1,2,'A'),(2,1,'B'),(2,3,'A'),(3,1,'C'),(4,2,'A'),(4,4,'A'),(5,1,'B'),(6,2,'A'),(7,3,'B'),(8,1,'A'),(8,4,'A');"
  ];
  function makeSampleDatabase() {
    const next = new SQL.Database();
    sampleSetup.forEach((statement) => next.run(statement));
    if (db) db.close();
    db = next;
  }
  function setStatus(message, state) {
    status.textContent = message;
    status.dataset.state = state || "ready";
  }
  function clearResults() {
    results.replaceChildren();
  }
  function showMessage(title, detail, kind) {
    clearResults();
    const box = document.createElement("div");
    box.className = "lab-message " + (kind || "");
    const heading = document.createElement("strong");
    heading.textContent = title;
    const paragraph = document.createElement("p");
    paragraph.textContent = detail;
    box.append(heading, paragraph);
    results.append(box);
  }
  function addTable(columns, values) {
    const wrapper = document.createElement("div");
    wrapper.className = "result-table-wrap";
    const table = document.createElement("table");
    table.className = "result-table";
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    columns.forEach((column) => {
      const th = document.createElement("th");
      th.textContent = column;
      headRow.append(th);
    });
    thead.append(headRow);
    const tbody = document.createElement("tbody");
    values.forEach((row) => {
      const tr = document.createElement("tr");
      row.forEach((value) => {
        const td = document.createElement("td");
        td.textContent = value === null ? "NULL" : String(value);
        if (value === null) td.className = "null-value";
        tr.append(td);
      });
      tbody.append(tr);
    });
    table.append(thead, tbody);
    wrapper.append(table);
    results.append(wrapper);
  }
  function runQuery() {
    if (!db) return;
    const query = editor.value.trim();
    if (!query) {
      showMessage("Nothing to run yet", "Write a SQL statement in the editor, then try again.", "lab-error");
      return;
    }
    try {
      const output = db.exec(query);
      clearResults();
      if (!output.length) {
        const message = document.createElement("div");
        message.className = "lab-success";
        message.textContent = "✓ Query executed successfully. No rows were returned.";
        results.append(message);
        meta.textContent = "Statement completed";
      } else {
        let rowCount = 0;
        output.forEach((item) => {
          addTable(item.columns, item.values);
          rowCount += item.values.length;
        });
        meta.textContent = rowCount + (rowCount === 1 ? " row returned" : " rows returned");
      }
      setStatus("SQL engine ready · query completed", "success");
    } catch (error) {
      showMessage("SQL error", error.message || "Check your query and try again.", "lab-error");
      meta.textContent = "Query needs attention";
      setStatus("Query error · edit and try again", "error");
    }
  }
  function updateLineNumbers() {
    const count = editor.value.split("\n").length;
    lineNumbers.innerHTML = Array.from({ length: count }, (_, index) => index + 1).join("<br>");
    lineNumbers.scrollTop = editor.scrollTop;
  }
  runButton.addEventListener("click", runQuery);
  $("#resetDatabase").addEventListener("click", () => {
    if (!SQL) return;
    makeSampleDatabase();
    editor.value = "SELECT name, city, score\nFROM students\nWHERE score >= 85\nORDER BY score DESC;";
    updateLineNumbers();
    clearResults();
    meta.textContent = "Sample data restored";
    showMessage("Database reset", "The original sample tables and rows have been restored.", "lab-success");
    setStatus("SQL engine ready · sample data restored", "success");
  });
  editor.addEventListener("input", updateLineNumbers);
  editor.addEventListener("scroll", updateLineNumbers);
  editor.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      runQuery();
    }
    if (event.key === "Tab") {
      event.preventDefault();
      const start = editor.selectionStart;
      editor.setRangeText("  ", start, editor.selectionEnd, "end");
      updateLineNumbers();
    }
  });
  document.querySelectorAll("[data-query]").forEach((button) => {
    button.addEventListener("click", () => {
      editor.value = button.dataset.query;
      updateLineNumbers();
      editor.focus();
      editor.setSelectionRange(editor.value.length, editor.value.length);
    });
  });
  updateLineNumbers();
  if (!window.initSqlJs) {
    setStatus("SQL engine could not load · check your internet connection", "error");
    showMessage("Could not load the SQL engine", "The free SQLite engine is delivered from a public CDN. Check your connection and refresh this page.", "lab-error");
    return;
  }
  window.initSqlJs({ locateFile: (file) => "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.13.0/" + file })
    .then((engine) => {
      SQL = engine;
      makeSampleDatabase();
      runButton.disabled = false;
      setStatus("SQL engine ready · SQLite running in your browser", "success");
      meta.textContent = "Sample database ready";
      runQuery();
    })
    .catch((error) => {
      setStatus("SQL engine failed to start", "error");
      showMessage("Could not start SQLite", error.message || "Refresh the page and try again.", "lab-error");
    });
})();
