# MySQL Readonly MCP

通过 MCP 查询 MySQL 数据、列出数据库和表，并查看字段和索引。服务通过 `stdio` 运行，需要从运行服务的环境访问 MySQL。

## 在 Magpie 中添加

准备好 Node.js 20 或更新版本，并确保 `npx` 在 PATH 中。在「库 → MCP 服务器 → 发现」中搜索 `mysql-readonly-mcp`，选择发布者 **MrLinWang** 的 **MySQL Readonly MCP** 条目。填写主机名、用户名和密码。其他环境变量可在服务器设置中添加。

其他支持 `stdio` 的 MCP 客户端可使用以下 npm 配置。

```json
{
  "mcpServers": {
    "mysql-readonly": {
      "command": "npx",
      "args": ["-y", "mysql-readonly-mcp-mrlinwang@1.0.1"],
      "env": {
        "MYSQL_HOST": "db.example.com",
        "MYSQL_USER": "readonly",
        "MYSQL_PASSWORD": "your-password"
      }
    }
  }
}
```

## 使用 Docker 镜像

如果 MySQL 运行在 Docker Desktop 的宿主机上，将 `MYSQL_HOST` 设为 `host.docker.internal`。

```json
{
  "mcpServers": {
    "mysql-readonly": {
      "command": "docker",
      "args": [
        "run", "--rm", "-i",
        "-e", "MYSQL_HOST", "-e", "MYSQL_USER", "-e", "MYSQL_PASSWORD",
        "ghcr.io/mrlinwang/mysql-readonly-mcp:1.0.1"
      ],
      "env": {
        "MYSQL_HOST": "db.example.com",
        "MYSQL_USER": "readonly",
        "MYSQL_PASSWORD": "your-password"
      }
    }
  }
}
```

## 配置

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

## 查询技能

`mysql-readonly-query` 指导 Agent 查看当前 MySQL 库的表结构、生成只读 SQL 并解释结果。为同一个 Agent 配置 MySQL Readonly MCP 后即可使用。 [查看技能](skills/mysql-readonly-query/SKILL.md)

在 Magpie 的「库 → 技能」中，从 GitHub 添加 `MrLinWang/mysql-readonly-mcp`，选择 `mysql-readonly-query`。也可以在项目目录运行以下命令安装。

```sh
npx skills add MrLinWang/mysql-readonly-mcp --skill mysql-readonly-query
```

## 本地开发

```sh
npm ci
npm test
```

## 发布

同步更新 npm 包、MCP 服务器、`server.json` 和本文中的版本引用。运行 `npm publish --access public` 发布 npm 包。推送对应的 `v<版本>` 标签后，**Publish MySQL Readonly MCP** 工作流会构建并上传容器镜像。两个包都能公开下载后，从 `main` 手动运行该工作流完成官方 MCP Registry 登记。
