/**
 * i18n.js - Japanese/English translations
 */

export const TRANSLATIONS = {
  ja: {
    appTitle: 'Kanban',
    newBoard: '新しいボード',
    addBoard: 'ボード追加',
    deleteBoard: 'ボード削除',
    renameBoard: 'ボード名変更',
    addColumn: '列追加',
    deleteColumn: '列削除',
    renameColumn: '列名変更',
    addCard: 'カード追加',
    editCard: 'カード編集',
    deleteCard: 'カード削除',
    save: '保存',
    cancel: 'キャンセル',
    delete: '削除',
    cardTitle: 'タイトル',
    cardDescription: '説明（任意）',
    cardColor: 'カラーラベル',
    searchPlaceholder: 'カードを検索...',
    exportJSON: 'JSONエクスポート',
    importJSON: 'JSONインポート',
    themeToggle: 'テーマ切替',
    langToggle: 'EN',
    confirmDeleteBoard: 'このボードを削除しますか？',
    confirmDeleteColumn: 'この列（カードも含む）を削除しますか？',
    confirmDeleteCard: 'このカードを削除しますか？',
    noBoards: 'ボードがありません。新しいボードを作成してください。',
    boardName: 'ボード名',
    columnName: '列名',
    cards: '枚',
    createdAt: '作成日',
    importSuccess: 'インポート成功',
    importError: 'インポートに失敗しました。有効なJSONファイルを選択してください。',
    untitled: '無題',
    searchResults: '件一致',
    noResults: '一致なし',
    menu: 'メニュー',
    close: '閉じる',
    editBoardName: 'ボード名を編集',
    editColumnName: '列名を編集',
    colors: {
      none: 'なし',
      red: '赤',
      orange: 'オレンジ',
      yellow: '黄',
      green: '緑',
      blue: '青',
      purple: '紫',
    },
  },
  en: {
    appTitle: 'Kanban',
    newBoard: 'New Board',
    addBoard: 'Add Board',
    deleteBoard: 'Delete Board',
    renameBoard: 'Rename Board',
    addColumn: 'Add Column',
    deleteColumn: 'Delete Column',
    renameColumn: 'Rename Column',
    addCard: 'Add Card',
    editCard: 'Edit Card',
    deleteCard: 'Delete Card',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    cardTitle: 'Title',
    cardDescription: 'Description (optional)',
    cardColor: 'Color Label',
    searchPlaceholder: 'Search cards...',
    exportJSON: 'Export JSON',
    importJSON: 'Import JSON',
    themeToggle: 'Toggle Theme',
    langToggle: 'JA',
    confirmDeleteBoard: 'Delete this board?',
    confirmDeleteColumn: 'Delete this column and all its cards?',
    confirmDeleteCard: 'Delete this card?',
    noBoards: 'No boards. Create a new board to get started.',
    boardName: 'Board Name',
    columnName: 'Column Name',
    cards: 'cards',
    createdAt: 'Created',
    importSuccess: 'Import successful',
    importError: 'Import failed. Please select a valid JSON file.',
    untitled: 'Untitled',
    searchResults: 'match(es)',
    noResults: 'No results',
    menu: 'Menu',
    close: 'Close',
    editBoardName: 'Edit board name',
    editColumnName: 'Edit column name',
    colors: {
      none: 'None',
      red: 'Red',
      orange: 'Orange',
      yellow: 'Yellow',
      green: 'Green',
      blue: 'Blue',
      purple: 'Purple',
    },
  },
};

export const DEFAULT_COLUMN_NAMES = {
  ja: ['To Do', 'Doing', 'Done'],
  en: ['To Do', 'Doing', 'Done'],
};

export const CARD_COLORS = [
  { id: 'none', value: null },
  { id: 'red', value: '#ef4444' },
  { id: 'orange', value: '#f97316' },
  { id: 'yellow', value: '#eab308' },
  { id: 'green', value: '#22c55e' },
  { id: 'blue', value: '#3b82f6' },
  { id: 'purple', value: '#a855f7' },
];

let currentLang = 'ja';

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  if (TRANSLATIONS[lang]) {
    currentLang = lang;
  }
}

export function t(key) {
  const keys = key.split('.');
  let val = TRANSLATIONS[currentLang];
  for (const k of keys) {
    if (val == null) return key;
    val = val[k];
  }
  return val != null ? val : key;
}
