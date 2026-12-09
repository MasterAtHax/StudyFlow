const $ = id => document.getElementById(id);

const today = new Date();
const todayISO = dateString(today);

function dateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}

function save() {
  localStorage.setItem("studyflow_tasks", JSON.stringify(tasks));
  localStorage.setItem("studyflow_classes", JSON.stringify(classes));
}

let tasks = load("studyflow_tasks");
let classes = load("studyflow_classes");

let selectedDate = todayISO;
let calendarMonth = new Date(today.getFullYear(), today.getMonth(), 1);

$("todayLabel").textContent = today.toLocaleDateString(undefined, {
  weekday: "short",
  day: "numeric",
  month: "short"
});

$("welcomeDate").textContent = today.toLocaleDateString(undefined, {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric"
});

// Navigation
function showPage(name) {
  const target = document.getElementById(name);
  if (!target) return;

  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active-page", page === target);
  });

  document.querySelectorAll(".nav").forEach(button => {
    button.classList.toggle("active", button.dataset.page === name);
  });

  if (name === "calendar") renderCalendar();
  if (name === "home") renderHome();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.addEventListener("click", event => {
  const button = event.target.closest("[data-page]");
  if (!button) return;

  event.preventDefault();
  showPage(button.dataset.page);
});

// Tasks
$("taskForm").addEventListener("submit", event => {
  event.preventDefault();

  const title = $("taskTitle").value.trim();
  if (!title) return;

  tasks.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2),
    title,
    date: $("taskDate").value,
    done: false
  });

  save();
  $("taskForm").reset();
  renderAll();
});

function toggleTask(id) {
  const task = tasks.find(task => task.id === id);
  if (!task) return;

  task.done = !task.done;
  save();
  renderAll();
}

function deleteTask(id) {
  tasks = tasks.filter(task => task.id !== id);
  save();
  renderAll();
}

function taskElement(task) {
  const element = document.createElement("article");
  element.className = "task" + (task.done ? " done" : "");

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.done;
  checkbox.setAttribute("aria-label", "Mark task complete");
  checkbox.addEventListener("change", () => toggleTask(task.id));

  const info = document.createElement("div");
  info.className = "task-info";

  const title = document.createElement("div");
  title.className = "task-title";
  title.textContent = task.title;
  info.appendChild(title);

  if (task.date) {
    const date = document.createElement("div");
    date.className = "task-date";
    date.textContent = "Due " + new Date(task.date + "T00:00:00")
      .toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric"
      });
    info.appendChild(date);
  }

  const remove = document.createElement("button");
  remove.className = "delete-button";
  remove.textContent = "×";
  remove.title = "Delete task";
  remove.addEventListener("click", () => deleteTask(task.id));

  element.append(checkbox, info, remove);
  return element;
}

function renderTasks() {
  const sorted = [...tasks].sort((a, b) => {
    if (!a.date) return 1;
    if (!b.date) return -1;
    return a.date.localeCompare(b.date);
  });

  $("allTasks").replaceChildren();

  if (!sorted.length) {
    $("allTasks").innerHTML =
      '<div class="empty">No tasks yet. Add one above!</div>';
  } else {
    sorted.forEach(task => $("allTasks").appendChild(taskElement(task)));
  }

  $("taskSummary").textContent =
    `${tasks.filter(t => !t.done).length} remaining`;
}

function renderHome() {
  $("remainingCount").textContent =
    tasks.filter(task => !task.done).length;

  $("completedCount").textContent =
    tasks.filter(task => task.done).length;

  $("classCount").textContent = classes.length;

  const upcoming = tasks
    .filter(task => !task.done)
    .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"))
    .slice(0, 5);

  $("upcomingTasks").replaceChildren();

  if (!upcoming.length) {
    $("upcomingTasks").innerHTML =
      '<div class="empty">Nothing on your list. Enjoy the free time!</div>';
  } else {
    upcoming.forEach(task => {
      $("upcomingTasks").appendChild(taskElement(task));
    });
  }

  renderHomeClasses();
}

