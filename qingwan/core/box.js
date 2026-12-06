import { footprint, freeMap } from './geometry.js';
                                          

                                    
                                                                          
                                                                  

/** # means material on a fitting or sticker, and usable lining on the shell. */
export function boxMask(box     )       {
  return { rows: freeMap(box.shell.rows, box.fittings.map(part => ({
    x: part.x, y: part.y, shape: footprint(part.rows)
  }))) };
}
