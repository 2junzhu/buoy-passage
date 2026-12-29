'use strict';
// 在项目根目录运行 node tests/verify.cjs。无需浏览器、网络或 npm 安装。
// 仅通过游戏的公开指令操作。预期来自题面，不读取引擎常量来构造答案。
const { isDeepStrictEqual } = require('node:util');
require('../shared/chart.js');
const student = process.argv.includes('--starter');
if(student) require('../starter/sim.js');
else require('../reference/sim.js');
const { create, command, step } = globalThis.HarborSim;
const route = require('./victory.json');
let state, label, subject, cases = 0, checks = 0;

function expect(id, field, actual, expected) {
  subject = id;
  checks++;
  if (!isDeepStrictEqual(actual, expected)) {
    const text = x => JSON.stringify(x) ?? String(x);
    throw new Error(field + '   预期 ' + text(expected) + '   实际 ' + text(actual));
  }
}
function to(frame, id) {
  subject = id;
  const count = frame - state.frame;
  if (count < 0) throw new Error('事件次序错误，预期帧 ' + frame + ' 实际帧 ' + state.frame);
  for (let i = 0; i < count; i++) {
    const prev = state.frame;
    step(state);
    expect(id, '逻辑帧', state.frame, prev + 1);
  }
}
function click(id, action, ok = true) {
  subject = id;
  const input = typeof action === 'string' ? { type: action } : action;
  expect(id, '指令 ' + JSON.stringify(input), command(state, input), ok);
}
function ship(id, status) {
  expect(id, '商船状态', state.ships[id - 1].status, status);
}
function deploy(id, lane, ok = true) { click(id, {type:'deploy', lane}, ok); }
function replay(limit = Infinity) {
  for (const {frame, ...action} of route) {
    if (frame > limit) break;
    const id = frame < 330 ? 1 : frame < 750 ? 2 : 3;
    to(frame, id);
    click(id, action);
  }
}
function test(title, run) {
  label = title;
  subject = '全局';
  state = create();
  run();
  console.log('PASS', title);
  cases++;
}
function finalState(id, mode, safe, groundings) {
  expect(id, '唯一终局、离港数、搁浅次数', [state.mode, state.safe, state.groundings],
    [mode, safe, groundings]);
  const before = JSON.stringify(state);
  for (let i = 0; i < 90; i++) step(state);
  expect(id, '终局冻结', JSON.stringify(state) === before, true);
  click(id, 'restart');
  expect(id, '重开回到初态', state, create());
}
function suite() {
  test('01 出生表、抵达岔口、等待截止与两次搁浅', () => {
    expect('全局', '初态', [state.mode,state.frame], ['ready',0]);
    click(1,'start');
    ship(1,'inbound');
    ship(2,'queued');
    expect(1,'起点', [state.ships[0].x,state.ships[0].y], [30,310]);
    expect('全局','目标航线',state.ships.map(x=>x.target),['north','south','north']);
    to(329,1); ship(1,'inbound');
    to(330,1); ship(1,'waiting');
    expect(1,'岔口', [state.ships[0].x,state.ships[0].y], [360,310]);
    to(419,2); ship(2,'queued');
    to(420,2); ship(2,'inbound');
    to(509,1); ship(1,'waiting');
    to(510,1); ship(1,'stranded');
    expect(1,'等候超时',state.ships[0].reason,'wait');
    expect(1,'一次搁浅后继续',state.mode,'running');
    to(750,2); ship(2,'waiting');
    to(839,3); ship(3,'queued');
    to(840,3); ship(3,'inbound');
    to(929,2); ship(2,'waiting');
    to(930,2); ship(2,'stranded');
    finalState(2,'lost',0,2);
  });

  test('02 点击、航速、改向、边界限制和两艇独立控制', () => {
    click('A','start');
    click('A',{type:'move',x:420,y:182});
    to(20,'A');
    expect('A','向东行驶', Math.round(state.boats[0].x*100),21600);
    click('A',{type:'move',x:144,y:182});
    to(30,'A');
    expect('A','改向西行', Math.round(state.boats[0].x*100),18000);
    click('B',{type:'select',index:1});
    click('B',{type:'move',x:1010,y:570});
    expect('B','限界目标', [state.boats[1].tx,state.boats[1].ty],[478,552]);
    to(145,'B');
    expect('B','两艇停靠',state.boats.map(b=>[b.x,b.y]),[[144,182],[478,552]]);
  });

  test('03 投放半径、重复点击、替换及库存耗尽', () => {
    click('A','start');
    deploy('A','north',false);
    click('A',{type:'move',x:267,y:310});
    to(70,'A');
    deploy('A','north',false);
    click('A',{type:'move',x:268,y:310});
    to(71,'A');
    deploy('A','south');
    deploy('A','south',false);
    expect('A','同色不重复扣除',state.boats[0].stock,1);
    deploy('A','north');
    deploy('A','south',false);
    expect('A','库存与标色',[...state.boats.map(b=>b.stock),state.buoy],[0,2,'north']);
    to(330,1); ship(1,'outbound');
    expect(1,'读标即消耗',state.buoy,null);
  });

  test('04 暂停锁定逻辑、恢复和局中重开', () => {
    replay(20);
    to(35,1);
    click(1,'pause');
    expect(1,'已暂停',state.mode,'paused');
    const snapshot=JSON.stringify(state);
    click('B',{type:'select',index:1},false);
    click('A',{type:'move',x:250,y:324},false);
    for (let i=0; i<300; i++) step(state);
    expect(1,'暂停期间计时、船位和潮汐',JSON.stringify(state)===snapshot,true);
    click(1,'resume');
    to(36,1);
    expect(1,'恢复',state.mode,'running');
    click(1,'restart');
    expect(1,'局中重开',state,create());
  });

  test('05 潮汐边界和正确标色遇封航仍搁浅', () => {
    replay(210);
    for (const [f,lane] of [[239,'north'],[240,null],[299,null],[300,'south']]) {
      to(f,1); expect(1,'关闭支路',state.closed,lane);
    }
    to(500,2); deploy(2,'south');
    for (const [f,lane] of [[539,'south'],[540,null],[599,null],[600,'north']]) {
      to(f,2); expect(2,'关闭支路',state.closed,lane);
    }
    to(1170,3); ship(3,'waiting');
    to(1203,3); expect(3,'北线关闭',state.closed,'north');
    deploy(3,'north'); ship(3,'stranded');
    expect(3,'拦截原因',state.ships[2].reason,'closed');
    expect(3,'封航搁浅',state.groundings,1);
  });

  test('06 投错颜色、救援消耗、重新引航并获胜', () => {
    replay(500);
    to(1160,3); deploy(3,'south');
    to(1170,3); ship(3,'stranded');
    expect(3,'错色原因',state.ships[2].reason,'wrong');
    expect(3,'两线开放时错色',state.closed,null);
    click(3,'rescue');
    expect(3,'救援消耗',state.rescues,0);
    ship(3,'waiting');
    click('A',{type:'select',index:0});
    deploy(3,'north'); ship(3,'outbound');
    to(1920,3);
    finalState(3,'won',3,1);
  });

  test('07 超出范围不能救援、超时判负', () => {
    replay(500);
    click('B',{type:'move',x:144,y:438});
    to(1350,3); ship(3,'stranded');
    click('B','rescue',false);
    expect(3,'未消耗救援',state.rescues,1);
    to(2249,3);
    expect(3,'超时前仍在进行',state.mode,'running');
    to(2250,3);
    finalState(3,'lost',2,1);
  });

  test('08 完整点击序列、三船离港和胜负互斥', () => {
    replay();
    for (let n=1; n<=3; n++) {
      const arrival=1080+(n-1)*420;
      to(arrival-1,n); ship(n,'outbound');
      to(arrival,n); ship(n,'safe');
      const s=state.ships[n-1];
      expect(n,'离港坐标',[s.x,s.y],[1040,n===2?472:148]);
      expect(n,'离港数',state.safe,n);
      expect(n,'胜负',state.mode,n===3?'won':'running');
    }
    finalState(3,'won',3,0);
  });
  test('09 紧急救援边界、等待时间重置和补标失败', () => {
    click('A','start');
    click('A',{type:'move',x:250,y:310});
    to(515,1); ship(1,'stranded');
    click(1,'rescue');
    expect(1,'有限救援和新等待到期帧',[state.rescues,state.ships[0].waitUntil],[0,695]);
    to(694,1); ship(1,'waiting');
    to(695,1); ship(1,'stranded');
    finalState(1,'lost',0,2);
  });

  test('10 救援后补标，最后一帧离港优先于超时', () => {
    replay(500);
    to(1350,3); ship(3,'stranded');
    click(3,'rescue');
    to(1500,3); ship(3,'waiting');
    deploy(3,'north');
    to(2249,3); ship(3,'outbound');
    to(2250,3); ship(3,'safe');
    finalState(3,'won',3,1);
  });
  test('11 非法选择、无效位置、救援与终局输入保护', () => {
    click('A',{type:'move',x:280,y:310},false);
    click('A','start');
    click('A','start',false);
    click('A',{type:'select',index:2},false);
    click('A',{type:'move',x:NaN,y:1},false);
    click('A','rescue',false);
    deploy('A','east',false);
    expect('A','无副作用',[state.selected,state.rescues,state.boats[0].stock,state.boats[0].tx],[0,1,2,144]);
    to(930,2);
    const terminal=JSON.stringify(state);
    for(const k of ['start','pause','resume','rescue'])click(2,k,false);
    expect(2,'失败后不能再操作',JSON.stringify(state),terminal);
  });
  test('12 两船同时候标时的先到期优先', () => {
    replay(20);
    to(200,1);deploy(1,'south');
    to(750,2);
    ship(1,'stranded');ship(2,'waiting');
    to(751,1);click(1,'rescue');
    ship(1,'waiting');ship(2,'waiting');
    deploy(2,'south');ship(2,'outbound');ship(1,'waiting');
    click('B',{type:'select',index:1});
    click('B',{type:'move',x:322,y:364});
    to(840,1);deploy(1,'north');
    ship(1,'outbound');
    to(990,3);deploy(3,'north');
    to(1920,3);finalState(3,'won',3,1);
  });
  if(student)return;
  test('13 涨潮练习空置两次岔口、放行、切换回标准潮', () => {
    click(1,{type:'challenge',enabled:true});
    expect(1,'起始封航方向',state.closed,'south');
    replay(20);
    click(1,{type:'challenge',enabled:false},false);
    to(330,1);ship(1,'waiting');
    to(479,1);expect(1,'解封前一帧',state.closed,'north');
    to(480,1);deploy(1,'north');ship(1,'outbound');
    to(750,2);ship(2,'waiting');
    to(779,2);expect(2,'解封前一帧',state.closed,'south');
    to(780,2);deploy(2,'south');
    click('B',{type:'select',index:1});
    click('B',{type:'move',x:322,y:364});
    to(900,3);deploy(3,'north');
    to(1920,3);
    expect(3,'涨潮三船离港',[state.mode,state.safe],['won',3]);
    click(3,'restart');expect(3,'保留潮汐相位',state.closed,'south');
    click(3,{type:'challenge',enabled:false});
    expect(3,'清空后回到标准潮',state,create());
  });
}
try {
  suite();
  console.log('通过',cases,'组场景，共',checks,'项断言，含逐帧计时核对。');
} catch (error) {
  const f=state?.frame ?? 0;
  console.error('FAIL', label, '帧', f, '(' + (f/30).toFixed(3) + ' s)', '船号',subject);
  console.error(error.message);
  process.exitCode=1;
}
