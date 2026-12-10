(() => {
  "use strict";

  // --- Estado ---
  let currentUser = null;
  let tasks = [];
  let currentFilter = "all";

  // --- Elementos ---
  const authPanel = document.getElementById("auth-panel");
  const appPanel = document.getElementById("app-panel");
  const userBar = document.getElementById("user-bar");
  const userGreeting = document.getElementById("user-greeting");
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");
  const authMessage = document.getElementById("auth-message");
  const taskForm = document.getElementById("task-form");
  const taskMessage = document.getElementById("task-message");
  const taskList = document.getElementById("task-list");
  const taskStats = document.getElementById("task-stats");
  const emptyState = document.getElementById("empty-state");

  // --- Utilidades ---
  function showMessage(el, text, type) {
    el.textContent = text || "";
    el.className = "message" + (type ? " " + type : "");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  async function api(url, options) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || "Error en la solicitud");
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  // --- Vista ---
  function showAuth() {
    authPanel.classList.remove("hidden");
    appPanel.classList.add("hidden");
    userBar.classList.add("hidden");
    showMessage(taskMessage, "");
  }

  function showApp() {
    authPanel.classList.add("hidden");
    appPanel.classList.remove("hidden");
    userBar.classList.remove("hidden");
    userGreeting.textContent = "Hola, " + currentUser.username;
    showMessage(authMessage, "");
  }

  function setActiveTab(tabName) {
    document.querySelectorAll(".tab[data-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });
    loginForm.classList.toggle("hidden", tabName !== "login");
    registerForm.classList.toggle("hidden", tabName !== "register");
    showMessage(authMessage, "");
  }

  function setActiveFilter(filter) {
    currentFilter = filter;
    document.querySelectorAll(".chip[data-filter]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.filter === filter);
    });
    renderTasks();
  }

  function getFilteredTasks() {
    if (currentFilter === "pending") return tasks.filter((t) => !t.done);
    if (currentFilter === "done") return tasks.filter((t) => t.done);
    return tasks;
  }

  function renderTasks() {
    const filtered = getFilteredTasks();
    const total = tasks.length;
    const doneCount = tasks.filter((t) => t.done).length;
    const pendingCount = total - doneCount;

    taskStats.textContent =
      total === 0
        ? ""
        : pendingCount + " pendiente(s) · " + doneCount + " hecha(s) · " + total + " total";

    if (filtered.length === 0) {
      taskList.innerHTML = "";
      emptyState.classList.remove("hidden");
      emptyState.textContent =
        total === 0
          ? "No hay tareas todavía. ¡Agrega la primera!"
          : "No hay tareas en este filtro.";
      return;
    }

    emptyState.classList.add("hidden");
    taskList.innerHTML = filtered
      .map((t) => {
        const desc = t.description
          ? '<p class="task-desc">' + escapeHtml(t.description) + "</p>"
          : "";
        const meta = t.created_at
          ? '<div class="task-meta">Creada: ' + escapeHtml(t.created_at) + "</div>"
          : "";
        return (
          '<li class="task-item ' + (t.done ? "done" : "") + '" data-id="' + t.id + '">' +
            '<input class="task-toggle" type="checkbox" ' + (t.done ? "checked" : "") +
              ' aria-label="Marcar tarea como hecha">' +
            '<div class="task-body">' +
              '<span class="task-title">' + escapeHtml(t.title) + "</span>" +
              desc +
              meta +
            "</div>" +
            '<div class="task-actions">' +
              '<button class="btn btn-danger btn-delete" type="button">Eliminar</button>' +
            "</div>" +
          "</li>"
        );
      })
      .join("");
  }

  // --- Datos ---
  async function loadTasks() {
    try {
      const data = await api("/api/tasks");
      tasks = data.tasks || [];
      renderTasks();
    } catch (err) {
      showMessage(taskMessage, "No se pudieron cargar las tareas: " + err.message, "error");
    }
  }

  async function checkSession() {
    try {
      const data = await api("/api/me");
      if (data.authenticated) {
        currentUser = data.user;
        showApp();
        await loadTasks();
      } else {
        showAuth();
      }
    } catch (_err) {
      // Si el backend no responde (por ejemplo MySQL caído) igual mostramos login
      showAuth();
      showMessage(authMessage, "No se pudo conectar con el servidor.", "error");
    }
  }

  // --- Eventos: tabs y filtros ---
  document.querySelectorAll(".tab[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => setActiveTab(btn.dataset.tab));
  });

  document.querySelectorAll(".chip[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => setActiveFilter(btn.dataset.filter));
  });

  // --- Registro ---
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    showMessage(authMessage, "");
    const form = new FormData(registerForm);
    const username = String(form.get("username") || "").trim();
    const password = String(form.get("password") || "");
    const confirm = String(form.get("confirm") || "");

    if (password !== confirm) {
      showMessage(authMessage, "Las contraseñas no coinciden.", "error");
      return;
    }

    try {
      const data = await api("/api/register", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      currentUser = data.user;
      registerForm.reset();
      showApp();
      await loadTasks();
    } catch (err) {
      showMessage(authMessage, err.message, "error");
    }
  });

  // --- Login ---
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    showMessage(authMessage, "");
    const form = new FormData(loginForm);
    const username = String(form.get("username") || "").trim();
    const password = String(form.get("password") || "");

    try {
      const data = await api("/api/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      currentUser = data.user;
      loginForm.reset();
      showApp();
      await loadTasks();
    } catch (err) {
      showMessage(authMessage, err.message, "error");
    }
  });

  // --- Logout ---
  document.getElementById("btn-logout").addEventListener("click", async () => {
    try {
      await api("/api/logout", { method: "POST" });
    } catch (_err) {
      // incluso si falla, limpiamos la vista
    }
    currentUser = null;
    tasks = [];
    taskList.innerHTML = "";
    showAuth();
    setActiveTab("login");
  });

  // --- Crear tarea ---
  taskForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    showMessage(taskMessage, "");
    const form = new FormData(taskForm);
    const title = String(form.get("title") || "").trim();
    const description = String(form.get("description") || "").trim();

    if (!title) {
      showMessage(taskMessage, "El título es obligatorio.", "error");
      return;
    }

    try {
      const data = await api("/api/tasks", {
        method: "POST",
        body: JSON.stringify({ title, description }),
      });
      tasks.unshift(data.task);
      taskForm.reset();
      renderTasks();
      showMessage(taskMessage, "Tarea agregada.", "success");
      setTimeout(() => {
        // limpiar solo si sigue siendo el mismo mensaje
        if (taskMessage.textContent === "Tarea agregada.") showMessage(taskMessage, "");
      }, 2000);
    } catch (err) {
      showMessage(taskMessage, err.message, "error");
    }
  });

  // --- Toggle / Eliminar (delegación) ---
  taskList.addEventListener("click", async (e) => {
    const item = e.target.closest(".task-item");
    if (!item) return;
    const id = item.dataset.id;

    if (e.target.classList.contains("btn-delete")) {
      const ok = confirm("¿Eliminar esta tarea?");
      if (!ok) return;
      try {
        await api("/api/tasks/" + id, { method: "DELETE" });
        tasks = tasks.filter((t) => String(t.id) !== String(id));
        renderTasks();
      } catch (err) {
        showMessage(taskMessage, err.message, "error");
      }
      return;
    }

    if (e.target.classList.contains("task-toggle")) {
      try {
        await api("/api/tasks/" + id + "/toggle", { method: "PATCH" });
        const task = tasks.find((t) => String(t.id) === String(id));
        if (task) task.done = !task.done;
        renderTasks();
      } catch (err) {
        showMessage(taskMessage, err.message, "error");
        // revertir el checkbox visual
        e.target.checked = !e.target.checked;
      }
    }
  });

  // --- Inicio ---
  checkSession();
})();
