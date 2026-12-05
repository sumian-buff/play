(function () {
  'use strict';
  // Interaction beats shared with the third graybox, in milliseconds.
  const timing = { pickup:100, bagTap:280, drop:200, assistedDrop:240, merge:250, nameHold:1000,
    zip:240, snugHold:700, ferryZip:860, zipPull:180, zipBack:170 };
  if (typeof module === 'object') module.exports=timing;
  else globalThis.GridTiming=timing;
})();
