---
name: mysql-readonly-query
description: Inspect MySQL schemas and query data through MySQL Readonly MCP. Use for MySQL database or table discovery, data previews, counts, comparisons, and other read-only SQL analysis.
---

# MySQL 只读查询

使用当前 Agent 中已配置的 MySQL Readonly MCP。通过客户端提供的名称调用下列工具。如果工具不可用，指出需要为当前 Agent 启用服务器，并配置具备所需读取权限的 MySQL 账号。

## 确定查询范围

1. 用户指定了库就使用该库。目标库不明确时，用 `list_databases` 查看账号可见的业务库。如果有多个合理的目标，请用户确认。
2. 表名未知时，用 `list_tables({ database })` 根据表名、类型和注释定位相关表。它返回的行数是估算值。
3. 用 `describe_table({ database, table })` 核对列名、类型、注释和索引。可以复用本次任务中已验证的结构。涉及 JOIN、计数或汇总时，先确认每张表的一行代表什么，以及连接键是否会让记录重复。

## 执行查询

- 用 `query({ sql, limit? })` 执行一条只读 SQL。支持以 `SELECT`、`WITH`、`SHOW`、`DESC`、`DESCRIBE` 或 `EXPLAIN` 开头的只读语句。省略末尾分号。服务拒绝的操作应按错误信息调整，始终遵守只读约束。
- 使用已核对的库名和表名。在 SQL 里用反引号分别引用库名和表名，例如 `` `demo_sales`.`orders` ``，避免查询依赖默认库。
- 预览时选取必要的列，使用 `WHERE` 和显式 `LIMIT` 缩小范围。统计时在 SQL 中完成聚合。取前 N 条或分页时，按业务字段及唯一键排序，让结果可复现。
- `limit` 控制工具返回的行数，允许 1 到 1000。省略时使用服务器设置，默认 200。它作用于返回结果，SQL 的筛选和 `LIMIT` 决定查询范围。

## 解读结果

- `rowCount` 是返回的行数。需要精确总数时，用相同筛选条件另查 `COUNT(*)`，并按用户关心的实体确定统计粒度。
- `truncated: true` 表示还有行未返回。需要完整统计时改用聚合，需要看明细时缩小范围或分页。说明所用的筛选条件，以及结果是否为样本或部分结果。
- 遇到表或列名错误时重新检查结构。查询超时时先缩小范围，必要时用 `EXPLAIN` 查看执行计划。
