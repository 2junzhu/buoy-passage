/* 浮标航道 · 初始海图。位置单位为像素，速度单位为像素/秒，时刻均为整数帧。 */
(() => {
  'use strict';
  const fps = 30;
  const chart = {
    width: 1100, height: 620, fps,
    start: { x: 30, y: 310 },
    fork:  { x: 360, y: 310 },
    island: { x: 720, y: 310, radius: 112 },
    lanes: {
      north: { name: '北线', bend: { x: 515, y: 148 }, exit: { x: 1040, y: 148 } },
      south: { name: '南线', bend: { x: 515, y: 472 }, exit: { x: 1040, y: 472 } }
    },
    // 引航区整体在岛屿以西，区内任意两点之间的直线均可通航。
    bounds: { minX: 46, maxX: 478, minY: 68, maxY: 552 },
    pilots: [
      { name: 'A', x: 144, y: 182, stock: 2 },
      { name: 'B', x: 144, y: 438, stock: 2 }
    ],
    schedule: [
      { id: 1, spawn: 0,        target: 'north' },
      { id: 2, spawn: 14 * fps, target: 'south' },
      { id: 3, spawn: 28 * fps, target: 'north' }
    ],
    boatSpeed: 108, shipSpeed: 30,
    deployRadius: 92, rescueRadius: 110, rescues: 1, groundingLimit: 2,
    waitFrames: 6 * fps, limitFrames: 75 * fps, cycleFrames: 20 * fps,
    // 额外练习只改变开局的潮汐相位，基础题默认从第 0 秒开始。
    challengeOffset: 12 * fps,
    // 每段均包含起始帧，不含结束帧。未列出时段两线通航。
    closures: [
      { lane: 'north', from: 0,        until: 8 * fps },
      { lane: 'south', from: 10 * fps, until: 18 * fps }
    ]
  };
  function freeze(value) {
    if (value && typeof value === 'object') {
      for (const child of Object.values(value)) freeze(child);
      Object.freeze(value);
    }
    return value;
  }
  globalThis.ChartData = freeze(chart);
})();
