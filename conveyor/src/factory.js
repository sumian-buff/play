'use strict';

const Factory = (() => {
  const R = typeof require === 'function' ? require('./rules') : Rules;
  const T = typeof require === 'function' ? require('./track') : Track;
  function line(route) {
    return { track: T.build(route), parcels: [], nextIn: 0, sequence: 0, travel: 0,
      queue: [], displayTravel: 0, displayMachines: null };
  }
  // State for a parcel changes only as it actually passes each machine.
  function advance(s, belt, dt, event) {
    const boosted = Math.min(dt, s.boostLeft);
    const elapsed = dt + boosted * (R.config.boost - 1);
    const remaining = s.boostLeft - dt;
    let next = { ...s, seconds: s.seconds + dt, boostLeft: remaining > 1e-8 ? remaining : 0 };
    if (!s.route.length) return next;
    belt.travel += elapsed * R.config.beltSpeed;
    belt.nextIn -= elapsed;
    const interval = R.interval(s.level);
    while (belt.nextIn <= 0) {
      belt.parcels.push({ id: ++belt.sequence, d: -R.config.beltSpeed * (elapsed + belt.nextIn),
        marker: 0, item: R.raw(), pop: 0 });
      belt.nextIn += interval;
    }
    for (const parcel of belt.parcels) {
      parcel.d += R.config.beltSpeed * elapsed;
      parcel.pop = Math.max(0, parcel.pop - dt);
      while (parcel.marker < belt.track.marks.length && parcel.d >= belt.track.marks[parcel.marker].d) {
        const { cell } = belt.track.marks[parcel.marker++];
        if (!s.machines[cell]) continue;
        const prev = parcel.item;
        parcel.item = R.process(prev, s.machines[cell]);
        if (prev.unit !== parcel.item.unit || prev.pieces !== parcel.item.pieces || prev.kind !== parcel.item.kind) {
          parcel.pop = 0.36;
          event('process', { cell, parcel, before: prev });
        }
      }
      if (parcel.d >= belt.track.length) {
        const before = next;
        next = R.deliver(next, parcel.item);
        event('sale', { item: parcel.item, firstCake: !before.firstCake && next.firstCake, gift: !before.creamGift });
      }
    }
    belt.parcels = belt.parcels.filter(p => p.d < belt.track.length);
    return next;
  }
  // Draw upcoming batches earlier, then hand the same IDs to the live parcels.
  // At the outlet, displayed and actual distance coincide for every batch.
  function updateQueue(s, belt, dt, onProcess) {
    if (!s.route.length) return;
    const track = belt.track, ratio = 1.8 / R.config.beltSpeed;
    const lead = (1 - ratio) * Math.min(track.length, belt.travel);
    belt.displayTravel = ratio * belt.travel + lead;
    const previous = new Map(belt.queue.map(p => [p.id, p]));
    const layoutChanged = belt.displayMachines !== s.machines;
    belt.displayMachines = s.machines;
    belt.queue = [];
    function show(id, d, actual) {
      const old = previous.get(id);
      // A moved machine affects only work the simulation has yet to process.
      const base = layoutChanged ? actual : old;
      let marker = base?.marker ?? 0, item = base?.item ?? R.raw();
      let pop = Math.max(0, (old?.pop || 0) - dt);
      while (marker < track.marks.length && track.marks[marker].d <= d) {
        const {cell} = track.marks[marker++];
        if (!s.machines[cell]) continue;
        const before = item;
        item = R.process(before, s.machines[cell]);
        if (marker > (old?.marker || 0) && (item.unit !== before.unit || item.pieces !== before.pieces || item.kind !== before.kind)) {
          pop = 0.36;
          onProcess(cell, item, before);
        }
      }
      belt.queue.push({id, d, marker, item, pop});
    }
    for (const p of belt.parcels) show(p.id, ratio * p.d + lead, p);
    const spacing = R.interval(s.level) * R.config.beltSpeed * ratio;
    let id = belt.sequence;
    for (let d = lead - belt.nextIn * R.config.beltSpeed * ratio; d >= 0; d -= spacing) show(++id, d);
  }
  return { line, advance, updateQueue };
})();
if (typeof module !== 'undefined') module.exports = Factory;