// Calendar
$("prevMonth").addEventListener("click", () => {
  calendarMonth.setMonth(calendarMonth.getMonth() - 1);
  renderCalendar();
});

$("nextMonth").addEventListener("click", () => {
  calendarMonth.setMonth(calendarMonth.getMonth() + 1);
  renderCalendar();
});

function renderCalendar() {
  $("monthTitle").textContent = calendarMonth.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric"
  });

  const grid = $("calendarGrid");
  grid.replaceChildren();

  ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].forEach(day => {
    const heading = document.createElement("div");
    heading.className = "weekday";
    heading.textContent = day;
    grid.appendChild(heading);
  });

  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < offset; i++) {
    grid.appendChild(document.createElement("div"));
  }

  for (let day = 1; day <= days; day++) {
    const date = dateString(new Date(year, month, day));
    const button = document.createElement("button");

    button.className = "day";
    button.textContent = day;

    if (date === selectedDate) button.classList.add("selected");
    if (date === todayISO) button.classList.add("today");
    if (tasks.some(task => task.date === date)) {
      button.classList.add("has-task");
    }

    button.addEventListener("click", () => {
      selectedDate = date;
      renderCalendar();
    });

    grid.appendChild(button);
  }

  renderSelectedDay();
}

function renderSelectedDay() {
  const date = new Date(selectedDate + "T00:00:00");

  $("selectedDateTitle").textContent =
    date.toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long"
    });

  const dayTasks = tasks.filter(task => task.date === selectedDate);
  const container = $("selectedDayTasks");
  container.replaceChildren();

  if (!dayTasks.length) {
    container.innerHTML =
      '<div class="empty">No tasks due on this day.</div>';
  } else {
    dayTasks.forEach(task => container.appendChild(taskElement(task)));
  }
}

// Classes
$("classForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = $("className").value.trim();
  const day = $("classDay").value;

  if (!name || !day) return;

  classes.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2),
    name,
    day,
    time: $("classTime").value,
    room: $("classRoom").value.trim()
  });

  save();
  $("classForm").reset();
  renderAll();
});

function deleteClass(id) {
  classes = classes.filter(item => item.id !== id);
  save();
  renderAll();
}

function classElement(item) {
  const element = document.createElement("article");
  element.className = "class-card";

  const info = document.createElement("div");
  info.className = "task-info";

  const name = document.createElement("div");
  name.className = "task-title";
  name.textContent = item.name;

  const details = document.createElement("div");
  details.className = "task-date";
  details.textContent = [
    item.day,
    item.time,
    item.room ? "Room " + item.room : ""
  ].filter(Boolean).join(" · ");

  info.append(name, details);

  const remove = document.createElement("button");
  remove.className = "delete-button";
  remove.textContent = "×";
  remove.title = "Delete class";
  remove.addEventListener("click", () => deleteClass(item.id));

  element.append(info, remove);
  return element;
}

function renderClasses() {
  const sorted = [...classes].sort((a, b) => {
    const order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    return order.indexOf(a.day) - order.indexOf(b.day);
  });

  $("allClasses").replaceChildren();

  if (!sorted.length) {
    $("allClasses").innerHTML =
      '<div class="empty">No classes added yet. Add your first class above.</div>';
  } else {
    sorted.forEach(item => {
      $("allClasses").appendChild(classElement(item));
    });
  }
}

function renderHomeClasses() {
  const container = $("homeClasses");
  container.replaceChildren();

  if (!classes.length) {
    container.innerHTML =
      '<div class="empty">Your classes will appear here when you add them.</div>';
  } else {
    classes.slice(0, 4).forEach(item => {
      container.appendChild(classElement(item));
    });
  }
}

function renderAll() {
  renderTasks();
  renderClasses();
  renderHome();
  renderCalendar();
}

renderAll();
showPage("home");
