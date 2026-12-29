/* Cribbage Club: isolated RNG streams, CPU skill, modes and quality-of-life features. */
const GAME_OVER=Object.freeze({gameOver:true});
let CC_MODE='classic',CC_RNG_STATE=1,CC_TOUR={wins:0,losses:0},CC_SURVIVAL=0;
function ccCryptoRand(n){const a=new Uint32Array(1),lim=4294967296-4294967296%n;do crypto.getRandomValues(a);while(a[0]>=lim);return a[0]%n}
function randCard(n){
 if(CC_MODE!=='daily')return ccCryptoRand(n);
 let x,lim=Math.floor(4294967296/n)*n;
 do{CC_RNG_STATE^=CC_RNG_STATE<<13;CC_RNG_STATE^=CC_RNG_STATE>>>17;CC_RNG_STATE^=CC_RNG_STATE<<5;x=CC_RNG_STATE>>>0}while(x>=lim);
 return x%n;
}
function randAI(n){return ccCryptoRand(n)}
rand=randCard;
deck=function(rng=randCard){const d=[];for(let s=0;s<4;s++)for(let r=1;r<=13;r++)d.push({r,s});for(let i=51;i>0;i--){const j=rng(i+1);[d[i],d[j]]=[d[j],d[i]]}return d};
analyze=function(h,myCrib,n){
 const rest=deck(randAI).filter(c=>!h.some(x=>x.r===c.r&&x.s===c.s)),smp=[];
 for(let k=0;k<n;k++){const a=randAI(46);let b,c;do b=randAI(46);while(b===a);do c=randAI(46);while(c===a||c===b);smp.push([rest[a],rest[b],rest[c]])}
 const out=[];
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){const keep=h.filter((_,k)=>k!==i&&k!==j),th=[h[i],h[j]],hand=rest.reduce((t,c)=>t+scoreHand(keep,c).t,0)/46,crib=n?smp.reduce((t,[a,b,c])=>t+scoreHand([...th,a,b],c,true).t,0)/n:0;out.push({ix:[i,j],th,hand,crib,v:hand+(myCrib?crib:-crib)})}
 return out.sort((a,b)=>b.v-a.v);
};
cpuDiscard=function(h,myCrib){if(G.level===0){const a=randAI(6);return[a,(a+1+randAI(5))%6]}return analyze(h,myCrib,G.level===2?5000:900)[0].ix};
cpuPeg=function(h,pile,total){
 const legal=h.filter(c=>total+val(c)<=31);if(!legal.length)return null;if(G.level===0)return legal[randAI(legal.length)];
 const evaluate=c=>{const count=total+val(c),pts=scorePeg([...pile,c]).t;let v=pts*18;if(count===15||count===31)v+=8;if(G.level===2){if(count===5||count===21)v-=10;if(val(c)===5&&total===0)v-=8;const danger=h.filter(x=>x!==c&&count+val(x)<=31&&scorePeg([...pile,c,x]).t>0).length;v-=danger*1.4}return v+randAI(1000)/10000};
 return legal.map(c=>[evaluate(c),c]).sort((a,b)=>b[0]-a[0])[0][1];
};
const _awardCareerGame=awardCareerGame;
awardCareerGame=function(won,margin){if(G&&G.mode==='practice'){recordGameHandScore();return}return _awardCareerGame(won,margin)};
const _add=add;
add=function(p,n,why){
 if(!G||!n||G.over)return;
 let claim=n,missed=0;
 if(p===CPU&&G.level<2&&randAI(1000)<(G.level===0?280:80)){claim=0;missed=n}
 if(p===YOU&&G.phase){if(G.phase==='pegging')ST.pointsPeg=(ST.pointsPeg||0)+n;if(G.phase==='hand')ST.pointsHand=(ST.pointsHand||0)+n;if(G.phase==='crib')ST.pointsCrib=(ST.pointsCrib||0)+n}
 if(missed)log('Computer missed '+missed+' available points.');
 _add(p,claim,missed?why+' (computer missed '+missed+')':why);
};
const _showStats=showStats;
showStats=function(){
 _showStats();const t=$('dlg').querySelector('table');if(!t)return;
 const rows=[['Your pegging points',ST.pointsPeg||0],['Your hand points',ST.pointsHand||0],['Your crib points',ST.pointsCrib||0],['Average pegging points / hand',ST.hands?((ST.pointsPeg||0)/ST.hands).toFixed(1):'none yet'],['Average hand points / hand',ST.hands?((ST.pointsHand||0)/ST.hands).toFixed(1):'none yet'],['Average crib points / hand',ST.hands?((ST.pointsCrib||0)/ST.hands).toFixed(1):'none yet'],['Career skunks',CAREER.skunks||0],['Career double skunks',CAREER.doubleSkunks||0],['Best survival streak',CAREER.survivalBest||0]];
 rows.forEach(([k,v])=>{const r=document.createElement('tr'),a=document.createElement('td'),b=document.createElement('td');a.textContent=k;b.textContent=v;r.append(a,b);t.append(r)});
 const history=Array.isArray(ST.gameHandScores)?ST.gameHandScores:[];
 if(history.length){const heading=document.createElement('tr'),cell=document.createElement('th');cell.colSpan=2;cell.textContent='Recent game discard-quality averages';heading.append(cell);t.append(heading);history.forEach(g=>{const r=document.createElement('tr'),a=document.createElement('td'),b=document.createElement('td');a.textContent=`${g.date} · ${g.mode} · ${g.hands} hands`;b.textContent=`${Number(g.score).toFixed(1)}/100`;r.append(a,b);t.append(r)})}
};
const _round=round;
round=async function(){G.phase='pegging';return _round()};
const _ask=ask;
ask=function(t){if(G&&G.mode==='speed')return sleep(100);return _ask(t)};
function ccDailySeed(){const s=new Date().toISOString().slice(0,10);let n=2166136261;for(const ch of s)n=Math.imul(n^ch.charCodeAt(0),16777619);CC_RNG_STATE=n>>>0||1}
function ccModeUI(){
 const w=document.createElement('label');w.textContent='Mode ';const s=document.createElement('select');s.id='gameMode';
 [['classic','Classic'],['practice','Practice'],['speed','Speed · 61 points'],['daily','Daily challenge'],['tournament','Tournament · best of 3'],['survival','Survival'],['pegging','Pegging challenge']].forEach(([v,n])=>{const o=document.createElement('option');o.value=v;o.textContent=n;s.append(o)});
 $('opponent').parentElement.after(w);w.append(s);
 const modeHelp=document.createElement('p');modeHelp.className='setting-help';w.after(modeHelp);
 const fairPlay=document.createElement('p');fairPlay.className='setting-help';fairPlay.textContent='Leaving an unfinished competitive game counts as a forfeit: a loss, −25 XP, −25 coins and a reset win streak. Practice games are exempt.';modeHelp.after(fairPlay);
 const modeDescriptions={classic:'Standard two-player cribbage. Play to 121 points using the normal deal, discard, pegging and hand-counting rules.',practice:'Play a normal game without earning career XP, coins or progression rewards. Practise discards, pegging and counting.',speed:'A shorter game to 61 points. The computer pauses less between actions.',daily:'A daily seeded deal. The card sequence is fixed for the calendar day, so players can compare the same deal.',tournament:'A best-of-three series against the computer. First to two game wins takes the series.',survival:'Keep playing consecutive games. Each win extends your streak; a loss ends the run.',pegging:'A standalone mini-game focused only on pegging. Each player gets four cards; play legal cards without exceeding 31 and score pegging combinations. First to 31 pegging points wins, or the higher score wins when cards run out.'};
 const updateModeHelp=()=>{modeHelp.textContent=modeDescriptions[s.value]||''};
 s.onchange=()=>{CC_MODE=s.value;if(CC_MODE==='tournament')CC_TOUR={wins:0,losses:0};if(CC_MODE==='survival')CC_SURVIVAL=0;updateModeHelp();say('Mode selected. It applies to the next game.')};
 updateModeHelp();
 const peg=button('Pegging challenge');peg.onclick=peggingChallenge;$('new').after(peg);
}
const _game=game;
game=async function(){
 const mode=CC_MODE;if(mode==='daily')ccDailySeed();
 const target=mode==='speed'?61:121;
 gen++;G={level:+$('level').value,score:[0,0],prev:[0,0],dealer:null,over:false,target,mode,winner:null,phase:'pegging'};markActiveGame();
 $('log').replaceChildren();['cpu','you','mid'].forEach(i=>row(i,[]));board();
 say(mode==='daily'?'Daily challenge: today’s deal is fixed for all players.':'Cut for deal. Low card deals first, ace is low.');
 try{
  await ask('Cut for deal');let a,b;do{const d=deck();a=d[0];b=d[1]}while(a.r===b.r);
  G.dealer=a.r<b.r?YOU:CPU;row('you',[a]);row('cpu',[b]);board();say((G.dealer?'The computer':'You')+' cut low and deal'+(G.dealer?'s':'')+'.');await ask('Deal');
  while(!G.over){await round();if(!G.over)G.dealer=1-G.dealer}
 }catch(e){if(e!==GAME_OVER)throw e}
 if(mode==='tournament'){
  if(G.winner===YOU)CC_TOUR.wins++;else CC_TOUR.losses++;
  if(CC_TOUR.wins>=2||CC_TOUR.losses>=2){await popup('<h2>Tournament complete</h2><p>Series: '+CC_TOUR.wins+'–'+CC_TOUR.losses+'.</p>');CC_TOUR={wins:0,losses:0}}
  else{say('Tournament standing: '+CC_TOUR.wins+'–'+CC_TOUR.losses);await ask('Next tournament game');return game()}
 }
 if(mode==='survival'){
  if(G.winner===YOU){CC_SURVIVAL++;CAREER.survivalBest=Math.max(CAREER.survivalBest||0,CC_SURVIVAL);saveCareer();say('Survival streak: '+CC_SURVIVAL);await ask('Continue survival');return game()}
  say('Survival run ended after '+CC_SURVIVAL+' wins.');CC_SURVIVAL=0;
 }
};
function peggingChallenge(){
 const d=deck(),hands=[d.splice(0,4),d.splice(0,4)],scores=[0,0];let pile=[],total=0,turn=YOU,last=null;
 $('log').replaceChildren();row('you',hands[0]);row('cpu',hands[1].map(()=>null));table(null,[],0);
 const finish=async()=>{await popup('<h2>Pegging challenge</h2><p>You '+scores[0]+' · Computer '+scores[1]+'</p><p>'+(scores[0]>scores[1]?'Challenge won.':'Challenge lost.')+'</p>');$('new').onclick=game};
 const run=async()=>{
  while((hands[0].length||hands[1].length)&&scores[0]<31&&scores[1]<31){
   const legal=hands[turn].filter(c=>total+val(c)<=31);
   if(!legal.length){
    if(hands[1-turn].some(c=>total+val(c)<=31)){turn=1-turn;continue}
    if(last!==null)scores[last]++;pile=[];total=0;last=null;turn=1-turn;continue;
   }
   const c=turn===YOU?await play(hands[YOU],total):(await sleep(250),cpuPeg(hands[CPU],pile,total));
   const before=scorePeg(pile).t;hands[turn].splice(hands[turn].indexOf(c),1);pile.push(c);total+=val(c);last=turn;scores[turn]+=Math.max(0,scorePeg(pile).t-before);
   row('you',hands[0]);row('cpu',hands[1].map(()=>null));table(null,pile,total);log((turn===YOU?'You':'Computer')+' played '+name(c)+'; count '+total+'.');
   if(total===31){pile=[];total=0;last=null;turn=1-turn}else turn=1-turn;
  }
  if(last!==null&&total!==31)scores[last]++;
  await finish();
 };
 run().catch(e=>{console.error(e);say('Pegging challenge error: '+e.message)});
}
ccModeUI();$('new').onclick=game;
/* Fair-play enforcement: an unfinished competitive game cannot be erased by restarting or reopening the app. */
document.addEventListener('click',function(event){
 const target=event.target&&event.target.closest?event.target.closest('#new'):null;if(!target)return;
 let active=null;try{active=JSON.parse(localStorage.getItem('crib-active-game-v1')||'null')}catch(e){}
 if(!active||active.mode==='practice'||!G||G.over)return;
 event.preventDefault();event.stopImmediatePropagation();
 if(!confirm('Forfeit this unfinished game? It will count as a loss, cost 25 XP and 25 coins, and reset your win streak.'))return;
 applyForfeit(active);clearActiveGame();gen++;
 if(typeof CC_SURVIVAL!=='undefined')CC_SURVIVAL=0;
 if(typeof CC_TOUR!=='undefined'&&active.mode==='tournament'){CC_TOUR.losses++;if(CC_TOUR.losses>=2)CC_TOUR={wins:0,losses:0}}
 game();
},true);


