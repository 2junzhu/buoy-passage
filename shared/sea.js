/* 海图渲染与点选适配器。起始工程和参考工程共享，不能在这里改变规则状态。 */
(() => {
  'use strict';
  const C = ChartData;
  function mount({parent, state, onTap, onTick, onReady}) {
    const surface = document.getElementById(parent);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last = '', idleTime = 0;
    function create() {
      const tex = (key, width, height, draw) => {
        const t = this.textures.createCanvas(key, width, height);
        if (draw) draw(t.context);
        t.refresh();
        return t;
      };
      tex('chart', C.width, C.height, ChartArt.chart);
      this.add.image(0, 0, 'chart').setOrigin(0);
      ['north','south','pilot'].forEach(key => tex(key, 80, 48, ctx => ChartArt.vessel(ctx, key)));
      this.wake = this.add.graphics();
      this.fleet = [...state.boats,...state.ships].map(o => this.add.image(o.x, o.y, o.target || 'pilot'));
      this.marks = tex('marks', C.width, C.height);
      this.add.image(0, 0, 'marks').setOrigin(0);
      const canvas = this.game.canvas;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', '航道海图。引航艇 A 在左上，B 在左下。左侧虚线圆是布标区，北港在右上，南港在右下。');
      canvas.style.touchAction = 'none';
      // Phaser 负责鼠标与触摸输入。自适应宽度变化后，刷新实际画布尺寸。
      const resize = new ResizeObserver(() => this.scale.updateBounds());
      resize.observe(canvas);
      this.events.once('shutdown', () => resize.disconnect());
      this.input.on('pointerdown', p => {
        if (p.rightButtonDown()) return;
        const x = Math.round(p.x), y = Math.round(p.y);
        const near = state.boats.map((b,index) => ({
          index, distance: Math.hypot(b.x - x, b.y - y)
        })).filter(v => v.distance <= 29).sort((a,b) => a.distance - b.distance);
        const pick = near.length === 2 && near[0].distance === near[1].distance
          ? 1 - state.selected : near[0]?.index;
        onTap(pick === undefined ? {type:'move',x,y} : {type:'select',index:pick});
      });
      surface.dataset.ready = 'true';
      onReady?.(Phaser.VERSION);
    }

    function drawWake(g, boat, t, i) {
      const moving = i < 2 ? Math.hypot(boat.x - boat.tx,boat.y - boat.ty) > 0.01
        : ['inbound','outbound'].includes(boat.status);
      if (!moving || reduced) return;
      const x = Math.cos(boat.bearing), y = Math.sin(boat.bearing);
      const len = i < 2 ? 24 : 32;
      for (let j=0; j<5; j++) {
        const p = (j / 5 + t * (i < 2 ? 1.6 : 0.8)) % 1;
        const d = len + p * 32, r = 6 + p * 11;
        g.lineStyle(2.2,0xd6fff0,0.68*(1-p));
        for (const sign of [-1,1]) {
          const a = boat.x - x*d - y*r*sign, b = boat.y - y*d + x*r*sign;
          g.lineBetween(a,b,a-x*6-y*sign*3,b-y*6+x*sign*3);
        }
      }
    }

    function update(time, dt) {
      onTick(dt);
      const s = state;
      // 开场只有环境动画。暂停、结束时冻结海图，逻辑只依赖整数帧。
      if (s.mode === 'ready' && !reduced) idleTime += dt/1000;
      const t = s.mode === 'ready' ? idleTime : s.frame / C.fps;
      const stamp = [s.mode,s.frame,s.offset,s.selected,s.buoy,s.closed,s.log?.length,
        ...s.boats.flatMap(b => [b.tx,b.ty]),...s.ships.map(h=>h.status),Math.round(t*30)].join('|');
      if (last === stamp) return;
      last = stamp;
      this.wake.clear();
      [...s.boats,...s.ships].forEach((o,i) => {
        const visible = !['queued','safe'].includes(o.status);
        this.fleet[i].setVisible(visible).setPosition(o.x,o.y+(reduced?0:Math.sin(t*3+i)*1.1)).setRotation(o.bearing);
        if (visible && s.mode !== 'ready') drawWake(this.wake,o,t,i);
      });
      const ctx = this.marks.context;
      ctx.clearRect(0,0,C.width,C.height);
      ChartArt.overlay(ctx,s,t);
      this.marks.refresh();
    }
    return new Phaser.Game({
      type:Phaser.CANVAS, parent, width:C.width, height:C.height,
      backgroundColor:'#237e85', audio:{noAudio:true}, banner:false,
      disableContextMenu:true, scene:{create,update}, fps:{target:60}
    });
  }
  globalThis.SeaView = Object.freeze({mount});
})();
