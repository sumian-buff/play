(function(root, make) {
  if (typeof module === 'object') module.exports = make(require('./economy'));
  else root.TravelDailyMoney = make(root.TravelMoney);
})(this, function(E) {
  // 现实日按设备当地的午夜换日。晴湾和一档共用特快奖金；四档为后期参数样本。
  return {
    expressRewards: E.tiers.map(tier => 150*tier.factor),
    replayRewards: {q1:20, q2:25, q3:30, q4:30, q5:35},
    replayDailyCap: 300,
    marketSlots: 3,
    overtimeHours: 4, overtimeMinHours: 2, overtimePerDay: 1,
    adPreviewMs: 3000
  };
});
