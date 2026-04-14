# Kanban Local

A local Kanban board with drag and drop, multiple boards, and JSON import/export. No server needed — runs entirely in the browser with localStorage persistence.

## Features

- **Multiple boards** — create, rename, and switch between boards
- **Drag and drop** — move cards between columns and within columns; reorder columns
- **Add / edit / delete** — full CRUD for cards and columns
- **Card details** — title, description, color label, created date
- **Search / filter** — highlight matching cards across all columns
- **Column count** — live card count in each column header
- **Import / Export JSON** — full board data as portable JSON
- **Dark / light theme** — toggleable
- **Japanese / English UI** — toggleable
- **Mobile responsive** — columns stack vertically on small screens
- **Zero dependencies** — vanilla JS ES modules, no build step

## Getting Started

```bash
# Serve locally (any static server works)
python3 -m http.server 8080
# then open http://localhost:8080
```

Or just open `index.html` directly in a browser (note: ES modules require a server for local files in some browsers).

## Running Tests

```bash
npm test
```

Tests cover all pure state logic in `src/kanban.js` using Node.js built-in test runner.

## File Structure

```
kanban-local/
├── index.html          # Entry point
├── style.css           # Styles (CSS variables, dark/light theme)
├── src/
│   ├── main.js         # DOM, events, rendering, drag and drop
│   ├── kanban.js       # Pure state logic (immutable functions)
│   └── i18n.js         # Japanese/English translations
├── tests/
│   └── kanban.test.js  # Unit tests for kanban.js
└── assets/             # Screenshots and images
```

## Data Model

```js
{
  id: 'board-abc',
  name: 'My Project',
  columns: [
    {
      id: 'col-1',
      name: 'To Do',
      cards: [
        { id, title, description, color, createdAt }
      ]
    }
  ]
}
```

Data is persisted to `localStorage` under the key `kanban-local-v1`. Use Export JSON to back up or share your boards.

## License

MIT — Copyright (c) 2026 SEN LLC (SEN 合同会社)

<!-- sen-publish:links -->
## Links

- 🌐 Demo: https://sen.ltd/portfolio/kanban-local/
- 📝 dev.to: https://dev.to/sendotltd/a-local-kanban-board-with-html5-drag-and-drop-and-immutable-board-state-1i20
<!-- /sen-publish:links -->
