/**
 * kanban.js - Pure state management for Kanban board
 * All functions are immutable and return new state objects.
 */

export function generateId(prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Create a new board with default columns.
 * @param {string} name
 * @returns {object} board
 */
export function createBoard(name = 'New Board') {
  return {
    id: generateId('board'),
    name,
    columns: [
      { id: generateId('col'), name: 'To Do', cards: [] },
      { id: generateId('col'), name: 'Doing', cards: [] },
      { id: generateId('col'), name: 'Done', cards: [] },
    ],
    createdAt: new Date().toISOString(),
  };
}

/**
 * Create a new card object.
 * @param {string} title
 * @param {object} [opts]
 * @returns {object} card
 */
export function createCard(title, opts = {}) {
  return {
    id: generateId('card'),
    title,
    description: opts.description || '',
    color: opts.color || null,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Add a column to the board.
 * @param {object} board
 * @param {string} name
 * @returns {object} new board
 */
export function addColumn(board, name) {
  return {
    ...board,
    columns: [
      ...board.columns,
      { id: generateId('col'), name, cards: [] },
    ],
  };
}

/**
 * Remove a column by id.
 * @param {object} board
 * @param {string} columnId
 * @returns {object} new board
 */
export function removeColumn(board, columnId) {
  return {
    ...board,
    columns: board.columns.filter(c => c.id !== columnId),
  };
}

/**
 * Rename a column.
 * @param {object} board
 * @param {string} columnId
 * @param {string} name
 * @returns {object} new board
 */
export function renameColumn(board, columnId, name) {
  return {
    ...board,
    columns: board.columns.map(c =>
      c.id === columnId ? { ...c, name } : c
    ),
  };
}

/**
 * Add a card to a column.
 * @param {object} board
 * @param {string} columnId
 * @param {object} card
 * @returns {object} new board
 */
export function addCard(board, columnId, card) {
  return {
    ...board,
    columns: board.columns.map(c =>
      c.id === columnId
        ? { ...c, cards: [...c.cards, card] }
        : c
    ),
  };
}

/**
 * Update a card's fields.
 * @param {object} board
 * @param {string} columnId
 * @param {string} cardId
 * @param {object} updates
 * @returns {object} new board
 */
export function updateCard(board, columnId, cardId, updates) {
  return {
    ...board,
    columns: board.columns.map(c =>
      c.id === columnId
        ? {
            ...c,
            cards: c.cards.map(card =>
              card.id === cardId ? { ...card, ...updates } : card
            ),
          }
        : c
    ),
  };
}

/**
 * Remove a card from a column.
 * @param {object} board
 * @param {string} columnId
 * @param {string} cardId
 * @returns {object} new board
 */
export function removeCard(board, columnId, cardId) {
  return {
    ...board,
    columns: board.columns.map(c =>
      c.id === columnId
        ? { ...c, cards: c.cards.filter(card => card.id !== cardId) }
        : c
    ),
  };
}

/**
 * Move a card from one column to another at a specific index.
 * @param {object} board
 * @param {string} fromColId
 * @param {string} cardId
 * @param {string} toColId
 * @param {number} toIndex - insertion index in destination column
 * @returns {object} new board
 */
export function moveCard(board, fromColId, cardId, toColId, toIndex) {
  // Find the card
  const fromCol = board.columns.find(c => c.id === fromColId);
  if (!fromCol) return board;
  const card = fromCol.cards.find(c => c.id === cardId);
  if (!card) return board;

  // Remove from source
  let columns = board.columns.map(c =>
    c.id === fromColId
      ? { ...c, cards: c.cards.filter(ca => ca.id !== cardId) }
      : c
  );

  // Insert into destination
  columns = columns.map(c => {
    if (c.id !== toColId) return c;
    const cards = [...c.cards];
    const clampedIndex = Math.max(0, Math.min(toIndex, cards.length));
    cards.splice(clampedIndex, 0, card);
    return { ...c, cards };
  });

  return { ...board, columns };
}

/**
 * Reorder a card within the same column.
 * @param {object} board
 * @param {string} columnId
 * @param {number} fromIndex
 * @param {number} toIndex
 * @returns {object} new board
 */
export function reorderCard(board, columnId, fromIndex, toIndex) {
  return {
    ...board,
    columns: board.columns.map(c => {
      if (c.id !== columnId) return c;
      const cards = [...c.cards];
      if (fromIndex < 0 || fromIndex >= cards.length) return c;
      if (toIndex < 0 || toIndex >= cards.length) return c;
      const [moved] = cards.splice(fromIndex, 1);
      cards.splice(toIndex, 0, moved);
      return { ...c, cards };
    }),
  };
}

/**
 * Find a card by id across all columns.
 * @param {object} board
 * @param {string} cardId
 * @returns {{ column: object, card: object, index: number } | null}
 */
export function findCard(board, cardId) {
  for (const column of board.columns) {
    const index = column.cards.findIndex(c => c.id === cardId);
    if (index !== -1) {
      return { column, card: column.cards[index], index };
    }
  }
  return null;
}

/**
 * Search cards by title or description (case-insensitive).
 * @param {object} board
 * @param {string} query
 * @returns {Array<{ column: object, card: object, index: number }>}
 */
export function searchCards(board, query) {
  if (!query || query.trim() === '') return [];
  const q = query.toLowerCase().trim();
  const results = [];
  for (const column of board.columns) {
    column.cards.forEach((card, index) => {
      if (
        card.title.toLowerCase().includes(q) ||
        card.description.toLowerCase().includes(q)
      ) {
        results.push({ column, card, index });
      }
    });
  }
  return results;
}

/**
 * Reorder columns.
 * @param {object} board
 * @param {number} fromIndex
 * @param {number} toIndex
 * @returns {object} new board
 */
export function reorderColumn(board, fromIndex, toIndex) {
  const columns = [...board.columns];
  if (fromIndex < 0 || fromIndex >= columns.length) return board;
  if (toIndex < 0 || toIndex >= columns.length) return board;
  const [moved] = columns.splice(fromIndex, 1);
  columns.splice(toIndex, 0, moved);
  return { ...board, columns };
}
