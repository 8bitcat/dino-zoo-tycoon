// world.js – samlar världens grafik i ett gränssnitt (docs/GRAFIK.md, avsnitt B). Ritkoden ligger i mark.js (mark och
// staket), bygg.js (natur, butiker, byggnader, jeep, skräp) och folk.js (människor), alla på volymerna i form.js.
export const TILE = 16;
export { groundTile, fenceTile } from './mark.js';
export { OBJ_META, objCanvas, vinterEntre, jeep, litter } from './bygg.js';
export { PERSON, person, randomLook, staffLook } from './folk.js';
