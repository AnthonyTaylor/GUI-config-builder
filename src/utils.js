let idCounter = 1;
export const uid = (prefix) => `${prefix}-${idCounter++}`;

export const indent = (n) => "  ".repeat(n);