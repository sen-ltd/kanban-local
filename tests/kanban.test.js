/**
 * kanban.test.js - Tests for kanban.js pure logic
 * Run with: node --test tests/kanban.test.js
 */

import { strict as assert } from 'assert';
import { describe, it } from 'node:test';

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
  reorderColumn,
  findCard,
  searchCards,
} from '../src/kanban.js';

// ─── createBoard ─────────────────────────────────────────────────────────────

describe('createBoard', () => {
  it('creates a board with default 3 columns', () => {
    const board = createBoard('Test');
    assert.equal(board.columns.length, 3);
  });

  it('default columns are To Do, Doing, Done', () => {
    const board = createBoard('Test');
    assert.equal(board.columns[0].name, 'To Do');
    assert.equal(board.columns[1].name, 'Doing');
    assert.equal(board.columns[2].name, 'Done');
  });

  it('each column starts with zero cards', () => {
    const board = createBoard('Test');
    board.columns.forEach(col => assert.equal(col.cards.length, 0));
  });

  it('board has a unique id', () => {
    const b1 = createBoard('A');
    const b2 = createBoard('B');
    assert.notEqual(b1.id, b2.id);
  });

  it('board name is set correctly', () => {
    const board = createBoard('My Board');
    assert.equal(board.name, 'My Board');
  });
});

// ─── addColumn ────────────────────────────────────────────────────────────────

describe('addColumn', () => {
  it('adds a column to the board', () => {
    const board = createBoard('B');
    const next = addColumn(board, 'Review');
    assert.equal(next.columns.length, 4);
    assert.equal(next.columns[3].name, 'Review');
  });

  it('returns new board object (immutable)', () => {
    const board = createBoard('B');
    const next = addColumn(board, 'Review');
    assert.notEqual(next, board);
    assert.equal(board.columns.length, 3);
  });

  it('new column starts with empty cards array', () => {
    const board = createBoard('B');
    const next = addColumn(board, 'Review');
    assert.equal(next.columns[3].cards.length, 0);
  });
});

// ─── removeColumn ─────────────────────────────────────────────────────────────

describe('removeColumn', () => {
  it('removes a column by id', () => {
    const board = createBoard('B');
    const colId = board.columns[0].id;
    const next = removeColumn(board, colId);
    assert.equal(next.columns.length, 2);
    assert.ok(!next.columns.find(c => c.id === colId));
  });

  it('is immutable', () => {
    const board = createBoard('B');
    const colId = board.columns[0].id;
    removeColumn(board, colId);
    assert.equal(board.columns.length, 3);
  });

  it('removes a column that contains cards', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    board = addCard(board, colId, createCard('C1'));
    board = addCard(board, colId, createCard('C2'));
    const next = removeColumn(board, colId);
    assert.equal(next.columns.length, 2);
    assert.ok(!next.columns.find(c => c.id === colId));
  });
});

// ─── renameColumn ─────────────────────────────────────────────────────────────

describe('renameColumn', () => {
  it('renames the column', () => {
    const board = createBoard('B');
    const colId = board.columns[1].id;
    const next = renameColumn(board, colId, 'In Progress');
    assert.equal(next.columns[1].name, 'In Progress');
  });

  it('is immutable', () => {
    const board = createBoard('B');
    const colId = board.columns[1].id;
    renameColumn(board, colId, 'In Progress');
    assert.equal(board.columns[1].name, 'Doing');
  });

  it('does not change other columns', () => {
    const board = createBoard('B');
    const colId = board.columns[1].id;
    const next = renameColumn(board, colId, 'In Progress');
    assert.equal(next.columns[0].name, 'To Do');
    assert.equal(next.columns[2].name, 'Done');
  });
});

// ─── addCard ──────────────────────────────────────────────────────────────────

describe('addCard', () => {
  it('adds a card to the specified column', () => {
    const board = createBoard('B');
    const colId = board.columns[0].id;
    const card = createCard('Task 1');
    const next = addCard(board, colId, card);
    assert.equal(next.columns[0].cards.length, 1);
    assert.equal(next.columns[0].cards[0].title, 'Task 1');
  });

  it('is immutable', () => {
    const board = createBoard('B');
    const colId = board.columns[0].id;
    addCard(board, colId, createCard('Task 1'));
    assert.equal(board.columns[0].cards.length, 0);
  });

  it('appends to the end of cards list', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    board = addCard(board, colId, createCard('First'));
    board = addCard(board, colId, createCard('Second'));
    assert.equal(board.columns[0].cards[1].title, 'Second');
  });
});

// ─── updateCard ───────────────────────────────────────────────────────────────

