import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assertReadOnlySql } from '../src/guard.js';

const MUST_REJECT = [
  'DELETE FROM t',
  'UPDATE t SET a = 1',
  'INSERT INTO t VALUES (1)',
  'DROP TABLE t',
  'TRUNCATE t',
  'WITH c AS (SELECT 1) DELETE FROM t',
  'WITH c AS (SELECT 1) UPDATE t SET a = 1',
  "SELECT * FROM t INTO OUTFILE '/tmp/x'",
  "SELECT * FROM t INTO DUMPFILE '/tmp/x'",
  'SELECT 1 INTO @v',
  'SELECT LOAD_FILE("/etc/passwd")',
  'SELECT SLEEP(10)',
  'SELECT BENCHMARK(1000000, MD5(1))',
  'EXPLAIN ANALYZE DELETE FROM t',
  '/*!50000 DELETE */ FROM t',
  '/*! DELETE */ FROM t',
  'SELECT 1; DROP TABLE t',
  'SET GLOBAL max_connections = 1',
  'CALL my_proc()',
  'LOCK TABLES t READ',
  "SELECT * FROM t -- x\n; DROP TABLE t",
  "SELECT * FROM t # x\n; DROP TABLE t",
  ''
];

const MUST_ALLOW = [
  'SELECT 1',
  'select 1',
  'WITH c AS (SELECT 1) SELECT * FROM c',
  'SHOW TABLES',
  'SHOW DATABASES',
  'DESC t',
  'DESCRIBE t',
  'EXPLAIN SELECT 1',
  "SELECT 'a; b' AS s",
  "SELECT 'DELETE FROM t' AS s",
  'SELECT `delete` FROM t',
  "SELECT REPLACE(name, 'a', 'b') FROM t",
  'SELECT TRUNCATE(1.5, 0)',
  "SELECT INSERT('abc', 1, 1, 'x')",
  'SELECT * FROM t WHERE name = "drop table"',
  'SELECT * FROM t;'
];

for (const sql of MUST_REJECT) {
  test(`拒绝: ${JSON.stringify(sql)}`, () => assert.throws(() => assertReadOnlySql(sql)));
}

for (const sql of MUST_ALLOW) {
  test(`放行: ${JSON.stringify(sql)}`, () => assert.doesNotThrow(() => assertReadOnlySql(sql)));
}
