/* 交互层。游戏规则只由 sim.js 处理。物理逻辑的输入是一帧及一条指令。 */
(() => {
  'use strict';
  const S = HarborSim, C = ChartData, state = S.create();
  const el = id => document.getElementById(id);
  const pad = n => String(n).padStart(2,'0');
  const clock = seconds => pad(Math.floor(seconds/60)) + ':' + pad(seconds%60);
  const sec = frames => Math.ceil(Math.max(0,frames) / C.fps);
  const label = lane => lane === 'north' ? '▲ 北' : lane === 'south' ? '◆ 南' : '无';
  const approach = Math.ceil(Math.hypot(C.fork.x-C.start.x,C.fork.y-C.start.y) * C.fps / C.shipSpeed);
  const dist = b => Math.hypot(b.x-C.fork.x, b.y-C.fork.y);
  const rules = el('handbook'), logs = el('records');
  let speed=1, accum=0, lastPaint=-1, loaded=false, dialogResume=false;
  function put(id, value) {
    const node=el(id);
    if(node.textContent!==value) node.textContent=value;
  }
  function issue(cmd) {
    if(!loaded) return;
    if(S.command(state,cmd) && ['restart','challenge'].includes(cmd.type)){
      speed=1;
      accum=0;
    }
    paint();
  }
  function act() {
    const type = ({ready:'start', running:'pause', paused:'resume'})[state.mode] || 'restart';
    issue({type});
  }
  const craft = state.ships.map(ship => {
    const row=document.createElement('div');
    row.className='row';
    const heading=document.createElement('b'), code=document.createElement('span'), status=document.createElement('span');
    code.className='ship-id';
    code.textContent=pad(ship.id);
    heading.className='target-'+ship.target;
    heading.append(code,label(ship.target)+'港');
    row.append(heading,status);
    el('list').append(row);
    return {row,status};
  });

  function drawShips() {
    state.ships.forEach((ship,i) => {
      const {row,status} = craft[i];
      const eta = ship.spawn + approach - state.frame;
      const toPort = ship.departed === null ? 0 : Math.hypot(
        C.lanes[ship.target].bend.x-C.fork.x, C.lanes[ship.target].bend.y-C.fork.y
      ) + C.lanes[ship.target].exit.x - C.lanes[ship.target].bend.x;
      const left = Math.ceil(C.fps*toPort/C.shipSpeed) + ship.departed - state.frame;
      const value=({
        queued: state.mode==='ready' ? sec(eta)+'s 到岔口' : sec(ship.spawn-state.frame)+'s 入场',
        inbound:sec(eta)+'s 到岔口', waiting:'等标 '+sec(ship.waitUntil-state.frame)+'s',
        stranded:state.mode==='lost'?'已搁浅':'搁浅 · 待救',outbound:sec(left)+'s 离港',safe:'✓ 已离港'
      })[ship.status];
      if(status.textContent!==value)status.textContent=value;
      row.className='row '+({inbound:'current',waiting:'current',stranded:'danger',safe:'arrived'}[ship.status]||'');
    });
  }

  function tip() {
    const boat=state.boats[state.selected], ready=state.mode==='ready';
    const ship=state.ships.find(h=>h.status==='waiting')||
      state.ships.find(h=>h.status==='inbound'||h.status==='queued');
    const stranded=state.ships.find(h=>h.status==='stranded');
    if(ready) return state.offset ?
      '潮汐提前 12 秒。前两船抵达时航线关闭，先空置岔口，等到开闸再布标。' :
      '开始后点白圈里的水面。艇入圈再放标，颜色匹配船的目标港。每枚只引一艘。';
    if(state.mode==='won'||state.mode==='lost')return '打开调度日志，查看每次读标、搁浅与离港的时刻。';
    if(stranded && !state.rescues)return '救援次数已用完。可重开本局，查看手册了解潮汐。';
    if(stranded)return dist(boat)>C.rescueRadius?'搁浅！先驶近岔口或切换附近的引航艇。':'按救援清空岔口，6 秒内补标。注意封航时段。';
    if(!ship)return '三艘船已过岔口，不再受潮汐影响。可切换航速，观察各自离港。';
    const dest=ship.target==='north'?'北':'南';
    if(ship.status==='waiting' && state.closed===ship.target)return '暂勿放标。'+dest+'线封航，等开闸后立即补标。';
    if(ship.status!=='waiting' && S.closure(ship.spawn+approach+state.offset)===ship.target)
      return '预计 '+ship.id+' 号到岔口时封航。让它先等标，开闸后再投。';
    if(state.buoy===ship.target)return '已为 '+ship.id+' 号布标。等船读标，再为下一艘调度。';
    if(!boat.stock)return '该艇库存用完。切换另一艘引航艇，驶入布标圈。';
    if(dist(boat)>C.deployRadius)return '选中 '+boat.name+' 艇。点白圈内的水面，让艇驶进圈内。';
    if(state.buoy)return '注意目标港！切换浮标颜色会额外消耗一枚。';
    if(ship.status==='waiting')return '船在等标，尽快放'+dest+'标。读标后浮标消失。';
    return ship.id+' 号去'+dest+'港。抵达时该线开放，现在可以提前放标。';
  }

  function paint() {
    const s=state, running=s.mode==='running', ready=s.mode==='ready', ended=['won','lost'].includes(s.mode);
    lastPaint=s.frame;
    put('clock',clock(sec(C.limitFrames-s.frame)));
    el('clock').classList.toggle('danger',C.limitFrames-s.frame<=10*C.fps);
    put('safe',s.safe+' / '+s.ships.length);
    put('ground',s.groundings+' / '+C.groundingLimit);
    el('ground').classList.toggle('danger',s.groundings>0);
    put('mode',s.offset?'涨潮挑战':'标准潮');
    el('challenge').hidden=!ready;
    el('challenge').setAttribute('aria-pressed',String(!!s.offset));
    put('challenge',s.offset?'切换到标准潮':'切换到涨潮挑战');
    put('go',({ready:'开始调度',running:'暂停航行',paused:'继续航行',won:'查看日志',lost:'查看日志'})[s.mode]);
    el('go').disabled=!loaded;
    el('challenge').disabled=!loaded;
    drawShips();
    const phase=(s.frame+s.offset)%C.cycleFrames;
    const change=C.closures.flatMap(w=>[w.from,w.until]).find(t=>phase<t) ?? C.cycleFrames;
    put('tide',s.closed?label(s.closed)+'线封航':'两线通航');
    put('next',sec(change-phase)+'s 后切换');
    el('pin').style.left=(100*phase/C.cycleFrames)+'%';
    put('prompt','岔口信号 · '+label(s.buoy)+(s.buoy?'标':''));
    put('tip',tip());
    for(let [i,id] of ['a','b'].entries()) {
      const boat=s.boats[i];
      const key=el(id);
      key.setAttribute('aria-pressed',String(s.selected===i));
      key.setAttribute('aria-label',boat.name+' 艇，剩余 '+boat.stock+' 枚浮标');
      put('stock'+boat.name,'●'.repeat(boat.stock)+'○'.repeat(C.pilots[i].stock-boat.stock));
    }
    for(const id of ['a','b','north','south','rescue'])el(id).disabled=!running;
    el('speed').disabled=!running;
    put('speed',speed+'× 航速');
    put('aid','救援 × '+s.rescues);
    const event=s.log.at(-1);
    put('notice',event?.text||'三船离港即胜 · 每艇两枚浮标 · 累计搁浅两次或超时即败');
    put('stamp',clock(Math.floor((event?.frame||0)/C.fps)));
    el('result').hidden=!ended && s.mode!=='paused';
    if(!el('result').hidden) {
      const won=s.mode==='won';
      put('title',ended?(won?'三船平安离港':'调度失败'):'航行暂停');
      put('banner',ended?(won?'ALL CLEAR':'SIGNAL LOST'):'PAUSED');
      put('reason',ended?(won?'用时 '+(s.frame/C.fps).toFixed(1)+' 秒 · 搁浅 '+s.groundings+' 次 · 剩余 '+s.boats.reduce((n,b)=>n+b.stock,0)+' 枚浮标':event.text+' · 已离港 '+s.safe+' 艘'):'计时与潮汐已冻结');
      put('again',ended?'返回起点':'继续航行');
    }
  }

  function onTick(dt) {
    if(state.mode!=='running')return;
    accum+=Math.min(dt,200)*C.fps*speed;
    const previousEvent=state.log.at(-1);
    while(accum>=1000 && state.mode==='running'){
      S.step(state);
      accum-=1000;
    }
    if(state.frame-lastPaint>=2 || state.mode!=='running' || previousEvent!==state.log.at(-1))paint();
  }
  function openInfo(dialog) {
    dialogResume=state.mode==='running';
    if(dialogResume)issue({type:'pause'});
    if(dialog===logs) {
      put('summary','本局 '+(state.frame/C.fps).toFixed(1)+' 秒 · 最新 64 条调度事件');
      const ol=el('entries');
      ol.replaceChildren();
      if(!state.log.length)ol.textContent='本局尚无调度记录。';
      for(const event of state.log.slice().reverse()){
        const li=document.createElement('li'), time=document.createElement('time');
        time.textContent=(event.frame/C.fps).toFixed(2)+'s';
        li.append(time,event.text);ol.append(li);
      }
    }
    dialog.showModal();
  }
  for(const dialog of [rules,logs]){
    for(const btn of dialog.querySelectorAll('.close'))btn.onclick=()=>dialog.close();
    dialog.onclose=()=>{
      if(dialogResume&&!document.hidden)issue({type:'resume'});
      dialogResume=false;
    };
  }
  el('guide').onclick=()=>openInfo(rules);
  el('log').onclick=()=>openInfo(logs);
  el('challenge').onclick=()=>issue({type:'challenge',enabled:!state.offset});
  el('again').onclick=act;
  el('go').onclick=()=>['won','lost'].includes(state.mode)?openInfo(logs):act();
  for(const [index,id] of ['a','b'].entries())el(id).onclick=()=>issue({type:'select',index});
  for(const lane of ['north','south'])el(lane).onclick=()=>issue({type:'deploy',lane});
  for(const type of ['rescue','restart'])el(type).onclick=()=>issue({type});
  el('speed').onclick=()=>{speed=speed===4?1:speed*2;paint()};
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||rules.open||logs.open)return;
    const arrows={ArrowUp:[0,-42],ArrowDown:[0,42],ArrowLeft:[-42,0],ArrowRight:[42,0]};
    if(arrows[e.code] && state.mode==='running'){
      e.preventDefault();
      const b=state.boats[state.selected], d=arrows[e.code];
      issue({type:'move',x:b.tx+d[0],y:b.ty+d[1]});
      return;
    }
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)act();return}
    if(e.repeat)return;
    const id=({Digit1:'a',Digit2:'b',KeyQ:'north',KeyE:'south',KeyR:'rescue'})[e.code];
    if(id)el(id).click();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      dialogResume=false;
      if(state.mode==='running')issue({type:'pause'});
    }
  });
  paint();
  SeaView.mount({parent:'sea',state,onTick,
    onTap:cmd=>{if(state.mode==='running')issue(cmd)},
    onReady:version=>{loaded=true;put('engine','Phaser '+version+' · 30 Hz · 离线版');paint()}
  });
})();