/* Additional presentation and practice-mode safeguards. */
const _summary=summary;
summary=async function(){
 if(G&&G.mode==='practice'){const saved=JSON.parse(JSON.stringify(CAREER));await _summary();CAREER=saved;saveCareer();renderCareer();return}
 return _summary();
};
const _log=log;
log=function(message){_log(new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+' · '+message)};
$('stats').onclick=showStats;
let CC_AUTO=false;try{CC_AUTO=localStorage.getItem('crib-auto-continue')==='1'}catch(e){}
const autoLabel=document.createElement('label'),auto=document.createElement('input');
auto.type='checkbox';autoLabel.append(auto,document.createTextNode(' Auto-continue'));$('level').parentElement.after(autoLabel);
auto.checked=CC_AUTO;auto.onchange=()=>{CC_AUTO=auto.checked;try{localStorage.setItem('crib-auto-continue',CC_AUTO?'1':'0')}catch(e){}};
const motionLabel=document.createElement('label'),motion=document.createElement('input');
motion.type='checkbox';motionLabel.append(motion,document.createTextNode(' Reduce animations'));autoLabel.after(motionLabel);
try{motion.checked=localStorage.getItem('crib-reduce-motion')==='1'}catch(e){}document.documentElement.classList.toggle('reduce-motion',motion.checked);motion.onchange=()=>{document.documentElement.classList.toggle('reduce-motion',motion.checked);try{localStorage.setItem('crib-reduce-motion',motion.checked?'1':'0')}catch(e){}};
const motionStyle=document.createElement('style');motionStyle.textContent=':root.reduce-motion *{transition:none!important;animation:none!important}';document.head.append(motionStyle);
const _ask2=ask;
ask=function(message){if(CC_AUTO||G&&G.mode==='speed')return sleep(120);return _ask2(message)};

