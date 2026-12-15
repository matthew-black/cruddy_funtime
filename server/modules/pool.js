// SQLite stand-in for the pg Pool, using Node's built-in sqlite module
// (Node 22.5+, no install needed). It keeps the same API as pg, so the
// routes work unchanged:
//   pool.query(sqlText, sqlValues).then((dbResult) => dbResult.rows)
// Postgres-style $1, $2 placeholders work too.
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

// Set the DB_FILE environment variable to use a different database file
// (the smoke test does this so it never touches your real data).
const DB_FILE = process.env.DB_FILE || path.join(__dirname, '../../lil_crud.sqlite');
const SCHEMA_FILE = path.join(__dirname, '../../database.sql');

const isNew = !fs.existsSync(DB_FILE);
const db = new DatabaseSync(DB_FILE);

if (isNew) {
  db.exec(fs.readFileSync(SCHEMA_FILE, 'utf8'));
  console.log('SQLite database created and seeded from database.sql');
}
console.log('SQLite connected!');

const pool = {
  query(sqlText, sqlValues = []) {
    return new Promise((resolve) => {
      const stmt = db.prepare(sqlText.replace(/\$\d+/g, '?'));
      // SQLite stores booleans as 1/0: turn BOOLEAN columns back into true/false.
      const boolCols = stmt.columns()
        .filter((col) => /bool/i.test(col.type || ''))
        .map((col) => col.name);

      if (stmt.columns().length > 0) {
        const rows = stmt.all(...sqlValues.map(toSqlite));
        for (const row of rows) {
          for (const col of boolCols) {
            if (row[col] !== null) row[col] = Boolean(row[col]);
          }
        }
        resolve({ rows, rowCount: rows.length });
      } else {
        const result = stmt.run(...sqlValues.map(toSqlite));
        resolve({ rows: [], rowCount: Number(result.changes) });
      }
    });
  },
};

function toSqlite(value) {
  return typeof value === 'boolean' ? Number(value) : value;
}

module.exports = pool;
