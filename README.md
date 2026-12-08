# MySQL Readonly MCP

通过 MCP 查询 MySQL 数据、列出数据库和表，并查看字段和索引。服务通过 `stdio` 运行，需要从运行服务的环境访问 MySQL。

## 在 Magpie 中添加

启动 Docker 后，在「库 → MCP 服务器 → 发现」中搜索 `mysql-readonly-mcp`，选择发布者 **MrLinWang** 的 **MySQL Readonly MCP** 条目。填写主机名、用户名和密码。其他环境变量可在服务器设置中添加。

如果 MySQL 运行在 Docker Desktop 的宿主机上，将 `MYSQL_HOST` 设为 `host.docker.internal`。其他支持 `stdio` 的 MCP 客户端也可使用镜像。

```json
{
  "mcpServers": {
    "mysql-readonly": {
      "command": "docker",
      "args": [
        "run", "--rm", "-i",
        "-e", "MYSQL_HOST", "-e", "MYSQL_USER", "-e", "MYSQL_PASSWORD",
        "ghcr.io/mrlinwang/mysql-readonly-mcp:1.0.0"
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

也可以用 Node.js 20 或更新版本运行源码。在本仓库执行 `npm ci`，将 MCP 客户端的命令设为 `node`，参数设为 `src/index.js` 的绝对路径。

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

## 发布

同步更新包版本、服务器版本、`server.json` 的镜像标签及本文的镜像引用。推送对应的 `v<版本>` 标签后，**Publish MySQL Readonly MCP** 工作流会构建并上传容器镜像。首次上传后，将 GitHub Packages 中的镜像设为公开，再从 `main` 手动运行该工作流完成官方 MCP Registry 登记。
