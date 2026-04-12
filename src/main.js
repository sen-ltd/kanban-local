/**
 * main.js - DOM, events, rendering, and drag-and-drop
 */

import {
  createBoard,
  createCard,
  addColumn,
  removeColumn,
  renameColumn,
  addCard,
  updateCard,
  removeCard,
  moveCard,
  reorderCard,
  findCard,
  searchCards,
  reorderColumn,
} from './kanban.js';

import {
  t,
  getLang,
  setLang,
  CARD_COLORS,
} from './i18n.js';

// ─── State ──────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'kanban-local-v1';

let state = {
  boards: [],
  activeBoardId: null,
  theme: 'light',
  lang: 'ja',
  searchQuery: '',
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      state = { ...state, ...saved };
      setLang(state.lang);
    }
  } catch (e) {
    console.error('Failed to load state', e);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save state', e);
  }
}

function getActiveBoard() {
  return state.boards.find(b => b.id === state.activeBoardId) || null;
}

function updateBoard(newBoard) {
  state.boards = state.boards.map(b => b.id === newBoard.id ? newBoard : b);
  saveState();
}

// ─── Drag & Drop State ───────────────────────────────────────────────────────

const drag = {
  type: null,       // 'card' | 'column'
  cardId: null,
  fromColId: null,
  colIndex: null,   // for column drag
  ghostEl: null,
};

// ─── Render ──────────────────────────────────────────────────────────────────

function render() {
  applyTheme();
  renderTopBar();
  renderBoardContent();
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
}

function renderTopBar() {
  const topBar = document.getElementById('top-bar');
  const board = getActiveBoard();

  topBar.innerHTML = `
    <div class="top-bar-left">
      <span class="app-title" title="${t('appTitle')}">${t('appTitle')}</span>
      <div class="board-selector-wrap">
        <select id="board-selector" aria-label="${t('addBoard')}">
          ${state.boards.map(b => `
            <option value="${b.id}" ${b.id === state.activeBoardId ? 'selected' : ''}>
              ${escHtml(b.name)}
            </option>
          `).join('')}
        </select>
        <button id="btn-add-board" title="${t('addBoard')}" aria-label="${t('addBoard')}">＋</button>
        ${board ? `<button id="btn-rename-board" title="${t('renameBoard')}" aria-label="${t('renameBoard')}">✎</button>` : ''}
        ${board ? `<button id="btn-delete-board" title="${t('deleteBoard')}" aria-label="${t('deleteBoard')}">🗑</button>` : ''}
      </div>
    </div>
    <div class="top-bar-right">
      <div class="search-wrap">
        <input
          type="search"
          id="search-input"
          placeholder="${t('searchPlaceholder')}"
          value="${escHtml(state.searchQuery)}"
          aria-label="${t('searchPlaceholder')}"
        />
        ${state.searchQuery ? `<span class="search-count" id="search-count"></span>` : ''}
      </div>
      <button id="btn-add-col" title="${t('addColumn')}" aria-label="${t('addColumn')}" ${!board ? 'disabled' : ''}>
        ${t('addColumn')}
      </button>
      <button id="btn-export" title="${t('exportJSON')}" aria-label="${t('exportJSON')}" ${!board ? 'disabled' : ''}>
        ↑ JSON
      </button>
      <label class="btn" id="btn-import-label" title="${t('importJSON')}" aria-label="${t('importJSON')}">
        ↓ JSON
        <input type="file" id="import-file-input" accept=".json" style="display:none" />
      </label>
      <button id="btn-theme" title="${t('themeToggle')}" aria-label="${t('themeToggle')}">
        ${state.theme === 'dark' ? '☀️' : '🌙'}
      </button>
      <button id="btn-lang" title="${t('langToggle')}" aria-label="${t('langToggle')}">
        ${t('langToggle')}
      </button>
    </div>
  `;

  bindTopBarEvents();
}

