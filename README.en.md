[中文](README.md) | [English](README.en.md)

# ScenicDesk · Scenic area entrance and cable car queues

[ZhiHua Technology (Shanghai Rujing Zhihua Information Technology Co., Ltd.)](https://www.zhuatech.cn/) · v1.1.0 · Spring Boot, Vue 3 and MySQL 8.4

ScenicDesk manages two entrances and both directions of a cable car at one scenic site. Parties of one to eight people can change dates or switch queues before being called. If the destination is full, the original ticket stays valid. A successful change puts the party at the end of the new queue.

For licensing and customization contact [han@zhuatech.cn](mailto:han@zhuatech.cn) or [jack@zhuatech.cn](mailto:jack@zhuatech.cn). WhatsApp [+86 17521234993](https://wa.me/8617521234993).

[Screenshots](#screenshots) · [Installation](#installation) · [Operator guide in Chinese](docs/operations.md) · [Non-commercial license](LICENSE)

![Entrance desk showing called numbers, party sizes and the next group](docs/images/desk.png)

## Screenshots

### Choosing a gate or cable car direction

Visitors select a day within the next seven days including today, choose a party size, cancel before a call and rate a completed visit.

<img src="docs/images/park.png" width="240" alt="Visitors compare queues by date."> <img src="docs/images/pick.png" width="240" alt="Select party size and review the visitor notice."> <img src="docs/images/ticket.png" width="240" alt="The ticket shows the entrance and visit date.">

<img src="docs/images/move.png" width="240" alt="Change date and gate."> <img src="docs/images/progress.png" width="240" alt="Live calls by entrance."> <img src="docs/images/cover.png" width="240" alt="Visitor notice.">

### Calling and admitting parties

Staff sign in with individual accounts. Each call selects the first party in line. Each gate supports one to six parties awaiting verification at once. Check admission tickets separately before admitting visitors.

![Staff sign in with individual accounts.](docs/images/login.png)

The board lists calls by entrance.

![The board lists calls by entrance.](docs/images/screen.png)

Compare parties, admissions and waiting times, then export CSV.

![Compare parties, admissions and waiting times, then export CSV.](docs/images/stats.png)

Assign staff to a role and entrance.

![Assign staff to a role and entrance.](docs/images/accounts.png)

Search by name or account and filter by status. View or edit an employee without losing your place in the list.

![Employee details](docs/images/staff-detail.png)

![Edit employee](docs/images/staff-edit.png)

<img src="docs/images/staff-phone.png" width="224" alt="Staff list"> <img src="docs/images/staff-view.png" width="224" alt="Details"> <img src="docs/images/staff-form.png" width="224" alt="Edit">

Grant calling, pausing, export or audit access.

![Grant calling, pausing, export or audit access.](docs/images/permission.png)

Set concurrent calls, minutes per party, daily limits and entrance directions.

![Set concurrent calls, minutes per party, daily limits and entrance directions.](docs/images/site.png)

[Park home](docs/images/home.png) · [Mobile check-in](docs/images/compact.png) · [Visit history](docs/images/history.png) · [Roles](docs/images/roles.png)

## Installation

Use Node.js 24.19, Docker with BuildKit and Compose v2 supporting `--wait`. The first build needs access to container registries, Maven Central and npm. Run from the repository root.

```sh
node scripts/init-env.js
docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 180
curl -fsS http://127.0.0.1:4333/api/health
```

When health reports UP, sign in at the [entrance desk](http://127.0.0.1:4333/#desk) as `admin`. Read the generated `ADMIN_PASSWORD` privately from `.env`. Change it under staff accounts in the [console](http://127.0.0.1:4333/admin.html). Open the [visitor page](http://127.0.0.1:4333/#park) and [display](http://127.0.0.1:4333/#screen) in separate browser contexts. Take a ticket, call the next party and confirm admission.

The server binds to loopback by default. Change WEB_PORT before startup if needed. DATABASE_PASSWORD and MYSQL_ROOT_PASSWORD are separate MySQL credentials. ENGINE_SECRET authenticates the rule service. For multiple devices, configure a same-origin HTTPS reverse proxy and set COOKIE_SECURE=true. See the [configuration example](.env.example).

## Gate rules, modules and storage

With a limit of three open calls, a gate awaiting two parties can call one more. Pausing preserves ticket order. Outstanding tickets for past dates become no-shows at midnight in Shanghai. Transfers, cancellations and walk-ins share the same site and gate quotas.

| Module | Implementation |
| --- | --- |
| [Visitor, entrance and display](frontend/src/Park.vue) | Vue 3, Vite and Wind. Nine visitor layouts, configurable colors, on-site tickets, group calls, repeat calls, no-shows and gate pauses |
| [Console](frontend/src/Console.vue) | Dashboard, departments, roles, staff, menus, gate settings and audit history. Separate permissions for viewing and exporting reports |
| [API](backend) | Java 21, Spring Boot, Spring Security, BCrypt, JPA and JDBC. Staff assignments limit access to the correct entrance. Queue writes, statistics and audits share a transaction |
| [Queue rules](queue.js) | An internal [Node.js 24 service](engine.js) checks dates, daily visitor quotas, optional distance limits and queue order. Clients poll about every 2.5 seconds |
| [Database](backend/src/main/resources/db/migration) | Flyway creates the directory and park in V1, tickets and audits in V2 and party sizes and waiting time origins in V3 in the MySQL 8.4 database zhuatech_scenicdesk |
| [Deployment](compose.yaml) | Nginx proxies the API. A fresh database starts with one park, three roles, seven menus, an administrator and no tickets. Four queue names are configurable |
| [Maintenance](scripts) | Before an upgrade run `npm run backup`. In a fresh project start MySQL alone, run `node scripts/database.js restore-new FILE.sql` with the adjacent checksum and start the stack. Verify the restored state before upgrading. New migrations run at startup |

## Verification and limitations

Use a POSIX shell and a new, isolated test database. Browser tests create staff, change settings and issue sample tickets. Docker builds run Spring tests, formatting checks, ESLint and a frontend production build.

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

- Check `docker compose ps` and `docker compose logs --tail=80 backend` for startup issues. The initial password variable does not reset an existing administrator. Visitor tickets depend on browser cookies and hostname.
- The optional location check uses browser coordinates only during online registration and transfers. It requires a secure context and permission. Coordinates are not retained and cannot prove attendance.
- Voice announcements require a Chinese voice on the display device and manual activation. Opening hours are informational. Identity verification, payments, gate hardware, device control, messaging and multi-park scheduling are outside this edition.
- The single-park snapshot grows with history. Assess capacity, network isolation and recovery before deployment. Never commit real visitor data, environment secrets, logs or backups.

## Support and terms

Include versions, steps and sanitized screenshots in [issues](https://github.com/zhuatech-han/zhuatech-scenicdesk/issues). Include regression tests with contributions. Report security concerns privately to [han@zhuatech.cn](mailto:han@zhuatech.cn).

The source is available for personal study, technical research and non-commercial exchange. Commercial use, enterprise deployment and custom development require prior written authorization. Provided as is without warranty under the [ZhuaTech Non-Commercial Source License](LICENSE). [Third-party terms](vendor/README.md) remain in effect. Design process adapted from [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (@heydamir), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
