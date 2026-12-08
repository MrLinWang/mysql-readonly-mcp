import mysql from 'mysql2/promise';
import { assertReadOnlySql } from './guard.js';

const SYSTEM_SCHEMAS = new Set(['information_schema', 'performance_schema', 'mysql', 'sys']);
const MAX_ROWS_HARD_CAP = 1000;

let pool = null;

function readConfig() {
  const missing = ['MYSQL_HOST', 'MYSQL_USER', 'MYSQL_PASSWORD'].filter((k) => !process.env[k]);
  if (missing.length > 0) {
    throw new Error(`缺少必需的环境变量: ${missing.join(', ')}`);
  }

  const port = Number(process.env.MYSQL_PORT || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`MYSQL_PORT 不是合法端口: ${process.env.MYSQL_PORT}`);
  }

  const queryTimeoutMs = Number(process.env.MYSQL_QUERY_TIMEOUT_MS || 30000);
  const maxRows = Math.min(Number(process.env.MYSQL_MAX_ROWS || 200) || 200, MAX_ROWS_HARD_CAP);

  return {
    host: process.env.MYSQL_HOST,
    port,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE || undefined,
    queryTimeoutMs,
    maxRows
  };
}

function getPool(config) {
  if (pool) return pool;
  pool = mysql.createPool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database,
    connectionLimit: 2,
    connectTimeout: 10000,
    multipleStatements: false,
    dateStrings: true,
    supportBigNumbers: true,
    bigNumberStrings: true,
    ssl: process.env.MYSQL_SSL === 'true' ? {} : undefined
  });
  return pool;
}

async function execute(sql, params) {
  const config = readConfig();
  const conn = await getPool(config).getConnection();
  try {
    // 必须带 SESSION：不带只对下一个事务生效，而 DDL 的隐式提交会把它吃掉。
    await conn.query('SET SESSION TRANSACTION READ ONLY');
    await conn.query(`SET SESSION max_execution_time = ${config.queryTimeoutMs}`);
    const [rows, fields] = await conn.query({
      sql,
      values: params,
      timeout: config.queryTimeoutMs + 5000
    });
    return { rows, fields, config };
  } finally {
    conn.release();
  }
}

export async function runReadOnlyQuery(sql, limit) {
  assertReadOnlySql(sql);

  const { rows, fields, config } = await execute(sql);
  const all = Array.isArray(rows) ? rows : [rows];
  const maxRows = Math.min(limit || config.maxRows, MAX_ROWS_HARD_CAP);
  const truncated = all.length > maxRows;

  return {
    columns: (fields ?? []).map((f) => f.name),
    rows: truncated ? all.slice(0, maxRows) : all,
    rowCount: Math.min(all.length, maxRows),
    truncated,
    maxRows
  };
}

export async function listDatabases() {
  const { rows } = await execute('SHOW DATABASES');
  return {
    databases: rows
      .map((row) => Object.values(row)[0])
      .filter((name) => !SYSTEM_SCHEMAS.has(String(name).toLowerCase()))
  };
}

export async function listTables(database) {
  assertName(database, '库名');
  const { rows } = await execute(
    `SELECT TABLE_NAME AS name, TABLE_TYPE AS type, ENGINE AS engine,
            TABLE_ROWS AS \`rows\`, TABLE_COMMENT AS comment
     FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = ?
     ORDER BY TABLE_NAME`,
    [database]
  );
  return { database, tables: rows };
}

export async function describeTable(database, table) {
  assertName(database, '库名');
  assertName(table, '表名');

  const { rows: columns } = await execute(
    `SELECT COLUMN_NAME AS name, COLUMN_TYPE AS type, IS_NULLABLE AS nullable,
            COLUMN_KEY AS \`key\`, COLUMN_DEFAULT AS \`default\`, EXTRA AS extra,
            COLUMN_COMMENT AS comment
     FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
     ORDER BY ORDINAL_POSITION`,
    [database, table]
  );
  if (columns.length === 0) {
    throw new Error(`找不到表 ${database}.${table}，或当前账号无权访问`);
  }

  const { rows: indexes } = await execute(
    `SELECT INDEX_NAME AS name, NON_UNIQUE AS nonUnique, SEQ_IN_INDEX AS seq,
            COLUMN_NAME AS \`column\`
     FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?
     ORDER BY INDEX_NAME, SEQ_IN_INDEX`,
    [database, table]
  );

  return { database, table, columns, indexes };
}

// 库名表名一律走占位符参数化，这里只需挡住明显无效的输入。
function assertName(value, label) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 64) {
    throw new Error(`${label} 不合法: ${value}`);
  }
}