function renderBoardContent() {
  const main = document.getElementById('board-main');
  const board = getActiveBoard();

  if (!board) {
    main.innerHTML = `<div class="empty-state">${t('noBoards')}</div>`;
    return;
  }

  const query = state.searchQuery.trim().toLowerCase();
  const matchingIds = query
    ? new Set(searchCards(board, query).map(r => r.card.id))
    : null;

  main.innerHTML = `
    <div class="columns-container" id="columns-container">
      ${board.columns.map((col, colIdx) => renderColumn(col, colIdx, matchingIds)).join('')}
      <div class="column-add-placeholder" id="column-add-placeholder">
        <button class="btn-add-col-inline" id="btn-add-col-inline">+ ${t('addColumn')}</button>
      </div>
    </div>
  `;

  if (query && matchingIds) {
    const countEl = document.getElementById('search-count');
    if (countEl) {
      countEl.textContent = `${matchingIds.size} ${t('searchResults')}`;
    }
  }

  bindColumnEvents();
}

function renderColumn(col, colIdx, matchingIds) {
  const count = col.cards.length;
  return `
    <div
      class="column"
      data-col-id="${col.id}"
      data-col-idx="${colIdx}"
      draggable="true"
      role="region"
      aria-label="${escHtml(col.name)}"
    >
      <div class="column-header">
        <span class="col-name" data-col-id="${col.id}">${escHtml(col.name)}</span>
        <span class="col-count">${count}</span>
        <button class="btn-col-menu" data-col-id="${col.id}" title="${t('menu')}" aria-label="${t('menu')}">⋯</button>
      </div>
      <div class="col-menu-dropdown hidden" data-col-menu="${col.id}">
        <button class="col-menu-item" data-action="rename-col" data-col-id="${col.id}">${t('renameColumn')}</button>
        <button class="col-menu-item" data-action="delete-col" data-col-id="${col.id}">${t('deleteColumn')}</button>
      </div>
      <div
        class="cards-container"
        data-col-id="${col.id}"
        role="list"
      >
        ${col.cards.map((card, idx) => renderCard(card, col.id, idx, matchingIds)).join('')}
        <div class="card-drop-target" data-col-id="${col.id}" data-card-idx="${col.cards.length}"></div>
      </div>
      <button class="btn-add-card" data-col-id="${col.id}" aria-label="${t('addCard')}">
        + ${t('addCard')}
      </button>
    </div>
  `;
}

function renderCard(card, colId, idx, matchingIds) {
  const dimmed = matchingIds && !matchingIds.has(card.id) ? 'dimmed' : '';
  const colorBar = card.color
    ? `<div class="card-color-bar" style="background:${card.color}"></div>`
    : '';
  const desc = card.description
    ? `<p class="card-desc">${escHtml(card.description)}</p>`
    : '';
  const date = new Date(card.createdAt).toLocaleDateString(
    getLang() === 'ja' ? 'ja-JP' : 'en-US',
    { month: 'short', day: 'numeric' }
  );
  return `
    <div
      class="card ${dimmed}"
      data-card-id="${card.id}"
      data-col-id="${colId}"
      data-card-idx="${idx}"
      draggable="true"
      role="listitem"
      tabindex="0"
      aria-label="${escHtml(card.title)}"
    >
      ${colorBar}
      <div class="card-body">
        <div class="card-title">${escHtml(card.title)}</div>
        ${desc}
        <div class="card-meta">${date}</div>
      </div>
      <div class="card-actions">
        <button class="btn-edit-card" data-card-id="${card.id}" data-col-id="${colId}" title="${t('editCard')}" aria-label="${t('editCard')}">✎</button>
        <button class="btn-delete-card" data-card-id="${card.id}" data-col-id="${colId}" title="${t('deleteCard')}" aria-label="${t('deleteCard')}">🗑</button>
      </div>
    </div>
  `;
}

// ─── Top Bar Events ───────────────────────────────────────────────────────────

