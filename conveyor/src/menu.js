'use strict';

const BakeryMenu = (() => {
  const R = typeof require === 'function' ? require('./rules') : Rules;
  const P = typeof require === 'function' ? require('./paint') : Paint;
  const back = ['close', '回到流水线', '#d8eacb'];
  function menu(g) {
    const s = g.s, m = g.overlay;
    if (!m) return null;
    const day = Math.max(1, R.dayIndex(s.daily.key) - R.dayIndex(s.firstDay) + 1);
    if (m.kind === 'settings') return { title: '工坊设置', art: 'oven', rows: [
      ['本班已出货', P.number(s.boxes - (s.shiftBoxes || 0)) + ' 盒']
    ], actions: [['records', '试玩记录'], ['sound', '音效 · ' + (s.sound ? '开' : '关'), '#ffdfc9'],
      ...(s.shiftStarted ? [['shift', '收工，再开一班', '#f5dfbb']] : []), back] };
    if (m.kind === 'shift') return { title: '换班开工？', art: 'hopper', rows: [
      '金币和机器带到下一班。', '下一班从重新画一条传送带开始。'
    ], actions: [['newShift', '收工，开始下一班'], back] };
    if (m.kind === 'records') {
      const d1 = s.visitDays.some(k => R.dayIndex(k) === R.dayIndex(s.firstDay) + 1);
      const placed = new Set([...Object.values(s.machines), ...R.kinds.filter(k => s.stock[k] > 0)]).size;
      return { title: '试玩记录  #' + s.id, art: 'gift', rows: [
        ['营业日 / 打开次数', '第 ' + day + ' 天 / ' + s.opens + ' 次'],
        ['实际游玩日 / 次日回来', s.days.length + ' 天 / ' + (d1 ? '是' : '尚无记录')],
        ['游玩时长 / 开工班数', (s.seconds / 60).toFixed(1) + ' 分 / ' + s.runs + ' 班'],
        ['改线 / 累计出货', s.edits + ' 次 / ' + P.number(s.boxes) + ' 盒'],
        ['机器种类 / 入口', placed + ' 种 / Lv.' + (s.level + 1)],
        ['首盒草莓糕', s.firstCake ? '已出炉' : '待出炉'],
        ['最高常速收益', P.speed(s.best) + ' 金币/秒'],
        ['离线三倍 · 点击', s.ads.offline + ' 次'], ['全厂加速 · 点击', s.ads.boost + ' 次'],
        ['跳过半小时 · 点击', s.ads.skip + ' 次']
      ], actions: [back] };
    }
    if (m.kind === 'order') {
      const d = s.daily, art = {bread:'bread', cake:'cake', frosted:'frosted'}[d.kind];
      return { title: '今日烘焙订单', art, color: '#dcebcf', rows: [
        [d.name, d.count + ' / ' + d.target + ' 份'],
        d.pieces > 1 ? '同一炉先切成双份，再做成草莓糕。' :
          {bread:'只烤成面包就装盒。', cake:'面包挤奶油，再放上一颗草莓。', frosted:'挤完奶油就送进礼盒。'}[d.kind],
        ['交单奖励', '全厂 5 倍速 30 秒'], '每天零点换一张单。'
      ], actions: [...(!d.claimed && d.count >= d.target ? [['claimOrder','交单，领取加速']] : []), back] };
    }
    if (m.kind === 'shop') {
      const type = m.type, cost = R.price(s, type), name = type === 'level' ? '入口提速' : R.config.machines[type].name;
      const cap = type === 'level' && s.level >= R.config.maxLevel;
      const actions = [];
      if (!cap && s.coins >= cost) actions.push(['buy', '花 ' + P.number(cost) + ' 金币' + (type === 'level' ? '提速' : '买一台')]);
      else if (!cap && R.canSkip(s, type)) actions.push(['ad/skip', '跳过 30 分钟 · 试玩广告']);
      actions.push(back);
      return { title: name, art: type === 'level' ? 'hopper' : type, rows: [
        type === 'level' ? '让入口更快吐出下一颗面团。' : R.config.machines[type].tip,
        ['手头金币', P.number(s.coins)], cap ? '入口已经升满啦！' :
          [s.coins < cost ? '还差' : '价格', P.number(s.coins < cost ? cost - s.coins : cost) + ' 金币']
      ], actions };
    }
    if (m.kind === 'boost') return { title: '蛋糕冲刺', art: 'cake', rows: ['出面团和传送带一起提到 5 倍速。', ['持续时间', '2 分钟']],
      actions: [['ad/boost', '全厂加速 · 试玩广告'], back] };
    if (m.kind === 'offline') return { title: '工坊又开门啦', art: 'gift', rows: [['你不在时赚了', P.number(s.offline) + ' 金币'], '工坊最多替你忙 8 小时。'],
      actions: [['collect', '直接领取', '#cee6bd'], ['ad/offline', '收益 ×3 · 试玩广告']] };
    if (m.kind === 'ad') return { title: '试玩版广告', art: 'gift', rows: ['试玩版：这里将来是广告', ['奖励倒计时', Math.ceil(m.left) + ' 秒']],
      actions: [['cancelAd', '放弃奖励', '#f3dfcc']] };
    return null;
  }
  return { menu };
})();
if (typeof module !== 'undefined') module.exports = BakeryMenu;

