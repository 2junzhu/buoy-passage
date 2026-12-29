(() => {
  'use strict';
  const C=ChartData, sim=HarborSim, state=sim.create(), el=id=>document.getElementById(id);
  let credit=0, last='尚未输入指令';
  function inspect(){
    for (const [i,key] of ['a','b'].entries())el(key).setAttribute('aria-pressed',String(state.selected===i));
    el('trace').textContent=last+'\n'+[state.mode,'帧 '+state.frame,'所选 '+state.boats[state.selected].name,
      '库存 '+state.boats.map(b=>b.stock).join(' / '),'离港 '+state.safe,'搁浅 '+state.groundings].join('  ·  ');
  }
  function send(input){
    const f=state.frame,ok=sim.command(state,input);
    if(input.type==='restart')credit=0;
    last='F'+f+' '+JSON.stringify(input)+'  '+(ok?'已处理':'未处理');
    inspect();
  }
  for(const type of ['start','pause','resume','restart','rescue'])el(type).onclick=()=>send({type});
  for(const lane of ['north','south'])el(lane).onclick=()=>send({type:'deploy',lane});
  for(const [index,key] of ['a','b'].entries())el(key).onclick=()=>send({type:'select',index});
  SeaView.mount({
    parent:'sea', state, onTap:send,
    onReady:version=>{el('engine').textContent='Phaser '+version+' / STARTER';inspect()},
    onTick:dt=>{
      credit+=Math.min(dt,200)*C.fps;
      const before=state.frame;
      while(credit>=1000){sim.step(state);credit-=1000}
      if(before!==state.frame)inspect();
    }
  });
})();
