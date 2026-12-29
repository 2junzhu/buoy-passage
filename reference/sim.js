/* 浮标航道 · 确定性模拟。先载入 shared/chart.js。
 * 输入在当前帧处理。step 只推进一帧，不读取浏览器时间、动画或随机数。
 */
(() => {
  'use strict';
  const C = globalThis.ChartData;
  const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
  const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
  const inboundFrames = Math.ceil(distance(C.start, C.fork) * C.fps / C.shipSpeed);
  function closure(frame) {
    const t = frame % C.cycleFrames;
    return C.closures.find(w => t >= w.from && t < w.until)?.lane ?? null;
  }

  function create(challenge = false) {
    const offset = challenge ? C.challengeOffset : 0;
    return {
      mode: 'ready', frame: 0, selected: 0, buoy: null, offset, closed: closure(offset),
      boats: C.pilots.map(p => ({ ...p, tx: p.x, ty: p.y, bearing: 0 })),
      ships: C.schedule.map(entry => ({
        ...entry, ...C.start, status: 'queued', bearing: 0,
        waitUntil: 0, departed: null, reason: null
      })),
      groundings: 0, rescues: C.rescues, safe: 0, log: []
    };
  }

  function note(s, text, id = 0) {
    s.log.push({ frame: s.frame, id, text });
    if (s.log.length > 64) s.log.shift();
  }
  function reject(s, text) {
    note(s, text);
    return false;
  }
  function finish(s, mode, text) {
    s.mode = mode;
    note(s, text);
  }
  function enter(s, ship) {
    ship.status = 'inbound';
    note(s, ship.id + ' 号进港，目标' + C.lanes[ship.target].name, ship.id);
  }
  function wait(s, ship) {
    ship.status = 'waiting';
    ship.reason = null;
    ship.waitUntil = s.frame + C.waitFrames;
  }
  function ground(s, ship, reason, message) {
    ship.status = 'stranded';
    ship.reason = reason;
    ship.waitUntil = 0;
    s.groundings++;
    note(s, ship.id + ' 号搁浅，' + message, ship.id);
    if (s.groundings >= C.groundingLimit) {
      finish(s, 'lost', '累计两次搁浅');
    }
  }

  // 浮标只能使用一次。船只离开岔口后不再受潮汐变化影响。
  function readBuoy(s, ship) {
    const lane = s.buoy;
    s.buoy = null;
    if (lane !== ship.target) {
      ground(s, ship, 'wrong', '航向错误，目标为' + C.lanes[ship.target].name);
    } else if (lane === s.closed) {
      ground(s, ship, 'closed', C.lanes[lane].name + '正在封航');
    } else {
      ship.status = 'outbound';
      ship.waitUntil = 0;
      ship.departed = s.frame;
      const bend = C.lanes[lane].bend;
      ship.bearing = Math.atan2(bend.y - ship.y, bend.x - ship.x);
      note(s, ship.id + ' 号驶入' + C.lanes[lane].name, ship.id);
    }
  }
  function deploy(s, boat, lane) {
    if (lane !== 'north' && lane !== 'south') return reject(s, '请选择北线或南线');
    if (distance(boat, C.fork) > C.deployRadius) return reject(s, '先驶入岔口布标圈');
    if (s.buoy === lane) return reject(s, '已有同向浮标，无需重复投放');
    if (boat.stock === 0) return reject(s, boat.name + ' 艇已无浮标，请切换引航艇');
    boat.stock--;
    note(s, boat.name + ' 艇' + (s.buoy ? '替换为' : '投放') + C.lanes[lane].name + '浮标');
    s.buoy = lane;
    // 救援可能使两船同时待命，按截止帧、船号依次放行。
    const first = s.ships.filter(p => p.status === 'waiting')
      .sort((a, b) => a.waitUntil - b.waitUntil || a.id - b.id)[0];
    if (first) readBuoy(s, first);
    return true;
  }
  function rescue(s, boat) {
    if (!s.rescues) return reject(s, '本局救援次数已用完');
    const ship = s.ships.find(p => p.status === 'stranded');
    if (!ship) return reject(s, '当前没有搁浅船只');
    if (distance(boat, ship) > C.rescueRadius) return reject(s, '请先靠近搁浅船只');
    s.rescues--;
    s.buoy = null;
    wait(s, ship);
    note(s, ship.id + ' 号已脱浅，请重新布标', ship.id);
    return true;
  }

  function command(s, cmd) {
    if (!cmd || typeof cmd.type !== 'string') return false;
    if (cmd.type === 'restart') {
      Object.assign(s, create(s.offset !== 0));
      return true;
    }
    if (cmd.type === 'challenge' && s.mode === 'ready' && typeof cmd.enabled === 'boolean') {
      Object.assign(s, create(cmd.enabled));
      return true;
    }
    if (cmd.type === 'start' && s.mode === 'ready') {
      s.mode = 'running';
      for (const ship of s.ships) if (ship.spawn === 0) enter(s, ship);
      return true;
    }
    if (cmd.type === 'resume' && s.mode === 'paused') {
      s.mode = 'running';
      return true;
    }
    if (s.mode !== 'running') return false;
    const boat = s.boats[s.selected];
    switch (cmd.type) {
      case 'pause':
        s.mode = 'paused';
        return true;
      case 'select':
        if (!Number.isInteger(cmd.index) || !s.boats[cmd.index]) return reject(s, '未知引航艇');
        s.selected = cmd.index;
        return true;
      case 'move': {
        if (!Number.isFinite(cmd.x) || !Number.isFinite(cmd.y)) return reject(s, '目标坐标无效');
        const { minX, maxX, minY, maxY } = C.bounds;
        boat.tx = clamp(cmd.x, minX, maxX);
        boat.ty = clamp(cmd.y, minY, maxY);
        if (boat.tx !== boat.x || boat.ty !== boat.y) {
          boat.bearing = Math.atan2(boat.ty - boat.y, boat.tx - boat.x);
        }
        if (boat.tx !== cmd.x || boat.ty !== cmd.y) note(s, '目标已调整至引航区边界');
        return true;
      }
      case 'deploy': return deploy(s, boat, cmd.lane);
      case 'rescue': return rescue(s, boat);
      default: return reject(s, '无效调度指令');
    }
  }

  // 以累计航程插值，在弯道保留本帧尚未走完的距离。
  function place(p, a, b, d) {
    const length = distance(a, b);
    p.bearing = Math.atan2(b.y - a.y, b.x - a.x);
    if (d >= length) {
      p.x = b.x;
      p.y = b.y;
      return true;
    }
    p.x = a.x + (b.x - a.x) * (d / length);
    p.y = a.y + (b.y - a.y) * (d / length);
    return false;
  }
  function advanceShip(s, ship) {
    switch (ship.status) {
      case 'queued':
        if (s.frame === ship.spawn) enter(s, ship);
        break;
      case 'inbound': {
        const elapsed = s.frame - ship.spawn;
        place(ship, C.start, C.fork, elapsed * C.shipSpeed / C.fps);
        if (elapsed === inboundFrames) {
          if (s.buoy) readBuoy(s, ship);
          else {
            wait(s, ship);
            note(s, ship.id + ' 号到达岔口，最多可等 ' + C.waitFrames/C.fps + ' 秒', ship.id);
          }
        }
        break;
      }
      case 'waiting':
        if (s.frame >= ship.waitUntil) ground(s, ship, 'wait', '等候超时');
        break;
      case 'outbound': {
        const { bend, exit } = C.lanes[ship.target];
        const d = (s.frame - ship.departed) * C.shipSpeed / C.fps;
        const firstLeg = distance(C.fork, bend);
        if (d < firstLeg) {
          place(ship, C.fork, bend, d);
        } else if (place(ship, bend, exit, d - firstLeg)) {
          ship.status = 'safe';
          s.safe++;
          note(s, ship.id + ' 号安全离港', ship.id);
        }
        break;
      }
    }
  }
  function step(s) {
    if (s.mode !== 'running') return;
    s.frame++;
    s.closed = closure(s.frame + s.offset);
    for (const boat of s.boats) {
      if (boat.x !== boat.tx || boat.y !== boat.ty) {
        place(boat, boat, { x: boat.tx, y: boat.ty }, C.boatSpeed / C.fps);
      }
    }
    for (const ship of s.ships) {
      advanceShip(s, ship);
      if (s.mode === 'lost') return;
    }
    // 最后一帧准时抵达也算成功。
    if (s.safe === s.ships.length) finish(s, 'won', '全部商船安全离港');
    else if (s.frame >= C.limitFrames) finish(s, 'lost', '调度时间已到');
  }
  globalThis.HarborSim = Object.freeze({ create, command, step, closure });
})();