/* Settings drawer and explanatory descriptions. */
(function buildSettingsSidebar(){
 const style=document.createElement('style');
 style.textContent="#settingsToggle{margin-left:4px}#settingsShade{position:fixed;inset:0;background:#0009;z-index:1000;opacity:0;visibility:hidden;transition:opacity .2s}#settingsShade.open{opacity:1;visibility:visible}#settingsDrawer{position:fixed;z-index:1001;top:0;right:0;height:100dvh;width:min(88vw,390px);overflow:auto;background:var(--card);color:var(--black);box-shadow:-12px 0 32px #0005;padding:calc(16px + env(safe-area-inset-top,0px)) 16px calc(22px + env(safe-area-inset-bottom,0px));transform:translateX(105%);transition:transform .22s ease}#settingsDrawer.open{transform:translateX(0)}.settings-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px}#settingsDrawer h2{font:800 23px Alegreya,serif;margin:0}#settingsDrawer .btn{margin:0}#settingsControls{display:flex;flex-direction:column;gap:13px}#settingsControls>div:first-child{display:flex;flex-direction:column;gap:12px}#settingsControls label{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0;padding:8px 0;border-bottom:1px solid #8884;font-weight:700}#settingsControls label select{margin-left:auto;max-width:58%}#settingsControls .setting-help{font-size:14px;line-height:1.35;margin:-8px 0 2px;color:color-mix(in srgb,var(--black) 78%,transparent)}#settingsControls .setting-block{padding:8px 0;border-bottom:1px solid #8884}#settingsControls .setting-block>strong{display:block;margin-bottom:3px}#settingsControls .setting-block p{font-size:14px;line-height:1.35;margin:0;color:color-mix(in srgb,var(--black) 78%,transparent)}@media(prefers-reduced-motion:reduce){#settingsDrawer,#settingsShade{transition:none}}";
 document.head.append(style);
 const toggle=button('Settings');toggle.id='settingsToggle';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','settingsDrawer');toggle.style.cssText='display:block;width:100%;margin:8px 0 12px;text-align:center';$('career').parentElement.parentElement.after(toggle);
 const shade=document.createElement('div');shade.id='settingsShade';
 const drawer=document.createElement('aside');drawer.id='settingsDrawer';drawer.setAttribute('aria-label','Game settings');
 const head=document.createElement('div');head.className='settings-head';const title=document.createElement('h2');title.textContent='Game settings';const close=button('Close');close.setAttribute('aria-label','Close settings');head.append(title,close);
 const controls=document.createElement('div');controls.id='settingsControls';
 const root=$('opponent').parentElement.parentElement;root.id='settingsOptions';controls.append(root);
 const addBlock=(heading,description,after)=>{const b=document.createElement('div');b.className='setting-block';const h=document.createElement('strong');h.textContent=heading;const p=document.createElement('p');p.textContent=description;b.append(h,p);if(after)b.append(after);controls.append(b)};
 addBlock('Manual scoring','Count your own hand and pegging points. The game records missed or overcounted points in your hand review.');
 addBlock('Muggins','When enabled, points you fail to claim are awarded to the computer. Turn it off to practise counting without that penalty.');
 const modeBtn=[...document.querySelectorAll('button')].find(x=>x.textContent==='Pegging challenge');
 if(modeBtn){modeBtn.textContent='Start Pegging Challenge';addBlock('Pegging Challenge','A standalone mini-game focused only on pegging. You and the computer each receive four cards. Take turns playing legal cards without exceeding 31; score fifteens, pairs, runs and thirty-ones. First to 31 pegging points wins, or the higher score wins when the cards run out.',modeBtn)}
 drawer.append(head,controls);document.body.append(shade,drawer);
 const open=()=>{shade.classList.add('open');drawer.classList.add('open');toggle.setAttribute('aria-expanded','true');close.focus()};
 const shut=()=>{shade.classList.remove('open');drawer.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.focus()};
 toggle.onclick=open;close.onclick=shut;shade.onclick=shut;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drawer.classList.contains('open'))shut()});
 const level=$('level').parentElement;const levelHelp=document.createElement('p');levelHelp.className='setting-help';levelHelp.textContent='Easy: random discard and pegging choices; the computer sometimes misses points. Medium: stronger choices and fewer missed points. Hard: deeper discard analysis, tactical pegging and accurate scoring. Card odds and the shuffle are identical at every level.';level.after(levelHelp);
 const opponent=$('opponent').parentElement;const opponentHelp=document.createElement('p');opponentHelp.className='setting-help';opponentHelp.textContent='Choose the computer opponent’s name and presentation. Names are cosmetic and do not change card odds or playing strength.';opponent.after(opponentHelp);
 const autoText=[...controls.querySelectorAll('label')].find(x=>x.textContent.includes('Auto-continue'));if(autoText){const p=document.createElement('p');p.className='setting-help';p.textContent='Automatically advances through confirmation pauses between game stages.';autoText.after(p)}
 const motionText=[...controls.querySelectorAll('label')].find(x=>x.textContent.includes('Reduce animations'));if(motionText){const p=document.createElement('p');p.className='setting-help';p.textContent='Disables decorative movement and transitions for a simpler display.';motionText.after(p)}
 const boardStyle=document.createElement('label');boardStyle.append(document.createTextNode('Scoreboard '));
 const boardSelect=document.createElement('select');boardSelect.id='scoreboardStyle';
 [['bar','Progress bar'],['cribbage','Cribbage board']].forEach(([v,n])=>{const o=document.createElement('option');o.value=v;o.textContent=n;boardSelect.append(o)});
 try{boardSelect.value=localStorage.getItem('crib-scoreboard')||'bar'}catch(e){}
 boardStyle.append(boardSelect);controls.append(boardStyle);
 const boardHelp=document.createElement('p');boardHelp.className='setting-help';boardHelp.textContent='Progress bar shows a compact score track. Cribbage board shows a traditional-style pegging path with numbered positions and two pegs per player.';boardStyle.after(boardHelp);
 boardSelect.onchange=()=>{try{localStorage.setItem('crib-scoreboard',boardSelect.value)}catch(e){}board()};
 const oldGame=game;game=async function(){if(CC_MODE==='pegging'){peggingChallenge();return}return oldGame()};$('new').onclick=game;
})();

