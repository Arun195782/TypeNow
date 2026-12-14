const $ = id => document.getElementById(id);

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
let duration = 15;
let targetWords = [];
let started = false;
let finished = false;
let startTime = 0;
let timer = null;
let bookIndex = 0;
let passageIndex = 0;
let bookStart = 0;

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
setTheme(storage.get("typenow-theme", "dark"));
$("themeBtn").addEventListener("click", () => {
  setTheme(document.body.classList.contains("light") ? "dark" : "light");
});

// Speed test
function generateWords() {
  targetWords = [];
  for (let i = 0; i < 50; i++) {
    targetWords.push(WORDS[Math.floor(Math.random() * WORDS.length)]);
  }
}

function resetTest() {
  clearInterval(timer);
  started = false;
  finished = false;
  startTime = 0;
  $("time").textContent = duration;
  $("wpm").textContent = "0";
  $("accuracy").textContent = "100%";
  $("typingInput").value = "";
  $("typingInput").disabled = false;
  $("result").classList.add("hidden");
  generateWords();
  renderWords();
}

function renderWords() {
  const input = $("typingInput").value;
  const typedWords = input.split(" ");
  $("words").innerHTML = targetWords.map((word, index) => {
    let className = "";
    if (index < typedWords.length) {
      className = typedWords[index] === word ? "correct" : "wrong";
    }
    if (index === typedWords.length - 1 && !input.endsWith(" ")) {
      className += " current";
    }
    return `<span class="${className}">${word}</span>`;
  }).join(" ");
}

function getTestStats() {
  const input = $("typingInput").value;
  const target = targetWords.join(" ");
  let correct = 0;
  let errors = 0;
  for (let i = 0; i < input.length; i++) {
    if (i < target.length && input[i] === target[i]) correct++;
    else errors++;
  }
  const elapsed = started ? (Date.now() - startTime) / 60000 : 0;
  return {
    wpm: elapsed > 0 ? Math.round(correct / 5 / elapsed) : 0,
    accuracy: input.length ? Math.round(correct / input.length * 100) : 100,
    errors,
    correct
  };
}

function updateTest() {
  const stats = getTestStats();
  $("wpm").textContent = stats.wpm;
  $("accuracy").textContent = stats.accuracy + "%";
  renderWords();
}

function startTest() {
  if (started || finished) return;
  started = true;
  startTime = Date.now();
  timer = setInterval(() => {
    const elapsed = (Date.now() - startTime) / 1000;
    const remaining = Math.max(0, Math.ceil(duration - elapsed));
    $("time").textContent = remaining;
    updateTest();
    if (remaining <= 0) finishTest();
  }, 100);
}

function finishTest() {
  if (finished) return;
  finished = true;
  started = false;
  clearInterval(timer);
  $("typingInput").disabled = true;
  const stats = getTestStats();
  $("finalWpm").textContent = stats.wpm;
  $("finalAccuracy").textContent = stats.accuracy + "%";
  $("finalErrors").textContent = stats.errors;
  $("result").classList.remove("hidden");
  saveHistory({
    date: new Date().toLocaleString(),
    duration,
    wpm: stats.wpm,
    accuracy: stats.accuracy
  });
}

$("typingInput").addEventListener("input", () => {
  if (finished) return;
  if (!started && $("typingInput").value.length > 0) startTest();
  updateTest();
  if ($("typingInput").value.length >= targetWords.join(" ").length) finishTest();
});

$("typingInput").addEventListener("keydown", event => {
  if (event.key === "Tab") {
    event.preventDefault();
    resetTest();
  }
});

document.querySelectorAll("[data-duration]").forEach(button => {
  button.addEventListener("click", () => {
    duration = Number(button.dataset.duration);
    document.querySelectorAll("[data-duration]").forEach(item => {
      item.classList.toggle("active", item === button);
    });
    resetTest();
  });
});
$("restartBtn").addEventListener("click", resetTest);
$("tryAgain").addEventListener("click", resetTest);

// Practice
let practiceTarget = "";
let practiceStart = 0;

function resetPractice() {
  const options = PRACTICE[$("practiceType").value];
  practiceTarget = Array.isArray(options)
    ? options[Math.floor(Math.random() * options.length)]
    : options;
  practiceStart = 0;
  $("practiceInput").value = "";
  $("practiceWpm").textContent = "0";
  $("practiceAccuracy").textContent = "100%";
  renderPractice();
}


function renderPractice() {
    const input = $("practiceInput").value;

    $("practiceText").innerHTML = [...practiceTarget].map((char, index) => {
        let className = "practice-char";

        if (index < input.length) {
            className += input[index] === char
                ? " correct"
                : " wrong";
        } else if (index === input.length) {
            className += " current";
        }

        return `<span class="${className}">${char === " " ? "&nbsp;" : char}</span>`;
    }).join("");
}


$("practiceInput").addEventListener("input", () => {
  const input = $("practiceInput").value;
  if (input.length && !practiceStart) practiceStart = Date.now();
  const elapsed = practiceStart ? (Date.now() - practiceStart) / 60000 : 0;
  let correct = 0;
  for (let i = 0; i < input.length; i++) {
    if (input[i] === practiceTarget[i]) correct++;
  }
  $("practiceWpm").textContent = elapsed > 0 ? Math.round(correct / 5 / elapsed) : 0;
  $("practiceAccuracy").textContent =
    input.length ? Math.round(correct / input.length * 100) + "%" : "100%";
  renderPractice();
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
  $("bookPassage").textContent = BOOKS[bookIndex].passages[passageIndex];
  $("bookInput").value = "";
  $("bookWpm").textContent = "0";
  $("bookAccuracy").textContent = "100%";
  $("bookProgress").textContent = "0%";
}

$("bookInput").addEventListener("input", () => {
  const input = $("bookInput").value;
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
});

$("bookInput").addEventListener("focus", () => {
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
  const input = $("lessonInput").value;
  const lines = target.split("\n");
  let charIndex = 0;
  $("lessonPrompt").innerHTML = lines.map((line, lineIndex) => {
    const chars = [...line].map(char => {
      const i = charIndex++;
      const cls = i < input.length ? (input[i] === char ? "correct" : "wrong") : "";
      return `<span class="lesson-char ${cls}">${char === " " ? "&nbsp;" : char}</span>`;
    }).join("");
    if (lineIndex < lines.length - 1) charIndex++;
    return `<div class="lesson-line"><span class="line-number">${lineIndex + 1}.</span>${chars}</div>`;
  }).join("");
  const correct = [...input].filter((char, i) => char === target[i]).length;
  $("lessonAccuracy").textContent = input.length ? Math.round(correct / input.length * 100) + "%" : "100%";
  $("lessonProgress").textContent = Math.min(100, Math.round(input.length / target.length * 100)) + "%";
  if (input.length >= target.length) {
    if (input.slice(0, target.length) === target) {
      if (!lessonCompleted.includes(currentLesson)) {
        lessonCompleted.push(currentLesson);
        storage.set("typenow-lessons-completed", lessonCompleted);
      }
      $("lessonFeedback").textContent = `Excellent! You completed all ${lessonRepeatCount} repetitions.`;
      $("nextLesson").disabled = false;
      $("lessonInput").disabled = true;
    } else {
      $("lessonFeedback").textContent = "Some characters need correction. Select Try again and focus on accuracy.";
    }
  }
}
$("applyLessonRepeats").addEventListener("click", applyLessonRepetitions);
$("lessonInput").addEventListener("input", renderLesson);
$("resetLesson").addEventListener("click", () => {
  if (!currentLessonTarget) return;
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
