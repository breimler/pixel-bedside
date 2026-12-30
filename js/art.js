// Shared pixel-art helpers (from the art reference in pixel-bedside.md).
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const toHex=c=>'#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const shade=(h,a)=>toHex(hex(h).map(v=>a<0?v*(1+a):v+(255-v)*a));
const lum=h=>{const [r,g,b]=hex(h);return (r*299+g*587+b*114)/255000};
function rng(s){return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