function bindTopBarEvents() {
  document.getElementById('board-selector')?.addEventListener('change', e => {
    state.activeBoardId = e.target.value;
    state.searchQuery = '';
    saveState();
    render();
  });

  document.getElementById('btn-add-board')?.addEventListener('click', () => {
    showDialog({
      title: t('addBoard'),
      fields: [{ id: 'name', label: t('boardName'), placeholder: t('newBoard') }],
      onConfirm(values) {
        const name = values.name.trim() || t('newBoard');
        const board = createBoard(name);
        state.boards.push(board);
        state.activeBoardId = board.id;
        state.searchQuery = '';
        saveState();
        render();
      },
    });
  });

  document.getElementById('btn-rename-board')?.addEventListener('click', () => {
    const board = getActiveBoard();
    if (!board) return;
    showDialog({
      title: t('renameBoard'),
      fields: [{ id: 'name', label: t('boardName'), value: board.name }],
      onConfirm(values) {
        const name = values.name.trim() || board.name;
        updateBoard({ ...board, name });
        render();
      },
    });
  });

  document.getElementById('btn-delete-board')?.addEventListener('click', () => {
    const board = getActiveBoard();
    if (!board) return;
    showConfirm(t('confirmDeleteBoard'), () => {
      state.boards = state.boards.filter(b => b.id !== board.id);
      state.activeBoardId = state.boards[0]?.id || null;
      state.searchQuery = '';
      saveState();
      render();
    });
  });

  document.getElementById('btn-add-col')?.addEventListener('click', () => {
    addColumnDialog();
  });

  document.getElementById('btn-add-col-inline')?.addEventListener('click', () => {
    addColumnDialog();
  });

  document.getElementById('btn-export')?.addEventListener('click', () => {
    const board = getActiveBoard();
    if (!board) return;
    const data = JSON.stringify(state, null, 2);
    downloadFile('kanban-export.json', data);
  });

  document.getElementById('import-file-input')?.addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const imported = JSON.parse(ev.target.result);
        if (imported.boards && Array.isArray(imported.boards)) {
          state.boards = imported.boards;
          state.activeBoardId = imported.activeBoardId || imported.boards[0]?.id || null;
          saveState();
          render();
        } else {
          alert(t('importError'));
        }
      } catch {
        alert(t('importError'));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  document.getElementById('btn-theme')?.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState();
    render();
  });

  document.getElementById('btn-lang')?.addEventListener('click', () => {
    const next = getLang() === 'ja' ? 'en' : 'ja';
    setLang(next);
    state.lang = next;
    saveState();
    render();
  });

  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', e => {
      state.searchQuery = e.target.value;
      renderBoardContent();
      const countEl = document.getElementById('search-count');
      if (!state.searchQuery && countEl) countEl.textContent = '';
    });
  }
}

function addColumnDialog() {
  const board = getActiveBoard();
  if (!board) return;
  showDialog({
    title: t('addColumn'),
    fields: [{ id: 'name', label: t('columnName'), placeholder: t('columnName') }],
    onConfirm(values) {
      const name = values.name.trim() || t('columnName');
      updateBoard(addColumn(board, name));
      render();
    },
  });
}

// ─── Column & Card Events ─────────────────────────────────────────────────────

function bindColumnEvents() {
  const container = document.getElementById('columns-container');
  if (!container) return;

  // Column header actions
  container.querySelectorAll('.btn-col-menu').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const colId = btn.dataset.colId;
      closeAllMenus();
      const menu = document.querySelector(`[data-col-menu="${colId}"]`);
      if (menu) menu.classList.toggle('hidden');
    });
  });

  container.querySelectorAll('.col-menu-item').forEach(item => {
    item.addEventListener('click', e => {
      e.stopPropagation();
      const action = item.dataset.action;
      const colId = item.dataset.colId;
      closeAllMenus();
      if (action === 'rename-col') renameColumnDialog(colId);
      if (action === 'delete-col') deleteColumnAction(colId);
    });
  });

  // Double-click column name to rename
  container.querySelectorAll('.col-name').forEach(el => {
    el.addEventListener('dblclick', () => {
      renameColumnDialog(el.dataset.colId);
    });
  });

  // Add card buttons
  container.querySelectorAll('.btn-add-card').forEach(btn => {
    btn.addEventListener('click', () => {
      const colId = btn.dataset.colId;
      addCardDialog(colId);
    });
  });

  // Edit card buttons
  container.querySelectorAll('.btn-edit-card').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      editCardDialog(btn.dataset.colId, btn.dataset.cardId);
    });
  });

  // Delete card buttons
  container.querySelectorAll('.btn-delete-card').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const board = getActiveBoard();
      if (!board) return;
      showConfirm(t('confirmDeleteCard'), () => {
        updateBoard(removeCard(board, btn.dataset.colId, btn.dataset.cardId));
        render();
      });
    });
  });

  // Click to open card edit on card body
  container.querySelectorAll('.card').forEach(el => {
    el.addEventListener('click', e => {
      if (e.target.closest('.card-actions')) return;
      editCardDialog(el.dataset.colId, el.dataset.cardId);
    });
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter') editCardDialog(el.dataset.colId, el.dataset.cardId);
    });
  });

  // Close menus on click outside
  document.addEventListener('click', closeAllMenus);

  // Drag and drop
  setupDragAndDrop(container);
}