/* Phone-friendly S-shaped cribbage board with three parallel lanes and leapfrog pegs. */
(function installCribbageBoard(){
 const css=document.createElement('style');
 css.textContent='#board.cribbage-view{padding:10px 8px 8px;border:1px solid #d7b77f;border-radius:16px;background:linear-gradient(145deg,#f5e5c7,#d8b77f 55%,#f0d9ad);box-shadow:inset 0 1px 4px #fff9,inset 0 -4px 9px #77502b55,0 5px 14px #0003;overflow:hidden}.crib-classic-head{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;color:#49331f;font-weight:900;font-size:11px;letter-spacing:.08em;margin:0 2px 7px}.crib-classic-scores{display:flex;gap:10px;flex-wrap:wrap;letter-spacing:0;font-size:12px}.crib-classic-score{display:inline-flex;align-items:center;gap:5px}.crib-classic-dot{width:9px;height:9px;border-radius:50%;display:inline-block;border:1px solid #fff9;box-shadow:0 1px 2px #0005}.crib-classic-svg{display:block;width:100%;height:auto;border-radius:12px;background:linear-gradient(135deg,#e8cf9e,#c49a5f 50%,#e5c994);box-shadow:inset 0 2px 6px #76502d55}.crib-classic-foot{display:flex;justify-content:space-between;gap:6px;color:#49331f;font-size:9px;font-weight:700;padding:6px 2px 0}@media(max-width:380px){#board.cribbage-view{padding:8px 5px}.crib-classic-head{font-size:10px}.crib-classic-scores{font-size:11px;gap:7px}.crib-classic-foot{font-size:8px}}';
 document.head.append(css);
 const oldBoard=board;
 const sTrackPath=offset=>'M 112 '+(105+offset)+' H 888 C 954 '+(105+offset)+' 954 '+(280+offset)+' 888 '+(280+offset)+' H 112 C 46 '+(280+offset)+' 46 '+(455+offset)+' 112 '+(455+offset)+' H 888';
 const lanePoints=(d,count)=>{
  const ns='http://www.w3.org/2000/svg',path=document.createElementNS(ns,'path');
  path.setAttribute('d',d);
  const length=path.getTotalLength();
  return Array.from({length:count},(_,n)=>{const p=path.getPointAtLength(length*n/(count-1));return{x:p.x,y:p.y}});
 };
 board=function(){
  let style='bar';try{style=localStorage.getItem('crib-scoreboard')||'bar'}catch(e){}
  const host=$('board');host.classList.toggle('cribbage-view',style==='cribbage');
  if(style!=='cribbage'||!G){oldBoard();return}
  const target=G.target||121,count=target+1;
  const lanes=[
   {offset:-20,color:'#245a9b'},
   {offset:0,color:'#f1e8d4'},
   {offset:20,color:'#b72f35'}
  ];
  const pts=[];
  let svg='<svg class="crib-classic-svg" viewBox="0 0 1000 560" role="img" aria-label="S-shaped three-lane cribbage board. You '+G.score[0]+' points. Computer '+G.score[1]+' points. Both players have two scoring pegs."><defs><linearGradient id="cribWood" x2="0" y2="1"><stop stop-color="#f1dfba"/><stop offset=".5" stop-color="#d4b27a"/><stop offset="1" stop-color="#bd9158"/></linearGradient><filter id="pegShadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="2"/><feOffset dy="2"/><feComponentTransfer><feFuncA type="linear" slope=".45"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect x="8" y="8" width="984" height="544" rx="26" fill="url(#cribWood)" stroke="#8b6238" stroke-width="8"/>';
  lanes.forEach((lane,li)=>{
   const d=sTrackPath(lane.offset),p=lanePoints(d,count);pts.push(p);
   svg+='<path d="'+d+'" fill="none" stroke="#76502f" stroke-width="43" stroke-linecap="round" stroke-linejoin="round" opacity=".35"/><path d="'+d+'" fill="none" stroke="'+lane.color+'" stroke-width="35" stroke-linecap="round" stroke-linejoin="round"/>';
   p.forEach((q,n)=>{
    svg+='<circle cx="'+q.x.toFixed(2)+'" cy="'+q.y.toFixed(2)+'" r="5.4" fill="#553a25" stroke="'+(li===1?'#b7a17c':'#d9c39d')+'" stroke-width="1.5"/>';
    if(n%10===0||n===target){
     const dx=q.x-500,dy=q.y-280,mag=Math.max(1,Math.hypot(dx,dy));
     const tx=q.x+dx/mag*23,ty=q.y+dy/mag*23+3;
     svg+='<text x="'+tx.toFixed(1)+'" y="'+ty.toFixed(1)+'" font-size="12" font-family="Arial,sans-serif" font-weight="700" text-anchor="middle" fill="'+(li===1?'#5d4935':'#fff4df')+'">'+n+'</text>';
    }
   });
  });
  const pegColors=['#1c4d8a','#a82028'];
  for(let p=0;p<2;p++){
   const lane=pts[p===0?0:2],positions=[G.prev[p],G.score[p]];
   positions.forEach((pos,k)=>{
    const n=Math.max(0,Math.min(target,Number(pos)||0)),q=lane[n];
    const same=positions[0]===positions[1],shift=same?(k===0?-8:8):0,fill=pegColors[p];
    svg+='<g filter="url(#pegShadow)"><ellipse cx="'+(q.x+shift).toFixed(2)+'" cy="'+(q.y-1).toFixed(2)+'" rx="9" ry="11" fill="'+fill+'" stroke="#f7e8c9" stroke-width="2"/><ellipse cx="'+(q.x+shift-2).toFixed(2)+'" cy="'+(q.y-4).toFixed(2)+'" rx="2.5" ry="3.5" fill="#ffffff" opacity=".48"/></g>';
   });
  }
  svg+='</svg>';
  const key=[0,1].map(p=>'<span class="crib-classic-score"><i class="crib-classic-dot" style="background:'+(p?'#b72f35':'#245a9b')+'"></i>'+who[p]+' · '+G.score[p]+'/'+target+'</span>').join('');
  host.innerHTML='<div class="crib-classic-head"><span>CRIBBAGE BOARD</span><span class="crib-classic-scores">'+key+'</span></div>'+svg+'<div class="crib-classic-foot"><span>Two pegs per player · leapfrog scoring</span><span>START → FINISH</span></div>';
 };
})();;
