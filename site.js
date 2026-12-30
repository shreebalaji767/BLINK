(() => {
  "use strict";
  const lessons = Array.isArray(window.SQL_LESSONS) ? window.SQL_LESSONS : [];
  const $ = (selector) => document.querySelector(selector);
  const grid = $("#lessonGrid");
  const filters = $("#categoryFilters");
  const search = $("#lessonSearch");
  const lessonView = $("#lessonView");
  const mainSections = [...document.querySelectorAll("main > section")];
  const completedKey = "querySchoolCompletedLessons";
  let activeCategory = "All";
  let toastTimer;

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }
  function getCompleted() {
    try {
      const value = JSON.parse(localStorage.getItem(completedKey) || "[]");
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }
  function saveCompleted(items) {
    try { localStorage.setItem(completedKey, JSON.stringify([...new Set(items)])); }
    catch { showToast("Progress could not be saved in this browser."); }
  }
  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  }
  function categories() {
    return ["All", ...new Set(lessons.map((lesson) => lesson.category).filter(Boolean))];
  }
  function renderFilters() {
    filters.innerHTML = categories().map((category) =>
      '<button type="button" class="filter-chip' + (category === activeCategory ? " active" : "") +
      '" data-category="' + escapeHTML(category) + '" aria-pressed="' + (category === activeCategory) + '">' +
      escapeHTML(category) + "</button>"
    ).join("");
  }
  function renderProgress() {
    const completed = getCompleted().filter((id) => lessons.some((lesson) => lesson.id === id));
    const total = lessons.length;
    const count = completed.length;
    $("#lessonCount").textContent = String(total);
    $("#progressCount").textContent = count + " / " + total;
    $("#progressText").textContent = count ? count + (count === 1 ? " lesson completed." : " lessons completed.") : "Your learning journey starts here.";
    $("#progressSubtext").textContent = count === total && total ? "Fantastic work — you have completed every lesson in this library." : "Your progress is saved on this device.";
  }
  function renderLessons() {
    const query = search.value.trim().toLowerCase();
    const completed = getCompleted();
    const visible = lessons.filter((lesson) => {
      const categoryMatch = activeCategory === "All" || lesson.category === activeCategory;
      const searchable = [lesson.title, lesson.summary, lesson.category, ...(lesson.tags || [])].join(" ").toLowerCase();
      return categoryMatch && searchable.includes(query);
    });
    grid.innerHTML = visible.map((lesson) => {
      const done = completed.includes(lesson.id);
      return '<article class="lesson-card"><div class="card-top"><span class="card-icon">' + escapeHTML(lesson.icon || "SQL") +
        '</span><span class="level-tag">' + escapeHTML(lesson.level || "LESSON") + '</span></div><h3>' +
        escapeHTML(lesson.title) + '</h3><p>' + escapeHTML(lesson.summary) +
        '</p><div class="card-footer"><span class="card-meta">' + escapeHTML(lesson.category) + " · " +
        escapeHTML(lesson.duration) + '</span><span class="' + (done ? "completed-tag" : "card-open") + '">' +
        (done ? "✓ COMPLETED" : "Open lesson →") + '</span></div><button class="card-hit-area" type="button" data-open-lesson="' +
        escapeHTML(lesson.id) + '" aria-label="Open lesson: ' + escapeHTML(lesson.title) + '"></button></article>';
    }).join("");
    $("#emptyState").hidden = visible.length > 0;
    grid.hidden = visible.length === 0;
    renderProgress();
  }
  function codeBlock(code) {
    return '<div class="code-sample"><button type="button" class="copy-code" data-copy-code>Copy SQL</button><pre><code>' +
      escapeHTML(code) + "</code></pre></div>";
  }
  function openLesson(id) {
    const lesson = lessons.find((item) => item.id === id);
    if (!lesson) return;
    mainSections.forEach((section) => { section.hidden = true; });
    lessonView.hidden = false;
    const sections = (lesson.sections || []).map((section) =>
      '<section class="lesson-block"><h2>' + escapeHTML(section.heading) + '</h2><p>' +
      escapeHTML(section.body) + '</p>' + (section.code ? codeBlock(section.code) : "") + "</section>"
    ).join("");
    const outcomes = (lesson.outcomes || []).map((item) => "<li>" + escapeHTML(item) + "</li>").join("");
    const challenge = lesson.challenge ? '<section class="challenge-box"><div class="eyebrow">QUICK PRACTICE</div><h3>Try it yourself</h3><p>' +
      escapeHTML(lesson.challenge.question) + '</p>' + (lesson.challenge.code ? codeBlock(lesson.challenge.code) : "") +
      '<button class="reveal-answer" type="button" data-reveal-answer>Reveal suggested answer</button><div class="challenge-answer" data-answer hidden>' +
      codeBlock(lesson.challenge.answer) + '<p>' + escapeHTML(lesson.challenge.explanation) + "</p></div></section>" : "";
    const done = getCompleted().includes(lesson.id);
    $("#lessonContent").innerHTML = '<article class="lesson-article"><div class="lesson-kicker">' +
      escapeHTML(lesson.category) + " / " + escapeHTML(lesson.level) + '</div><h1>' + escapeHTML(lesson.title) +
      '</h1><p class="lesson-summary">' + escapeHTML(lesson.summary) + '</p><div class="lesson-meta"><span>' +
      escapeHTML(lesson.level) + '</span><span>' + escapeHTML(lesson.duration) + '</span><span>SELF-PACED</span></div>' +
      '<section class="lesson-block"><h2>What you will learn</h2><ul>' + outcomes + "</ul></section>" + sections +
      challenge + '<button type="button" class="complete-button' + (done ? " done" : "") +
      '" data-complete-lesson="' + escapeHTML(lesson.id) + '">' + (done ? "✓ Lesson completed" : "✓ Mark lesson as complete") +
      "</button></article>";
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function closeLesson() {
    lessonView.hidden = true;
    mainSections.forEach((section) => { section.hidden = false; });
    $("#lessons").scrollIntoView({ behavior: "smooth" });
  }

  filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    renderFilters();
    renderLessons();
  });
  search.addEventListener("input", renderLessons);
  grid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-open-lesson]");
    if (button) openLesson(button.dataset.openLesson);
  });
  $("#clearFilters").addEventListener("click", () => {
    activeCategory = "All";
    search.value = "";
    renderFilters();
    renderLessons();
  });
  $("#backToLessons").addEventListener("click", closeLesson);
  $("#lessonContent").addEventListener("click", async (event) => {
    const copy = event.target.closest("[data-copy-code]");
    if (copy) {
      const code = copy.parentElement.querySelector("code").textContent;
      try {
        await navigator.clipboard.writeText(code);
        copy.textContent = "Copied!";
      } catch {
        copy.textContent = "Select to copy";
      }
      setTimeout(() => { copy.textContent = "Copy SQL"; }, 1600);
      return;
    }
    if (event.target.closest("[data-reveal-answer]")) {
      const answer = $("#lessonContent [data-answer]");
      answer.hidden = !answer.hidden;
      event.target.closest("[data-reveal-answer]").textContent = answer.hidden ? "Reveal suggested answer" : "Hide suggested answer";
      return;
    }
    const complete = event.target.closest("[data-complete-lesson]");
    if (complete) {
      const id = complete.dataset.completeLesson;
      const items = getCompleted();
      if (!items.includes(id)) items.push(id);
      saveCompleted(items);
      complete.classList.add("done");
      complete.textContent = "✓ Lesson completed";
      renderLessons();
      showToast("Progress saved. Nice work!");
    }
  });

  const menuToggle = $("#menuToggle");
  menuToggle.addEventListener("click", () => {
    const open = menuToggle.getAttribute("aria-expanded") !== "true";
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    $("#primaryNav").classList.toggle("open", open);
  });
  $("#primaryNav").addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      $("#primaryNav").classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation");
    }
  });
  $("#year").textContent = String(new Date().getFullYear());
  renderFilters();
  renderLessons();
})();