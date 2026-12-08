const ALLOWED_FIRST_WORD = new Set(['SELECT', 'WITH', 'SHOW', 'DESC', 'DESCRIBE', 'EXPLAIN']);

// 这些词出现在括号深度 0 时只能是一级语句关键字。放在子查询里无意义，
// 而 WITH ... DELETE / EXPLAIN ANALYZE 这类组合必须靠这一层拦住，光看首词会被绕过。
const FORBIDDEN_AT_TOP_LEVEL = new Set([
  'UPDATE', 'DELETE', 'INSERT', 'REPLACE', 'DROP', 'CREATE', 'ALTER', 'TRUNCATE',
  'RENAME', 'GRANT', 'REVOKE', 'CALL', 'SET', 'LOCK', 'UNLOCK', 'DO', 'HANDLER',
  'LOAD', 'PREPARE', 'EXECUTE', 'DEALLOCATE', 'ANALYZE', 'ANALYSE', 'USE', 'FLUSH',
  'RESET', 'KILL', 'SHUTDOWN', 'START', 'BEGIN', 'COMMIT', 'ROLLBACK', 'SAVEPOINT',
  'RELEASE', 'OPTIMIZE', 'REPAIR', 'CHECKSUM', 'PURGE', 'BINLOG', 'CHANGE', 'XA',
  'INSTALL', 'UNINSTALL', 'CLONE', 'SIGNAL', 'RESIGNAL', 'CACHE'
]);

// 出现在任何位置即拒绝。INTO 挡 INTO OUTFILE / INTO DUMPFILE / INTO @var，
// 其余三个是文件读取与延时放大攻击面。
const FORBIDDEN_ANYWHERE = new Set(['INTO', 'LOAD_FILE', 'SLEEP', 'BENCHMARK']);

// 后跟 "(" 时是函数调用而非语句关键字（REPLACE() / INSERT() / TRUNCATE() 都是内置函数）。
// ANALYZE 不豁免：EXPLAIN ANALYZE 会真的执行语句。
const EXEMPT_WHEN_CALLED = (word) => word !== 'ANALYZE' && word !== 'ANALYSE';

function skeletonize(sql) {
  let out = '';
  let i = 0;
  const n = sql.length;

  while (i < n) {
    const c = sql[i];

    if (c === "'" || c === '"' || c === '`') {
      i = skipQuoted(sql, i);
      out += ' ? ';
      continue;
    }

    if (c === '#') {
      i = skipToLineEnd(sql, i);
      continue;
    }

    if (c === '-' && sql[i + 1] === '-' && (i + 2 >= n || /\s/.test(sql[i + 2]))) {
      i = skipToLineEnd(sql, i);
      continue;
    }

    if (c === '/' && sql[i + 1] === '*') {
      const end = sql.indexOf('*/', i + 2);
      const body = sql.slice(i + 2, end === -1 ? n : end);
      i = end === -1 ? n : end + 2;
      // /*!50000 ... */ 是 MySQL 条件注释，服务端会执行其中的文本，必须保留。
      if (body.startsWith('!')) out += ' ' + body.replace(/^!\d*/, '') + ' ';
      continue;
    }

    out += c;
    i++;
  }

  return out;
}

function skipQuoted(sql, start) {
  const quote = sql[start];
  const n = sql.length;
  let i = start + 1;
  while (i < n) {
    if (sql[i] === '\\') {
      i += 2;
      continue;
    }
    if (sql[i] === quote) {
      if (sql[i + 1] === quote) {
        i += 2;
        continue;
      }
      return i + 1;
    }
    i++;
  }
  return n;
}

function skipToLineEnd(sql, start) {
  const nl = sql.indexOf('\n', start);
  return nl === -1 ? sql.length : nl + 1;
}

export function assertReadOnlySql(sql) {
  if (typeof sql !== 'string' || sql.trim() === '') {
    throw new Error('SQL 不能为空');
  }

  const skeleton = skeletonize(sql).trim();
  const body = skeleton.replace(/;\s*$/, '');

  if (body.includes(';')) {
    throw new Error('只允许执行单条语句，请去掉多余的分号');
  }

  const firstWord = body.match(/^[A-Za-z_]+/)?.[0]?.toUpperCase();
  if (!ALLOWED_FIRST_WORD.has(firstWord)) {
    throw new Error(
      `只允许只读语句（${[...ALLOWED_FIRST_WORD].join(' / ')}），收到的是: ${firstWord ?? '无法识别的语句'}`
    );
  }

  let depth = 0;
  for (const token of body.matchAll(/[A-Za-z_][A-Za-z0-9_$]*|[()]/g)) {
    const text = token[0];
    if (text === '(') {
      depth++;
      continue;
    }
    if (text === ')') {
      depth = Math.max(0, depth - 1);
      continue;
    }

    const word = text.toUpperCase();
    if (FORBIDDEN_ANYWHERE.has(word)) {
      throw new Error(`禁止使用 ${word}：本服务器为只读模式`);
    }

    if (depth === 0 && FORBIDDEN_AT_TOP_LEVEL.has(word)) {
      const nextChar = body.slice(token.index + text.length).trimStart()[0];
      if (nextChar !== '(' || !EXEMPT_WHEN_CALLED(word)) {
        throw new Error(`禁止使用 ${word}：本服务器为只读模式`);
      }
    }
  }
}
