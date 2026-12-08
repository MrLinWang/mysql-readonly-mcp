#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { runReadOnlyQuery, listDatabases, listTables, describeTable } from './db.js';

const READ_ONLY_HINTS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true
};

function ok(payload, note) {
  const text = JSON.stringify(payload, null, 2);
  return { content: [{ type: 'text', text: note ? `${text}\n\n${note}` : text }] };
}

function fail(err) {
  return {
    content: [{ type: 'text', text: `错误: ${err?.message ?? String(err)}` }],
    isError: true
  };
}

const server = new McpServer({ name: 'mysql-readonly', version: '1.0.0' });

server.registerTool(
  'query',
  {
    title: '执行只读 SQL',
    description:
      '对 MySQL 执行单条只读 SQL，只允许 SELECT / WITH / SHOW / DESC / DESCRIBE / EXPLAIN。' +
      '结果会截断到 maxRows 行，请自己写 LIMIT 或聚合函数缩小范围。',
    inputSchema: {
      sql: z.string().describe('单条只读 SQL，不要带分号'),
      limit: z.number().int().min(1).max(1000).optional().describe('本次最多返回的行数')
    },
    annotations: READ_ONLY_HINTS
  },
  async ({ sql, limit }) => {
    try {
      const result = await runReadOnlyQuery(sql, limit);
      const note = result.truncated
        ? `已截断到 ${result.maxRows} 行，请用 LIMIT/OFFSET 或聚合函数缩小范围。`
        : undefined;
      return ok(result, note);
    } catch (err) {
      return fail(err);
    }
  }
);

server.registerTool(
  'list_databases',
  {
    title: '列出数据库',
    description: '列出当前账号有权访问的业务数据库，已排除系统库。',
    annotations: READ_ONLY_HINTS
  },
  async () => {
    try {
      return ok(await listDatabases());
    } catch (err) {
      return fail(err);
    }
  }
);

server.registerTool(
  'list_tables',
  {
    title: '列出表',
    description: '列出指定库下的所有表，含类型、存储引擎、估算行数与表注释。',
    inputSchema: {
      database: z.string().describe('库名，可用 list_databases 获取')
    },
    annotations: READ_ONLY_HINTS
  },
  async ({ database }) => {
    try {
      return ok(await listTables(database));
    } catch (err) {
      return fail(err);
    }
  }
);

server.registerTool(
  'describe_table',
  {
    title: '查看表结构',
    description: '查看指定表的字段（含注释）与索引，用于在写查询前了解字段含义。',
    inputSchema: {
      database: z.string().describe('库名'),
      table: z.string().describe('表名')
    },
    annotations: READ_ONLY_HINTS
  },
  async ({ database, table }) => {
    try {
      return ok(await describeTable(database, table));
    } catch (err) {
      return fail(err);
    }
  }
);

process.on('uncaughtException', (err) => console.error('[mysql-readonly] 未捕获异常:', err));
process.on('unhandledRejection', (err) => console.error('[mysql-readonly] 未处理的 Promise 拒绝:', err));

await server.connect(new StdioServerTransport());
