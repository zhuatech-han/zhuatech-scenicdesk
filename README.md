[中文](README.md) | [English](README.en.md)

# ScenicDesk · 知华景区排队系统

[知华科技（上海如静知华信息科技有限公司）](https://www.zhuatech.cn/) · v1.1.0 · Spring Boot、Vue 3、MySQL 8.4

面向景区入口和索道检票口。游客按日期查看四条队列，选择 1–8 人同行取号。比如在东门取号后改从西门进山，可以在叫号前改签。西门名额不足时仍保留东门原号，改签成功后按新通道的取号顺序等候。

**商业授权或深度定制开发请联系知华科技**　微信 `zhuatech`、`zhuatech2` · [微信二维码](#授权与联系) · [han@zhuatech.cn](mailto:han@zhuatech.cn)

[从取号到放行](#从取号到放行) · [安装启动](#安装启动) · [操作手册](docs/operations.md) · [非商业许可](LICENSE)

![检票台展示待核验号码、同行人数和下一组](docs/images/desk.png)

## 从取号到放行

### 游客选入口或索道方向

游客可以在今天起七天内选日期、查看排队人数、整组取号，叫号前可以改签或取消，核验放行后可评分。

<img src="docs/images/park.png" width="240" alt="游客按日期查看各通道的等候人数和预计时间。"> <img src="docs/images/pick.png" width="240" alt="选择同行人数并确认须知。"> <img src="docs/images/ticket.png" width="240" alt="到号后查看号码、入口与日期。">

<img src="docs/images/move.png" width="240" alt="更换通道和日期"> <img src="docs/images/progress.png" width="240" alt="四个通道的当前叫号"> <img src="docs/images/cover.png" width="240" alt="排队须知封面">

### 检票员叫号与放行

员工使用独立账号登录检票台。每次叫队首一组，同时待核验的组数可设为 1 至 6。游客到场后核对门票及同行人数，逐组放行。排队号仅用于排队。

![员工使用独立账号登录检票台。](docs/images/login.png)

[叫号大屏](http://127.0.0.1:4333/#screen)与[手机进度页](http://127.0.0.1:4333/#progress)按通道显示叫号。

![大屏按通道显示待入园号码。](docs/images/screen.png)

### 运营人员核对客流

按日期核对取号组数、入园人次和等待时间，导出 CSV。一个人先入园再乘索道会计为两人次。

![按日期核对取号组数、入园人次和等待时间，导出 CSV。](docs/images/stats.png)

按岗位和检票口分配员工。

![按岗位和检票口分配员工。](docs/images/accounts.png)

按姓名、账号或状态查找员工。查看详情、修改资料后，列表保留原筛选和页码。

![员工详情](docs/images/staff-detail.png)

![编辑员工](docs/images/staff-edit.png)

<img src="docs/images/staff-phone.png" width="224" alt="手机员工列表"> <img src="docs/images/staff-view.png" width="224" alt="手机详情"> <img src="docs/images/staff-form.png" width="224" alt="手机编辑">

管理员可单独授权叫号、启停、导出和审计。

![管理员可单独授权叫号、启停、导出和审计。](docs/images/permission.png)

配置四个通道的同时叫号组数、每组用时、每日人数上限及入口说明。

![配置四个通道的同时叫号组数、每组用时、每日人数上限及入口说明。](docs/images/site.png)

[景区主页](docs/images/home.png) · [手机检票台](docs/images/compact.png) · [入园记录](docs/images/history.png) · [角色列表](docs/images/roles.png)

## 安装启动

准备 Node.js 24.19、带 BuildKit 的 Docker 和支持 `--wait` 的 Compose v2。首次构建需要访问镜像仓库、Maven Central 与 npm。在解压后的源码根目录运行以下命令。

```sh
node scripts/init-env.js
docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 180
curl -fsS http://127.0.0.1:4333/api/health
```

返回 UP 后，从 [检票台](http://127.0.0.1:4333/#desk) 登录 `admin`。初始密码由脚本随机生成，仅在本机私下查看 `.env` 中的 `ADMIN_PASSWORD`。在[运营管理](http://127.0.0.1:4333/admin.html)更换密码，配置员工和通道。另用独立浏览器打开 [游客端](http://127.0.0.1:4333/#park) 与 [叫号大屏](http://127.0.0.1:4333/#screen)。先取号，再在检票台点击「叫下一组 → 核验放行」。

默认仅本机可访问。端口冲突时在 .env 中修改 WEB_PORT。DATABASE_PASSWORD 和 MYSQL_ROOT_PASSWORD 分别用于业务库和维护账号，ENGINE_SECRET 用于内部通信。跨设备使用前配置同源 HTTPS 代理并设置 COOKIE_SECURE=true。见[环境变量](.env.example)与[部署、恢复和排障步骤](docs/operations.md)。

## 通道规则与工程目录

若东门有 3 组在等、2 组已叫号，设置为同时叫 3 组，检票员还能叫 1 组。暂停通道保留原号，跨日未核验的旧号转为过号。改签、撤号和现场取号共用景区及通道名额。

| 模块 | 功能和实现 |
| --- | --- |
| [游客端、检票台、大屏](frontend/src/Park.vue) | Vue 3、Vite、Wind 主题。直接排队、叫号状态、多日期、三种分类、景区主页、综合服务、须知封面九种入口，支持换色。检票台支持现场取号、逐组叫号、重呼、过号、启停通道 |
| [运营管理](frontend/src/Console.vue) | 运营概览、部门、角色、账号、菜单、通道与参数、审计日志。分角色查看和导出统计 |
| [后端](backend) | Java 21、Spring Boot、Spring Security、BCrypt、JPA 与 JDBC。按检票口限制员工读写，入园、统计和审计在同一事务提交 |
| [分流规则](queue.js) | 内部 Node.js 24 [规则服务](engine.js)核对日期、通道余量、景区总限额及可选定位范围。页面约每 2.5 秒刷新 |
| [数据库](backend/src/main/resources/db/migration) | MySQL 8.4。Flyway 在 zhuatech_scenicdesk 依次执行 V1 目录与景区、V2 号票和审计、V3 同行人数与等待起点 |
| [部署](compose.yaml) | Nginx 代理同源 API。新库创建 1 个景区、3 个预设角色、7 项菜单和管理员，默认 4 个通道，号票为空 |
| [维护](scripts) | 升级前运行 `npm run backup`，在全新副本用 `node scripts/database.js restore-new 文件.sql` 恢复并验证。后续版本随启动执行增量迁移 |

## 验证与边界

下列命令在 POSIX 终端执行。浏览器测试会新增模拟账号、修改景区参数并生成号票，请使用独立空库。镜像构建执行 Spring 测试、格式检查、ESLint 与前端生产构建。

```sh
npm ci --ignore-scripts
npm run verify
npx playwright install chromium
WEB_PORT=14732 node scripts/init-env.js .env.qa
docker compose -p scenicdeskqa --env-file .env.qa up -d --build --wait --wait-timeout 180
CHANNEL=chromium QUEUE_TEST_ENV=.env.qa npm run test:enterprise
CHANNEL=chromium QUEUE_TEST_ENV=.env.qa node test/console.js
docker compose -p scenicdeskqa --env-file .env.qa stop
```

- 登录异常先核对是否使用了已有数据卷，修改初始化变量不会重置密码。启动失败检查 `docker compose ps` 和 `docker compose logs --tail=80 backend`。找不到本人号码时核对浏览器 Cookie、设备和域名。
- 游客身份依赖浏览器。未接入实名票务、支付、闸机、微信消息或多景区调度。大屏语音依赖终端中文语音和手动开启。营业时间仅展示，入园需工作人员核验。系统不控制设备。
- 距离限制默认关闭。可在「通道与参数」设置景区中心和半径。浏览器在取号或改签时请求定位，服务端计算距离，不写入号票或日志。位置由客户端提供，不能用于证明到场。
- 按单景区快照保存队列，历史增长会影响读写。部署前请评估容量、备份恢复和网络隔离。禁止提交私有配置、日志、备份和真实游客资料。

## 授权与联系

[问题反馈](https://github.com/zhuatech-han/zhuatech-scenicdesk/issues)请附版本、复现步骤和脱敏截图。贡献代码请附回归测试。安全问题请私下联系 [han@zhuatech.cn](mailto:han@zhuatech.cn)。

源码公开、非商业使用。软件按现状提供，使用条件及免责声明见 [LICENSE](LICENSE)，第三方版权与许可见 [Wind 资源说明](vendor/README.md)。界面设计流程参考 [unslop](https://github.com/heydamir/unslop)，Damir Sokolovsky（@heydamir），[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。

本项目由知华科技（上海如静知华信息科技有限公司）提供公开源码学习版本，主要用于个人学习、技术研究与非商业交流。未经书面授权不得商用。企业信息化建设、中小企业数字化转型、中小企业 AI 转型、私有化部署、软件外包、软件项目外包、软件实施、FDE 外包、OPC 技术支持及深度定制开发，请访问知华科技官网 <https://www.zhuatech.cn/>，或添加微信 zhuatech、zhuatech2 咨询。

**商业授权或深度定制开发请联系知华科技**

| 微信 zhuatech | 微信 zhuatech2 |
| --- | --- |
| <img src="public/brand/wechat-zhuatech.png" width="180" alt="微信 zhuatech"> | <img src="public/brand/wechat-zhuatech2.png" width="180" alt="微信 zhuatech2"> |
