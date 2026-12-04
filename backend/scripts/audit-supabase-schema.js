#!/usr/bin/env node
/**
 * Audita todas las columnas definidas en backend/db/migrations/001..015*.sql
 * contra las columnas reales en `app_private` de Supabase PostgreSQL
 * y reporta cualquier tabla o columna faltante.
 */
const fs = require('node:fs');
const path = require('node:path');
const { query } = require('../src/shared/config/database');

function parseExpectedColumns(migrationsDir) {
  const files = fs.readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql') && !f.endsWith('.postgres.sql'))
    .sort();

  const expected = new Map(); // table -> Set(columns)

  for (const file of files) {
    const raw = fs.readFileSync(path.join(migrationsDir, file), 'utf8')
      .replace(/--[^\n]*/g, '');

    // CREATE TABLE [IF NOT EXISTS] tbl ( ... );
    const createRegex = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-z_][a-z0-9_]*)\s*\(([\s\S]*?)\)\s*;/gi;
    let m;
    while ((m = createRegex.exec(raw)) !== null) {
      const table = m[1].toLowerCase();
      if (!expected.has(table)) expected.set(table, new Set());
      const body = m[2];
      for (const line of body.split('\n')) {
        const trimmed = line.trim().replace(/,$/, '');
        if (!trimmed) continue;
        if (/^(PRIMARY|FOREIGN|UNIQUE|CHECK|CONSTRAINT|INDEX|KEY)\b/i.test(trimmed)) continue;
        const colMatch = trimmed.match(/^([a-z_][a-z0-9_]*)\s+[A-Z]/i);
        if (colMatch) expected.get(table).add(colMatch[1].toLowerCase());
      }
    }

    // ALTER TABLE tbl ADD COLUMN [IF NOT EXISTS] col ...
    const alterRegex = /ALTER\s+TABLE\s+([a-z_][a-z0-9_]*)\s+ADD\s+COLUMN\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-z_][a-z0-9_]*)/gi;
    while ((m = alterRegex.exec(raw)) !== null) {
      const table = m[1].toLowerCase();
      const col = m[2].toLowerCase();
      if (!expected.has(table)) expected.set(table, new Set());
      expected.get(table).add(col);
    }
  }

  return expected;
}

async function main() {
  const migrationsDir = path.resolve(__dirname, '../db/migrations');
  const expected = parseExpectedColumns(migrationsDir);

  const liveRows = await query(
    `SELECT table_name, column_name
     FROM information_schema.columns
     WHERE table_schema = 'app_private'`
  );

  const live = new Map();
  for (const r of liveRows || []) {
    const t = String(r.table_name).toLowerCase();
    const c = String(r.column_name).toLowerCase();
    if (!live.has(t)) live.set(t, new Set());
    live.get(t).add(c);
  }

  const missingTables = [];
  const missingColumns = [];

  for (const [table, cols] of expected.entries()) {
    if (!live.has(table)) {
      missingTables.push(table);
      continue;
    }
    const liveCols = live.get(table);
    for (const col of cols) {
      if (!liveCols.has(col)) {
        missingColumns.push({ table, column: col });
      }
    }
  }

  console.log('[AuditSchema] Resumen:', JSON.stringify({
    expected_tables: expected.size,
    live_tables_in_app_private: live.size,
    missing_tables: missingTables,
    missing_columns_count: missingColumns.length,
    missing_columns: missingColumns,
  }, null, 2));

  process.exit(0);
}

main().catch((err) => {
  console.error('[AuditSchema] Error:', err.message);
  process.exit(1);
});
