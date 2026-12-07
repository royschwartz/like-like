// The kind tables (ARCHITECTURE.md 4.3): rows keyed by a kind key, lowerCamelCase. A row holds
// numbers and look data, never words: its words are in its owner's text file under the same key.
// Every table any system fills exists from the start, empty until someone defines rows in it.

export const KINDS = {
  terrain: {},
  passages: {},
  rooms: {},
  tendencies: {},
  items: {},
  creatures: {},
  materials: {},
  lords: {},
  acts: {},
  conditions: {},
  gases: {},
  waters: {},
};

// Rows into a table, each { key, ... }. A key defined twice is an error.
export function defineKinds(table, rows) {
  const into = (KINDS[table] ??= {});
  for (const row of rows) {
    if (!row || typeof row.key !== 'string') throw new Error(`a row of ${table} has no key`);
    if (into[row.key]) throw new Error(`${table}.${row.key} is defined twice`);
    into[row.key] = { ...row };
  }
}
