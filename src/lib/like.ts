/** Escapes %, _ and \ so user text is matched literally inside an ilike pattern. */
export const escapeLike = (value: string) => value.replace(/[\\%_]/g, (char) => `\\${char}`);
