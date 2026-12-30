/* 知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 商业授权微信 zhuatech / zhuatech2 */
import { randomUUID } from 'node:crypto'

const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' })
const dates = (now) => Array.from({ length: 7 }, (_, i) => calendar.format(now + i * 86400000))
const codes = [...'ABCD']
const people = (list) => list.reduce((n, t) => n + t.size, 0)
const active = (t) => t.status === 'waiting' || t.status === 'calling'
const guard = (ok, message) => {
  if (!ok) throw Error(message)
}
const line = (q, k, day, status = 'waiting') =>
  q.tickets.filter((t) => t.service === k && t.day === day && t.status === status)

/** 各通道独立叫号，共享每日总名额。知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 商业授权微信 zhuatech / zhuatech2 */
export function initial() {
  return {
    epoch: randomUUID(),
    revision: 0,
    tickets: [],
    gates: Object.fromEntries(codes.map((k) => [k, { open: true, seq: 0, version: 0 }])),
  }
}

/** 仅校验本次请求的坐标，不把游客坐标写入快照或统计。知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 商业授权微信 zhuatech / zhuatech2 */
function locationCheck(fence, point) {
  if (!fence.radius) return
  const { lat, lng, accuracy } = point || {}
  guard(
    Number.isFinite(lat) &&
      Math.abs(lat) <= 90 &&
      Number.isFinite(lng) &&
      Math.abs(lng) <= 180 &&
      Number.isFinite(accuracy) &&
      accuracy >= 0,
    '请允许定位后取号',
  )
  guard(accuracy <= fence.radius, '定位精度不足，请重试或到现场取号')
  const rad = (d) => (d * Math.PI) / 180
  const h =
    Math.sin(rad(lat - fence.lat) / 2) ** 2 +
    Math.cos(rad(lat)) * Math.cos(rad(fence.lat)) * Math.sin(rad(lng - fence.lng) / 2) ** 2
  guard(
    12742000 * Math.asin(Math.sqrt(Math.min(1, h))) <= fence.radius,
    '超出取号范围，请到景区附近重试',
  )
}

/** 跨日结束未核验的旧号；提前预约的号保留。知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 商业授权微信 zhuatech / zhuatech2 */
export function advance(q, now = Date.now()) {
  let changed = false
  const today = calendar.format(now)
  for (const t of q.tickets)
    if (t.day < today && active(t)) {
      t.status = 'missed'
      t.end = now
      q.gates[t.service].version++
      changed = true
    }
  if (changed) q.revision++
  return changed
}

function quota(q, cfg, k, day, except) {
  const valid = q.tickets.filter((t) => t !== except && t.day === day && t.status !== 'cancelled')
  const left = Math.min(
    cfg.dailyLimit ? cfg.dailyLimit - people(valid) : Infinity,
    cfg.serviceLimits[k]
      ? cfg.serviceLimits[k] - people(valid.filter((t) => t.service === k))
      : Infinity,
  )
  return {
    quota: Number.isFinite(left) ? Math.max(0, left) : null,
    remaining: Math.max(0, Math.min(8, left)),
  }
}

