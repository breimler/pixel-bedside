// Buddy sprites, palette and drawing (from the art reference in pixel-bedside.md).
const CAT=[
"...K..........K.....",
"..KPK........KPK....",
"..KPWK......KWPK....",
".KWWWWKKKKKKWWWWK...",
".KWWWWWWWWWWWWWWK...",
"KWWWWWWWWWWWWWWWWK..",
"KWWWEEWWWWWWEEWWWK..",
"KWWWEEWWWWWWEEWWWK..",
"KWPPWWWWKKWWWWPPWK..",
"KWWWWWWWWWWWWWWWWK..",
".KWWWWWWWWWWWWWWK...",
"..KKWWWWWWWWWWKK....",
"..KWWWWWWWWWWWWK.KK.",
".KWWGWWWWWWWWGWWKKWK",
".KWWGWWWWWWWWGWWKWK.",
".KWWWWWWWWWWWWWWKWK.",
".KWWKWWWWWWWWKWWKK..",
"..KKKKKKKKKKKKKK....",
];
const LAPTOP=[
".KKKKKKKKKK.",
".KLLLLLLLLK.",
".KLMMMLLLLK.",
".KLLLMMMMLK.",
".KLMMLLLLLK.",
"KKKKKKKKKKKK",
"KGGGGGGGGGGK",
];
const DOG=[
"....................",
"....KKKKKKKKKK......",
"..KKTTTTTTTTTTKK....",
".KBBTTTTTTTTTTBBK...",
"KBBBTTTTTTTTTTBBBK..",
"KBBBTTTTTTTTTTBBBK..",
"KBBTEETTTTTTEETBBK..",
"KBBTEETTTTTTEETBBK..",
".KBTTTTWKKWTTTTBK...",
"..KTTTWWWWWWTTTK....",
"..KTTTTWWWWTTTTK....",
"...KKTTTTTTTTKK.....",
"..KTTTTTTTTTTTTK....",
".KTTWWWWWWWWWWTTK.KK",
".KTTWWWWWWWWWWTTKKTK",
".KTTTWWWWWWWWTTTK...",
".KTTKTTTTTTTTKTTK...",
"..KKKKKKKKKKKKKK....",
];
const BUNNY=[
"...KK........KK.....",
"..KPWK......KWPK....",
"..KPWK......KWPK....",
"..KPWKKKKKKKKWPK....",
".KWWWWWWWWWWWWWWK...",
"KWWWWWWWWWWWWWWWWK..",
"KWWWEEWWWWWWEEWWWK..",
"KWWWEEWWWWWWEEWWWK..",
"KWPPWWWWPPWWWWPPWK..",
"KWWWWWWWKKWWWWWWWK..",
".KWWWWWWWWWWWWWWK...",
"..KKWWWWWWWWWWKK....",
"..KWWWWWWWWWWWWK....",
".KWWWGWWWWWWGWWWK...",
".KWWWWWWWWWWWWWWKWK.",
".KWWWWWWWWWWWWWWKK..",
".KWWKWWWWWWWWKWWK...",
"..KKKKKKKKKKKKKK....",
];
const FROG=[
"....................",
"....................",
"....................",
"...KKKK....KKKK.....",
"..KFFFFK..KFFFFK....",
".KFWWWWFKKFWWWWFK...",
"KFFWEEWFFFFWEEWFFK..",
"KFFWEEWFFFFWEEWFFK..",
"KFFFFFFFFFFFFFFFFK..",
"KFFKFFFFFFFFFFKFFK..",
"KFFFKKKKKKKKKKFFFK..",
".KFFFFFFFFFFFFFFK...",
".KFFFFFFFFFFFFFFK...",
"KFFLLLLLLLLLLLLFFK..",
"KFFLLLLLLLLLLLLFFK..",
"KFFFLLLLLLLLLLFFFK..",
"KFFKKFFFFFFFFKKFFK..",
".KKK.KKKKKKKK.KKK...",
];
const OWL=[
"...K.........K......",
"..KBK........KBK....",
"..KBBKKKKKKKKBBK....",
".KBBBBBBBBBBBBBBK...",
"KBBOOOOBBBBOOOOBBK..",
"KBOOOOOOBBOOOOOOBK..",
"KBOOEEOOBBOOEEOOBK..",
"KBOOEEOOBBOOEEOOBK..",
"KBOOOOOOYYOOOOOOBK..",
"KBBOOOOBYYBOOOOBBK..",
".KBBBBBBBBBBBBBBK...",
".KBBCCCCCCCCCCBBK...",
"KBBCCVCCCCCCVCCBBK..",
"KBBCCCCVCCVCCCCBBK..",
"KBBCCVCCCCCCVCCBBK..",
".KBBCCCCCCCCCCBBK...",
"..KBBBBBBBBBBBBK....",
"...KYYK....KYYK.....",
];
const BUDDIES={
  cat:{name:'Pip',kind:'Cat',rows:CAT,lid:'G',face:'W',pal:{}},
  dog:{name:'Biscuit',kind:'Dog',rows:DOG,lid:'B',face:'T',pal:{}},
  bunny:{name:'Clover',kind:'Bunny',rows:BUNNY,lid:'G',face:'W',pal:{W:'#f3e9de',G:'#dccbb9'}},
  frog:{name:'Fern',kind:'Frog',rows:FROG,lid:'F',face:'F',pal:{}},
  owl:{name:'Hoot',kind:'Owl',rows:OWL,lid:'B',face:'O',pal:{}}
};
const COL={K:'#1a1f52',W:'#fbf7ff',P:'#f2a6cf',G:'#c9cdf5',E:'#1a1f52',L:'#7fc4ff',M:'#e8f6ff',T:'#eebf8f',B:'#a8683f',F:'#7dcf6a',O:'#f6efff',C:'#e9dcff',V:'#9b7ad8',Y:'#ffc94d'};
const OWLPAL={B:'#9b7ad8',L:'#7fc4ff'};BUDDIES.owl.pal=OWLPAL;BUDDIES.frog.pal={L:'#c8efa8'};
let bKey='cat';
const buddy=()=>BUDDIES[bKey]||BUDDIES.cat;
function spriteRows(b,eyes){
  const rows=b.rows.map(r=>r.padEnd(20,'.').split(''));
  const set=(y,ch)=>{for(const c of[4,5,12,13])rows[y][c]=ch};
  if(eyes==='half'){set(6,b.lid);set(7,'E')}
  else if(eyes==='closed'){set(6,b.face);set(7,'K')}
  return rows;
}
const catRows=eyes=>spriteRows(buddy(),eyes);
function blit(x,rows,ox,oy,map,pal){for(let y=0;y<rows.length;y++){const r=rows[y];for(let i=0;i<r.length;i++){const ch=r[i];if(ch==='.')continue;x.fillStyle=(map&&map[ch])||(pal&&pal[ch])||COL[ch];x.fillRect(ox+i,oy+y,1,1)}}}
