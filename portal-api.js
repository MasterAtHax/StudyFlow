(() => {
  const publicEndpoints = [
    { id: "school-days", title: "School days", path: "calendar/days.json", auth: false },
    { id: "terms", title: "Term dates", path: "calendar/terms.json", auth: false },
    { id: "bells", title: "Bell times", path: "timetable/bells.json", auth: false }
  ];

  const privateEndpoints = [
    { id: "day-timetable", title: "Today's timetable", path: "timetable/daytimetable.json" },
    { id: "timetable", title: "Full timetable", path: "timetable/timetable.json" },
    { id: "diary-events", title: "Diary events", path: "diarycalendar/events.json" },
    { id: "daily-news", title: "Daily notices", path: "dailynews/list.json" },
    { id: "barcode-news", title: "Barcode news", path: "barcodenews/list.json" },
    { id: "profile", title: "My portal profile", path: "details/userinfo.json" },
    { id: "participation", title: "Participation", path: "details/particiaption.json" }
  ];

  const allEndpoints = [...publicEndpoints, ...privateEndpoints];
  const $ = id => document.getElementById(id);

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderResult(target, data) {
    target.replaceChildren();
    const summary = make("pre", "portal-json", JSON.stringify(data, null, 2));
    target.appendChild(summary);
  }

  function renderPanel(endpoint, status, data) {
    const panel = make("article", "portal-card");
    const heading = make("div", "portal-card-heading");
    heading.append(make("h3", "", endpoint.title), make("span", "portal-status", status));
    panel.appendChild(heading);
    const body = make("div", "portal-card-body");
    if (data !== undefined) renderResult(body, data);
    else body.appendChild(make("p", "portal-muted", status));
    panel.appendChild(body);
    return panel;
  }

  async function loadPublicData() {
    const grid = $("portalPublicData");
    if (!grid) return;
    grid.replaceChildren();
    for (const endpoint of publicEndpoints) {
      const panel = renderPanel(endpoint, "Loading…");
      grid.appendChild(panel);
      const body = panel.querySelector(".portal-card-body");
      try {
        const response = await fetch(window.STUDYFLOW_CONFIG.apiBase + endpoint.path, {
          headers: { Accept: "application/json" }
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        panel.querySelector(".portal-status").textContent = "Loaded";
        renderResult(body, data);
      } catch (error) {
        panel.querySelector(".portal-status").textContent = "Unavailable";
        body.replaceChildren(make("p", "portal-error", `${error.message}. The Portal may block browser requests or be temporarily unavailable.`));
      }
    }
  }

  async function loadPrivateData() {
    const grid = $("portalPrivateData");
    if (!grid) return;
    grid.replaceChildren();
    for (const endpoint of privateEndpoints) {
      const panel = renderPanel(endpoint, "Loading…");
      grid.appendChild(panel);
      const body = panel.querySelector(".portal-card-body");
      try {
        const data = await window.StudyFlowPortal.get(endpoint.path);
        panel.querySelector(".portal-status").textContent = "Loaded";
        renderResult(body, data);
      } catch (error) {
        panel.querySelector(".portal-status").textContent = "Error";
        body.replaceChildren(make("p", "portal-error", error.message));
      }
    }
  }

  function setPortalMessage(message, isError = false) {
    const node = $("portalMessage");
    if (!node) return;
    node.textContent = message;
    node.classList.toggle("portal-error", isError);
  }

  async function connectAndLoad() {
    try {
      setPortalMessage("Loading your SBHS information…");
      await loadPrivateData();
      setPortalMessage("Portal data refreshed.");
    } catch (error) {
      setPortalMessage(error.message, true);
    }
  }

  function updateConnectionUI() {
    const connected = window.StudyFlowPortal.isConnected();
    const status = $("portalConnectionStatus");
    const connect = $("connectPortalButton");
    const disconnect = $("disconnectPortalButton");
    if (status) status.textContent = connected ? "A saved SBHS session is present" : "Not connected";
    if (connect) connect.hidden = connected;
    if (disconnect) disconnect.hidden = !connected;
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("connectPortalButton")?.addEventListener("click", async () => {
      try { await window.StudyFlowPortal.connect(); }
      catch (error) { setPortalMessage(error.message, true); }
    });
    $("disconnectPortalButton")?.addEventListener("click", () => {
      window.StudyFlowPortal.disconnect();
      $("portalPrivateData")?.replaceChildren();
      setPortalMessage("Disconnected. Your local StudyFlow tasks and classes are unchanged.");
      updateConnectionUI();
    });
    $("refreshPortalButton")?.addEventListener("click", connectAndLoad);

    updateConnectionUI();
    loadPublicData();
    if (new URLSearchParams(location.search).get("portal") === "connected") {
      history.replaceState({}, document.title, location.pathname);
      connectAndLoad();
    }
  });
})();
