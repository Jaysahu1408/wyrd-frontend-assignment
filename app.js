// Renders the "All work" page from data/work-items.json.
// This is the starting point of the assignment: change anything you like.

let allItems = [];
let referenceDate = "";
let activeSummaryFilter = "all";

const STATUS_LABELS = {
  todo: "To do",
  in_progress: "In progress",
  client_review: "Client review",
  blocked: "Blocked",
  done: "Done",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDue(iso) {
  const [, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function renderRow(item, today) {
  const done = item.status === "done";
  const overdue = !done && item.due < today;
  const dueToday = !done && item.due === today;
  const daysLate = getDaysLate(item.due, today);

  let deadlineLabel = formatDue(item.due);

  if (overdue) {
    deadlineLabel += `
    <span class="deadline-badge overdue-badge">
      ${daysLate} ${daysLate === 1 ? "day" : "days"} late
    </span>`;
  } else if (dueToday) {
    deadlineLabel += `
    <span class="deadline-badge today-badge">
      Due today
    </span>`;
  }
  return `
    <tr class="${done ? "is-done" : ""}">
      <td class="id">${escapeHtml(item.id)}</td>
      <td class="title">${escapeHtml(item.title)}</td>
      <td class="client">${escapeHtml(item.client)}</td>
      <td class="brand-cell">${escapeHtml(item.brand)}</td>
      <td class="type">${escapeHtml(item.type)}</td>
      <td><span class="status ${escapeHtml(item.status)}">${STATUS_LABELS[item.status]}</span></td>
      <td><span class="priority ${item.priority}">${escapeHtml(item.priority)}</span></td>
      <td class="owners">${item.owners.map(escapeHtml).join(" · ")}</td>
      <td class="due ${overdue ? "is-overdue" : ""}">
  ${deadlineLabel}
</td>
    </tr>`;
}

async function main() {
  const res = await fetch("data/work-items.json");
  const { today, items } = await res.json();
  allItems = items;
  referenceDate = today;
  updateSummary(items, today);
  setupSummaryCards();

  document.getElementById("reference-date").textContent =
    new Date(today + "T00:00:00").toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });

  const clients = [...new Set(items.map((i) => i.client))];
  document.getElementById("subtitle").textContent = `${items.length} items across ${clients.length} clients`;
  document.getElementById("client-links").innerHTML = clients
    .map((c) => `<a class="nav-link" href="#">${escapeHtml(c)}</a>`)
    .join("");
  const sortedItems = sortJobs(items, today);

  document.getElementById("rows").innerHTML = sortedItems
    .map((item) => renderRow(item, today))
    .join("");
}

main();
// Update dashboard summary cards

function updateSummary(items, today) {
  const activeItems = items.filter(
    item => item.status !== "done"
  );

  const overdueItems = activeItems.filter(
    item => item.due && item.due < today
  );

  const blockedItems = activeItems.filter(
    item => item.status === "blocked"
  );

  const dueTodayItems = activeItems.filter(
    item => item.due === today
  );

  document.getElementById("total-count").textContent =
    items.length;

  document.getElementById("overdue-count").textContent =
    overdueItems.length;

  document.getElementById("blocked-count").textContent =
    blockedItems.length;

  document.getElementById("today-count").textContent =
    dueTodayItems.length;
}

// Determine which jobs need attention first

function getAttentionRank(item, today) {
  if (item.status === "done") return 5;
  if (item.due < today) return 0;
  if (item.status === "blocked") return 1;
  if (item.due === today) return 2;
  if (item.priority === "urgent") return 3;

  return 4;
}

// Sort jobs by attention, priority and deadline

function sortJobs(items, today) {
  const priorityRank = {
    urgent: 0,
    high: 1,
    normal: 2,
    low: 3
  };

  return [...items].sort((a, b) => {
    return (
      getAttentionRank(a, today) -
      getAttentionRank(b, today) ||

      priorityRank[a.priority] -
      priorityRank[b.priority] ||

      a.due.localeCompare(b.due)
    );
  });
}
// Calculate overdue days

function getDaysLate(due, today) {
  const dueDate = new Date(due);
  const currentDate = new Date(today);

  const difference = currentDate - dueDate;

  return Math.max(0, Math.floor(
    difference / (1000 * 60 * 60 * 24)
  ));
}

// Filter jobs using summary cards

function filterBySummary(filter) {
  activeSummaryFilter = filter;

  let filteredItems = [...allItems];

  if (filter === "overdue") {
    filteredItems = allItems.filter(
      item => item.status !== "done" &&
      item.due < referenceDate
    );
  } else if (filter === "blocked") {
    filteredItems = allItems.filter(
      item => item.status === "blocked"
    );
  } else if (filter === "today") {
    filteredItems = allItems.filter(
      item => item.status !== "done" &&
      item.due === referenceDate
    );
  }

  const sortedItems = sortJobs(
    filteredItems, referenceDate
  );

  document.getElementById("rows").innerHTML =
    sortedItems
      .map(item => renderRow(item, referenceDate))
      .join("");
}

// Connect summary cards with click events

function setupSummaryCards() {
  const summaryCards = {
    "total-count": "all",
    "overdue-count": "overdue",
    "blocked-count": "blocked",
    "today-count": "today"
  };

  Object.entries(summaryCards).forEach(([id, filter]) => {
    const card = document.getElementById(id).closest("button");

    if (card) {
      card.addEventListener("click", () => {
        filterBySummary(filter);
      });
    }
  });
}