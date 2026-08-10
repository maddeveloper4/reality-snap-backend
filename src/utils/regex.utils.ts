/**
 * Escapes special regular expression characters in a user-supplied string.
 * Prevents Regular Expression Denial of Service (ReDoS) and injection vulnerabilities.
 */
export const escapeRegExp = (text: string): string => {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Creates a case-insensitive RegExp from a search string safely.
 */
export const createSafeSearchRegExp = (searchQuery: string): RegExp => {
  return new RegExp(escapeRegExp(searchQuery.trim()), 'i');
};
