// 🔣 작은 도트 그림문자 (12x12) — 스킬 10종과 속성 9종. 이모지 대신 쓴다
import { dots } from './art.js';

const P = { k: '#1e1426', w: '#ffffff', r: '#f0503c', o: '#ff9c3c', y: '#ffd84c', g: '#6cc858', G: '#2f8a4a', b: '#4ca8f0', B: '#2c64b8', c: '#a0f0ff', p: '#b868f0', P: '#6c2c9c', n: '#b07c4c', N: '#6c4430', s: '#a8a4b8', S: '#605c74', e: '#7ce8c0' };
const I = {
  dash: ['............', '.....y....ss', '..y...y..sSS', '...yy.yy.sSs', 'www.yyyyysSS', '.....yyoossS', 'www.yyoooosS', '.....yyoossS', '...yy.yy.sSs', '..y...y..sSS', '.....y....ss', '............'],
  shield: ['.yyyyyyyyyy.', 'yoooooooooNy', 'yoowwooooNNy', 'yowwwooooNNy', 'yowwoooooNNy', 'yoooooooNNNy', 'yooooooNNNNy', '.yooooNNNNy.', '.yoooNNNNNy.', '..yooNNNNy..', '...yyNNyy...', '.....yy.....'],
  neck: ['............', '......bbbb..', '.....bbbkbb.', '.....bbbbbbb', '.....bbb....', '....bbbb....', '....bbb.....', '...bbbb.....', '..nnnnnnnnn.', '.nNnnNnnNnnn', '.N........N.', '.N........N.'],
  atk: ['.........ww.', '........wwww', '..ww...wwwy.', '.wwww.wwwy..', '..wwywwwy...', '...yywwy....', '....wwyy....', '...wwwywww..', '..wwwy.ywww.', '.wwwy...ywww', '.wwy.....yw.', '..y.........'],
  roll: ['....eeee....', '..eeeeeeee..', '.eee....eee.', '.ee......ee.', 'ee..........', 'ee.....e....', 'ee.....ee...', '.ee..eeeee..', '.eee.eeeeee.', '..ee.eeeee..', '.......ee...', '.......e....'],
  ult: ['.....yy.....', '.....yy.....', '....yyyy....', '....ywwy....', 'yyyyywwyyyyy', '.yywwwwwwyy.', '..yywwwwyy..', '...ywwwwy...', '..yywyywyy..', '..yyy..yyy..', '.yyy....yyy.', '.y........y.'],
  swap: ['...b........', '..bb........', '.bbbbbbbbb..', 'bbbbbbbbbb..', '.bbbbbbbbb..', '..bb........', '........bb..', '..bbbbbbbbb.', '..bbbbbbbbbb', '..bbbbbbbbb.', '........bb..', '........b...'],
  glide: ['............', '.......wwww.', '.....wwwwc..', '....wwwwcc..', '...wwwwcccw.', '..wwwwccww..', '..wwwccwww..', '..wwccwwc...', '..wcwwcc....', '...wwcc.....', '....cc......', '............'],
  fire: ['.....r......', '.....rr.....', '....rrr..r..', '...rror.rr..', '..rrooorrr..', '..rooooorrr.', '.rrooyooorr.', '.rooyyyoorr.', '.rooywyyoor.', '.rroywwyorr.', '..rrywwyrr..', '...rrrrrr...'],
  freeze: ['.....cc.....', '..c..cc..c..', '...c.cc.c...', '.c..cccc..c.', '..c.cwwc.c..', 'cccccwwccccc', 'cccccwwccccc', '..c.cwwc.c..', '.c..cccc..c.', '...c.cc.c...', '..c..cc..c..', '.....cc.....'],
  quake: ['......ss....', '....ssSSs...', '...sssSSSs..', '..ssssSSSS..', '..sssSSSSSs.', '.sssSSSSSSS.', '............', 'nnnn.nn.nnnn', 'NnnN.nN.Nnnn', '.NN.nn.nNNN.', 'N..NN.NN..N.', '............'],
  bounce: ['....pppp....', '..ppppppPP..', '.ppwwppppPP.', '.ppwwpppwPP.', 'ppppppppwwPP', 'pppppppppPPP', '.PPPwwwwPPP.', '....wwss....', '....wwss....', '....wwss....', '..y.wwss.y..', '.y........y.'],
  blink: ['......yyyy..', '.....yyyy...', '....yyyy....', '...yyyy.....', '..yyyyyyyy..', '.yyyywwyy...', '....yyyy....', '...yyyy.....', '...yyy......', '..yyy.......', '..yy........', '.y..........'],
  surf: ['............', '.....bbb....', '...bbwwbb...', '..bbw..wbb..', '.bbw....ww..', '.bbB........', 'bbbB.....b..', 'bbbBB...bbb.', 'bbbbBBBBbbbb', 'BbbbbbbbbbbB', '.BBBBBBBBBB.', '............'],
  primal: ['............', '.ww.....ww..', 'wwww...wwww.', 'wwwww.wwwww.', '.wwwwwwwww..', '...wwwwww...', '...wwwwww...', '..wwwwwwwww.', '.wwwww.wwwww', '.wwww...wwww', '..ww.....ww.', '............'],
  water: ['.....b......', '.....bb.....', '....bbb.....', '....bbbb....', '...bbbbbb...', '..bbwbbbbb..', '..bwwbbbbB..', '.bbwbbbbbBB.', '.bbbbbbbBBB.', '.bbbbbbBBBB.', '..bbbBBBBB..', '....BBBB....'],
  grass: ['........ggg.', '.....ggggGg.', '...gggggGgg.', '..ggggGGggg.', '..gggGggggG.', '.gggGggggGG.', '.ggGggggGG..', '.gGgggGGG...', '.GggGGG.....', '.GGG........', 'GG..........', 'G...........'],
  wind: ['....eee.....', '...e...e....', '.......e....', 'eeeeeee.....', '............', 'eeeeeeeeee..', '..........e.', '.........e..', 'eeeeeee.....', '.......e....', '.......e....', '.....ee.....'],
  poison: ['...pppppp...', '..pppppppp..', '.ppppppppPP.', '.pkkppkkpPP.', '.pkkppkkpPP.', '.ppppppppPP.', '..pppkppPP..', '...pppppP...', '...pwpwpP...', '...pwpwpP...', '....pppp....', '............'],
};
Object.assign(I, { ice: I.freeze, thunder: I.blink, earth: I.quake });
const cache = {};
export const ICON = (n) => cache[n] || (cache[n] = dots(I[n] || I.primal, P));
