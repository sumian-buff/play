(function () {
  'use strict';
  const ferry = typeof module === 'object' ? require('./ferry-data') : globalThis.FerryData;
  // Each character is one fine cell. Four fine cells span one old cell.
  const solid = (w, h) => Array(h).fill('#'.repeat(w));
  const shapes = {
    fish: ['..###..##', '.#######.', '########.', '..###..##'],
    rice: ['.####.', '######', '######', '.####.'],
    shiso: ['.#..', '###.', '####'],
    morsel: ['.###.', '#####', '#####', '.###.'],
    ball: ['...##...', '..####..', '..####..', '.######.', '########', '########'],
    shell: ['######', '#####.', '#####.', '####..', '###...', '###...'],
    citrus: ['######', '.#####', '.#####', '..####', '...###', '...###'],
    sticks: solid(2, 14),
    camera: ['..###...', ...solid(8, 5)],
    cloth: [...solid(8, 2), '##...###'],
    guide: solid(4, 8),
    film: ['.###.', '#####', '#####', '####.'],
    lighthouse: ['....###....', '...#####...', '..#######..', '...#####...',
      ...Array(5).fill('....###....'), ...Array(4).fill('...#####...'),
      '..#######..', '..#######..', '.#########.', '###########'],
    boat: ['........#........', '.......##........', '......###........',
      '.....####.##.....', '....#####.###....', '...######.####...',
      '........######...', '#################', '.###############.', '...###########...'],
    towerPrint: solid(8, 2),
    boatPrint: solid(6, 3),
    pillow: ['..######', '.#######', '########', '..######', '..######', '########',
      '###..###', '##....##', '##....##', '#......#'],
    kerchief: ['######..', '#######.', '########', '###..###', '##....##', '##....##'],
    cap: ['...##...', '..####..', '..####..', '########'],
    pouch: [...solid(8, 4), '######..'],
    album: solid(5, 7),
    card: solid(5, 3),
    sleepMask: ['.##########.', '############', '##...######.']
  };
  // Name, footprint, ink, illustration detail. Insertions share their host's footprint.
  const items = {
    fish: ['小银鱼', 'fish', '#639caa', 'fish'],
    rice: ['米饭', 'rice', '#dfcda3', 'grains'],
    shiso: ['紫苏', 'shiso', '#a981a1', 'leaf'],
    fishRice: ['鱼肉饭', 'morsel', '#e0ba92', 'grains'],
    shisoRice: ['紫苏饭', 'morsel', '#baa4ac', 'grains'],
    shisoFish: ['紫苏鱼', 'fish', '#ab94a4', 'fish'],
    ball: ['紫苏鱼饭团', 'ball', '#ead7ad', 'nori'],
    shell: ['扇贝', 'shell', '#dc9d82', 'shell'],
    citrus: ['柚子瓣', 'citrus', '#e8b85f', 'citrus'],
    sticks: ['旅行筷', 'sticks', '#ad7658', 'sticks'],
    film: ['胶卷', 'film', '#dda957', 'film'],
    camera: ['相机', 'camera', '#719ba5', 'lens'],
    loaded: ['装卷相机', 'camera', '#719ba5', 'loaded'],
    cloth: ['镜头布', 'cloth', '#ccb0a3', 'stitch'],
    guide: ['海港手册', 'guide', '#94aa8b', 'book'],
    lighthouse: ['灯塔模型', 'lighthouse', '#d38c76', 'tower'],
    boat: ['彩船模型', 'boat', '#c89864', 'sail'],
    towerPrint: ['灯塔照片', 'towerPrint', '#c9d8d1', 'photo'],
    boatPrint: ['彩船照片', 'boatPrint', '#c2d3da', 'boatPhoto'],
    pillow: ['旅行颈枕', 'pillow', '#8cb5aa', 'stitch'],
    kerchief: ['方巾', 'kerchief', '#cca384', 'stitch'],
    cap: ['渔夫帽', 'cap', '#e1bc78', 'brim'],
    pouch: ['零钱包', 'pouch', '#a3adbd', 'purse'],
    album: ['邮册', 'album', '#a5ad89', 'book'],
    fullAlbum: ['纪念邮册', 'album', '#a5ad89', 'album'],
    card: ['明信片', 'card', '#e4c69c', 'mail'],
    map: ['海港折图', 'guide', '#bc9348', 'book'],
    sleepMask: ['旅行眼罩', 'sleepMask', '#aca7bf', 'stitch']
  };
  // Only food is reversible. The retained camera stays at its pickup location.
  const recipes = [
    ['mix', 'fish', 'rice', 'fishRice'], ['mix', 'shiso', 'rice', 'shisoRice'],
    ['mix', 'shiso', 'fishRice', 'ball'], ['mix', 'fish', 'shisoRice', 'ball'],
    ['mix', 'shiso', 'fish', 'shisoFish'], ['mix', 'rice', 'shisoFish', 'ball'],
    ['insert', 'film', 'camera', 'loaded'], ['insert', 'card', 'album', 'fullAlbum'],
    ['photo', 'loaded', 'lighthouse', 'towerPrint'], ['photo', 'loaded', 'boat', 'boatPrint']
  ].map(([mode, source, target, product]) => ({mode, source, target, product}));

  const stars = { allInside: 2, completelyFilled: 3 };
  // Finished poses are [type, column, row, clockwise turns]. The box mask is independent.
  // The shopping bag is the reverse expansion. The proof replays these merges by target ID.
  // Physical shell dimensions and leather corner radius are independent of the cargo.
  const [caseWidth,caseHeight]=ferry.size;
  const cornerRadius=3;
  const hardware=[
    {x:40,y:0,w:92,h:4,r:2,kind:'handle'},
    {x:233,y:170,w:19,h:14,r:2,kind:'guard'}
  ];
  function inRoundedRect(x,y,rect) {
    if(x<rect.x || y<rect.y || x>=rect.x+rect.w || y>=rect.y+rect.h)return false;
    const dx=Math.max(0,rect.r-Math.min(x-rect.x,rect.x+rect.w-x));
    const dy=Math.max(0,rect.r-Math.min(y-rect.y,rect.y+rect.h-y));
    return dx*dx+dy*dy<=rect.r*rect.r;
  }
  function openCase() {
    const rim={x:0,y:0,w:caseWidth,h:caseHeight,r:cornerRadius};
    return Array.from({length:caseHeight},(_,y)=>Array.from({length:caseWidth},(_,x)=>
      inRoundedRect(x+.5,y+.5,rim) && !hardware.some(p=>inRoundedRect(x+.5,y+.5,p))?'#':'.').join(''));
  }
  const levels = [
    {
      name: '海边的午餐', hint: '鱼、米饭和紫苏能捏成饭团。轻点长筷，让它横过来。',
      box: solid(14, 8),
      finish: [['shell',0,0,0], ['ball',3,0,0], ['citrus',8,0,0], ['sticks',0,6,1]],
      bag: ['rice','fish','shiso','shell','citrus','sticks'], steps: [[1,0],[2,0]],
      hints: {priority:['ball','sticks']}
    }, {
      name: '带走一道塔影', hint: '把胶卷拖给相机，再把相机拖到灯塔上。纸袋里也能拍。',
      box: [...Array(2).fill('############..'), ...solid(14,6), ...Array(2).fill('............##')],
      finish: [['cloth',0,0,0], ['loaded',0,2,0], ['guide',8,0,0], ['towerPrint',12,2,1]],
      bag: ['film','camera','lighthouse','cloth','guide'], steps: [[0,1],[1,2]],
      hints: {priority:['towerPrint','loaded']}
    }, {
      name: '转角的小箱', hint: '紫苏饭还可以加鱼。顺着箱壁的凸角，把颈枕和帽檐扣在一起。',
      box: ['..############..','.##############.','################','..##############',
        '..##############', ...solid(16,6), '##############..'],
      finish: [['pillow',0,0,0], ['kerchief',8,0,0], ['cap',8,3,0],
        ['pouch',8,7,0], ['ball',0,6,0]],
      bag: ['shisoRice','fish','pillow','kerchief','cap','pouch'], steps: [[1,0]],
      hints: {priority:['ball','pillow']}
    }, {
      name: '末班渡轮', hint: '末班船要开了，把晴湾的风景和路上吃的都塞进箱子吧。',
      art: 'ferry', box: openCase(), hardware, cornerRadius, finish: ferry.finish,
      bagHoldMs: 200,
      bag: ['film','camera','lighthouse','boat','card','album','rice','shiso','fish','cap','map'],
      example: {id:10,x:6,y:6},
      stars: {allInside:3,perParcel:1,minimum:1}, postage: {canRecallBeforeZip:true},
      steps: [[0,1],[1,2],[1,3],[4,5],[7,6],[8,6]],
      hints: {priority:['towerPrint','boatPrint','cap','ball']}
    }
  ];
  const hintDefaults={failures:8,idleMs:90000,adMs:1000,adMessageMs:2200,priority:[],
    adLabel:'看广告，帮我摆一件',adMessage:'（试玩版：这里会播一段广告）'};
  for (const level of levels) {
    if(!level.stars)level.stars=stars;
    level.hints={...hintDefaults,...level.hints};
  }
  const api = { shapes, items, recipes, levels, ferry, subdivision: 4 };
  if (typeof module === 'object') module.exports = api;
  else globalThis.GridData = api;
})();
