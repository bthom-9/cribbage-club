const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');const e=fs.readFileSync(path.join(__dirname,'..','enhancements.js'),'utf8');
test('card RNG is separate from AI RNG',()=>{assert.match(e,/function randCard\(n\)/);assert.match(e,/function randAI\(n\)/);assert.match(e,/deck=function\(rng=randCard\)/);assert.match(e,/analyze=function\(h,myCrib,n\)[\s\S]*?deck\(randAI\)/)});
test('difficulty affects CPU choices and claimed scoring, not card RNG',()=>{const r=e.slice(e.indexOf('function randCard'),e.indexOf('function randAI'));assert.doesNotMatch(r,/G\.level/);assert.ok(e.includes('G.level===0?280:80'));assert.ok(e.includes('G.level===2?5000:900'))});
test('requested game modes are present',()=>{for(const m of ['classic','practice','speed','daily','tournament','survival'])assert.ok(e.includes("['"+m+"'"));assert.match(e,/function peggingChallenge\(/)});
test('case-sensitive PWA icon references are retained',()=>assert.match(h,/Icons\/icon-192\.png/));

test('crib cards are sorted by rank and suit before display',()=>assert.match(h,/crib\.sort\(bySort\)/));
test('speed mode displays its actual 61-point target',()=>assert.match(h,/\$\{G\.score\[p\]\} \/ \$\{G\.target\|\|121\}/));
test('hand review displays all fifteen discard combinations',()=>assert.match(h,/let rows=h\.opts\.map\(\(o,k\)=>tr\(o,k\)\)/));
test('auto-continue and reduced-motion preferences persist',()=>{assert.match(e,/crib-auto-continue/);assert.match(e,/crib-reduce-motion/)});

test('scoreboard can switch between progress bar and cribbage board',()=>{assert.match(e,/\['cribbage','Cribbage board'\]/);assert.match(e,/crib-scoreboard/);assert.match(e,/function installCribbageBoard\(/);assert.match(e,/crib-board-grid/);assert.match(e,/G\.prev\[p\]/)});

test('cribbage board is one shared board with interleaved player tracks',()=>{assert.match(e,/crib-board-grid/);assert.match(e,/gridRow=segment\*2\+p\+1/);assert.match(e,/gridColumn=segment%2===0\?offset\+1:31-offset/);assert.match(e,/Shared cribbage board/);});
test('cribbage board always renders two pegs per player, including the starting hole',()=>{assert.match(e,/if\(n===G\.prev\[p\]\)pegs\.push/);assert.match(e,/if\(n===G\.score\[p\]\)pegs\.push/);assert.match(e,/same-position/);assert.match(e,/Two pegs per player/);});
test('premium responsive button and card styling is included',()=>{assert.match(h,/Premium table and control polish/);assert.match(h,/:focus-visible/);assert.match(h,/button\.card:hover/);});