function renameColumnDialog(colId) {
  const board = getActiveBoard();
  if (!board) return;
  const col = board.columns.find(c => c.id === colId);
  if (!col) return;
  showDialog({
    title: t('renameColumn'),
    fields: [{ id: 'name', label: t('columnName'), value: col.name }],
    onConfirm(values) {
      const name = values.name.trim() || col.name;
      updateBoard(renameColumn(board, colId, name));
      render();
    },
  });
}

function deleteColumnAction(colId) {
  const board = getActiveBoard();
  if (!board) return;
  showConfirm(t('confirmDeleteColumn'), () => {
    updateBoard(removeColumn(board, colId));
    render();
  });
}

function addCardDialog(colId) {
  showDialog({
    title: t('addCard'),
    fields: [
      { id: 'title', label: t('cardTitle'), placeholder: t('cardTitle') },
      { id: 'description', label: t('cardDescription'), type: 'textarea' },
      { id: 'color', label: t('cardColor'), type: 'color-picker' },
    ],
    onConfirm(values) {
      if (!values.title.trim()) return;
      const board = getActiveBoard();
      if (!board) return;
      const card = createCard(values.title.trim(), {
        description: values.description.trim(),
        color: values.color || null,
      });
      updateBoard(addCard(board, colId, card));
      render();
    },
  });
}

function editCardDialog(colId, cardId) {
  const board = getActiveBoard();
  if (!board) return;
  const result = findCard(board, cardId);
  if (!result) return;
  const { card } = result;
  showDialog({
    title: t('editCard'),
    fields: [
      { id: 'title', label: t('cardTitle'), value: card.title },
      { id: 'description', label: t('cardDescription'), type: 'textarea', value: card.description },
      { id: 'color', label: t('cardColor'), type: 'color-picker', value: card.color },
    ],
    confirmText: t('save'),
    onConfirm(values) {
      if (!values.title.trim()) return;
      updateBoard(updateCard(board, colId, cardId, {
        title: values.title.trim(),
        description: values.description.trim(),
        color: values.color || null,
      }));
      render();
    },
  });
}

// ─── Drag & Drop ──────────────────────────────────────────────────────────────

function setupDragAndDrop(container) {
  // Card drag
  container.querySelectorAll('.card').forEach(el => {
    el.addEventListener('dragstart', onCardDragStart);
    el.addEventListener('dragend', onDragEnd);
  });

  // Column drag
  container.querySelectorAll('.column').forEach(el => {
    el.addEventListener('dragstart', onColumnDragStart);
    el.addEventListener('dragend', onDragEnd);
  });

  // Drop targets (card slots)
  container.querySelectorAll('.card-drop-target').forEach(el => {
    el.addEventListener('dragover', onDropTargetOver);
    el.addEventListener('dragleave', onDropTargetLeave);
    el.addEventListener('drop', onCardDrop);
  });

  // Column drop (drag card over column header, or column over column)
  container.querySelectorAll('.column').forEach(el => {
    el.addEventListener('dragover', onColumnDragOver);
    el.addEventListener('dragleave', onColumnDragLeave);
    el.addEventListener('drop', onColumnDrop);
  });
}

function onCardDragStart(e) {
  const el = e.currentTarget;
  drag.type = 'card';
  drag.cardId = el.dataset.cardId;
  drag.fromColId = el.dataset.colId;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', el.dataset.cardId);
  el.classList.add('dragging');
  // Prevent column drag from firing
  e.stopPropagation();
}

