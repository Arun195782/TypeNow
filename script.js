const $ = id => document.getElementById(id);

// All typing activities use one editable surface: the target text and typed
// characters are rendered together, with the caret kept at the end.
function writeTypingSurface(id, value = "") {
  $(id).textContent = value;
}
function bindTypingSurface(id, getValue, setValue, onChange, options = {}) {
  const el = $(id);
  el.addEventListener("keydown", event => {
    if (event.key === "Tab" && options.onTab) {
      event.preventDefault();
      options.onTab();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    let value = getValue();
    if (event.key === "Backspace") value = value.slice(0, -1);
    else if (event.key === "Enter" && options.allowNewline) value += "\n";
    else if (event.key.length === 1) value += event.key;
    else return;
    setValue(value);
    onChange();
  });
  el.addEventListener("paste", event => {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text/plain");
    setValue(getValue() + (options.allowNewline ? pasted : pasted.replace(/[\r\n]+/g, " ")));
    onChange();
  });
}

const WORDS = (
  "the quick brown fox jumps over the lazy dog " +
  "practice makes progress every day " +
  "typing is a useful skill for learning and communication " +
  "focus on accuracy before increasing your speed " +
  "small improvements become great achievements"
).trim().split(/\s+/);

const PRACTICE = {
  words: "the time people know good new first work give find long great little own other old right big high different small large next early young important few public bad same able",
  sentences: [
    "Practice every day to improve your typing speed and accuracy.",
    "Learning a new skill requires patience, focus, and regular practice.",
    "The best way to become faster is to type correctly and consistently.",
    "Technology makes it easier to learn, communicate, and share knowledge."
  ],
  paragraphs: [
    "Every skill begins with a small step. Regular practice helps us become more confident and accurate. Instead of trying to achieve everything at once, we can improve a little every day.",
    "Typing is an important skill in the modern world. It helps students write assignments, communicate ideas, and work efficiently. Good typing habits can save time and reduce unnecessary effort."
  ]
};

const BOOKS = [
  {
    title: "The Morning Garden",
    author: "TypeNow Original",
    description: "An original passage about nature and patience.",
    passages: [
      "The morning sun slowly rose above the garden. A gentle breeze moved through the leaves, and the flowers opened toward the light. Every small plant seemed to welcome the beginning of a new day.",
      "A gardener knows that growth takes time. Seeds need water, sunlight, and care. With patience and regular attention, a tiny seed can become a strong and beautiful plant."
    ]
  },
  {
    title: "The Quiet Library",
    author: "TypeNow Original",
    description: "An original passage about reading and learning.",
    passages: [
      "The library was quiet, but every book held a thousand voices. A student opened a book and began to read. Soon, the room disappeared, and the world of ideas came alive.",
      "Knowledge grows when we ask questions. Reading allows us to discover new places, understand different people, and explore ideas beyond our own experience."
    ]
  },
  {
    title: "A Journey of Discovery",
    author: "TypeNow Original",
    description: "An original passage about curiosity.",
    passages: [
      "A journey begins with curiosity. We look at the world around us and wonder how things work. Each question leads to another, and every answer opens a new door.",
      "The most interesting discoveries often happen when we are willing to try something unfamiliar. Mistakes are not the end of learning; they are part of the process."
    ]
  }
];

let page = "home";
let duration = 60;
let wpmSamples = [];
let lastSampleCorrect = 0;
let lastSampleSecond = 0;
let targetWords = [];
let speedTyped = "";
let started = false;
let finished = false;
let startTime = 0;
let timer = null;
let speedComposing = false;
let practiceComposing = false;
let bookIndex = 0;
let passageIndex = 0;
let bookStart = 0;
let bookTyped = "";
let bookComposing = false;

const storage = {
  get(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : JSON.parse(value);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }
};

function getHistory() {
  return storage.get("typenow-history", []);
}

function saveHistory(item) {
  const history = getHistory();
  history.unshift(item);
  storage.set("typenow-history", history.slice(0, 100));
  updateDashboard();
}

function showPage(name) {
  page = name;
  document.querySelectorAll(".page").forEach(section => {
    section.classList.toggle("active", section.id === name);
  });
  if (name === "home" || name === "dashboard") updateDashboard();
  if (name === "speed") resetTest();
  if (name === "practice") resetPractice();
  if (name === "books") showBooks();
  if (name === "lessons") showLessons();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

// Theme
function setTheme(theme) {
  document.body.classList.toggle("light", theme === "light");
  $("themeBtn").textContent = theme === "light" ? "🌙" : "☀️";
  storage.set("typenow-theme", theme);
}
setTheme(storage.get("typenow-theme", "light"));
$("themeBtn").addEventListener("click", () => {
  setTheme(document.body.classList.contains("light") ? "dark" : "light");
});

// Speed test
function appendWords(count = 250) {
  for (let i = 0; i < count; i++) {
    targetWords.push(WORDS[Math.floor(Math.random() * WORDS.length)]);
  }
}

function generateWords() {
  // Start with a large prompt and extend it automatically as the user types.
  // The 60-second timer, not the end of the prompt, controls test completion.
  targetWords = [];
  appendWords(250);
}

function ensureWordsAvailable() {
  const targetLength = targetWords.join(" ").length;
  const remainingCharacters = targetLength - speedTyped.length;
  // Add another batch well before the user reaches the end of the current text.
  if (remainingCharacters < 900) appendWords(250);
}

function resetTest() {
  clearInterval(timer);
  started = false;
  finished = false;
  speedComposing = false;
  startTime = 0;
  $("time").textContent = "60";
  wpmSamples = [];
  lastSampleCorrect = 0;
  lastSampleSecond = 0;
  timer = null;
  $("wpm").textContent = "0";
  $("accuracy").textContent = "100%";
  $("timerProgressFill").style.width = "0%";
  $("timerProgress").setAttribute("aria-valuenow", "0");
  $("typingStatus").textContent = "One-minute test. Your first keystroke starts the timer.";
  speedTyped = "";
  $("speedInput").value = "";
  $("speedInput").disabled = false;
  $("words").scrollTop = 0;
  $("speedInput").disabled = false;
  $("speedInput").value = "";
  $("result").classList.add("hidden");
  generateWords();
  renderWords();
}

function renderWords() {
  if (!targetWords.length) generateWords();
  const input = speedTyped;
  const caretPosition = Math.max(0, Math.min($("speedInput").selectionStart ?? input.length, input.length));
  const target = targetWords.join(" ");
  let offset = 0;
  const escapeChar = char => char === " " ? "&nbsp;" : char === "&" ? "&amp;" : char === "<" ? "&lt;" : char === ">" ? "&gt;" : char;
  const html = target.split(" ").map((word, wordIndex) => {
    const wordStart = offset;
    const wordEnd = wordStart + word.length;
    const typedInWord = Math.max(0, Math.min(word.length, input.length - wordStart));
    const wordTyped = input.slice(wordStart, Math.min(input.length, wordEnd));
    const hasError = [...wordTyped].some((char, i) => char !== word[i]);
    const completed = input.length >= wordEnd;
    // The active word follows the actual caret, not the total typed length.
    // This keeps the next word visibly selected even at word boundaries or
    // when the user moves the caret with the mobile keyboard.
    const isCurrent = caretPosition >= wordStart && caretPosition <= wordEnd;
    let wordClass = completed ? (hasError ? "word-incorrect" : "word-correct") : "word-pending";
    if (isCurrent) wordClass += " word-current";
    let chars = [...word].map((char, i) => {
      const absolute = wordStart + i;
      let cls = "word-char";
      if (absolute < input.length) cls += input[absolute] === char ? " correct" : " wrong";
      const caret = absolute === caretPosition
        ? '<span class="typing-cursor" aria-hidden="true"></span>'
        : "";
      return `${caret}<span class="${cls}">${escapeChar(char)}</span>`;
    }).join("");
    if (caretPosition === wordEnd) chars += `<span class="typing-cursor" aria-hidden="true"></span>`;
    offset = wordEnd + 1;
    return `<span class="typing-word ${wordClass}">${chars}</span>${wordIndex < targetWords.length - 1 ? '<span class="word-space"> </span>' : ''}`;
  }).join("");
  if (caretPosition === input.length && !html.includes("typing-cursor")) html += '<span class="typing-cursor" aria-hidden="true"></span>';
  $("words").innerHTML = html;
  let activeWord = targetWords[targetWords.length - 1] || "";
  let activeOffset = 0;
  for (const word of targetWords) {
    const end = activeOffset + word.length;
    if (caretPosition <= end) { activeWord = word; break; }
    activeOffset = end + 1;
  }
  const indicator = $("currentWordIndicator");
  if (indicator) indicator.textContent = "NOW TYPING: " + activeWord;
  // Keep a fixed two-line viewport. Move the viewport by one line only when
  // the caret reaches the next line; avoid scrollIntoView() page jumps.
  const surface = $("words");
  const cursor = surface.querySelector(".cursor-char, .typing-cursor");
  if (cursor) {
    const surfaceRect = surface.getBoundingClientRect();
    const cursorRect = cursor.getBoundingClientRect();
    const style = getComputedStyle(surface);
    const lineHeight = parseFloat(style.lineHeight) || 40;
    const topLimit = surfaceRect.top + parseFloat(style.paddingTop || 0);
    const bottomLimit = surfaceRect.bottom - parseFloat(style.paddingBottom || 0);
    if (cursorRect.bottom > bottomLimit - 2) {
      surface.scrollTop += lineHeight;
    } else if (cursorRect.top < topLimit + 2) {
      surface.scrollTop = Math.max(0, surface.scrollTop - lineHeight);
    }
  }
}

function getTestStats() {
  const input = speedTyped;
  const target = targetWords.join(" ");
  let correct = 0;
  let errors = 0;
  for (let i = 0; i < input.length; i++) {
    if (i < target.length && input[i] === target[i]) correct++;
    else errors++;
  }
  // Score the completed session against the fixed 60-second window.
  // During the test, use actual elapsed time; after finish, freeze at 60s.
  const elapsedSeconds = startTime > 0
    ? Math.min(duration, finished ? duration : Math.max(0, (Date.now() - startTime) / 1000))
    : 0;
  return {
    wpm: elapsedSeconds > 0 ? Math.round(correct / 5 * 60 / elapsedSeconds) : 0,
    accuracy: input.length ? Math.round(correct / input.length * 100) : 100,
    errors,
    correct
  };
}

function updateTest() {
  const stats = getTestStats();
  $("wpm").textContent = stats.wpm;
  $("accuracy").textContent = stats.accuracy + "%";
  $("wpm").setAttribute("aria-label", `${stats.wpm} words per minute`);
  $("accuracy").setAttribute("aria-label", `${stats.accuracy} percent accuracy`);
}

function startTest() {
  if (started || finished) return;
  started = true;
  startTime = Date.now();
  $("typingStatus").textContent = "Test in progress — keep a steady rhythm and focus on accuracy.";
  // A single guarded interval drives the visible countdown and results clock.
  // Date.now() keeps the countdown correct after background-tab throttling.
  timer = setInterval(() => {
    const elapsed = Math.min(duration, Math.max(0, (Date.now() - startTime) / 1000));
    const remaining = Math.max(0, Math.ceil(duration - elapsed));
    const progress = Math.min(100, Math.round(elapsed / duration * 100));
    $("time").textContent = remaining;
    $("timerProgressFill").style.width = progress + "%";
    $("timerProgress").setAttribute("aria-valuenow", String(progress));
    updateTest();

    // Record local, interval-based WPM rather than repeatedly plotting the
    // cumulative session average. If a tab was throttled, span the missed seconds.
    const sampleSecond = Math.min(duration, Math.floor(elapsed));
    if (sampleSecond > lastSampleSecond) {
      const stats = getTestStats();
      const secondsPassed = sampleSecond - lastSampleSecond;
      const newCorrect = Math.max(0, stats.correct - lastSampleCorrect);
      wpmSamples.push({ second: sampleSecond, wpm: Math.round(newCorrect * 12 / secondsPassed) });
      lastSampleCorrect = stats.correct;
      lastSampleSecond = sampleSecond;
    }
    if (remaining === 0) finishTest();
  }, 250);
}

function renderSpeedChart() {
  const samples = [{ second: 0, wpm: 0 }, ...wpmSamples];
  const finalWpm = getTestStats().wpm;
  samples.push({ second: 60, wpm: finalWpm });
  const maxWpm = Math.max(20, ...samples.map(point => point.wpm));
  const points = samples.map(point => {
    const x = Math.max(0, Math.min(600, point.second / 60 * 600));
    const y = 125 - (Math.max(0, point.wpm) / maxWpm) * 105;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  $("speedChartLine").setAttribute("points", points);
  $("speedChart").setAttribute("aria-label", `Typing speed graph ending at ${finalWpm} words per minute`);
}

function finishTest() {
  if (finished) return;
  finished = true;
  clearInterval(timer);
  timer = null;
  $("speedInput").disabled = true;
  // Capture final statistics while the running state is still intact.
  const stats = getTestStats();
  started = false;
  $("finalWpm").textContent = stats.wpm;
  $("finalAccuracy").textContent = stats.accuracy + "%";
  $("finalErrors").textContent = stats.errors;
  $("finalCorrect").textContent = stats.correct;
  $("time").textContent = "0";
  renderSpeedChart();
  $("timerProgressFill").style.width = "100%";
  $("timerProgress").setAttribute("aria-valuenow", "100");
  $("typingStatus").textContent = "Session complete. Review your results below.";
  $("resultMessage").textContent = stats.accuracy >= 98
    ? "Excellent accuracy. Keep building on this steady rhythm."
    : stats.accuracy >= 90
      ? "Good work. A little more attention to accuracy can make you even stronger."
      : "Slow down slightly and focus on each character. Accuracy builds lasting speed.";
  $("result").classList.remove("hidden");
  saveHistory({ date: new Date().toLocaleString(), duration: 60, wpm: stats.wpm, accuracy: stats.accuracy });
}

function onSpeedTypingChange(startOnValidInput = false) {
  if (finished) return;
  // Pasting, deleting, and moving the caret must not start the timed test.
  // Start only after a committed text insertion from a keyboard or IME.
  if (!started && startOnValidInput && speedTyped.length > 0) startTest();
  ensureWordsAvailable();
  updateTest();
  renderWords();
  // The session ends only when the 60-second timer expires, never when the
  // currently rendered prompt reaches its end.
}
const speedInput = $("speedInput");
speedInput.addEventListener("compositionstart", () => { speedComposing = true; });
speedInput.addEventListener("compositionend", () => {
  speedComposing = false;
  if (finished) return;
  const committedText = speedInput.value !== speedTyped;
  speedTyped = speedInput.value;
  onSpeedTypingChange(committedText);
  requestAnimationFrame(renderWords);
});
speedInput.addEventListener("input", event => {
  if (finished || speedComposing) return;
  speedTyped = speedInput.value;
  const isCommittedTyping = [
    "insertText",
    "insertReplacementText",
    "insertFromComposition"
  ].includes(event.inputType);
  onSpeedTypingChange(isCommittedTyping);
  // Re-read the native caret on the next paint after committed input.
  requestAnimationFrame(renderWords);
});
speedInput.addEventListener("select", renderWords);
speedInput.addEventListener("keydown", event => {
  if (event.key === "Tab") {
    event.preventDefault();
    resetTest();
    speedInput.focus();
  }
});
speedInput.addEventListener("paste", () => {
  // The native input event handles pasted text and keeps the caret position.
});
speedInput.addEventListener("click", renderWords);
speedInput.addEventListener("keyup", event => {
  if (["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) renderWords();
});

$("restartBtn").addEventListener("click", resetTest);
$("tryAgain").addEventListener("click", resetTest);
$("practiceAccuracyBtn").addEventListener("click", () => showPage("practice"));

// Practice
let practiceTarget = "";
let practiceTyped = "";
let practiceStart = 0;

function resetPractice() {
  const options = PRACTICE[$("practiceType").value];
  practiceTarget = Array.isArray(options)
    ? options[Math.floor(Math.random() * options.length)]
    : options;
  practiceStart = 0;
  practiceComposing = false;
  practiceTyped = "";
  // Clear the native textarea as well as the rendered state. Otherwise the
  // next input event can reintroduce characters from the previous exercise.
  $("practiceInput").value = "";
  $("practiceWpm").textContent = "0";
  $("practiceAccuracy").textContent = "100%";
  $("practiceCharacters").textContent = "0";
  $("practiceProgressLabel").textContent = "Ready when you are";
  $("practiceProgressText").textContent = "0%";
  $("practiceProgressFill").style.width = "0%";
  $("practiceProgressBar").setAttribute("aria-valuenow", "0");
  $("practiceEncouragement").textContent = "Start gently. There is no timer here.";
  renderPractice();
}


function renderPractice() {
  const input = practiceTyped;
  const caretPosition = Math.max(0, Math.min($("practiceInput").selectionStart ?? input.length, input.length));
  const tokens = practiceTarget.match(/\s+|\S+/g) || [];
  let offset = 0;
  const escapeChar = char => char === "&" ? "&amp;" : char === "<" ? "&lt;" : char === ">" ? "&gt;" : char === '"' ? "&quot;" : char === "'" ? "&#39;" : char;
  let html = "";

  tokens.forEach(token => {
    const tokenStart = offset;
    if (/^\s+$/.test(token)) {
      for (let i = 0; i < token.length; i++) {
        if (caretPosition === offset) html += '<span class="typing-cursor" aria-hidden="true"></span>';
        html += " ";
        offset++;
      }
      return;
    }

    html += '<span class="practice-word">';
    [...token].forEach((char, i) => {
      if (caretPosition === offset) html += '<span class="typing-cursor" aria-hidden="true"></span>';
      const cls = offset < input.length
        ? (input[offset] === char ? "practice-char correct" : "practice-char wrong")
        : "practice-char pending";
      html += `<span class="${cls}">${escapeChar(char)}</span>`;
      offset++;
    });
    if (caretPosition === offset) html += '<span class="typing-cursor" aria-hidden="true"></span>';
    html += "</span>";
  });

  if (caretPosition === offset && !html.endsWith('aria-hidden="true"></span>')) {
    html += '<span class="typing-cursor" aria-hidden="true"></span>';
  }
  $("practiceText").innerHTML = html;

  const surface = $("practiceText");
  const cursor = surface.querySelector(".typing-cursor");
  if (cursor) {
    const surfaceRect = surface.getBoundingClientRect();
    const cursorRect = cursor.getBoundingClientRect();
    if (cursorRect.bottom > surfaceRect.bottom - 8) {
      surface.scrollTop += cursorRect.bottom - surfaceRect.bottom + 18;
    } else if (cursorRect.top < surfaceRect.top + 8) {
      surface.scrollTop = Math.max(0, surface.scrollTop - (surfaceRect.top - cursorRect.top + 18));
    }
  }
}

function onPracticeTypingChange() {
  const input = practiceTyped;
  if (input.length && !practiceStart) practiceStart = Date.now();
  const elapsed = practiceStart ? (Date.now() - practiceStart) / 60000 : 0;
  let correct = 0;
  for (let i = 0; i < input.length; i++) {
    if (i < practiceTarget.length && input[i] === practiceTarget[i]) correct++;
  }
  $("practiceWpm").textContent = elapsed > 0 ? Math.round(correct / 5 / elapsed) : 0;
  const accuracy = input.length ? Math.round(correct / input.length * 100) : 100;
  const progress = practiceTarget.length ? Math.min(100, Math.round(input.length / practiceTarget.length * 100)) : 0;
  $("practiceAccuracy").textContent = accuracy + "%";
  $("practiceCharacters").textContent = input.length;
  $("practiceProgressText").textContent = progress + "%";
  $("practiceProgressFill").style.width = progress + "%";
  $("practiceProgressBar").setAttribute("aria-valuenow", String(progress));
  $("practiceProgressLabel").textContent = progress === 100 ? "Exercise complete" : input.length ? "Keep your steady rhythm" : "Ready when you are";
  $("practiceEncouragement").textContent = progress === 100 ? "Well done. You completed this exercise — take a moment to notice your progress." : input.length ? "Good work. Keep your attention on the next character." : "Start gently. There is no time here.";
  renderPractice();
}

const practiceInput = $("practiceInput");
practiceInput.addEventListener("compositionstart", () => { practiceComposing = true; });
practiceInput.addEventListener("compositionend", () => {
  practiceComposing = false;
  practiceTyped = practiceInput.value;
  onPracticeTypingChange();
  requestAnimationFrame(renderPractice);
});
practiceInput.addEventListener("input", () => {
  if (practiceComposing) return;
  practiceTyped = practiceInput.value;
  onPracticeTypingChange();
  requestAnimationFrame(renderPractice);
});
practiceInput.addEventListener("select", renderPractice);
practiceInput.addEventListener("click", renderPractice);
practiceInput.addEventListener("keyup", event => {
  if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) renderPractice();
});
$("newPractice").addEventListener("click", resetPractice);
$("resetPractice").addEventListener("click", resetPractice);
$("practiceType").addEventListener("change", resetPractice);

// Books
function showBooks() {
  $("bookList").classList.remove("hidden");
  $("reader").classList.add("hidden");
  $("bookList").innerHTML = BOOKS.map((book, index) => `
    <article class="book-card">
      <h3>${book.title}</h3>
      <p>${book.author}</p>
      <p>${book.description}</p>
      <button class="primary" data-book="${index}">Start typing</button>
    </article>
  `).join("");
  document.querySelectorAll("[data-book]").forEach(button => {
    button.addEventListener("click", () => {
      bookIndex = Number(button.dataset.book);
      passageIndex = 0;
      openBook();
    });
  });
}

function openBook() {
  const book = BOOKS[bookIndex];
  $("bookList").classList.add("hidden");
  $("reader").classList.remove("hidden");
  $("bookTitle").textContent = book.title;
  $("bookDescription").textContent = book.author;
  renderBookPassage();
}

function renderBookPassage() {
  bookStart = 0;
  bookTyped = "";
  bookComposing = false;
  $("bookInput").value = "";
  $("bookInput").disabled = false;
  renderBookTyping();
  $("bookWpm").textContent = "0";
  $("bookAccuracy").textContent = "100%";
  $("bookProgress").textContent = "0%";
}

function renderBookTyping() {
  const target = BOOKS[bookIndex].passages[passageIndex];
  const input = bookTyped;
  const caret = Math.max(0, Math.min($("bookInput").selectionStart ?? input.length, input.length));
  const escapeChar = char => char === " " ? "&nbsp;" : char === "&" ? "&amp;" : char === "<" ? "&lt;" : char === ">" ? "&gt;" : char;
  let html = "";
  for (let i = 0; i <= target.length; i++) {
    if (i === caret) html += '<span class="typing-cursor" aria-hidden="true"></span>';
    if (i === target.length) break;
    const cls = i < input.length ? (input[i] === target[i] ? "practice-char correct" : "practice-char wrong") : "practice-char";
    html += '<span class="' + cls + '">' + escapeChar(target[i]) + '</span>';
  }
  $("bookText").innerHTML = html;
}

function onBookTypingChange() {
  const input = bookTyped;
  const target = BOOKS[bookIndex].passages[passageIndex];
  let correct = 0;
  for (let i = 0; i < input.length; i++) {
    if (input[i] === target[i]) correct++;
  }
  const elapsed = input.length && bookStart ? (Date.now() - bookStart) / 60000 : 0;
  $("bookWpm").textContent = elapsed > 0 ? Math.round(correct / 5 / elapsed) : 0;
  $("bookAccuracy").textContent =
    input.length ? Math.round(correct / input.length * 100) + "%" : "100%";
  $("bookProgress").textContent =
    Math.min(100, Math.round(input.length / target.length * 100)) + "%";
  renderBookTyping();
}
const bookInput = $("bookInput");
bookInput.addEventListener("compositionstart", () => { bookComposing = true; });
bookInput.addEventListener("compositionend", () => {
  bookComposing = false;
  bookTyped = bookInput.value;
  onBookTypingChange();
  requestAnimationFrame(renderBookTyping);
});
bookInput.addEventListener("input", () => {
  if (bookComposing) return;
  bookTyped = bookInput.value;
  onBookTypingChange();
  requestAnimationFrame(renderBookTyping);
});
bookInput.addEventListener("select", renderBookTyping);
bookInput.addEventListener("click", renderBookTyping);
bookInput.addEventListener("keyup", event => {
  if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) renderBookTyping();
});
bookInput.addEventListener("focus", () => {
  if (!bookStart) bookStart = Date.now();
});

$("nextPassage").addEventListener("click", () => {
  const passages = BOOKS[bookIndex].passages;
  passageIndex = passageIndex < passages.length - 1 ? passageIndex + 1 : 0;
  bookStart = 0;
  renderBookPassage();
});
$("backBooks").addEventListener("click", showBooks);

// Dashboard
function updateDashboard() {
  const history = getHistory();
  const best = history.length ? Math.max(...history.map(item => item.wpm)) : 0;
  const average = history.length
    ? Math.round(history.reduce((sum, item) => sum + item.wpm, 0) / history.length)
    : 0;
  const accuracy = history.length
    ? Math.round(history.reduce((sum, item) => sum + item.accuracy, 0) / history.length)
    : 0;

  $("homeBest").textContent = best;
  $("homeTests").textContent = history.length;
  $("homeAccuracy").textContent = accuracy + "%";
  $("dashBest").textContent = best;
  $("dashAverage").textContent = average;
  $("dashTests").textContent = history.length;
  $("dashAccuracy").textContent = accuracy + "%";

  $("history").innerHTML = history.slice(0, 20).map(item => `
    <tr>
      <td>${item.date}</td>
      <td>${item.duration}s</td>
      <td>${item.wpm}</td>
      <td>${item.accuracy}%</td>
    </tr>
  `).join("");
}

$("clearHistory").addEventListener("click", () => {
  if (confirm("Delete all your typing history?")) {
    storage.set("typenow-history", []);
    updateDashboard();
  }
});


// Typing lessons: progressive touch-typing course
const LESSONS = [
  {title:"Meet the keyboard",level:"Level 1 · Foundations",description:"Get familiar with the keyboard. Type slowly and keep your eyes on the screen.",tip:"Sit comfortably, keep your wrists relaxed, and look at the screen rather than your hands.",text:"asdf jkl; asdf jkl;"},
  {title:"Home row: left hand",level:"Level 1 · Foundations",description:"Place the little, ring, middle, and index fingers of your left hand on A, S, D, and F.",tip:"Left-hand home keys: A · S · D · F. Return your fingers to these keys after each reach.",text:"asdf fdsa asdf fdsa"},
  {title:"Home row: right hand",level:"Level 1 · Foundations",description:"Place the index, middle, ring, and little fingers of your right hand on J, K, L, and semicolon.",tip:"Right-hand home keys: J · K · L · ;. Feel for the small raised marks on F and J.",text:"jkl; ;lkj jkl; ;lkj"},
  {title:"Home row: both hands",level:"Level 1 · Foundations",description:"Combine both hands and practise simple home-row patterns.",tip:"Keep your fingers curved and use the finger assigned to each key.",text:"ask fall; dad asks; salad;"},
  {title:"Top row keys",level:"Level 2 · Reach and return",description:"Reach upward from the home row, then return your fingers to their resting positions.",tip:"Use the appropriate finger for each key. Avoid stretching one finger across the keyboard.",text:"qwer uiop weir pour quiet"},
  {title:"Bottom row keys",level:"Level 2 · Reach and return",description:"Practise reaching down to the bottom row without moving your whole hand.",tip:"Move the finger, not your whole hand. Return to the home row after each reach.",text:"zxcv nm,./ move next zoom"},
  {title:"Capital letters",level:"Level 3 · Shift and punctuation",description:"Use the opposite hand's Shift key to type a capital letter.",tip:"For a left-side capital, press right Shift; for a right-side capital, press left Shift.",text:"Typing Well Takes Daily Practice."},
  {title:"Numbers and symbols",level:"Level 3 · Shift and punctuation",description:"Practise the number row and common symbols carefully.",tip:"Use Shift for the upper symbols on number keys. Accuracy matters more than speed.",text:"2026 is a year for practice!"},
  {title:"Words and rhythm",level:"Level 4 · Build fluency",description:"Type common words in a steady rhythm. Aim for even, accurate keystrokes.",tip:"Do not race. Build a smooth rhythm and correct mistakes as you practise.",text:"the quick brown fox jumps over the lazy dog"},
  {title:"Sentences and accuracy",level:"Level 4 · Build fluency",description:"Bring your skills together in a complete sentence.",tip:"Watch spaces and punctuation. Keep your shoulders relaxed.",text:"Small steps every day lead to steady progress."}
];
let currentLesson = 0;
let currentLessonTarget = "";
let lessonTyped = "";
let lessonComposing = false;
let lessonRepeatCount = 5;
let lessonCompleted = storage.get("typenow-lessons-completed", []);

function showLessons() {
  $("lessonList").classList.remove("hidden");
  $("lessonRoom").classList.add("hidden");
  $("lessonList").innerHTML = LESSONS.map((lesson, index) => {
    const done = lessonCompleted.includes(index);
    return `<article class="lesson-card ${done ? "done" : ""}">
      <span class="lesson-tag">${lesson.level}</span><h3>${index + 1}. ${lesson.title}</h3>
      <p>${lesson.description}</p><button class="${done ? "secondary" : "primary"}" data-lesson="${index}">${done ? "Practise again" : "Start lesson"} →</button>
    </article>`;
  }).join("");
  document.querySelectorAll("[data-lesson]").forEach(button => button.addEventListener("click", () => openLesson(Number(button.dataset.lesson))));
}
function openLesson(index) {
  currentLesson = index;
  $("lessonList").classList.add("hidden");
  $("lessonRoom").classList.remove("hidden");
  const lesson = LESSONS[index];
  $("lessonLevel").textContent = lesson.level;
  $("lessonNumber").textContent = `Lesson ${index + 1} of ${LESSONS.length}`;
  $("lessonTitle").textContent = lesson.title;
  $("lessonDescription").textContent = lesson.description;
  $("lessonTip").textContent = lesson.tip;
  lessonRepeatCount = 0;
  currentLessonTarget = "";
  $("lessonRepeatCount").value = "";
  $("lessonPracticeArea").classList.add("hidden");
  lessonComposing = false;
  lessonTyped = "";
  $("lessonInput").value = "";
  $("lessonInput").disabled = false;
  $("nextLesson").disabled = true;
  $("lessonFeedback").textContent = "Choose how many repetitions you want, then press Start practice.";
  $("lessonAccuracy").textContent = "100%";
  $("lessonProgress").textContent = "0%";
  $("lessonRepeatCount").focus();
}

function buildRepeatedLessonTarget() {
  const raw = $("lessonRepeatCount").value.trim();
  const count = Number(raw);
  if (!raw || !Number.isInteger(count) || count < 1 || count > 50) {
    $("lessonFeedback").textContent = "Please enter a whole number from 1 to 50.";
    $("lessonRepeatCount").focus();
    return false;
  }
  lessonRepeatCount = count;
  const line = LESSONS[currentLesson].text;
  currentLessonTarget = Array(lessonRepeatCount).fill(line).join("\n");
  return true;
}

function applyLessonRepetitions() {
  if (!buildRepeatedLessonTarget()) return;
  lessonTyped = "";
  $("lessonInput").value = "";
  $("lessonInput").disabled = false;
  $("nextLesson").disabled = true;
  $("lessonPracticeArea").classList.remove("hidden");
  $("lessonFeedback").textContent = `Your chosen line appears ${lessonRepeatCount} times. Type each line and press Enter between lines.`;
  renderLesson();
  $("lessonInput").focus();
}

function renderLesson() {
  if (!currentLessonTarget) return;
  const target = currentLessonTarget;
  const input = lessonTyped;
  const caret = Math.max(0, Math.min($("lessonInput").selectionStart ?? input.length, input.length));
  const escapeChar = char => char === "&" ? "&amp;" : char === "<" ? "&lt;" : char === ">" ? "&gt;" : char === " " ? "&nbsp;" : char;
  let offset = 0;
  $("lessonText").innerHTML = target.split("\n").map((line, lineIndex, lines) => {
    let chars = "";
    for (const char of line) {
      if (offset === caret) chars += '<span class="typing-cursor" aria-hidden="true"></span>';
      const cls = offset < input.length ? (input[offset] === char ? "correct" : "wrong") : "";
      chars += `<span class="lesson-char ${cls}">${escapeChar(char)}</span>`;
      offset++;
    }
    if (offset === caret) chars += '<span class="typing-cursor" aria-hidden="true"></span>';
    if (lineIndex < lines.length - 1) offset++;
    return `<div class="lesson-line">${chars}</div>`;
  }).join("");
  const correct = [...input].filter((char, i) => i < target.length && char === target[i]).length;
  $("lessonAccuracy").textContent = input.length ? Math.round(correct / input.length * 100) + "%" : "100%";
  $("lessonProgress").textContent = Math.min(100, Math.round(input.length / target.length * 100)) + "%";
  if (input === target) {
    if (!lessonCompleted.includes(currentLesson)) {
      lessonCompleted.push(currentLesson);
      storage.set("typenow-lessons-completed", lessonCompleted);
    }
    $("lessonFeedback").textContent = `Excellent! You completed all ${lessonRepeatCount} repetitions.`;
    $("nextLesson").disabled = false;
    $("lessonInput").disabled = true;
  } else if (input.length >= target.length) {
    $("lessonFeedback").textContent = "Some characters need correction. Select Try again and focus on accuracy.";
  }
}
const lessonInput = $("lessonInput");
lessonInput.addEventListener("compositionstart", () => { lessonComposing = true; });
lessonInput.addEventListener("compositionend", () => {
  lessonComposing = false;
  lessonTyped = lessonInput.value;
  renderLesson();
  requestAnimationFrame(renderLesson);
});
lessonInput.addEventListener("input", () => {
  if (lessonComposing) return;
  lessonTyped = lessonInput.value;
  renderLesson();
  requestAnimationFrame(renderLesson);
});
lessonInput.addEventListener("select", renderLesson);
lessonInput.addEventListener("click", renderLesson);
lessonInput.addEventListener("keyup", event => {
  if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) renderLesson();
});
$("applyLessonRepeats").addEventListener("click", applyLessonRepetitions);
$("resetLesson").addEventListener("click", () => {
  if (!currentLessonTarget) return;
  lessonTyped = "";
  $("lessonInput").value = "";
  $("lessonInput").disabled = false;
  $("nextLesson").disabled = true;
  $("lessonFeedback").textContent = `Start again: complete all ${lessonRepeatCount} repetitions.`;
  renderLesson();
  $("lessonInput").focus();
});
$("nextLesson").addEventListener("click", () => currentLesson < LESSONS.length - 1 ? openLesson(currentLesson + 1) : showLessons());
$("backLessons").addEventListener("click", showLessons);

// Initialize
resetTest();
resetPractice();
updateDashboard();
