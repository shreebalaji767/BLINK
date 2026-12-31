/* Manually curated lesson library. Lessons are added by the site owner. */
window.SQL_LESSONS = [
  {
    id: "select-queries-101",
    title: "SELECT Queries 101: Ask the Database Nicely",
    summary: "Learn to retrieve specific columns or entire rows with SELECT, using a movie database and a suspicious amount of cinematic paperwork.",
    category: "SQL Fundamentals",
    level: "BEGINNER",
    duration: "15 min",
    icon: "SELECT",
    tags: ["SELECT", "FROM", "asterisk", "columns", "rows", "queries"],
    outcomes: [
      "Explain what a SQL query does.",
      "Identify tables, rows, and columns.",
      "Select specific columns with SELECT.",
      "Use SELECT * to retrieve every column.",
      "Complete five beginner SELECT tasks."
    ],
    sections: [
      {
        heading: "A query is a very specific request",
        body: "A SELECT statement asks a database to return information. You name the columns you want, name the table where the data lives, and optionally add rules for which rows should come back. SQL is extremely literal. If you ask for the entire table, it will not stop to ask whether you are emotionally prepared for 40,000 records."
      },
      {
        heading: "Tables, rows, and columns",
        body: "Imagine a table named movies. Each row represents one movie. Each column represents one property shared by those movies: title, director, release year, or runtime. Think of a spreadsheet, except the database expects you to be precise and does not appreciate being dragged around with a mouse.",
        code: "SELECT title, director\nFROM movies;"
      },
      {
        heading: "Choose only the columns you need",
        body: "Write the column names after SELECT, separated by commas. FROM tells SQL which table to inspect. This query returns two columns for every movie: title and director. No extra paperwork. The database is not a mind reader, but at least it follows instructions.",
        code: "SELECT title, director\nFROM movies;"
      },
      {
        heading: "The asterisk: give me everything",
        body: "The asterisk (*) is shorthand for all columns in a table. It is useful when exploring an unfamiliar table. For production queries, choosing only the columns you need is often clearer and can avoid retrieving unnecessary data. Use the asterisk responsibly. It is not a challenge to collect the entire universe.",
        code: "SELECT *\nFROM movies;"
      },
      {
        heading: "The movie database",
        body: "This lesson uses a small table of classic animated movies. The records are included in Query School's SQL Lab, so you can run the examples immediately. The database stores facts; it does not grade your taste in films.",
        code: "SELECT *\nFROM movies;"
      },
      {
        heading: "Five tasks. One SELECT statement at a time.",
        body: "Task 1: Return the title of every film. Task 2: Return the director of every film. Task 3: Return each film's title and director. Task 4: Return each film's title and release year. Task 5: Return every column for every film. Try each query in the SQL Lab. The answers are below, so resist the urge to peek like a raccoon opening a lunchbox.",
        code: "-- Task 1\nSELECT title FROM movies;\n\n-- Task 2\nSELECT director FROM movies;\n\n-- Task 3\nSELECT title, director FROM movies;\n\n-- Task 4\nSELECT title, year FROM movies;\n\n-- Task 5\nSELECT * FROM movies;"
      }
    ],
    challenge: {
      question: "Task 3: Return the title and director of every movie. Select exactly those two columns from the movies table.",
      code: "SELECT *\nFROM movies;",
      answer: "SELECT title, director\nFROM movies;",
      explanation: "The column list after SELECT controls which properties are returned. FROM movies identifies the table. You do not need WHERE because this task asks for every movie."
    }
  }
];