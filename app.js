// Renders the "All work" page from data/work-items.json.
// This is the starting point of the assignment: change anything you like.

let originalItems = [];
let allItems = [];
let referenceDate = "";
let activeSummaryFilter = "all";
let activeSection = "all";

const SECTION_TYPES = {
  shoots: [
    "Shoot Prep",
    "Storyboard",
    "Script"
  ],

  post: [
    "Thumbnail",
    "Caption Copy",
    "Sound Mix",
    "Edit Feedback",
    "Online Cut",
    "Colour Grade",
    "Offline Cut"
  ],

  deliveries: [
    "Final Delivery"
  ]
};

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
  if (!res.ok) {
  throw new Error(`HTTP error: ${res.status}`);
}
  const { today, items } = await res.json();
  originalItems = items;
  allItems = [...originalItems];
  referenceDate = today;


  updateSummary(items, today);
  setupSummaryCards();
  setupSearch();
  setupClientFilter();
  setupDropdownFilters();
  setupResetFilters();
  setupDataPreview();
  setupThemeToggle();
  setupMobileMenu();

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
    .map(c => `
    <a class="nav-link"
       href="#"
       data-client="${escapeHtml(c)}">
      ${escapeHtml(c)}
    </a>
  `)
    .join("");
  setupSidebarNavigation();
  setupProductionNavigation();

  filterBySummary("all");
}

main().catch(error => {
  console.error("Failed to load work items:", error);

  document.getElementById("rows").innerHTML = `
    <tr>
      <td colspan="9" class="empty-state">
        <div class="empty-state-content">
          <h3>Unable to load jobs</h3>
          <p>Please refresh the page and try again.</p>
        </div>
      </td>
    </tr>
  `;
});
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

  // Highlight selected summary card

  document.querySelectorAll(".summary-card").forEach(card => {
    const isActive = card.dataset.filter === filter;

    card.classList.toggle("is-selected", isActive);

    card.setAttribute("aria-pressed", String(isActive));
  });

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

  // Filter by production section

  if (activeSection !== "all") {
    filteredItems = filteredItems.filter(item =>
      SECTION_TYPES[activeSection].includes(item.type)
    );
  }
  // Search jobs

  const searchText = document
    .getElementById("search-input")
    .value.trim().toLowerCase();

  if (searchText) {
    filteredItems = filteredItems.filter(item => {
      const searchableText = [
        item.id,
        item.title,
        item.client,
        item.brand,
        item.type,
        ...item.owners
      ].join(" ").toLowerCase();

      return searchableText.includes(searchText);
    });
  }
  // Filter by selected client

  const selectedClient = document
    .getElementById("client-filter").value;
  // Highlight selected sidebar client

  document.querySelectorAll("#client-links .nav-link")
    .forEach(link => {

      link.classList.toggle(
        "is-active",
        link.dataset.client === selectedClient
      );

    });

  document.getElementById("all-work-link")
    .classList.toggle(
      "is-active",
      selectedClient === "all" &&
      activeSection === "all"
    );

  document.querySelectorAll("[data-section]")
    .forEach(link => {

      link.classList.toggle(
        "is-active",
        link.dataset.section === activeSection
      );

    });

  if (selectedClient !== "all") {
    filteredItems = filteredItems.filter(
      item => item.client === selectedClient
    );
  }
  // Filter by selected status

  const selectedStatus = document
    .getElementById("status-filter").value;

  if (selectedStatus !== "all") {
    filteredItems = filteredItems.filter(
      item => item.status === selectedStatus
    );
  }

  // Filter by selected priority

  const selectedPriority = document
    .getElementById("priority-filter").value;

  if (selectedPriority !== "all") {
    filteredItems = filteredItems.filter(
      item => item.priority === selectedPriority
    );
  }

  const sortedItems = sortJobs(
    filteredItems, referenceDate
  );

  // Update visible results count

  document.getElementById("results-count").textContent =
    `Showing ${sortedItems.length} of ${allItems.length} jobs`;

  // Render jobs or empty state

  const rows = document.getElementById("rows");

  if (sortedItems.length === 0) {

    const isEmptyDataset = allItems.length === 0;

    rows.innerHTML = `
    <tr>
      <td colspan="9" class="empty-state">
        <div class="empty-state-content">

          <h3>
            ${isEmptyDataset
        ? "No jobs available"
        : "No matching jobs"}
          </h3>

          <p>
            ${isEmptyDataset
        ? "There are no work items in this workspace yet."
        : "Try changing your search or filters."}
          </p>

        </div>
      </td>
    </tr>
  `;

  } else {

    rows.innerHTML = sortedItems
      .map(item => renderRow(item, referenceDate))
      .join("");

  }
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
// Connect search input

function setupSearch() {
  const searchInput = document.getElementById("search-input");

  searchInput.addEventListener("input", () => {
    filterBySummary(activeSummaryFilter);
  });
}

