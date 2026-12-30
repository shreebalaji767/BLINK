/* 
  QUERY SCHOOL LESSON LIBRARY
  Add, edit, or remove lessons in this file. No database or build step is needed.
  Duplicate the object shape below, give every lesson a unique id, and save.
  Fields: id, title, category, level, duration, icon, summary, outcomes, sections, challenge.
*/
window.SQL_LESSONS = [
  {
    id:"what-is-sql",title:"What is SQL?",category:"SQL basics",level:"BEGINNER",duration:"5 MIN",icon:"01",
    summary:"Meet SQL, understand what a database does, and learn how information is organised into tables.",
    outcomes:["Explain what SQL stands for and what it is used for.","Recognise databases, tables, rows, and columns.","Understand how SQL asks questions about stored data."],
    sections:[
      {heading:"SQL is a language for data",body:"SQL stands for Structured Query Language. It is used to communicate with relational databases. You can use it to read information, add new records, change existing data, and remove records when needed."},
      {heading:"Think in tables",body:"A relational database stores related information in tables. A table is made of columns (the fields) and rows (individual records). A students table might have one row per student and columns for each student's name, class, and email."},
      {heading:"Your first query",body:"A query is a request you send to the database. SELECT asks the database to return information. FROM tells it which table to read.",code:"SELECT name, class\nFROM students;"}
    ],
    challenge:{question:"In a table named books, which part of the query identifies the table?",code:"SELECT title\nFROM books;",answer:"FROM books",explanation:"The FROM clause names the table that SQL should read. Here, the query returns the title column from the books table."}
  },
  {
    id:"select",title:"SELECT — choose your columns",category:"SQL basics",level:"BEGINNER",duration:"7 MIN",icon:"02",
    summary:"Retrieve the exact columns you need and learn when to use the * wildcard.",
    outcomes:["Write a basic SELECT statement.","Choose one or more columns.","Explain what SELECT * returns."],
    sections:[
      {heading:"Ask for the information you need",body:"SELECT is the starting point for most data-reading queries. List the column names after SELECT, then use FROM to name the table. Separate multiple columns with commas."},
      {heading:"Select specific columns",body:"Choosing only the columns you need makes queries easier to read and avoids returning unnecessary information.",code:"SELECT first_name, last_name, email\nFROM customers;"},
      {heading:"The asterisk wildcard",body:"An asterisk (*) asks for every column in the table. It is useful while exploring an unfamiliar table, but explicit column names are usually clearer in queries you keep.",code:"SELECT *\nFROM customers;"}
    ],
    challenge:{question:"Write a query that returns product_name and price from a table named products.",code:"-- Your query should go here",answer:"SELECT product_name, price\nFROM products;",explanation:"List both column names after SELECT, separated by a comma, then identify the products table with FROM."}
  },
  {
    id:"where",title:"WHERE — filter your results",category:"Filtering",level:"BEGINNER",duration:"8 MIN",icon:"03",
    summary:"Return only the rows that match a condition using comparison operators and logical rules.",
    outcomes:["Filter rows with WHERE.","Use =, <>, >, <, >=, and <=.","Combine conditions with AND and OR."],
    sections:[
      {heading:"Keep the rows that match",body:"WHERE filters rows before they are returned. Put the condition after the table name. Text values are usually written inside single quotes; numbers do not need quotes.",code:"SELECT name, city\nFROM customers\nWHERE city = 'Delhi';"},
      {heading:"Comparison operators",body:"Use = for equal to, <> for not equal to, > for greater than, < for less than, >= for greater than or equal to, and <= for less than or equal to.",code:"SELECT product_name, price\nFROM products\nWHERE price >= 500;"},
      {heading:"Combine conditions",body:"AND requires both conditions to be true. OR requires at least one condition to be true. Use parentheses when a condition mixes AND and OR so the logic is easy to understand.",code:"SELECT name, city, status\nFROM customers\nWHERE city = 'Delhi'\n  AND status = 'active';"}
    ],
    challenge:{question:"Find the names of employees whose salary is greater than 40000.",code:"-- Table: employees | Columns: name, salary",answer:"SELECT name\nFROM employees\nWHERE salary > 40000;",explanation:"The WHERE clause keeps only employees whose salary is greater than 40000."}
  },
  {
    id:"order-by-limit",title:"ORDER BY and LIMIT",category:"Sorting",level:"BEGINNER",duration:"6 MIN",icon:"04",
    summary:"Sort query results into a useful order and limit how many rows are returned.",
    outcomes:["Sort by one or more columns.","Use ASC and DESC.","Limit the number of returned rows."],
    sections:[
      {heading:"Sort the results",body:"ORDER BY sorts the rows returned by your query. ASC means ascending (the default); DESC means descending. You can sort by more than one column.",code:"SELECT product_name, price\nFROM products\nORDER BY price DESC;"},
      {heading:"Return only a few rows",body:"LIMIT restricts the number of rows returned in databases such as PostgreSQL, MySQL, and SQLite. It is often paired with ORDER BY to find the highest or lowest values.",code:"SELECT product_name, price\nFROM products\nORDER BY price DESC\nLIMIT 5;"}
    ],
    challenge:{question:"Show the three most recently registered customers from a customers table with a created_at column.",code:"-- Return all columns for the three newest customers",answer:"SELECT *\nFROM customers\nORDER BY created_at DESC\nLIMIT 3;",explanation:"Descending order puts the newest timestamp first. LIMIT 3 keeps only the first three rows."}
  },
  {
    id:"aggregate-functions",title:"COUNT, SUM, AVG, MIN, MAX",category:"Summarising",level:"INTERMEDIATE",duration:"10 MIN",icon:"05",
    summary:"Summarise many rows into useful numbers with SQL's most common aggregate functions.",
    outcomes:["Count rows with COUNT().","Calculate totals and averages.","Find minimum and maximum values."],
    sections:[
      {heading:"Turn rows into a summary",body:"Aggregate functions calculate one result from a set of rows. COUNT counts values or rows, SUM adds numeric values, AVG calculates an average, and MIN and MAX return the smallest and largest values.",code:"SELECT\n  COUNT(*) AS order_count,\n  SUM(total_amount) AS total_sales,\n  AVG(total_amount) AS average_order\nFROM orders;"},
      {heading:"Give results a clear name",body:"Use AS to give a calculated column an alias. Aliases make reports easier to read and are especially helpful when an expression has a long name.",code:"SELECT\n  MIN(price) AS lowest_price,\n  MAX(price) AS highest_price\nFROM products;"}
    ],
    challenge:{question:"Count how many employees are in the employees table and name the result total_employees.",code:"-- Use COUNT(*) and an alias",answer:"SELECT COUNT(*) AS total_employees\nFROM employees;",explanation:"COUNT(*) counts every row in the table. AS total_employees gives the result a readable column name."}
  },
  {
    id:"group-by",title:"GROUP BY and HAVING",category:"Summarising",level:"INTERMEDIATE",duration:"12 MIN",icon:"06",
    summary:"Group related rows together, calculate summaries per group, and filter those groups.",
    outcomes:["Group rows by a column.","Combine GROUP BY with aggregate functions.","Filter grouped results with HAVING."],
    sections:[
      {heading:"Create one summary per group",body:"GROUP BY collects rows that share the same value in one or more columns. Aggregate functions then calculate a result for each group.",code:"SELECT department, COUNT(*) AS staff_count\nFROM employees\nGROUP BY department;"},
      {heading:"WHERE or HAVING?",body:"WHERE filters individual rows before grouping. HAVING filters groups after aggregate calculations. Use HAVING when the condition depends on a value such as COUNT(*) or SUM().",code:"SELECT department, COUNT(*) AS staff_count\nFROM employees\nGROUP BY department\nHAVING COUNT(*) >= 5;"}
    ],
    challenge:{question:"Show each city and the number of customers in it. Only show cities with more than 10 customers.",code:"-- Table: customers | Column: city",answer:"SELECT city, COUNT(*) AS customer_count\nFROM customers\nGROUP BY city\nHAVING COUNT(*) > 10;",explanation:"GROUP BY creates one group per city, COUNT(*) counts customers in each group, and HAVING filters the grouped results."}
  },
  {
    id:"joins",title:"JOIN — connect tables",category:"Relationships",level:"INTERMEDIATE",duration:"12 MIN",icon:"07",
    summary:"Combine related information from two tables using matching key columns.",
    outcomes:["Understand why tables are joined.","Write an INNER JOIN.","Recognise the purpose of LEFT JOIN."],
    sections:[
      {heading:"Why join tables?",body:"Related information is often stored in separate tables. A customers table may store customer details while an orders table stores purchases. A JOIN combines rows using a relationship, commonly a primary key matched to a foreign key.",code:"SELECT customers.name, orders.order_date\nFROM customers\nINNER JOIN orders\n  ON customers.customer_id = orders.customer_id;"},
      {heading:"INNER JOIN and LEFT JOIN",body:"INNER JOIN returns rows with a match in both tables. LEFT JOIN returns every row from the left table and matching rows from the right table; if there is no match, right-side columns contain NULL.",code:"SELECT customers.name, orders.order_id\nFROM customers\nLEFT JOIN orders\n  ON customers.customer_id = orders.customer_id;"}
    ],
    challenge:{question:"List each order_id together with the matching customer's name. The orders table has customer_id; customers has customer_id and name.",code:"-- Join orders to customers",answer:"SELECT orders.order_id, customers.name\nFROM orders\nINNER JOIN customers\n  ON orders.customer_id = customers.customer_id;",explanation:"The ON condition matches each order to the customer with the same customer_id."}
  },
  {
    id:"insert-update-delete",title:"INSERT, UPDATE, and DELETE",category:"Changing data",level:"INTERMEDIATE",duration:"11 MIN",icon:"08",
    summary:"Add new rows, edit existing records, and remove rows carefully with data-changing statements.",
    outcomes:["Insert a new row with INSERT INTO.","Update selected rows with UPDATE and WHERE.","Delete selected rows safely."],
    sections:[
      {heading:"Add a new record",body:"INSERT INTO adds a row to a table. Name the columns you are providing, then give values in the same order.",code:"INSERT INTO students (name, course)\nVALUES ('Asha', 'SQL Basics');"},
      {heading:"Change existing records",body:"UPDATE changes values in existing rows. Always check the WHERE condition before running an UPDATE. Without WHERE, every row in the table may be changed.",code:"UPDATE students\nSET course = 'SQL Advanced'\nWHERE student_id = 12;"},
      {heading:"Delete with care",body:"DELETE removes rows. Use a WHERE condition to target the intended records. In important databases, use a transaction and verify the affected rows before committing.",code:"DELETE FROM students\nWHERE student_id = 12;"}
    ],
    challenge:{question:"Change the city to Jaipur for the customer whose customer_id is 25.",code:"-- Update one customer only",answer:"UPDATE customers\nSET city = 'Jaipur'\nWHERE customer_id = 25;",explanation:"The WHERE clause limits the change to the customer whose ID is 25. Without it, every customer's city would be changed."}
  }
];
