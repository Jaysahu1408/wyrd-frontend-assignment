# All Work – Production Workspace

A responsive redesign of the production workspace for the Wyrd Media Labs Frontend Developer Internship assignment.

## Design Approach

### Three Key Questions at 10 AM

1. Which jobs are overdue and need immediate attention?
2. Which jobs are blocked, and who is responsible for them?
3. Which jobs are due today?

### Identified Problems

- All jobs have the same visual importance.
- Overdue and blocked jobs are difficult to identify.
- Completed work adds unnecessary visual clutter.
- There are no functional search or filtering controls.

### Design Goals

- Prioritize work that requires immediate attention.
- Make deadlines, priorities and owners easy to identify.
- Reduce visual clutter without losing important information.
- Provide a responsive and accessible interface.

## Design Decisions

- **Added:** Interactive summary cards to quickly identify overdue, blocked, and due-today jobs.
- **Reordered:** Jobs are automatically sorted based on attention, priority, and deadline.
- **Grouped:** Search and filtering controls into a dedicated filter bar.
- **Reduced:** Visual emphasis on completed jobs to highlight active work.
- **Replaced:** The desktop table layout with readable job cards on mobile while preserving all job information.
- **Disabled:** Admin and Hiring navigation because the provided dataset does not contain related work items.

## Key Features

- Interactive dashboard summary cards
- Real-time search and combined filters
- Client and production sidebar navigation
- Automatic priority-based sorting
- Overdue and due-today indicators
- Light and dark modes with persistent preferences
- Responsive desktop, tablet, and mobile layouts
- Normal (50), empty (0), and overloaded (250) dataset previews
- Empty states and data-loading error handling
- Keyboard navigation and accessibility attributes

Deadline calculations use the reference date provided in the dataset. The overloaded preview uses copies of the original work items with unique IDs.

## Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript (ES6+)
- JSON
- Git and GitHub

## Run Locally

1. Clone the repository.
2. Open the project directory.
3. Run `python -m http.server 8000`.
4. Visit `http://localhost:8000`.

## AI Usage Disclosure

I used ChatGPT for design planning, implementation guidance, code suggestions, debugging, accessibility improvements, and documentation. I integrated the changes into the project and manually tested the functionality and responsive layouts.

## Author

Jay Sahu

GitHub: https://github.com/Jaysahu1408