import { firstCity, readCity } from '../data/city-index.js';
                                                  

                                                                                                 
                                                        

export function startEntrance(download          , show                          , destination=firstCity) {
  let state          = { phase: 'station' };
  function update(next         ) {
    state = next;
    show(next);
  }
  show(state);

  return async function enter() {
    if (state.phase !== 'station' && state.phase !== 'retry') return;
    update({ phase: 'loading' });
    let city      ;
    try {
      city = readCity(await download(destination), destination);
    } catch {
      update({ phase: 'retry' });
      return;
    }
    update({ phase: 'city', city });
  };
}
