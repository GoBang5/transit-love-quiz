(function startLittleHouse() {
  "use strict";

  const { questions, roles, testId } = TransitContent;
  const { version, previousVersion } = TransitScore;
  const storeKey = "transit-love.single." + version;
  const seasonNames = ["第一季", "第二季", "第三季", "第四季"];
  const letters = ["A", "B", "C", "D"];
  const allowed = new Set([...letters, "NA"]);
  const total = questions.length;
  const home = document.querySelector("#home-screen");
  const quiz = document.querySelector("#quiz-screen");
  const resultScreen = document.querySelector("#result-screen");
  const sheet = document.querySelector("#sheet");
  const sheetTitle = document.querySelector("#sheet-title");
  const sheetBody = document.querySelector("#sheet-body");
  const live = document.querySelector("#announcer");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let waiting = null;
  let currentResult = null;
  let posterUrl = null;
  let posterFile = null;
  let state = restore();
  if (state.started) persist();

  function fresh() {
    return { version, started: false, submitted: false, cursor: 0, answers: Array(total).fill(null), mode: "normal", queue: [] };
  }
  function restore() {
    try {
      const current = sessionStorage.getItem(storeKey);
      const fromVersion = current === null ? previousVersion : version;
      const entry = JSON.parse(current ?? sessionStorage.getItem("transit-love.single." + previousVersion));
      if (!entry || entry.version !== fromVersion || !Array.isArray(entry.answers) || entry.answers.length !== total) return fresh();
      if (!entry.answers.every(choice => choice === null || allowed.has(choice))) return fresh();
      if (!Number.isInteger(entry.cursor) || entry.cursor < 0 || entry.cursor >= total) return fresh();
      const submitted = entry.submitted === true && !entry.answers.includes(null);
      const queue = Array.isArray(entry.queue) ? entry.queue.filter(index => Number.isInteger(index) && index >= 0 && index < total && questions[index].dimension !== "S") : [];
      const mode = submitted && ["edit", "fill"].includes(entry.mode) ? entry.mode : "normal";
      return { version, answers: entry.answers, cursor: entry.cursor, started: entry.started === true, submitted, mode, queue };
    } catch { return fresh(); }
  }
  function persist() {
    try { sessionStorage.setItem(storeKey, JSON.stringify(state)); } catch { /* This run still works in memory. */ }
  }
  const escape = value => String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  const pad = value => String(value).padStart(2, "0");
  const nameOf = id => roles.find(role => role.id === id);
  function cancelAdvance() {
    if (waiting !== null) window.clearTimeout(waiting);
    waiting = null;
  }
  function cleanupPoster() {
    if (posterUrl) URL.revokeObjectURL(posterUrl);
    posterUrl = null;
    posterFile = null;
  }
  function dismiss() {
    if (sheet.open) sheet.close();
  }
  function openSheet(title, contents) {
    cancelAdvance();
    if (posterUrl) cleanupPoster();
    sheetTitle.textContent = title;
    sheetBody.innerHTML = contents;
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
  }
  function go(page, replace = false) {
    if (location.hash !== "#" + page) {
      history[replace ? "replaceState" : "pushState"](null, "", "#" + page);
    }
    render();
  }
  function render() {
    cancelAdvance();
    dismiss();
    let page = location.hash.slice(1);
    if (!["home", "quiz", "result"].includes(page)) page = "home";
    if (page === "result" && !state.submitted) page = state.started ? "quiz" : "home";
    if (page === "quiz" && !state.started) page = "home";
    if (location.hash && location.hash !== "#" + page) history.replaceState(null, "", "#" + page);
    home.hidden = page !== "home";
    quiz.hidden = page !== "quiz";
    resultScreen.hidden = page !== "result";
    document.body.dataset.page = page;
    if (page === "home") renderHome();
    if (page === "quiz") renderQuestion();
    if (page === "result") renderResult();
    window.scrollTo(0, 0);
  }

  function renderHome() {
    document.title = "小屋来信 · 换乘恋爱人物测试";
    document.querySelector("#start-label").textContent = state.submitted ? "查看我的结果" : (state.started ? "继续第 " + (state.cursor + 1) + " 题" : "开始测试");
    document.querySelector("#home-again").hidden = !state.started;
    live.textContent = "";
  }
  function begin() {
    state.started = true;
    persist();
    go(state.submitted ? "result" : "quiz");
  }

  function renderQuestion() {
    const { cursor, mode } = state;
    const question = questions[cursor];
    const selected = state.answers[cursor];
    const back = mode !== "normal" ? ["back-result", "回到结果"] : cursor > 0 ? ["prev", "上一题"] : ["home", "返回首页"];
    const position = { fill: "补答人物匹配题 · ", edit: "修改答案 · " }[mode] || "";
    const skipNote = question.dimension === "S" ? "这道题可以跳过，仍可获得人物结果。" : "这道题用于人物匹配，跳过后可在结果页补答。";
    const reviewNav = mode === "edit" ? `<nav class="review-nav" aria-label="逐题查看答案">
      <button type="button" class="text-button" data-action="prev" ${cursor === 0 ? "disabled" : ""}>上一题</button>
      <button type="button" class="text-button" data-action="next" ${cursor === total - 1 ? "disabled" : ""}>下一题</button></nav>` : "";
    document.title = `第 ${cursor + 1} 题 · 小屋来信`;
    quiz.innerHTML = `<div class="quiz-top"><div class="quiz-tools">
      <p class="q-number" aria-label="第 ${cursor + 1} 题，共 ${total} 题">${pad(cursor + 1)}<small>/ ${total}</small></p>
      <button type="button" class="text-button" data-action="${back[0]}">${back[1]}</button></div>
      <div class="quiz-bar" role="progressbar" aria-label="答题位置" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${cursor + 1}"><span style="width:${(cursor + 1) / total * 100}%"></span></div></div>
      <div class="question-sheet"><p class="question-meta">${position}${escape(question.scene)}</p>
      <h1 id="question-title" tabindex="-1">${escape(question.prompt)}</h1>
      <div class="options" role="group" aria-labelledby="question-title">${letters.map(letter =>
        `<button type="button" class="option" data-choice="${letter}" aria-pressed="${selected === letter}">
        <span class="option-key">${letter}</span><span>${escape(question.options[letter])}</span></button>`).join("")}</div>
      <button type="button" class="skip" data-choice="NA" aria-pressed="${selected === "NA"}" aria-describedby="skip-help">不适用／暂时想象不出来</button>
      <p class="skip-help" id="skip-help">${skipNote}</p>${reviewNav}</div>`;
    document.querySelector("#question-title").focus({ preventScroll: true });
    live.textContent = `第 ${cursor + 1} 题，共 ${total} 题`;
    window.scrollTo(0, 0);
  }
  function choose(choice) {
    if (quiz.hidden || waiting !== null || !allowed.has(choice)) return;
    const cursor = state.cursor;
    state.answers[cursor] = choice;
    persist();
    quiz.querySelectorAll("[data-choice]").forEach(control => control.setAttribute("aria-pressed", String(control.dataset.choice === choice)));
    waiting = window.setTimeout(() => {
      waiting = null;
      if (state.mode === "fill") {
        const next = state.queue.find(index => index > cursor && state.answers[index] === "NA");
        if (next !== undefined) {
          state.cursor = next;
          persist();
          renderQuestion();
          return;
        }
      }
      if (state.mode !== "normal" || cursor === total - 1) {
        const missing = state.answers.indexOf(null);
        if (missing !== -1) {
          state.cursor = missing;
          state.mode = "normal";
          persist();
          renderQuestion();
          return;
        }
        state.submitted = true;
        state.mode = "normal";
        state.queue = [];
        persist();
        go("result", true);
        return;
      }
      state.cursor++;
      persist();
      renderQuestion();
    }, reducedMotion.matches ? 0 : 190);
  }

  function calculate() {
    return TransitScore.evaluate({
      test_id: testId, version,
      answers: questions.map((question, index) => ({ question_id: question.id, choice: state.answers[index] }))
    });
  }
  function missingCore() {
    return questions.flatMap((question, index) => question.dimension !== "S" && state.answers[index] === "NA" ? [index] : []);
  }
  function sceneEvidence(match, dimensions) {
    const role = nameOf(match.role_id);
    const anchor = role.anchors[match.best_anchor_dim];
    return `<p>${escape(dimensions[match.best_anchor_dim].feedback)}</p>
      <p class="scene-copy">${escape(anchor.behavior)}</p>`;
  }
  function personResult(match, result) {
    const role = nameOf(match.role_id);
    const limited = result.status === "nearest_scene";
    const tags = limited ? ["相近之处有限"] : role.tags;
    const tie = match.is_tied ? '<span class="tie">同样相近</span>' : "";
    return `<header class="result-head"><p class="result-kicker">${limited ? "本次最接近的人物" : "与你相近的节目人物"}</p>
      <div class="mark result-mark" data-season="${role.season}" aria-hidden="true">${escape(role.name[0])}</div>
      <h1 id="result-title" tabindex="-1">${escape(role.name)}</h1>
      <p class="result-context">${seasonNames[role.season - 1]} · ${escape(role.title)} ${tie}</p>
      <ul class="tags">${tags.map(tag => `<li>${escape(tag)}</li>`).join("")}</ul></header>
      <article class="paper main-scene" id="matches">
      <h2>${limited ? "可以对照的片段" : "与你相近的行为"}</h2>
      ${sceneEvidence(match, result.dimensions)}</article>
      ${limited ? "" : `<p class="character-reading">${escape(role.description)}</p>`}`;
  }
  function partialResult() {
    const skipped = missingCore();
    const hasChoices = state.answers.some(choice => choice !== "NA");
    return `<header class="result-head"><p class="result-kicker">你的小屋来信</p>
      <div class="mark result-mark" aria-hidden="true">信</div>
      <h1 id="result-title" tabindex="-1">还差 ${skipped.length} 道人物匹配题</h1>
      <p class="result-context">${hasChoices ? "这次作答已保存。" : "这次的 18 道题都选择了“不适用”。"}</p></header>
      <div class="paper" id="matches"><p>补答刚才跳过的人物匹配题，就能看到与你相近的人物。</p>
      <button type="button" class="primary" data-action="fill">补答 ${skipped.length} 道人物匹配题</button></div>`;
  }
  function otherScene(match, dimensions) {
    const role = nameOf(match.role_id);
    return `<article class="other-scene"><div class="other-head">
      <span class="mini-mark" data-season="${role.season}" aria-hidden="true">${escape(role.name[0])}</span>
      <div><h3>${escape(role.name)} ${match.is_tied ? '<span class="tie">同样相近</span>' : ""}</h3>
      <p>${seasonNames[role.season - 1]} · ${escape(role.title)}</p></div></div>
      ${sceneEvidence(match, dimensions)}</article>`;
  }
  function renderResult() {
    currentResult = calculate();
    const { matches, dimensions } = currentResult;
    const main = matches[0];
    const others = matches.slice(1);
    document.title = "我的小屋来信 · 测试结果";
    resultScreen.innerHTML = `${main ? personResult(main, currentResult) : partialResult()}
      <div class="result-actions"><button type="button" class="primary" data-action="poster">保存结果卡</button>
      <button type="button" class="secondary" data-action="review">修改答案</button></div>
      ${others.length ? `<section class="result-section"><div class="section-intro"><h2>其他相近片段</h2></div>
      ${others.map(match => otherScene(match, dimensions)).join("")}</section>` : ""}
      <div class="result-end"><button type="button" class="text-button" data-action="restart">重新测试</button>
      <p>节目情境娱乐测试 · v${escape(currentResult.version)}</p></div>`;
    document.querySelector("#result-title").focus({ preventScroll: true });
    live.textContent = main ? `你的节目人物结果是${nameOf(main.role_id).name}` : "可以补答人物匹配题了";
  }
  function edit(index, mode) {
    state.mode = mode;
    state.cursor = index;
    persist();
    dismiss();
    go("quiz");
  }
  function askRestart() {
    openSheet("重新开始测试？", `<p>重新开始会清除这个标签页里的作答进度。想保留本次结果，可以先保存结果卡。</p>
      <div class="actions confirm-actions"><button type="button" class="secondary" data-action="close">保留本次作答</button>
      <button type="button" class="primary" data-action="confirm-restart">重新开始</button></div>`);
  }
  async function openPoster() {
    openSheet("保存我的结果卡", '<p role="status">正在生成图片…</p>');
    const activeResult = currentResult;
    try {
      const blob = await TransitPoster.create(activeResult);
      if (!sheet.open || sheetTitle.textContent !== "保存我的结果卡" || activeResult !== currentResult) return;
      cleanupPoster();
      posterUrl = URL.createObjectURL(blob);
      const filename = "小屋来信-" + (activeResult.matches.length ? nameOf(activeResult.matches[0].role_id).name : "待补答") + ".png";
      posterFile = typeof File === "function" ? new File([blob], filename, { type: "image/png" }) : null;
      const share = posterFile && navigator.canShare && navigator.canShare({ files: [posterFile] });
      sheetBody.innerHTML = `<img class="poster-preview" alt="小屋来信，本次作答结果卡。" src="${posterUrl}">
        <div class="actions share-actions"><a class="primary" href="${posterUrl}" download="${escape(filename)}">下载图片</a>
        ${share ? '<button type="button" class="secondary" data-action="system-share">系统分享</button>' : ""}</div>
        <p class="share-note" role="status">手机上也可以长按图片保存。</p>`;
    } catch (error) {
      if (sheet.open && sheetTitle.textContent === "保存我的结果卡") sheetBody.innerHTML = `<p>${escape(error.message || "图片生成失败。")}</p><button type="button" class="text-button" data-action="poster">重新生成</button>`;
    }
  }
  async function shareFile() {
    if (!posterFile || !navigator.share) return;
    try { await navigator.share({ files: [posterFile], title: "我的小屋来信" }); }
    catch (error) {
      if (error.name !== "AbortError") sheetBody.querySelector(".share-note").textContent = "当前浏览器未能打开分享面板，可以下载或长按上方图片保存。";
    }
  }

  document.addEventListener("click", event => {
    const control = event.target.closest("button, a");
    if (!control) return;
    const data = control.dataset;
    if (data.choice) { choose(data.choice); return; }
    switch (data.action) {
      case "start": begin(); break;
      case "home": go("home"); break;
      case "prev":
      case "next":
        cancelAdvance();
        state.cursor = Math.max(0, Math.min(total - 1, state.cursor + (data.action === "next" ? 1 : -1)));
        persist();
        renderQuestion();
        break;
      case "back-result": state.mode = "normal"; state.queue = []; persist(); go("result", true); break;
      case "fill": state.queue = missingCore(); if (state.queue.length) edit(state.queue[0], "fill"); break;
      case "poster": openPoster(); break;
      case "system-share": shareFile(); break;
      case "close": dismiss(); break;
      case "review": edit(0, "edit"); break;
      case "restart": askRestart(); break;
      case "confirm-restart": state = fresh(); currentResult = null; dismiss(); begin(); break;
    }
  });
  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || sheet.open || quiz.hidden) return;
    const key = event.key.toUpperCase();
    if (letters.includes(key)) { event.preventDefault(); choose(key); }
  });
  sheet.addEventListener("click", event => { if (event.target === sheet) dismiss(); });
  sheet.addEventListener("close", () => { if (!sheet.open) cleanupPoster(); });
  window.addEventListener("hashchange", render);
  render();
})();
