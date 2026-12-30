export interface IBookChapter {
  readonly name: string;
  /** The sign on its tab. Without one, the tab has cherries. */
  readonly tab?: string;
}

/** The math book's chapters. Each has PAGES_EACH pages, so on a wide window an open book shows exactly one. */
export const BOOK_CHAPTERS: readonly IBookChapter[] = [
  {name: 'How to play', tab: '★'},
  {name: 'Reading the board', tab: '='},
  {name: 'Order of operations', tab: '×'},
  {name: 'Powers and roots', tab: '√'},
  {name: 'The mystery tile', tab: '?'},
  {name: 'My stickers'},
];
export const PAGES_EACH = 2;
export const PAGE_COUNT = BOOK_CHAPTERS.length * PAGES_EACH;
