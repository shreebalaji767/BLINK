# Query School — Learn SQL, one query at a time

**A responsive, static SQL teaching website with a landing page, searchable lesson library, practical examples, and locally saved learning progress.**

**Live site:** https://shreebalaji767.github.io/BLINK/

## What is included

- A welcoming landing page and custom Query School identity.
- The same SVG logo is used in the header, footer, and browser favicon.
- A searchable lesson library with category filters.
- Lesson pages with plain-language explanations, SQL examples, copy buttons, and practice questions with revealable answers.
- Local lesson completion tracking using browser storage.
- Responsive layouts for phones, tablets, laptops, and wide screens.
- No server, database, account, API key, package installation, or build tool is required.

## Add or edit lessons manually

All lesson content lives in **`lessons.js`**. Open that file and add another object inside the `window.SQL_LESSONS` array. Give every lesson a unique `id`.

Each lesson uses this structure:

```js
{
  id: "my-new-topic",
  title: "My new SQL topic",
  category: "SQL basics",
  level: "BEGINNER",
  duration: "8 MIN",
  icon: "09",
  summary: "A short description shown on the lesson card.",
  outcomes: ["What the learner will understand."],
  sections: [
    {
      heading: "Explain the concept",
      body: "Write the explanation in plain language.",
      code: "SELECT name\\nFROM students;"
    }
  ],
  challenge: {
    question: "Write a query that answers this question.",
    code: "-- Optional starter SQL",
    answer: "SELECT name\\nFROM students;",
    explanation: "Explain why the answer works."
  }
}
```

Use `\\n` inside code strings to create line breaks. Add another section by adding another object to the `sections` array. The site automatically creates its category filter and lesson card from the content. No change to `site.js` is needed for ordinary new lessons.

## Run locally

Download or clone the repository and open `index.html` in a modern browser. For a local web server, run:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Deploy

The GitHub Actions workflow validates the static site and creates a curated `dist/` artifact. Pushes to `main` deploy automatically to GitHub Pages. The artifact includes only the Query School HTML, CSS, lesson data, site script, favicon, and search-engine files. The old NPC social app and unrelated Next.js/Supabase/Python source are not published.

## Privacy and scope

This is a static teaching resource, not an online SQL execution environment. The examples are instructional text; no query is sent to a database. Lesson completion is saved only in the current browser using `localStorage`. Clearing browser data removes that local progress. There are no user accounts or cross-device progress sync.

## Main files

- `index.html` — landing page and site structure
- `styles.css` — responsive design system and layouts
- `lessons.js` — editable lesson library; add topics here
- `site.js` — search, filters, lesson reader, copy controls, and local progress
- `public/favicon.svg` — shared logo and favicon
- `scripts/prepare-pages.mjs` — production artifact builder
- `tests/verify-sql-site.mjs` — content and UI checks
- `.github/workflows/pages.yml` — GitHub Pages deployment
- `.github/workflows/ci.yml` — CI validation