describe('updateCard', () => {
  it('updates card fields', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    const card = createCard('Original');
    board = addCard(board, colId, card);
    const next = updateCard(board, colId, card.id, { title: 'Updated', color: '#ff0000' });
    assert.equal(next.columns[0].cards[0].title, 'Updated');
    assert.equal(next.columns[0].cards[0].color, '#ff0000');
  });

  it('is immutable', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    const card = createCard('Original');
    board = addCard(board, colId, card);
    updateCard(board, colId, card.id, { title: 'Changed' });
    assert.equal(board.columns[0].cards[0].title, 'Original');
  });

  it('preserves other card fields', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    const card = createCard('Title', { description: 'Desc' });
    board = addCard(board, colId, card);
    const next = updateCard(board, colId, card.id, { title: 'New Title' });
    assert.equal(next.columns[0].cards[0].description, 'Desc');
  });
});

// ─── removeCard ───────────────────────────────────────────────────────────────

describe('removeCard', () => {
  it('removes a card from the column', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    const card = createCard('Task');
    board = addCard(board, colId, card);
    const next = removeCard(board, colId, card.id);
    assert.equal(next.columns[0].cards.length, 0);
  });

  it('removes the last card in a column', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    const card = createCard('Only Card');
    board = addCard(board, colId, card);
    assert.equal(board.columns[0].cards.length, 1);
    const next = removeCard(board, colId, card.id);
    assert.equal(next.columns[0].cards.length, 0);
  });

  it('is immutable', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    const card = createCard('Task');
    board = addCard(board, colId, card);
    removeCard(board, colId, card.id);
    assert.equal(board.columns[0].cards.length, 1);
  });
});

// ─── moveCard ─────────────────────────────────────────────────────────────────

describe('moveCard', () => {
  it('moves a card between columns', () => {
    let board = createBoard('B');
    const col0 = board.columns[0].id;
    const col1 = board.columns[1].id;
    const card = createCard('Move me');
    board = addCard(board, col0, card);
    const next = moveCard(board, col0, card.id, col1, 0);
    assert.equal(next.columns[0].cards.length, 0);
    assert.equal(next.columns[1].cards.length, 1);
    assert.equal(next.columns[1].cards[0].id, card.id);
  });

  it('inserts at specified index in destination', () => {
    let board = createBoard('B');
    const col0 = board.columns[0].id;
    const col1 = board.columns[1].id;
    const a = createCard('A');
    const b = createCard('B');
    const moving = createCard('Moving');
    board = addCard(board, col0, moving);
    board = addCard(board, col1, a);
    board = addCard(board, col1, b);
    const next = moveCard(board, col0, moving.id, col1, 1);
    assert.equal(next.columns[1].cards[0].title, 'A');
    assert.equal(next.columns[1].cards[1].title, 'Moving');
    assert.equal(next.columns[1].cards[2].title, 'B');
  });

  it('preserves card order in destination', () => {
    let board = createBoard('B');
    const col0 = board.columns[0].id;
    const col1 = board.columns[1].id;
    const c1 = createCard('C1');
    const c2 = createCard('C2');
    const c3 = createCard('C3');
    board = addCard(board, col1, c1);
    board = addCard(board, col1, c2);
    board = addCard(board, col0, c3);
    const next = moveCard(board, col0, c3.id, col1, 2);
    assert.equal(next.columns[1].cards[0].title, 'C1');
    assert.equal(next.columns[1].cards[1].title, 'C2');
    assert.equal(next.columns[1].cards[2].title, 'C3');
  });

  it('is immutable', () => {
    let board = createBoard('B');
    const col0 = board.columns[0].id;
    const col1 = board.columns[1].id;
    const card = createCard('X');
    board = addCard(board, col0, card);
    moveCard(board, col0, card.id, col1, 0);
    assert.equal(board.columns[0].cards.length, 1);
    assert.equal(board.columns[1].cards.length, 0);
  });
});

// ─── reorderCard ──────────────────────────────────────────────────────────────

describe('reorderCard', () => {
  it('reorders cards within a column', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    const a = createCard('A');
    const b = createCard('B');
    const c = createCard('C');
    board = addCard(board, colId, a);
    board = addCard(board, colId, b);
    board = addCard(board, colId, c);
    const next = reorderCard(board, colId, 0, 2);
    assert.equal(next.columns[0].cards[0].title, 'B');
    assert.equal(next.columns[0].cards[1].title, 'C');
    assert.equal(next.columns[0].cards[2].title, 'A');
  });

  it('is immutable', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    const a = createCard('A');
    const b = createCard('B');
    board = addCard(board, colId, a);
    board = addCard(board, colId, b);
    reorderCard(board, colId, 0, 1);
    assert.equal(board.columns[0].cards[0].title, 'A');
  });

  it('handles out-of-bounds indices gracefully', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    board = addCard(board, colId, createCard('A'));
    const next = reorderCard(board, colId, 5, 0);
    assert.equal(next.columns[0].cards.length, 1);
  });
});