/** 景区锁内先核验名额和原号，再一次提交改签、叫号或放行。知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 商业授权微信 zhuatech / zhuatech2 */
export function change(q, body, owner, cfg, role, now = Date.now()) {
  const { op, id, desk } = body
  const days = dates(now),
    day = body.day ?? days[0]
  const t = q.tickets.find((x) => x.id === id)
  const own = ['cancel', 'rate', 'move'].includes(op)
  const online = op === 'take' || op === 'move'
  const issue = online || op === 'assist'
  guard(body.epoch === q.epoch, '队列已更新，请刷新')
  if (own) guard(owner && t?.owner === owner, '找不到本人号码')
  const k = online ? body.service : own ? t.service : desk
  guard(codes.includes(k), '请选择通道')
  const gate = q.gates[k]
  if (!own && !online) guard(role === 'admin' || role === k, '无权操作该通道')
  if (issue || op === 'next') guard(body.siteVersion === cfg.version, '景区设置已变更，请重新核对')
  if (issue) {
    const old = op === 'move' ? t : null
    if (old) {
      guard(old.status === 'waiting', '已叫号或已结束，无法改签')
      guard(old.service !== k || old.day !== day, '请更改通道或日期')
    }
    guard(days.includes(day), '请选择七天内的日期')
    guard(gate.open, '通道已暂停')
    const size = old ? old.size : body.size
    guard(Number.isInteger(size) && size >= 1 && size <= 8, '请核对同行人数')
    if (online) {
      guard(owner && body.agreed === true, '请先阅读排队须知')
      locationCheck(cfg.fence, body.point)
      guard(
        !q.tickets.some((x) => x !== old && x.owner === owner && active(x)),
        '已有排队号码，请查看进度',
      )
    } else {
      guard(body.version === gate.version, '队列已变化，请重新确认')
      guard(day === days[0], '现场仅取当日号')
    }
    guard(quota(q, cfg, k, day, old).remaining >= size, '当日剩余名额不足')
    const code = k + String(++gate.seq).padStart(3, '0')
    if (old) {
      Object.assign(old, { status: 'cancelled', end: now, replacedBy: code })
      if (old.service !== k) q.gates[old.service].version++
    }
    q.tickets.push({
      id: randomUUID(),
      service: k,
      owner: online ? owner : null,
      day,
      at: now,
      code,
      size,
      waitFrom: Math.max(now, Date.parse(day + 'T00:00:00+08:00')),
      status: 'waiting',
      calls: 0,
    })
  } else if (op === 'cancel') {
    guard(t.status === 'waiting', '当前状态不能取消')
    t.status = 'cancelled'
    t.end = now
  } else if (op === 'rate') {
    guard(
      t.status === 'done' &&
        !t.rating &&
        Number.isInteger(body.rating) &&
        body.rating >= 1 &&
        body.rating <= 5,
      '无法提交评分',
    )
    t.rating = body.rating
  } else {
    guard(body.version === gate.version, '队列已更新，请重新核对')
    if (op === 'pause' || op === 'resume') {
      guard(gate.open === (op === 'pause'), '通道状态已变更')
      gate.open = op === 'resume'
    } else if (op === 'next') {
      guard(gate.open, '通道已暂停')
      guard(line(q, k, days[0], 'calling').length < cfg.parallel[k], '请先处理待核验号码')
      guard(t && t === line(q, k, days[0])[0], '队首已更新')
      Object.assign(t, { desk: k, status: 'calling', called: now, firstCalled: now, calls: 1 })
    } else {
      guard(
        t && t.day === days[0] && t.service === k && t.status === 'calling',
        '请重新核对入园状态',
      )
      guard(gate.open, '通道已暂停')
      if (op === 'missed') Object.assign(t, { status: 'missed', end: now })
      else if (op === 'serve') Object.assign(t, { status: 'done', started: now, end: now })
      else if (op === 'recall') {
        t.called = now
        t.calls++
      } else throw Error('不支持的操作')
    }
  }
  q.revision++
  if (op !== 'rate') gate.version++
  return q
}

/** 公开进度只含号码、汇总和均分；后台名单按所属通道隔离。知华科技（上海如静知华信息科技有限公司） · https://www.zhuatech.cn/ · 商业授权微信 zhuatech / zhuatech2 */
export function snapshot(q, owner, role, cfg, now = Date.now()) {
  const days = dates(now),
    gates = {}
  for (const k of codes) {
    const g = q.gates[k],
      current = line(q, k, days[0], 'calling')
    const staff = role === 'admin' || role === k
    const ratings = q.tickets.filter((t) => t.service === k && t.rating)
    guard(current.length <= cfg.parallel[k], '同时叫号组数不能低于待核验组数')
    const schedule = days.map((day) => {
      const list = line(q, k, day)
      return { day, groups: list.length, people: people(list), ...quota(q, cfg, k, day) }
    })
    const next = line(q, k, days[0])[0]
    gates[k] = {
      open: g.open,
      version: g.version,
      schedule,
      reviews: ratings.length,
      score: ratings.length
        ? (ratings.reduce((a, t) => a + t.rating, 0) / ratings.length).toFixed(1)
        : null,
      current: current.map(({ code, calls, called }) => ({ code, calls, called })),
      next: staff && next && current.length < cfg.parallel[k] ? [next.id] : [],
    }
  }
  const tickets = []
  for (const { owner: key, ...t } of q.tickets) {
    const mine = !!owner && key === owner
    if (!mine && role !== 'admin' && role !== t.service) continue
    if (mine && t.status === 'waiting') {
      const list = line(q, t.service, t.day)
      t.groupsAhead = list.findIndex((x) => x.id === t.id)
      t.ahead = people(list.slice(0, t.groupsAhead))
    }
    tickets.push({ ...t, mine })
  }
  return { epoch: q.epoch, revision: q.revision, site: cfg, dates: days, gates, tickets, role }
}
