(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const editor = $("#sqlEditor"), runButton = $("#runQuery"), results = $("#queryResults");
  const status = $("#engineStatus"), meta = $("#resultMeta"), lineNumbers = $("#lineNumbers");
  const challengeSelect = $("#challengeSelect"), checkButton = $("#checkAnswer");
  let db = null, SQL = null;
  let activeTab = 0;
  let tabs = [{ name: "query-1.sql", value: editor.value }];
  let lastOutput = [];
  let queryHistory = [];
  let savedSnippets = [];
  let solvedChallenges = [];

  const storage = {
    read(key) { try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; } },
    write(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { setStatus("Browser storage is unavailable", "error"); } }
  };
  solvedChallenges = storage.read("querySchoolSolvedChallenges");
  const restoredTabs = storage.read("querySchoolEditorTabs");
  if (Array.isArray(restoredTabs) && restoredTabs.length) tabs = restoredTabs.slice(0, 8);
  activeTab = Math.min(Number(storage.read("querySchoolActiveTab")?.[0] || 0), tabs.length - 1);
  function persistTabs() { storage.write("querySchoolEditorTabs", tabs); storage.write("querySchoolActiveTab", [activeTab]); }
  queryHistory = storage.read("querySchoolQueryHistory").slice(0, 30);
  savedSnippets = storage.read("querySchoolSavedSnippets").slice(0, 50);

  function renderTabs() {
    const host = $("#editorTabs");
    host.querySelectorAll("[data-tab]").forEach(node => node.remove());
    tabs.forEach((tab, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "editor-tab" + (index === activeTab ? " active" : "");
      button.dataset.tab = String(index);
      button.textContent = tab.name;
      button.setAttribute("aria-pressed", String(index === activeTab));
      host.insertBefore(button, $("#addQueryTab"));
    });
  }
  function switchTab(index) {
    if (!tabs[index]) return;
    tabs[activeTab].value = editor.value;
    persistTabs();
    activeTab = index;
    editor.value = tabs[index].value;
    persistTabs();
    renderTabs();
    updateLines();
    editor.focus();
  }
  function renderHistory() {
    const host = $("#queryHistory");
    if (!host) return;
    host.replaceChildren();
    if (!queryHistory.length) { const note=document.createElement("p");note.className="schema-note";note.textContent="Your queries will appear here. The database is listening. Probably.";host.append(note);return; }
    queryHistory.slice(0, 10).forEach((item, index) => {
      const row=document.createElement("div");row.className="saved-query";
      const code=document.createElement("code");code.textContent=item.query;code.title=item.query;
      const button=document.createElement("button");button.type="button";button.textContent="Load";button.dataset.history=index;
      row.append(code,button);host.append(row);
    });
  }
  function renderSnippets() {
    const host = $("#savedSnippets");
    if (!host) return;
    host.replaceChildren();
    if (!savedSnippets.length) { const note=document.createElement("p");note.className="schema-note";note.textContent="Save a query to keep it here. Future-you may be grateful.";host.append(note);return; }
    savedSnippets.forEach((item, index) => {
      const row=document.createElement("div");row.className="saved-query";
      const code=document.createElement("code");code.textContent=item.name;code.title=item.query;
      const group=document.createElement("span");
      const load=document.createElement("button");load.type="button";load.textContent="Load";load.dataset.snippet=index;
      const remove=document.createElement("button");remove.type="button";remove.textContent="×";remove.setAttribute("aria-label","Delete snippet");remove.dataset.removeSnippet=index;
      group.append(load,remove);row.append(code,group);host.append(row);
    });
  }
  function rememberQuery(query) {
    queryHistory.unshift({query, at:Date.now()});
    queryHistory=queryHistory.slice(0,30);
    storage.write("querySchoolQueryHistory",queryHistory);
    renderHistory();
  }
  function refreshDatabaseExplorer() {
    const host=$("#databaseTables");
    if (!host || !db) return;
    host.replaceChildren();
    try {
      const tables=db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")[0];
      (tables?.values || []).forEach(([name]) => {
        const row=document.createElement("div");row.className="database-table-row";
        const button=document.createElement("button");button.type="button";button.textContent=name;button.dataset.table=name;
        const info=db.exec("PRAGMA table_info('" + String(name).replace(/'/g,"''") + "')")[0];
        const small=document.createElement("small");
        const columns=(info?.values || []).map(col=>col[1]+(col[3]?" NOT NULL":"")+(col[5]?" · PK":""));
        small.textContent=columns.join(" · ") || "No columns";
        row.append(button,small);host.append(row);
      });
    } catch (error) { host.textContent="Could not read database schema: "+error.message; }
  }
  function downloadResultsCsv() {
    if (!lastOutput.length) return;
    const quote = value => {
      const text = value === null ? "" : String(value);
      return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
    };
    const parts = [];
    lastOutput.forEach(result => {
      parts.push(result.columns.map(quote).join(","));
      result.values.forEach(row => parts.push(row.map(quote).join(",")));
    });
    const blob = new Blob(["\uFEFF" + parts.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "query-school-results.csv";
    link.click();
    URL.revokeObjectURL(url);
  }
  function formatSql(value) {
    const keywords = /\b(SELECT|FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|OFFSET|LEFT JOIN|RIGHT JOIN|INNER JOIN|FULL JOIN|CROSS JOIN|JOIN|ON|UNION ALL|UNION|EXCEPT|INTERSECT|VALUES|SET|RETURNING)\b/gi;
    let formatted = value.trim().replace(/\s+/g, " ");
    formatted = formatted.replace(keywords, match => match.toUpperCase());
    formatted = formatted.replace(/\s+(FROM|WHERE|GROUP BY|HAVING|ORDER BY|LIMIT|OFFSET|LEFT JOIN|RIGHT JOIN|INNER JOIN|CROSS JOIN|JOIN|UNION ALL|UNION|EXCEPT|INTERSECT|VALUES|SET|RETURNING)\b/gi, "\n$1");
    formatted = formatted.replace(/,\s*/g, ",\n  ").replace(/\s+ON\s+/gi, "\n  ON ");
    return formatted.replace(/;+$/, "") + ";";
  }

  const setup = [
    "CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL, score INTEGER NOT NULL);",
    "INSERT INTO students VALUES (1,'Aarav Sharma','Delhi',92),(2,'Mia Patel','Mumbai',88),(3,'Kabir Singh','Delhi',76),(4,'Anaya Rao','Bengaluru',95),(5,'Ishaan Mehta','Pune',81),(6,'Sara Khan','Mumbai',89),(7,'Dev Nair','Kochi',72),(8,'Riya Das','Kolkata',97);",
    "CREATE TABLE courses (id INTEGER PRIMARY KEY, course_name TEXT NOT NULL, instructor TEXT NOT NULL);",
    "INSERT INTO courses VALUES (1,'SQL Basics','Alex Morgan'),(2,'Data Analysis','Jamie Lee'),(3,'Database Design','Taylor Kim'),(4,'Python for Data','Jordan Reed');",
    "CREATE TABLE enrollments (id INTEGER PRIMARY KEY, student_id INTEGER NOT NULL, course_id INTEGER NOT NULL, grade TEXT NOT NULL, FOREIGN KEY(student_id) REFERENCES students(id), FOREIGN KEY(course_id) REFERENCES courses(id));",
    "INSERT INTO enrollments VALUES (1,1,1,'A'),(2,1,2,'A'),(3,2,1,'B'),(4,2,3,'A'),(5,3,1,'C'),(6,4,2,'A'),(7,4,4,'A'),(8,5,1,'B'),(9,6,2,'A'),(10,7,3,'B'),(11,8,1,'A'),(12,8,4,'A');",
    "CREATE TABLE departments (id INTEGER PRIMARY KEY, department_name TEXT NOT NULL, location TEXT NOT NULL);",
    "INSERT INTO departments VALUES (1,'Engineering','Delhi'),(2,'Sales','Mumbai'),(3,'Finance','Bengaluru'),(4,'People','Pune');",
    "CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT NOT NULL, department_id INTEGER, salary INTEGER NOT NULL, hire_date TEXT NOT NULL, manager_id INTEGER, FOREIGN KEY(department_id) REFERENCES departments(id));",
    "INSERT INTO employees VALUES (1,'Neha Kapoor',1,95000,'2020-03-15',NULL),(2,'Arjun Verma',1,72000,'2021-07-01',1),(3,'Priya Shah',2,68000,'2019-11-20',NULL),(4,'Rohan Das',2,54000,'2022-02-10',3),(5,'Ira Menon',3,88000,'2018-06-05',NULL),(6,'Karan Joshi',3,61000,'2023-01-16',5),(7,'Tara Bose',4,59000,'2021-09-12',NULL),(8,'Vikram Rao',1,81000,'2017-04-22',1);",
    "CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL, email TEXT NOT NULL UNIQUE);",
    "INSERT INTO customers VALUES (1,'Aditi Jain','Delhi','aditi@example.com'),(2,'Rahul Nair','Mumbai','rahul@example.com'),(3,'Meera Iyer','Chennai','meera@example.com'),(4,'Sameer Khan','Delhi','sameer@example.com'),(5,'Pooja Roy','Kolkata','pooja@example.com');",
    "CREATE TABLE products (id INTEGER PRIMARY KEY, product_name TEXT NOT NULL, category TEXT NOT NULL, price REAL NOT NULL, stock INTEGER NOT NULL);",
    "INSERT INTO products VALUES (1,'Keyboard','Accessories',1499,35),(2,'Mouse','Accessories',799,60),(3,'Monitor','Displays',12499,12),(4,'Laptop Stand','Accessories',1899,24),(5,'Webcam','Cameras',3499,18),(6,'Headphones','Audio',2599,30);",
    "CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL, order_date TEXT NOT NULL, status TEXT NOT NULL, FOREIGN KEY(customer_id) REFERENCES customers(id));",
    "INSERT INTO orders VALUES (1,1,'2026-01-04','shipped'),(2,2,'2026-01-08','delivered'),(3,1,'2026-02-12','delivered'),(4,3,'2026-02-20','processing'),(5,5,'2026-03-03','shipped');",
    "CREATE TABLE order_items (id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL, product_id INTEGER NOT NULL, quantity INTEGER NOT NULL, FOREIGN KEY(order_id) REFERENCES orders(id), FOREIGN KEY(product_id) REFERENCES products(id));",
    "INSERT INTO order_items VALUES (1,1,1,2),(2,1,2,1),(3,2,3,1),(4,2,6,2),(5,3,4,1),(6,3,5,1),(7,4,2,3),(8,5,1,1);",
    "CREATE TABLE patients (id INTEGER PRIMARY KEY, patient_name TEXT NOT NULL, age INTEGER, city TEXT, blood_group TEXT);",
    "INSERT INTO patients VALUES (1,'Aarav Mehta',34,'Delhi','B+'),(2,'Sana Khan',28,'Mumbai','O+'),(3,'Rohan Das',51,'Pune','A+'),(4,'Mira Nair',42,'Delhi','AB+'),(5,'Kabir Rao',19,'Chennai','O-');",
    "CREATE TABLE doctors (id INTEGER PRIMARY KEY, doctor_name TEXT NOT NULL, specialty TEXT NOT NULL, department TEXT);",
    "INSERT INTO doctors VALUES (1,'Dr. Isha Verma','Cardiology','Heart'),(2,'Dr. Arjun Sen','Pediatrics','Children'),(3,'Dr. Leena Roy','Orthopedics','Bone and Joint');",
    "CREATE TABLE appointments (id INTEGER PRIMARY KEY, patient_id INTEGER, doctor_id INTEGER, appointment_date TEXT, status TEXT, FOREIGN KEY(patient_id) REFERENCES patients(id), FOREIGN KEY(doctor_id) REFERENCES doctors(id));",
    "INSERT INTO appointments VALUES (1,1,1,'2026-06-02','completed'),(2,2,2,'2026-06-03','scheduled'),(3,3,3,'2026-06-04','completed'),(4,4,1,'2026-06-05','cancelled'),(5,5,2,'2026-06-06','scheduled');",
    "CREATE TABLE library_books (id INTEGER PRIMARY KEY, title TEXT NOT NULL, author TEXT, category TEXT, published_year INTEGER);",
    "INSERT INTO library_books VALUES (1,'The Silent River','A. Sen','Fiction',2018),(2,'Data Thinking','M. Rao','Technology',2022),(3,'Blue Monsoon','K. Das','Fiction',2020),(4,'SQL Field Guide','R. Mehta','Technology',2024),(5,'Small Histories','P. Nair','History',2015);",
    "CREATE TABLE library_members (id INTEGER PRIMARY KEY, member_name TEXT NOT NULL, joined_on TEXT, city TEXT);",
    "INSERT INTO library_members VALUES (1,'Nisha','2025-01-10','Delhi'),(2,'Dev','2025-03-12','Pune'),(3,'Amina','2025-04-22','Mumbai'),(4,'Ravi','2026-01-08','Delhi');",
    "CREATE TABLE borrowings (id INTEGER PRIMARY KEY, book_id INTEGER, member_id INTEGER, borrowed_on TEXT, returned_on TEXT, FOREIGN KEY(book_id) REFERENCES library_books(id), FOREIGN KEY(member_id) REFERENCES library_members(id));",
    "INSERT INTO borrowings VALUES (1,1,1,'2026-01-02','2026-01-15'),(2,2,2,'2026-02-10',NULL),(3,3,3,'2026-02-18','2026-03-01'),(4,4,1,'2026-03-04',NULL);",
    "CREATE TABLE restaurant_menu (id INTEGER PRIMARY KEY, item_name TEXT NOT NULL, category TEXT, price REAL);",
    "INSERT INTO restaurant_menu VALUES (1,'Masala Dosa','Breakfast',95),(2,'Paneer Rice Bowl','Lunch',180),(3,'Lemon Soda','Drinks',55),(4,'Veg Thali','Lunch',220),(5,'Filter Coffee','Drinks',45);",
    "CREATE TABLE restaurant_orders (id INTEGER PRIMARY KEY, table_number INTEGER, item_id INTEGER, quantity INTEGER, ordered_at TEXT, status TEXT, FOREIGN KEY(item_id) REFERENCES restaurant_menu(id));",
    "INSERT INTO restaurant_orders VALUES (1,3,1,2,'2026-03-01 09:10','served'),(2,5,2,1,'2026-03-01 13:15','served'),(3,2,4,2,'2026-03-01 13:25','preparing'),(4,1,3,3,'2026-03-01 14:05','served'),(5,4,5,2,'2026-03-01 16:30','served');",
    "CREATE TABLE movies (id INTEGER PRIMARY KEY, title TEXT NOT NULL, director TEXT NOT NULL, year INTEGER NOT NULL, length_minutes INTEGER NOT NULL);",
    "INSERT INTO movies VALUES (1,'Toy Story','John Lasseter',1995,81),(2,'A Bug''s Life','John Lasseter',1998,95),(3,'Toy Story 2','John Lasseter',1999,93),(4,'Monsters, Inc.','Pete Docter',2001,92),(5,'Finding Nemo','Andrew Stanton',2003,107),(6,'The Incredibles','Brad Bird',2004,116),(7,'Cars','John Lasseter',2006,117),(8,'Ratatouille','Brad Bird',2007,115),(9,'WALL-E','Andrew Stanton',2008,104),(10,'Up','Pete Docter',2009,101),(11,'Toy Story 3','Lee Unkrich',2010,103),(12,'Cars 2','John Lasseter',2011,120),(13,'Brave','Brenda Chapman',2012,102),(14,'Monsters University','Dan Scanlon',2013,110),(87,'WALL-G','Brenda Chapman',2042,97);",
    "CREATE TABLE BoxOffice (Movie_id INTEGER PRIMARY KEY, Rating REAL NOT NULL, Domestic_sales INTEGER NOT NULL, International_sales INTEGER NOT NULL);",
    "INSERT INTO BoxOffice VALUES (5,8.2,380843261,555900000),(14,7.4,268492764,475066843),(8,8.0,206445654,417277164),(12,6.4,191452396,368400000),(3,7.9,245852179,239163000),(6,8.0,261441092,370001000),(9,8.5,223808164,297503696),(11,8.4,415004880,648167031),(1,8.3,191796233,170162503),(7,7.2,244082982,217900167),(10,8.3,293004164,438338580),(4,8.1,289916256,272900000),(2,7.2,162798565,200600000),(13,7.2,237283207,301700000);",
    "CREATE TABLE buildings (building_name TEXT PRIMARY KEY, capacity INTEGER NOT NULL);",
    "INSERT INTO buildings VALUES ('1e',24),('1w',32),('2e',16),('2w',20);",
    "CREATE TABLE studio_employees (id INTEGER PRIMARY KEY, role TEXT NOT NULL, name TEXT NOT NULL, building TEXT NOT NULL, years_employed INTEGER NOT NULL, FOREIGN KEY(building) REFERENCES buildings(building_name));",
    "INSERT INTO studio_employees VALUES (1,'Engineer','Becky A.','1e',4),(2,'Engineer','Dan B.','1e',2),(3,'Engineer','Sharon F.','1e',6),(4,'Engineer','Dan M.','1e',4),(5,'Engineer','Malcom S.','1e',1),(6,'Artist','Tylar S.','2w',2),(7,'Artist','Sherman D.','2w',8),(8,'Artist','Jakob J.','2w',6),(9,'Artist','Lillia A.','2w',7),(10,'Artist','Brandon J.','2w',7),(11,'Manager','Scott K.','1e',9),(12,'Manager','Shirlee M.','1e',3),(13,'Manager','Daria O.','2w',6);",
    "CREATE TABLE north_american_cities (city TEXT PRIMARY KEY, country TEXT NOT NULL, population INTEGER NOT NULL, latitude REAL NOT NULL, longitude REAL NOT NULL);",
    "INSERT INTO north_american_cities VALUES ('Guadalajara','Mexico',1500800,20.659699,-103.349609),('Toronto','Canada',2795060,43.653226,-79.383184),('Houston','United States',2195914,29.760427,-95.369803),('New York','United States',8405837,40.712784,-74.005941),('Philadelphia','United States',1553165,39.952584,-75.165222),('Havana','Cuba',2106146,23.05407,-82.345189),('Mexico City','Mexico',8555500,19.432608,-99.133208),('Phoenix','United States',1513367,33.448377,-112.074037),('Los Angeles','United States',3884307,34.052234,-118.243685),('Ecatepec de Morelos','Mexico',1742000,19.601841,-99.050674),('Montreal','Canada',1717767,45.501689,-73.567256),('Chicago','United States',2718782,41.878114,-87.629798);"
  ];

  const challenges = [
    {title:"Find students in Delhi",level:"BEGINNER · SELECT & WHERE",prompt:"Return the names and scores of students who live in Delhi. Sort by score from highest to lowest.",hint:"Select name and score from students. Filter city to Delhi, then sort score descending.",starter:"SELECT name, score\nFROM students\nWHERE city = 'Delhi'\nORDER BY score DESC;",answer:"SELECT name, score FROM students WHERE city = 'Delhi' ORDER BY score DESC;"},
    {title:"Find top three scores",level:"BEGINNER · ORDER BY & LIMIT",prompt:"Show the three highest-scoring students with their names and scores.",hint:"Sort score descending and limit the result to three rows.",starter:"SELECT name, score\nFROM students\nORDER BY score DESC\nLIMIT 3;",answer:"SELECT name, score FROM students ORDER BY score DESC LIMIT 3;"},
    {title:"Count students per city",level:"BEGINNER · GROUP BY",prompt:"Return each city and the number of students living there. Sort from most students to fewest.",hint:"GROUP BY city and use COUNT(*).",starter:"SELECT city, COUNT(*) AS student_count\nFROM students\nGROUP BY city\nORDER BY student_count DESC;",answer:"SELECT city, COUNT(*) AS student_count FROM students GROUP BY city ORDER BY student_count DESC;"},
    {title:"Find departments with high average salary",level:"INTERMEDIATE · HAVING",prompt:"Show departments whose average employee salary is greater than 70000. Return department name and average salary.",hint:"Join employees to departments, group by department, and filter groups with HAVING AVG(salary) > 70000.",starter:"SELECT d.department_name, AVG(e.salary) AS average_salary\nFROM employees e\nJOIN departments d ON d.id = e.department_id\nGROUP BY d.id, d.department_name\nHAVING AVG(e.salary) > 70000;",answer:"SELECT d.department_name, AVG(e.salary) AS average_salary FROM employees e JOIN departments d ON d.id = e.department_id GROUP BY d.id, d.department_name HAVING AVG(e.salary) > 70000;"},
    {title:"List every employee and department",level:"INTERMEDIATE · INNER JOIN",prompt:"Return employee names alongside their department names, sorted alphabetically by employee.",hint:"Join employees.department_id to departments.id.",starter:"SELECT e.name, d.department_name\nFROM employees e\nJOIN departments d ON d.id = e.department_id\nORDER BY e.name;",answer:"SELECT e.name, d.department_name FROM employees e JOIN departments d ON d.id = e.department_id ORDER BY e.name;"},
    {title:"Keep customers with no orders",level:"INTERMEDIATE · LEFT JOIN & NULL",prompt:"Find customers who have never placed an order. Return customer name only.",hint:"LEFT JOIN customers to orders, then filter rows where the order ID is NULL.",starter:"SELECT c.name\nFROM customers c\nLEFT JOIN orders o ON o.customer_id = c.id\nWHERE o.id IS NULL;",answer:"SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL;"},
    {title:"Find products above average price",level:"INTERMEDIATE · SUBQUERY",prompt:"Return product names and prices for products priced above the overall average product price.",hint:"Compare price to a scalar subquery selecting AVG(price) from products.",starter:"SELECT product_name, price\nFROM products\nWHERE price > (SELECT AVG(price) FROM products)\nORDER BY price DESC;",answer:"SELECT product_name, price FROM products WHERE price > (SELECT AVG(price) FROM products) ORDER BY price DESC;"},
    {title:"Label employee salary bands",level:"INTERMEDIATE · CASE",prompt:"Return each employee name and a salary_band: High for salary at least 80000, otherwise Standard.",hint:"Use CASE WHEN salary >= 80000 THEN 'High' ELSE 'Standard' END.",starter:"SELECT name, CASE WHEN salary >= 80000 THEN 'High' ELSE 'Standard' END AS salary_band\nFROM employees\nORDER BY name;",answer:"SELECT name, CASE WHEN salary >= 80000 THEN 'High' ELSE 'Standard' END AS salary_band FROM employees ORDER BY name;"},
    {title:"Calculate order value",level:"ADVANCED · MULTI-TABLE JOIN",prompt:"Return each order ID and its total value, calculated from quantity multiplied by product price.",hint:"Join orders to order_items and products. SUM(quantity * price), grouped by order ID.",starter:"SELECT o.id AS order_id, SUM(oi.quantity * p.price) AS order_total\nFROM orders o\nJOIN order_items oi ON oi.order_id = o.id\nJOIN products p ON p.id = oi.product_id\nGROUP BY o.id\nORDER BY o.id;",answer:"SELECT o.id AS order_id, SUM(oi.quantity * p.price) AS order_total FROM orders o JOIN order_items oi ON oi.order_id = o.id JOIN products p ON p.id = oi.product_id GROUP BY o.id ORDER BY o.id;"},
    {title:"Rank employees by salary",level:"ADVANCED · WINDOW FUNCTION",prompt:"Return employee name, salary, and rank ordered by salary from highest to lowest. Keep equal salaries at the same rank.",hint:"Use RANK() OVER (ORDER BY salary DESC).",starter:"SELECT name, salary, RANK() OVER (ORDER BY salary DESC) AS salary_rank\nFROM employees\nORDER BY salary_rank;",answer:"SELECT name, salary, RANK() OVER (ORDER BY salary DESC) AS salary_rank FROM employees ORDER BY salary_rank;"},
    {title:"Use a CTE for city averages",level:"ADVANCED · CTE",prompt:"Use a WITH clause to calculate average student score per city, then return cities with an average score of at least 85.",hint:"Create a CTE that groups students by city and calculates AVG(score). Query that CTE with a WHERE clause.",starter:"WITH city_scores AS (\n  SELECT city, AVG(score) AS average_score\n  FROM students GROUP BY city\n)\nSELECT city, ROUND(average_score, 1) AS average_score\nFROM city_scores\nWHERE average_score >= 85;",answer:"WITH city_scores AS (SELECT city, AVG(score) AS average_score FROM students GROUP BY city) SELECT city, ROUND(average_score, 1) AS average_score FROM city_scores WHERE average_score >= 85;"},
    {title:"Find each employee's department salary rank",level:"ADVANCED · PARTITION BY",prompt:"Return employee name, department ID, salary, and salary rank within their own department.",hint:"Use RANK() OVER (PARTITION BY department_id ORDER BY salary DESC).",starter:"SELECT name, department_id, salary,\n  RANK() OVER (PARTITION BY department_id ORDER BY salary DESC) AS department_rank\nFROM employees\nORDER BY department_id, department_rank;",answer:"SELECT name, department_id, salary, RANK() OVER (PARTITION BY department_id ORDER BY salary DESC) AS department_rank FROM employees ORDER BY department_id, department_rank;"},
    {title:"Join movie titles to sales",level:"BEGINNER · INNER JOIN",prompt:"Return each movie title, domestic sales, and international sales. Match Movies.Id to BoxOffice.Movie_id.",hint:"Join Movies to BoxOffice with ON m.Id = b.Movie_id.",starter:"SELECT m.Title, b.Domestic_sales, b.International_sales\nFROM Movies AS m\nINNER JOIN BoxOffice AS b ON m.Id = b.Movie_id;",answer:"SELECT m.Title, b.Domestic_sales, b.International_sales FROM Movies AS m INNER JOIN BoxOffice AS b ON m.Id = b.Movie_id;"},
    {title:"Find movies with stronger international sales",level:"BEGINNER · INNER JOIN & WHERE",prompt:"Return movie titles and both sales figures for movies whose international sales are greater than domestic sales.",hint:"Join the tables, then filter b.International_sales > b.Domestic_sales.",starter:"SELECT m.Title, b.Domestic_sales, b.International_sales\nFROM Movies AS m\nJOIN BoxOffice AS b ON m.Id = b.Movie_id\nWHERE b.International_sales > b.Domestic_sales;",answer:"SELECT m.Title, b.Domestic_sales, b.International_sales FROM Movies AS m JOIN BoxOffice AS b ON m.Id = b.Movie_id WHERE b.International_sales > b.Domestic_sales;"},
    {title:"Rank movies by rating",level:"BEGINNER · INNER JOIN & ORDER BY",prompt:"List every movie title and its rating, highest rating first.",hint:"Select m.Title and b.Rating, then ORDER BY b.Rating DESC.",starter:"SELECT m.Title, b.Rating\nFROM Movies AS m\nINNER JOIN BoxOffice AS b ON m.Id = b.Movie_id\nORDER BY b.Rating DESC;",answer:"SELECT m.Title, b.Rating FROM Movies AS m INNER JOIN BoxOffice AS b ON m.Id = b.Movie_id ORDER BY b.Rating DESC;"},
    {title:"Find buildings that have employees",level:"BEGINNER · LEFT JOIN & DISTINCT",prompt:"Return each building name that has at least one employee. Do not repeat building names.",hint:"LEFT JOIN buildings to studio_employees, keep matched employee rows, and use DISTINCT.",starter:"SELECT DISTINCT b.building_name\nFROM buildings AS b\nLEFT JOIN studio_employees AS e ON b.building_name = e.building\nWHERE e.name IS NOT NULL\nORDER BY b.building_name;",answer:"SELECT DISTINCT b.building_name FROM buildings b LEFT JOIN studio_employees e ON b.building_name = e.building WHERE e.name IS NOT NULL ORDER BY b.building_name;"},
    {title:"List all buildings and capacity",level:"BEGINNER · SELECT & ORDER BY",prompt:"Return every building name and its capacity, ordered by building name.",hint:"The capacity is already in buildings; no join is required.",starter:"SELECT building_name, capacity\nFROM buildings\nORDER BY building_name;",answer:"SELECT building_name, capacity FROM buildings ORDER BY building_name;"},
    {title:"Show distinct roles in every building",level:"BEGINNER · LEFT JOIN & DISTINCT",prompt:"Return each building and the distinct employee roles assigned there. Include buildings with no employees.",hint:"Start from buildings, LEFT JOIN studio_employees, then SELECT DISTINCT building_name and role.",starter:"SELECT DISTINCT b.building_name, e.role\nFROM buildings AS b\nLEFT JOIN studio_employees AS e ON b.building_name = e.building\nORDER BY b.building_name, e.role;",answer:"SELECT DISTINCT b.building_name, e.role FROM buildings b LEFT JOIN studio_employees e ON b.building_name = e.building ORDER BY b.building_name, e.role;"},
  ];

  function setStatus(message, state="ready") { status.textContent = message; status.dataset.state = state; }
  function clearResults() { results.replaceChildren(); }
  function showMessage(title, detail, kind="") {
    clearResults(); const box=document.createElement("div"); box.className="lab-message "+kind;
    const h=document.createElement("strong"); h.textContent=title; const p=document.createElement("p"); p.textContent=detail;
    box.append(h,p); results.append(box);
  }
  function renderTable(columns, rows) {
    const wrap=document.createElement("div"); wrap.className="result-table-wrap";
    const table=document.createElement("table"); table.className="result-table";
    const thead=document.createElement("thead"), hr=document.createElement("tr");
    columns.forEach(c=>{const th=document.createElement("th");th.textContent=c;hr.append(th);}); thead.append(hr);
    const tbody=document.createElement("tbody");
    rows.slice(0,500).forEach(row=>{const tr=document.createElement("tr");row.forEach(v=>{const td=document.createElement("td");td.textContent=v===null?"NULL":String(v);if(v===null)td.className="null-value";tr.append(td);});tbody.append(tr);});
    table.append(thead,tbody);wrap.append(table);results.append(wrap);
    if(rows.length>500){const note=document.createElement("p");note.className="result-limit-note";note.textContent="Showing first 500 rows for readability.";results.append(note);}
  }
  function execute(query) {
    const statement = query.trim(); if(!statement) throw new Error("Write a SQL statement first. The database cannot read minds. Yet.");
    return db.exec(statement);
  }
  function runQuery() {
    if(!db)return;
    lastOutput=[];
    $("#downloadCsv").disabled=true;
    try {
      const selection=editor.value.slice(editor.selectionStart,editor.selectionEnd).trim();
      const sqlToRun=selection || editor.value;
      const started=performance.now();
      const output=execute(sqlToRun);
      const elapsed=(performance.now()-started).toFixed(1);
      lastOutput=output;
      persistDatabase();
      rememberQuery(sqlToRun.trim());
      $("#downloadCsv").disabled=!output.length;
      clearResults();
      if(!output.length){const msg=document.createElement("div");msg.className="lab-success";msg.textContent="✓ Query executed successfully. No rows returned. The database found absolutely nothing. A dramatic silence.";results.append(msg);meta.textContent="Statement completed";}
      else {let count=0;output.forEach(item=>{renderTable(item.columns,item.values);count+=item.values.length;});meta.textContent=count+(count===1?" row returned":" rows returned")+" · "+elapsed+" ms";}
      setStatus("SQLite ready · query completed","success");
    } catch(error){showMessage("SQL error",error.message||"Check your query and try again.","lab-error");meta.textContent="Query needs attention";setStatus("Query error · edit and try again","error");}
  }
  function updateLines(){const count=editor.value.split("\n").length;lineNumbers.textContent=Array.from({length:count},(_,i)=>i+1).join("\n");lineNumbers.scrollTop=editor.scrollTop;}
  function persistDatabase(){try{if(db){const bytes=db.export();let binary="";for(let i=0;i<bytes.length;i++)binary+=String.fromCharCode(bytes[i]);localStorage.setItem("querySchoolDatabase",btoa(binary));}}catch(error){setStatus("Database is too large for browser storage · export a backup","error");}}
  function makeDatabase(){let next;try{const saved=localStorage.getItem("querySchoolDatabase");if(saved){const binary=atob(saved);const bytes=Uint8Array.from(binary,ch=>ch.charCodeAt(0));next=new SQL.Database(bytes);}}catch(error){localStorage.removeItem("querySchoolDatabase");}if(!next){next=new SQL.Database();setup.forEach(sql=>next.run(sql));}
    if(next.exec("SELECT name FROM sqlite_master WHERE type='table' AND lower(name)='boxoffice'").length===0){
      next.run("CREATE TABLE BoxOffice (Movie_id INTEGER PRIMARY KEY, Rating REAL NOT NULL, Domestic_sales INTEGER NOT NULL, International_sales INTEGER NOT NULL);");
      next.run("INSERT INTO BoxOffice VALUES (5,8.2,380843261,555900000),(14,7.4,268492764,475066843),(8,8.0,206445654,417277164),(12,6.4,191452396,368400000),(3,7.9,245852179,239163000),(6,8.0,261441092,370001000),(9,8.5,223808164,297503696),(11,8.4,415004880,648167031),(1,8.3,191796233,170162503),(7,7.2,244082982,217900167),(10,8.3,293004164,438338580),(4,8.1,289916256,272900000),(2,7.2,162798565,200600000),(13,7.2,237283207,301700000);");
    }
    if(next.exec("SELECT name FROM sqlite_master WHERE type='table' AND lower(name)='boxoffice'").length===0){
      next.run("CREATE TABLE BoxOffice (Movie_id INTEGER PRIMARY KEY, Rating REAL NOT NULL, Domestic_sales INTEGER NOT NULL, International_sales INTEGER NOT NULL);");
      next.run("INSERT INTO BoxOffice VALUES (5,8.2,380843261,555900000),(14,7.4,268492764,475066843),(8,8.0,206445654,417277164),(12,6.4,191452396,368400000),(3,7.9,245852179,239163000),(6,8.0,261441092,370001000),(9,8.5,223808164,297503696),(11,8.4,415004880,648167031),(1,8.3,191796233,170162503),(7,7.2,244082982,217900167),(10,8.3,293004164,438338580),(4,8.1,289916256,272900000),(2,7.2,162798565,200600000),(13,7.2,237283207,301700000);");
    }
    if(next.exec("SELECT name FROM sqlite_master WHERE type='table' AND lower(name)='buildings'").length===0){
      next.run("CREATE TABLE buildings (building_name TEXT PRIMARY KEY, capacity INTEGER NOT NULL);");
      next.run("INSERT INTO buildings VALUES ('1e',24),('1w',32),('2e',16),('2w',20);");
    }
    if(next.exec("SELECT name FROM sqlite_master WHERE type='table' AND lower(name)='studio_employees'").length===0){
      next.run("CREATE TABLE studio_employees (id INTEGER PRIMARY KEY, role TEXT NOT NULL, name TEXT NOT NULL, building TEXT NOT NULL, years_employed INTEGER NOT NULL, FOREIGN KEY(building) REFERENCES buildings(building_name));");
      next.run("INSERT INTO studio_employees VALUES (1,'Engineer','Becky A.','1e',4),(2,'Engineer','Dan B.','1e',2),(3,'Engineer','Sharon F.','1e',6),(4,'Engineer','Dan M.','1e',4),(5,'Engineer','Malcom S.','1e',1),(6,'Artist','Tylar S.','2w',2),(7,'Artist','Sherman D.','2w',8),(8,'Artist','Jakob J.','2w',6),(9,'Artist','Lillia A.','2w',7),(10,'Artist','Brandon J.','2w',7),(11,'Manager','Scott K.','1e',9),(12,'Manager','Shirlee M.','1e',3),(13,'Manager','Daria O.','2w',6);");
    }
    next.run("PRAGMA foreign_keys = ON;");if(db)db.close();db=next;runButton.disabled=false;checkButton.disabled=false;refreshDatabaseExplorer();persistDatabase();}
  function normalise(value){return value===null?"<NULL>":String(value);}
  function sameResult(actual, expected){
    if(actual.length!==expected.length)return false;
    for(let i=0;i<actual.length;i++){
      if(actual[i].columns.length!==expected[i].columns.length||actual[i].values.length!==expected[i].values.length)return false;
      if(actual[i].columns.some((c,j)=>c.toLowerCase()!==expected[i].columns[j].toLowerCase()))return false;
      for(let r=0;r<actual[i].values.length;r++)for(let c=0;c<actual[i].values[r].length;c++)if(normalise(actual[i].values[r][c])!==normalise(expected[i].values[r][c]))return false;
    }
    return true;
  }
  function updateChallengeProgress(){const badge=$("#challengeProgress");if(badge)badge.textContent=solvedChallenges.length+" / "+challenges.length+" SOLVED";}
  function renderChallenge(){
    const item=challenges[Number(challengeSelect.value)||0];
    $("#challengeLevel").textContent=item.level;$("#challengeTitle").textContent=item.title;$("#challengePrompt").textContent=item.prompt;
    $("#challengeHint").hidden=true;$("#challengeHint").textContent="Hint: "+item.hint;
    $("#challengeFeedback").textContent="Write your query in the editor, run it, then check your answer.";
    updateChallengeProgress();
  }
  $("#addQueryTab").addEventListener("click",()=>{
    tabs[activeTab].value=editor.value;
    if(tabs.length>=8){setStatus("You can keep up to 8 query tabs","error");return;}
    tabs.push({name:"query-"+(tabs.length+1)+".sql",value:""});
    switchTab(tabs.length-1);
  });
  $("#editorTabs").addEventListener("click",event=>{
    const tab=event.target.closest("[data-tab]");
    if(tab)switchTab(Number(tab.dataset.tab));
  });
  editor.addEventListener("input",()=>{tabs[activeTab].value=editor.value;});
  $("#formatQuery").addEventListener("click",()=>{
    const formatted=formatSql(editor.value);
    editor.value=formatted;tabs[activeTab].value=formatted;updateLines();editor.focus();
  });
  $("#saveSnippet").addEventListener("click",()=>{
    const query=editor.value.trim();if(!query){setStatus("Write a query before saving it","error");return;}
    const name=window.prompt("Name this SQL snippet:", "My SQL query");
    if(name===null)return;
    savedSnippets.unshift({name:name.trim()||"Untitled query",query});
    savedSnippets=savedSnippets.slice(0,50);storage.write("querySchoolSavedSnippets",savedSnippets);renderSnippets();
  });
  $("#downloadCsv").addEventListener("click",downloadResultsCsv);
  $("#clearHistory").addEventListener("click",()=>{
    queryHistory=[];storage.write("querySchoolQueryHistory",queryHistory);renderHistory();
  });
  $("#queryHistory").addEventListener("click",event=>{
    const button=event.target.closest("[data-history]");if(!button)return;
    const item=queryHistory[Number(button.dataset.history)];if(item){editor.value=item.query;tabs[activeTab].value=item.query;updateLines();editor.focus();}
  });
  $("#savedSnippets").addEventListener("click",event=>{
    const load=event.target.closest("[data-snippet]");
    const remove=event.target.closest("[data-remove-snippet]");
    if(load){const item=savedSnippets[Number(load.dataset.snippet)];if(item){editor.value=item.query;tabs[activeTab].value=item.query;updateLines();editor.focus();}}
    if(remove){savedSnippets.splice(Number(remove.dataset.removeSnippet),1);storage.write("querySchoolSavedSnippets",savedSnippets);renderSnippets();}
  });
  $("#refreshSchema").addEventListener("click",refreshDatabaseExplorer);
  $("#databaseTables").addEventListener("click",event=>{
    const button=event.target.closest("[data-table]");if(!button)return;
    const safeName=button.dataset.table.replace(/"/g,'""');
    editor.value='SELECT * FROM "'+safeName+'" LIMIT 100;';tabs[activeTab].value=editor.value;updateLines();editor.focus();
  });
  challengeSelect.replaceChildren();
  challenges.forEach((item,index)=>{const option=document.createElement("option");option.value=String(index);option.textContent=(index+1)+" · "+item.title;challengeSelect.append(option);});
  challengeSelect.addEventListener("change",renderChallenge);
  $("#showHint").addEventListener("click",()=>{$("#challengeHint").hidden=!$("#challengeHint").hidden;});
  $("#loadChallenge").addEventListener("click",()=>{editor.value=challenges[Number(challengeSelect.value)].starter;updateLines();editor.focus();$("#challengeFeedback").textContent="Starter query loaded. Edit it or run it as-is.";});
  checkButton.addEventListener("click",()=>{
    if(!db)return;
    try{const actual=execute(editor.value);const expected=execute(challenges[Number(challengeSelect.value)].answer);
      if(sameResult(actual,expected)){const solved=Number(challengeSelect.value);if(!solvedChallenges.includes(solved)){solvedChallenges.push(solved);storage.write("querySchoolSolvedChallenges",solvedChallenges);}updateChallengeProgress();$("#challengeFeedback").textContent="✓ Correct! Your query returns the expected columns and values.";$("#challengeFeedback").dataset.state="success";}
      else{$("#challengeFeedback").textContent="Not quite yet. Compare your columns, rows, filters, and sort order with the task. SQL is precise; vibes are not a data type." ;$("#challengeFeedback").dataset.state="error";}
    }catch(error){$("#challengeFeedback").textContent="SQL error: "+error.message;$("#challengeFeedback").dataset.state="error";}
  });
  runButton.addEventListener("click",runQuery);
  function bytesToBase64(bytes){let binary="";for(let i=0;i<bytes.length;i++)binary+=String.fromCharCode(bytes[i]);return btoa(binary);}
  $("#exportWorkspace").addEventListener("click",()=>{if(!db)return;const backup={format:"query-school-workspace",version:1,createdAt:new Date().toISOString(),database:bytesToBase64(db.export()),tabs,activeTab,queryHistory,savedSnippets,solvedChallenges};const blob=new Blob([JSON.stringify(backup,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="query-school-workspace.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  $("#importWorkspaceButton").addEventListener("click",()=>$("#importWorkspaceFile").click());
  $("#importWorkspaceFile").addEventListener("change",async event=>{const file=event.target.files[0];if(!file)return;if(file.size>20*1024*1024){showMessage("Backup too large","Choose a workspace backup smaller than 20 MB.","lab-error");return;}try{const backup=JSON.parse(await file.text());if(backup.format!=="query-school-workspace"||backup.version!==1||typeof backup.database!=="string")throw Error("This is not a supported Query School workspace backup.");const binary=atob(backup.database);const bytes=Uint8Array.from(binary,ch=>ch.charCodeAt(0));const restored=new SQL.Database(bytes);if(db)db.close();db=restored;tabs=Array.isArray(backup.tabs)&&backup.tabs.length?backup.tabs.slice(0,8):[{name:"query-1.sql",value:""}];activeTab=Math.min(Math.max(0,Number(backup.activeTab)||0),tabs.length-1);queryHistory=Array.isArray(backup.queryHistory)?backup.queryHistory.slice(0,30):[];savedSnippets=Array.isArray(backup.savedSnippets)?backup.savedSnippets.slice(0,50):[];solvedChallenges=Array.isArray(backup.solvedChallenges)?backup.solvedChallenges:[];editor.value=tabs[activeTab].value||"";persistTabs();storage.write("querySchoolQueryHistory",queryHistory);storage.write("querySchoolSavedSnippets",savedSnippets);storage.write("querySchoolSolvedChallenges",solvedChallenges);persistDatabase();renderTabs();renderHistory();renderSnippets();updateChallengeProgress();updateLines();refreshDatabaseExplorer();clearResults();meta.textContent="Workspace restored";showMessage("Workspace restored","Your database, editor tabs, saved queries and challenge progress have been imported.","lab-success");setStatus("Workspace restored successfully","success");}catch(error){showMessage("Workspace import failed",error.message,"lab-error");}finally{event.target.value="";}});
  $("#exportDatabase").addEventListener("click",()=>{if(!db)return;const bytes=db.export();const blob=new Blob([bytes],{type:"application/x-sqlite3"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="query-school-backup.sqlite";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
  function parseCsv(text){const rows=[];let row=[],field="",quoted=false;for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){field+='"';i++;}else if(ch==='"')quoted=false;else field+=ch;}else if(ch==='"'&&!field)quoted=true;else if(ch===","){row.push(field);field="";}else if(ch==="\n"){row.push(field.replace(/\r$/,""));rows.push(row);row=[];field="";}else field+=ch;}if(quoted)throw Error("CSV has an unclosed quoted field.");if(field||row.length){row.push(field.replace(/\r$/,""));rows.push(row);}return rows.filter(r=>r.some(v=>v!==""));}
  $("#importCsvButton").addEventListener("click",()=>$("#importCsvFile").click());
  $("#importCsvFile").addEventListener("change",async event=>{const file=event.target.files[0];if(!file)return;if(file.size>5*1024*1024){showMessage("CSV too large","Choose a CSV file smaller than 5 MB.","lab-error");return;}try{const rows=parseCsv(await file.text());if(rows.length<2)throw Error("CSV needs a header and at least one data row.");if(rows.length>10001)throw Error("CSV is limited to 10,000 data rows.");let name=(file.name.replace(/\.[^.]+$/,"").toLowerCase().replace(/[^a-z0-9_]+/g,"_").replace(/^\d/,"t_")||"imported_data");name=window.prompt("Name the new table:",name);if(name===null)return;if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name))throw Error("Use letters, numbers and underscores; the name must not start with a number.");const headers=rows[0].map((h,i)=>{let v=String(h||"column_"+(i+1)).trim().replace(/[^A-Za-z0-9_]/g,"_");if(!/^[A-Za-z_]/.test(v))v="col_"+v;return v||"column_"+(i+1);});if(new Set(headers.map(x=>x.toLowerCase())).size!==headers.length)throw Error("CSV headers must be unique after cleaning.");db.run("CREATE TABLE \""+name+"\" ("+headers.map(h=>"\""+h+"\" TEXT").join(", ")+")");const placeholders=headers.map(()=>"?").join(",");const stmt=db.prepare("INSERT INTO \""+name+"\" VALUES ("+placeholders+")");db.run("BEGIN");try{rows.slice(1).forEach(row=>{stmt.run(headers.map((_,i)=>row[i]??null));});db.run("COMMIT");}catch(err){db.run("ROLLBACK");throw err;}finally{stmt.free();}refreshDatabaseExplorer();persistDatabase();showMessage("CSV imported","Created table "+name+" with "+(rows.length-1)+" rows.","lab-success");meta.textContent="Imported "+name;}catch(error){showMessage("CSV import failed",error.message,"lab-error");}finally{event.target.value="";}});
  $("#resetDatabase").addEventListener("click",()=>{if(!SQL)return;lastOutput=[];$("#downloadCsv").disabled=true;makeDatabase();editor.value="SELECT name, city, score\nFROM students\nWHERE score >= 85\nORDER BY score DESC;";updateLines();clearResults();meta.textContent="Sample data restored";showMessage("Database reset","All eight sample tables and their original rows have been restored.","lab-success");setStatus("SQLite ready · sample data restored","success");$("#challengeFeedback").textContent="Database restored. Continue with a challenge.";});
  editor.addEventListener("input",()=>{tabs[activeTab].value=editor.value;persistTabs();updateLines();});editor.addEventListener("scroll",updateLines);
  editor.addEventListener("keydown",event=>{if(event.key==="Enter"&&(event.ctrlKey||event.metaKey)){event.preventDefault();runQuery();}if(event.key==="Tab"){event.preventDefault();editor.setRangeText("  ",editor.selectionStart,editor.selectionEnd,"end");updateLines();}});
  document.querySelectorAll("[data-query]").forEach(button=>button.addEventListener("click",()=>{editor.value=button.dataset.query;updateLines();editor.focus();editor.setSelectionRange(editor.value.length,editor.value.length);}));
  editor.value=tabs[activeTab]?.value || editor.value;
  updateLines();renderChallenge();renderTabs();renderHistory();renderSnippets();persistTabs();
  if(!window.initSqlJs){setStatus("SQL engine could not load · check your internet connection","error");showMessage("Could not load the SQL engine","The SQLite engine is delivered from a public CDN. Check your connection and refresh this page.","lab-error");return;}
  window.initSqlJs({locateFile:file=>"https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.13.0/"+file}).then(engine=>{SQL=engine;makeDatabase();setStatus("SQLite ready · running locally in your browser","success");meta.textContent="8 sample tables ready";refreshDatabaseExplorer();runQuery();}).catch(error=>{setStatus("SQL engine failed to start","error");showMessage("Could not start SQLite",error.message||"Refresh the page and try again.","lab-error");});
})();