// Populate client filter using real data

function setupClientFilter() {
  const clientFilter = document.getElementById("client-filter");

  const clients = [...new Set(
    allItems.map(item => item.client)
  )].sort();

  clientFilter.innerHTML = `
    <option value="all">All clients</option>
    ${clients.map(client => `
      <option value="${escapeHtml(client)}">
        ${escapeHtml(client)}
      </option>
    `).join("")}
  `;

  clientFilter.addEventListener("change", () => {
    filterBySummary(activeSummaryFilter);
  });
}
// Connect status and priority filters

function setupDropdownFilters() {
  const statusFilter = document
    .getElementById("status-filter");

  const priorityFilter = document
    .getElementById("priority-filter");

  statusFilter.addEventListener("change", () => {
    filterBySummary(activeSummaryFilter);
  });

  priorityFilter.addEventListener("change", () => {
    filterBySummary(activeSummaryFilter);
  });
}

// Reset all filters

function setupResetFilters() {
  const resetButton = document
    .getElementById("reset-filters");

  resetButton.addEventListener("click", () => {

    document.getElementById("search-input").value = "";

    document.getElementById("client-filter").value = "all";

    document.getElementById("status-filter").value = "all";

    document.getElementById("priority-filter").value = "all";

    activeSummaryFilter = "all";
    activeSection = "all";
    filterBySummary("all");
  });
}
// Handle dataset preview modes

function setupDataPreview() {
  const dataState = document.getElementById("data-state");

  dataState.addEventListener("change", () => {

    const selectedState = dataState.value;

    if (selectedState === "empty") {

      allItems = [];

    } else if (selectedState === "overloaded") {

      allItems = Array.from(
        { length: 5 },
        (_, index) => originalItems.map(item => ({
          ...item,
          id: index === 0
            ? item.id
            : `${item.id}-${index + 1}`
        }))
      ).flat();

    } else {

      allItems = [...originalItems];

    }

    // Update summary cards

    updateSummary(allItems, referenceDate);

    // Update subtitle

    const clients = [...new Set(
      allItems.map(item => item.client)
    )];

    document.getElementById("subtitle").textContent =
      `${allItems.length} items across ${clients.length} clients`;

    // Reset filters and render jobs

    document.getElementById("reset-filters").click();

  });
}
// Dark mode functionality

function setupThemeToggle() {
  const themeToggle = document.getElementById("theme-toggle");

  const savedTheme = localStorage.getItem("theme") || "light";

  document.documentElement.dataset.theme = savedTheme;

  themeToggle.textContent =
    savedTheme === "dark" ? "Light mode" : "Dark mode";

  themeToggle.addEventListener("click", () => {

    const currentTheme =
      document.documentElement.dataset.theme;

    const newTheme =
      currentTheme === "dark" ? "light" : "dark";

    document.documentElement.dataset.theme = newTheme;

    localStorage.setItem("theme", newTheme);

    themeToggle.textContent =
      newTheme === "dark" ? "Light mode" : "Dark mode";

  });
}
// Mobile navigation toggle

function setupMobileMenu() {
  const menuToggle = document.getElementById("menu-toggle");
  const sidebar = document.querySelector(".sidebar");

  menuToggle.addEventListener("click", () => {

    const isOpen = sidebar.classList.toggle("is-open");

    menuToggle.textContent = isOpen ? "✕" : "☰";

    menuToggle.setAttribute(
      "aria-expanded",
      String(isOpen)
    );

  });
}
// Sidebar navigation functionality

function setupSidebarNavigation() {

  const clientLinks = document.getElementById("client-links");
  const clientFilter = document.getElementById("client-filter");
  const allWorkLink = document.getElementById("all-work-link");

  clientLinks.addEventListener("click", event => {

    const link = event.target.closest("[data-client]");

    if (!link) return;

    event.preventDefault();

    document.getElementById("reset-filters").click();

    clientFilter.value = link.dataset.client;

    filterBySummary("all");

    closeMobileMenu();

  });

  allWorkLink.addEventListener("click", event => {

    event.preventDefault();

    document.getElementById("reset-filters").click();

    closeMobileMenu();

  });

}
// Close mobile navigation after selection

function closeMobileMenu() {

  const sidebar = document.querySelector(".sidebar");
  const menuToggle = document.getElementById("menu-toggle");

  sidebar.classList.remove("is-open");

  menuToggle.textContent = "☰";

  menuToggle.setAttribute("aria-expanded", "false");

}
// Production sidebar navigation

function setupProductionNavigation() {

  document.querySelectorAll("[data-section]")
    .forEach(link => {

      link.addEventListener("click", event => {

        event.preventDefault();

        document.getElementById("reset-filters").click();

        activeSection = link.dataset.section;

        filterBySummary("all");

        closeMobileMenu();

      });

    });

}