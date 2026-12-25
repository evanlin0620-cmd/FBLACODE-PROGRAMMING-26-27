/** The form text is searched in: lower case, no accents, so "nguyen" finds "Nguyễn". */
export const fold = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[đłø]/g, (c) => ({ đ: 'd', ł: 'l', ø: 'o' })[c]!) // letters of their own, which NFD leaves whole
