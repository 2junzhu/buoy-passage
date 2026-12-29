/* 起始工程。可独立运行，只有选艇和点击目标的静态预览。 */
(() => {
  'use strict';
  const C = globalThis.ChartData;
  function create() {
    return {
      mode:'ready', frame:0, selected:0, buoy:null, closed:'north', offset:0,
      groundings:0, safe:0, rescues:C.rescues, log:[],
      boats:C.pilots.map(boat=>({...boat,tx:boat.x,ty:boat.y,bearing:0})),
      ships:C.schedule.map(entry=>({
        ...entry, ...C.start, status:'queued', bearing:0, waitUntil:0, departed:null, reason:null
      }))
    };
  }
  function command(state, input) {
    // TODO 1 按任务书限制指令可执行阶段，添加 start / pause / resume。
    if(input.type==='restart'){Object.assign(state,create());return true}
    if(input.type==='select' && Number.isInteger(input.index) && state.boats[input.index]){
      state.selected=input.index;
      return true;
    }
    if(input.type==='move' && Number.isFinite(input.x) && Number.isFinite(input.y)){
      // 这里只设置目标，尚未处理边界和移动。
      const boat=state.boats[state.selected];
      boat.tx=input.x;
      boat.ty=input.y;
      return true;
    }
    // TODO 2 放标、换色、救援及消耗。
    return false;
  }
  function step(state) {
    // TODO 3 每调用一次，正在运行的模拟应推进一个固定逻辑帧。
    // TODO 4 切换潮汐、生成商船、读标、设置搁浅原因并检查唯一终局。
  }
  globalThis.HarborSim = Object.freeze({create,command,step});
})();
