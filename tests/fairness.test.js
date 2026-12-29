const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');const e=fs.readFileSync(path.join(__dirname,'..','enhancements.js'),'utf8');
test('card RNG is separate from AI RNG',()=>{assert.match(e,/function randCard\(n\)/);assert.match(e,/function randAI\(n\)/);assert.match(e,/deck=function\(rng=randCard\)/);assert.match(e,/analyze=function\(h,myCrib,n\)[\s\S]*?deck\(randAI\)/)});
test('difficulty affects CPU choices and claimed scoring, not card RNG',()=>{const r=e.slice(e.indexOf('function randCard'),e.indexOf('function randAI'));assert.doesNotMatch(r,/G\.level/);assert.ok(e.includes('G.level===0?280:80'));assert.ok(e.includes('G.level===2?5000:900'))});
test('requested game modes are present',()=>{for(const m of ['classic','practice','speed','daily','tournament','survival'])assert.ok(e.includes("['"+m+"'"));assert.match(e,/function peggingChallenge\(/)});
test('case-sensitive PWA icon references are retained',()=>assert.match(h,/Icons\/icon-192\.png/));

test('crib cards are sorted by rank and suit before display',()=>assert.match(h,/crib\.sort\(bySort\)/));
test('speed mode displays its actual 61-point target',()=>assert.match(h,/\$\{G\.score\[p\]\} \/ \$\{G\.target\|\|121\}/));
test('hand review displays all fifteen discard combinations',()=>assert.match(h,/let rows=h\.opts\.map\(\(o,k\)=>tr\(o,k\)\)/));
test('auto-continue and reduced-motion preferences persist',()=>{assert.match(e,/crib-auto-continue/);assert.match(e,/crib-reduce-motion/)});

test('scoreboard can switch between progress bar and cribbage board',()=>{assert.match(e,/\['cribbage','Cribbage board'\]/);assert.match(e,/crib-scoreboard/);assert.match(e,/function installCribbageBoard\(/);assert.match(e,/crib-classic-svg/);assert.match(e,/G\.prev\[p\]/)});

test('cribbage board uses a phone-friendly three-lane S-shaped track',()=>{assert.match(e,/Phone-friendly S-shaped cribbage board/);assert.match(e,/crib-classic-svg/);assert.match(e,/sTrackPath/);assert.match(e,/getPointAtLength/);assert.match(e,/viewBox=\"0 0 1000 560\"/);assert.match(e,/START → FINISH/);});
test('cribbage board keeps two leapfrog pegs per player on separate coloured lanes',()=>{assert.match(e,/positions=\[G\.prev\[p\],G\.score\[p\]\]/);assert.match(e,/pegColors=\['#1c4d8a','#a82028'\]/);assert.match(e,/Two pegs per player · leapfrog scoring/);assert.match(e,/same\?\(k===0\?-8:8\):0/);});
test('premium responsive button and card styling is included',()=>{assert.match(h,/Premium table and control polish/);assert.match(h,/:focus-visible/);assert.match(h,/button\.card:hover/);});

test('manual scoring keypad buttons fit their grid without inheriting oversized action-button widths',()=>{assert.match(h,/\.pad \.btn\{font-size:20px/);assert.match(h,/#act \.pad \.btn\{width:100%;min-width:0;max-width:100%/);assert.match(h,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);});

test('unfinished competitive games are persisted and recorded as forfeits',()=>{assert.match(h,/ACTIVE_GAME_KEY='crib-active-game-v1'/);assert.match(h,/function recoverForfeit\(/);assert.match(h,/ST\.forfeits/);assert.match(h,/CAREER\.forfeits/);assert.match(h,/clearActiveGame\(\)/);});
test('forfeits apply a loss and penalty while practice is exempt',()=>{assert.match(h,/record\.mode==='practice'/);assert.match(h,/CAREER\.xp=Math\.max\(0,\(CAREER\.xp\|\|0\)-25\)/);assert.match(h,/CAREER\.coins=Math\.max\(0,\(CAREER\.coins\|\|0\)-25\)/);assert.match(e,/Fair-play enforcement/);assert.match(e,/Forfeit this unfinished game/);});

test('discard quality grades closeness to the best expected net points',()=>{assert.match(h,/function discardQuality\(opts,chosen\)/);assert.match(h,/100-gap\*10/);assert.match(h,/quality\.toFixed\(1\)\}\/100/);assert.match(h,/Quality<\/th>/)});
test('discard quality averages are tracked per hand and per completed game',()=>{assert.match(h,/handScoreTotal/);assert.match(h,/handScoreCount/);assert.match(h,/recordGameHandScore\(\)/);assert.match(h,/gameScoreTotal/);assert.match(h,/gameHandScores/);assert.match(e,/recordGameHandScore\(\);return/)});
test('statistics replace binary best-discard rate with average quality scores',()=>{assert.match(h,/Average discard quality \/ hand/);assert.match(h,/Average discard quality \/ game/);assert.doesNotMatch(h,/Best discard chosen/)});