function onColumnDragStart(e) {
  // Only fire if target is column header (not a card)
  if (e.target.closest('.card')) return;
  const el = e.currentTarget;
  drag.type = 'column';
  drag.colIndex = parseInt(el.dataset.colIdx, 10);
  drag.fromColId = el.dataset.colId;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', el.dataset.colId);
  el.classList.add('dragging');
}

function onDragEnd(e) {
  e.currentTarget.classList.remove('dragging');
  document.querySelectorAll('.drop-active').forEach(el => el.classList.remove('drop-active'));
  drag.type = null;
  drag.cardId = null;
  drag.fromColId = null;
  drag.colIndex = null;
}

function onDropTargetOver(e) {
  if (drag.type !== 'card') return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  e.currentTarget.classList.add('drop-active');
}

function onDropTargetLeave(e) {
  e.currentTarget.classList.remove('drop-active');
}

function onCardDrop(e) {
  e.preventDefault();
  e.stopPropagation();
  e.currentTarget.classList.remove('drop-active');
  if (drag.type !== 'card' || !drag.cardId) return;

  const toColId = e.currentTarget.dataset.colId;
  const toIndex = parseInt(e.currentTarget.dataset.cardIdx, 10);
  const board = getActiveBoard();
  if (!board) return;

  if (drag.fromColId === toColId) {
    // Same column - find current index
    const col = board.columns.find(c => c.id === toColId);
    if (!col) return;
    const fromIndex = col.cards.findIndex(c => c.id === drag.cardId);
    if (fromIndex === -1) return;
    const adjustedTo = toIndex > fromIndex ? toIndex - 1 : toIndex;
    if (fromIndex !== adjustedTo) {
      updateBoard(reorderCard(board, toColId, fromIndex, adjustedTo));
      render();
    }
  } else {
    updateBoard(moveCard(board, drag.fromColId, drag.cardId, toColId, toIndex));
    render();
  }
}

function onColumnDragOver(e) {
  if (drag.type !== 'column') return;
  if (e.currentTarget.dataset.colId === drag.fromColId) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  e.currentTarget.classList.add('drop-active');
}

function onColumnDragLeave(e) {
  e.currentTarget.classList.remove('drop-active');
}

function onColumnDrop(e) {
  e.preventDefault();
  e.currentTarget.classList.remove('drop-active');
  if (drag.type !== 'column') return;
  const toColId = e.currentTarget.dataset.colId;
  if (toColId === drag.fromColId) return;
  const board = getActiveBoard();
  if (!board) return;
  const toIndex = board.columns.findIndex(c => c.id === toColId);
  if (toIndex === -1) return;
  updateBoard(reorderColumn(board, drag.colIndex, toIndex));
  render();
}

// ─── Dialog ───────────────────────────────────────────────────────────────────

