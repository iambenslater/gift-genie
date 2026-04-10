import initSqlJs from 'sql.js';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, 'gift-genie.db');

let db;

async function initDb() {
  const SQL = await initSqlJs();

  if (existsSync(DB_PATH)) {
    const buffer = readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS gift_searches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_email TEXT NOT NULL,
      recipient_name TEXT NOT NULL,
      recipient_age INTEGER,
      occasion TEXT NOT NULL,
      interests TEXT NOT NULL,
      budget_min INTEGER,
      budget_max INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS gift_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      search_id INTEGER REFERENCES gift_searches(id),
      upid TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      price_min REAL,
      price_max REAL,
      currency TEXT DEFAULT 'AUD',
      image_url TEXT,
      merchant_name TEXT,
      checkout_url TEXT,
      variant_id TEXT,
      shop_id TEXT,
      saved INTEGER DEFAULT 0,
      purchased INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS gift_shares (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      share_token TEXT UNIQUE NOT NULL,
      search_id INTEGER REFERENCES gift_searches(id),
      user_email TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  save();
  return db;
}

function save() {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    writeFileSync(DB_PATH, buffer);
  }
}

// Wrapper to match better-sqlite3's synchronous API
const dbProxy = {
  prepare(sql) {
    return {
      run(...params) {
        db.run(sql, params);
        save();
        const lastId = db.exec('SELECT last_insert_rowid() as id')[0]?.values[0][0];
        return { lastInsertRowid: lastId, changes: db.getRowsModified() };
      },
      get(...params) {
        const stmt = db.prepare(sql);
        stmt.bind(params);
        if (stmt.step()) {
          const cols = stmt.getColumnNames();
          const vals = stmt.get();
          stmt.free();
          const row = {};
          cols.forEach((c, i) => (row[c] = vals[i]));
          return row;
        }
        stmt.free();
        return undefined;
      },
      all(...params) {
        const results = [];
        const stmt = db.prepare(sql);
        stmt.bind(params);
        while (stmt.step()) {
          const cols = stmt.getColumnNames();
          const vals = stmt.get();
          const row = {};
          cols.forEach((c, i) => (row[c] = vals[i]));
          results.push(row);
        }
        stmt.free();
        return results;
      },
    };
  },
  transaction(fn) {
    return (...args) => {
      db.run('BEGIN');
      try {
        fn(...args);
        db.run('COMMIT');
        save();
      } catch (e) {
        db.run('ROLLBACK');
        throw e;
      }
    };
  },
};

await initDb();

export default dbProxy;
