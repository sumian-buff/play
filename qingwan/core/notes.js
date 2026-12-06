export const noteText = {
  WQ01: '秃黄油只拌面、拌饭，泡进汤里鲜味就散啦。——阿沅',
  WQ02: '虾仁要配白汤，过桥分开放，泡久了就老了。——阿沅',
  WQ03: '焖肉要压在滚烫的汤面底下焐化，配冷拌面就硬啦。——阿沅',
  WQ04: '爆鱼是甜口酱汁，配红汤才对味。——阿沅',
  WQ05: '猪油年糕要切片裹蛋液，小火慢煎。——阿沅'
}         ;
                                           
                                                                                               
const key = 'suitcase/suzhou/seen-notes/v1';

export function readNotes(store                         )           {
  try {
    const values          = JSON.parse(store.get(key) ?? '[]');
    return Array.isArray(values) ? [...new Set(values.filter((id)               =>
      typeof id === 'string' && Object.hasOwn(noteText,id)))] : [];
  } catch { return []; }
}

export function recordNote(store             , id        ) {
  const seen = readNotes(store);
  if (seen.includes(id) || !Object.hasOwn(noteText,id)) return;
  try { store.set(key, JSON.stringify([...seen,id])); } catch { /* The card can still be read on screen. */ }
}
