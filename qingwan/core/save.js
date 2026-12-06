                                       

                                                                
export const saveVersion = 2;

// FNV-1a over the serialized UTF-16 code units, for damaged or partial local writes.
function checksum(payload        ) {
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) hash = Math.imul(hash ^ payload.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function decode(slot               )              {
  if (!slot) return null;
  try {
    const { version, payload, check } = JSON.parse(slot);
    if (version !== saveVersion || typeof payload !== 'string' || checksum(version + '/' + payload) !== check) return null;
    const state = JSON.parse(payload);
    if (!Number.isSafeInteger(state?.revision) || state.revision < 0 || !Array.isArray(state.ledger) ||
        !Array.isArray(state.pieces) || !['packing', 'sealed', 'renew-or-home', 'home'].includes(state.phase)) return null;
    return state;
  } catch { return null; }
}

function newest(slots           ) {
  const first = decode(slots[0]), second = decode(slots[1]);
  if (second && (!first || second.revision > first.revision)) return { index: 1, state: second };
  return { index: 0, state: first };
}

export function restoreSave(slots           ) {
  return newest(slots).state;
}

/** The storage adapter writes only this one slot, serially, after each committed revision. */
export function prepareSave(slots           , game      ) {
  const { index, state } = newest(slots);
  if (state && game.revision <= state.revision) return null;
  const payload = JSON.stringify({ ...game, held: null });
  return { index: state ? 1 - index : 0, value: JSON.stringify({ version: saveVersion,
    check: checksum(saveVersion + '/' + payload), payload }) };
}
