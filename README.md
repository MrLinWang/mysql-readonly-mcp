# MySQL Readonly MCP

通过 MCP 查询 MySQL 数据、列出数据库和表，并查看字段和索引。服务通过 `stdio` 在本机运行。需要 Node.js 20 或更新版本，以及从运行服务的机器访问 MySQL 的权限。

## 在 Magpie 中添加

在「库 → MCP 服务器 → 发现」中搜索 **MySQL Readonly MCP**，选择发布者 **MrLinWang** 的条目。填写主机名、用户名和密码，其余选项按需填写。

其他支持 `stdio` 的 MCP 客户端可使用下面的服务器配置。

```json
{
  "mcpServers": {
    "mysql-readonly": {
      "command": "npx",
      "args": ["-y", "mysql-readonly-mcp-mrlinwang"],
      "env": {
        "MYSQL_HOST": "db.example.com",
        "MYSQL_USER": "readonly",
        "MYSQL_PASSWORD": "your-password"
      }
    }
  }
}
```

| 环境变量 | 用途 | 默认值 |
| --- | --- | --- |
| `MYSQL_HOST` | MySQL 主机名或 IP 地址 | 必填 |
| `MYSQL_USER` | MySQL 用户名 | 必填 |
| `MYSQL_PASSWORD` | MySQL 密码 | 必填 |
| `MYSQL_PORT` | MySQL 端口 | `3306` |
| `MYSQL_DATABASE` | 默认数据库 | 由查询指定 |
| `MYSQL_SSL` | 设为 `true` 启用 TLS | `false` |
| `MYSQL_QUERY_TIMEOUT_MS` | 查询超时，单位为毫秒 | `30000` |
| `MYSQL_MAX_ROWS` | 查询工具默认返回的最大行数 | `200`，上限 `1000` |

## 工具

| 工具 | 功能 |
| --- | --- |
| `query` | 执行一条只读 SQL，返回列名、行和截断状态 |
| `list_databases` | 列出当前账号可访问的非系统数据库 |
| `list_tables` | 列出指定数据库中的表及其元数据 |
| `describe_table` | 查看指定表的列和索引 |

使用仅对所需数据库具备读取权限的 MySQL 专用账号。服务会校验 SQL，并将数据库会话设为只读。

## 本地开发

```sh
npm ci
npm test
```
