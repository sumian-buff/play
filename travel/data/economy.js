(function(root, make) {
  if (typeof module === 'object') module.exports=make(); else root.TravelMoney=make();
})(this, function(){
  return {
    baseHourly:50, offlineHours:8, graduation:400, ticket:400, lodging:300,
    dayMs:600000, reminderMs:60000, adMs:300000, adsPerDay:1,
    saleCap:3, salePrice:20, hourlyBonus:{qingwan:1,suzhou:2,maple:12},
    mapleRatio:0.65, starRatios:[0.25,0.55,0.85], capacity:{wall:3,shelf:5}
  };
});