// ─── findCard ─────────────────────────────────────────────────────────────────

describe('findCard', () => {
  it('finds a card by id', () => {
    let board = createBoard('B');
    const colId = board.columns[1].id;
    const card = createCard('Find me');
    board = addCard(board, colId, card);
    const result = findCard(board, card.id);
    assert.ok(result);
    assert.equal(result.card.id, card.id);
    assert.equal(result.column.id, colId);
    assert.equal(result.index, 0);
  });

  it('returns correct index', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    const c1 = createCard('First');
    const c2 = createCard('Second');
    board = addCard(board, colId, c1);
    board = addCard(board, colId, c2);
    const result = findCard(board, c2.id);
    assert.equal(result.index, 1);
  });

  it('returns null if card not found', () => {
    const board = createBoard('B');
    assert.equal(findCard(board, 'nonexistent'), null);
  });
});

// ─── searchCards ──────────────────────────────────────────────────────────────

describe('searchCards', () => {
  it('finds cards by title', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    board = addCard(board, colId, createCard('Deploy app'));
    board = addCard(board, colId, createCard('Write tests'));
    const results = searchCards(board, 'deploy');
    assert.equal(results.length, 1);
    assert.equal(results[0].card.title, 'Deploy app');
  });

  it('finds cards by description', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    board = addCard(board, colId, createCard('Task', { description: 'Fix the database bug' }));
    const results = searchCards(board, 'database');
    assert.equal(results.length, 1);
  });

  it('is case-insensitive', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    board = addCard(board, colId, createCard('Important Task'));
    const results = searchCards(board, 'important');
    assert.equal(results.length, 1);
  });

  it('returns empty array for no matches', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    board = addCard(board, colId, createCard('Task'));
    const results = searchCards(board, 'xyz-nonexistent');
    assert.equal(results.length, 0);
  });

  it('returns empty array for empty query', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    board = addCard(board, colId, createCard('Task'));
    assert.equal(searchCards(board, '').length, 0);
    assert.equal(searchCards(board, '   ').length, 0);
  });

  it('finds matches across multiple columns', () => {
    let board = createBoard('B');
    const col0 = board.columns[0].id;
    const col1 = board.columns[1].id;
    board = addCard(board, col0, createCard('alpha task'));
    board = addCard(board, col1, createCard('alpha review'));
    const results = searchCards(board, 'alpha');
    assert.equal(results.length, 2);
  });
});

// ─── reorderColumn ────────────────────────────────────────────────────────────

describe('reorderColumn', () => {
  it('reorders columns', () => {
    const board = createBoard('B');
    const names = board.columns.map(c => c.name);
    const next = reorderColumn(board, 0, 2);
    assert.equal(next.columns[0].name, names[1]);
    assert.equal(next.columns[1].name, names[2]);
    assert.equal(next.columns[2].name, names[0]);
  });

  it('is immutable', () => {
    const board = createBoard('B');
    const original0Name = board.columns[0].name;
    reorderColumn(board, 0, 2);
    assert.equal(board.columns[0].name, original0Name);
  });
});

// ─── Edge Cases ───────────────────────────────────────────────────────────────

describe('edge cases', () => {
  it('moveCard to same column at same position is a no-op effectively', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    const card = createCard('Same');
    board = addCard(board, colId, card);
    const next = moveCard(board, colId, card.id, colId, 0);
    assert.equal(next.columns[0].cards.length, 1);
    assert.equal(next.columns[0].cards[0].id, card.id);
  });

  it('moveCard with non-existent fromColId returns original board', () => {
    let board = createBoard('B');
    const colId = board.columns[0].id;
    const card = createCard('X');
    board = addCard(board, colId, card);
    const next = moveCard(board, 'nonexistent', card.id, colId, 0);
    assert.equal(next.columns[0].cards.length, 1);
  });

  it('addCard to non-existent column does not add card', () => {
    const board = createBoard('B');
    const next = addCard(board, 'nonexistent-col', createCard('X'));
    const total = next.columns.reduce((s, c) => s + c.cards.length, 0);
    assert.equal(total, 0);
  });

  it('createCard sets createdAt', () => {
    const card = createCard('Test');
    assert.ok(card.createdAt);
    assert.ok(!isNaN(new Date(card.createdAt).getTime()));
  });

  it('createCard with options sets description and color', () => {
    const card = createCard('X', { description: 'Desc', color: '#ff0000' });
    assert.equal(card.description, 'Desc');
    assert.equal(card.color, '#ff0000');
  });
});