function showDialog({ title, fields, confirmText, onConfirm }) {
  closeDialog();
  const overlay = document.createElement('div');
  overlay.id = 'dialog-overlay';
  overlay.className = 'dialog-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', title);

  const colorOptions = CARD_COLORS.map(c => `
    <label class="color-option" title="${t('colors.' + c.id)}">
      <input type="radio" name="color-picker" value="${c.value || ''}" />
      <span class="color-swatch" style="background:${c.value || 'transparent'}" data-id="${c.id}"></span>
    </label>
  `).join('');

  const fieldsHtml = fields.map(f => {
    if (f.type === 'textarea') {
      return `
        <label class="dialog-label">
          ${f.label}
          <textarea id="dlg-${f.id}" class="dialog-input" rows="3">${escHtml(f.value || '')}</textarea>
        </label>`;
    }
    if (f.type === 'color-picker') {
      const selectedVal = f.value || '';
      return `
        <div class="dialog-label">
          ${f.label}
          <div class="color-picker-row">
            ${CARD_COLORS.map(c => `
              <label class="color-option" title="${t('colors.' + c.id)}">
                <input type="radio" name="color-picker" value="${c.value || ''}" ${(c.value || '') === selectedVal ? 'checked' : ''} />
                <span class="color-swatch ${c.value === null ? 'swatch-none' : ''}" style="background:${c.value || 'transparent'}"></span>
              </label>
            `).join('')}
          </div>
        </div>`;
    }
    return `
      <label class="dialog-label">
        ${f.label}
        <input id="dlg-${f.id}" class="dialog-input" type="text" value="${escHtml(f.value || '')}" placeholder="${escHtml(f.placeholder || '')}" />
      </label>`;
  }).join('');

  overlay.innerHTML = `
    <div class="dialog">
      <div class="dialog-header">
        <h2 class="dialog-title">${escHtml(title)}</h2>
        <button class="dialog-close" aria-label="${t('close')}">✕</button>
      </div>
      <div class="dialog-body">
        ${fieldsHtml}
      </div>
      <div class="dialog-footer">
        <button class="btn btn-secondary" id="dlg-cancel">${t('cancel')}</button>
        <button class="btn btn-primary" id="dlg-confirm">${confirmText || t('save')}</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  // Focus first input
  const firstInput = overlay.querySelector('input[type="text"], textarea');
  if (firstInput) firstInput.focus();

  overlay.querySelector('.dialog-close').addEventListener('click', closeDialog);
  overlay.querySelector('#dlg-cancel').addEventListener('click', closeDialog);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeDialog(); });

  overlay.querySelector('#dlg-confirm').addEventListener('click', () => {
    const values = {};
    fields.forEach(f => {
      if (f.type === 'color-picker') {
        const checked = overlay.querySelector('input[name="color-picker"]:checked');
        values[f.id] = checked ? (checked.value || null) : null;
      } else if (f.type === 'textarea') {
        values[f.id] = overlay.querySelector(`#dlg-${f.id}`).value;
      } else {
        values[f.id] = overlay.querySelector(`#dlg-${f.id}`)?.value || '';
      }
    });
    closeDialog();
    onConfirm(values);
  });

  // Enter to confirm on text inputs
  overlay.querySelectorAll('input[type="text"]').forEach(input => {
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') overlay.querySelector('#dlg-confirm').click();
    });
  });

  // Escape to close
  const onKeydown = e => {
    if (e.key === 'Escape') { closeDialog(); document.removeEventListener('keydown', onKeydown); }
  };
  document.addEventListener('keydown', onKeydown);
}

function showConfirm(message, onConfirm) {
  closeDialog();
  const overlay = document.createElement('div');
  overlay.id = 'dialog-overlay';
  overlay.className = 'dialog-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');

  overlay.innerHTML = `
    <div class="dialog dialog-sm">
      <div class="dialog-body">
        <p>${escHtml(message)}</p>
      </div>
      <div class="dialog-footer">
        <button class="btn btn-secondary" id="dlg-cancel">${t('cancel')}</button>
        <button class="btn btn-danger" id="dlg-confirm">${t('delete')}</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  overlay.querySelector('#dlg-confirm').focus();
  overlay.querySelector('#dlg-cancel').addEventListener('click', closeDialog);
  overlay.querySelector('#dlg-confirm').addEventListener('click', () => {
    closeDialog();
    onConfirm();
  });
  overlay.addEventListener('click', e => { if (e.target === overlay) closeDialog(); });

  const onKeydown = e => {
    if (e.key === 'Escape') { closeDialog(); document.removeEventListener('keydown', onKeydown); }
  };
  document.addEventListener('keydown', onKeydown);
}

function closeDialog() {
  const existing = document.getElementById('dialog-overlay');
  if (existing) existing.remove();
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function closeAllMenus() {
  document.querySelectorAll('.col-menu-dropdown').forEach(m => m.classList.add('hidden'));
}

function escHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function downloadFile(filename, content) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ─── Init ─────────────────────────────────────────────────────────────────────

function init() {
  loadState();

  // Seed default board if none
  if (state.boards.length === 0) {
    const board = createBoard(getLang() === 'ja' ? 'マイボード' : 'My Board');
    state.boards = [board];
    state.activeBoardId = board.id;
    saveState();
  }

  render();
}

document.addEventListener('DOMContentLoaded', init);
