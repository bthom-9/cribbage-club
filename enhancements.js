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
awardCareerGame=function(won,margin){if(G&&G.mode==='practice')return;return _awardCareerGame(won,margin)};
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
 gen++;G={level:+$('level').value,score:[0,0],prev:[0,0],dealer:null,over:false,target,mode,winner:null,phase:'pegging'};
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

/* Unified traditional cribbage board: both players share one board, with two pegs per colour. */
(function installCribbageBoard(){
 const css=document.createElement('style');
 css.textContent=`
 #board.cribbage-view{padding:12px 10px 10px;border:1px solid #e6c18b;border-radius:18px;background:linear-gradient(145deg,#81572f,#bd8b50 48%,#704725);box-shadow:inset 0 2px 5px #f4d39a66,inset 0 -3px 8px #321b0e88,0 5px 14px #0003;overflow:hidden}
 .crib-board-head{display:flex;justify-content:space-between;gap:8px;align-items:center;color:#fff3df;font-weight:800;font-size:13px;margin:0 2px 9px;text-shadow:0 1px 2px #321b0e}
 .crib-board-key{display:flex;gap:12px;flex-wrap:wrap}
 .crib-key-item{display:inline-flex;align-items:center;gap:5px}
 .crib-key-dot{width:9px;height:9px;border-radius:50%;border:1px solid #fff8;display:inline-block;box-shadow:0 1px 2px #24150f}
 .crib-board-grid{display:grid;grid-template-columns:repeat(31,minmax(0,1fr));grid-template-rows:repeat(8,minmax(13px,auto));gap:4px 2px;align-items:center;justify-items:center;padding:9px 5px;border-radius:12px;background:linear-gradient(90deg,#58391f,#8a6037 50%,#58391f);box-shadow:inset 0 2px 6px #24150f99;position:relative}
 .crib-hole{width:clamp(5px,1.8vw,9px);aspect-ratio:1;border-radius:50%;background:#2b1b11;box-shadow:inset 0 1px 2px #000,0 1px 1px #f4d39a66;position:relative;display:block}
 .crib-hole.milestone:after{content:attr(data-mark);position:absolute;top:calc(100% + 2px);left:50%;transform:translateX(-50%);font:600 6px/1 system-ui,sans-serif;color:#fff0d5;white-space:nowrap}
 .crib-peg{position:absolute;left:50%;top:50%;width:clamp(7px,2.05vw,10px);height:clamp(7px,2.05vw,10px);border-radius:50%;border:1.4px solid #fff0cf;background:var(--peg-color);z-index:2;transform:translate(-50%,-50%);box-shadow:inset 0 1px 1px #fff9,0 1px 3px #160d08}
 .crib-peg.previous{filter:brightness(.78);border-color:#fff8}
 .crib-peg.current{filter:brightness(1.12);box-shadow:inset 0 1px 1px #fff,0 1px 4px #160d08}
 .crib-hole.same-position .crib-peg.previous{left:31%}
 .crib-hole.same-position .crib-peg.current{left:69%}
 .crib-board-foot{display:flex;justify-content:space-between;color:#fff1d9;font-size:10px;padding:7px 2px 0}
 @media(max-width:360px){.crib-board-grid{gap:4px 1px;padding:8px 3px}.crib-board-head{font-size:12px}}
 `;
 document.head.append(css);
 const oldBoard=board;
 board=function(){
  let style='bar';try{style=localStorage.getItem('crib-scoreboard')||'bar'}catch(e){}
  const host=$('board');host.classList.toggle('cribbage-view',style==='cribbage');
  if(style!=='cribbage'||!G){oldBoard();return}
  const target=G.target||121;
  const holes=[];
  for(let p=0;p<2;p++){
   const color=p?'var(--cpu)':'var(--me)';
   for(let n=0;n<=target;n++){
    const segment=Math.floor(n/31),offset=n%31;
    const gridRow=segment*2+p+1;
    const gridColumn=segment%2===0?offset+1:31-offset;
    const same=G.prev[p]===G.score[p]&&n===G.score[p];
    const pegs=[];
    if(n===G.prev[p])pegs.push('<i class="crib-peg previous" aria-hidden="true"></i>');
    if(n===G.score[p])pegs.push('<i class="crib-peg current" aria-hidden="true"></i>');
    const mark=n===0?'START':n===30?'30':n===60?'60':n===90?'90':n===target?'FIN':'';
    holes.push('<span class="crib-hole'+(same?' same-position':'')+(mark?' milestone':'')+'" data-mark="'+mark+'" style="grid-row:'+gridRow+';grid-column:'+gridColumn+';--peg-color:'+color+'" aria-label="'+who[p]+' hole '+n+'">'+pegs.join('')+'</span>');
   }
  }
  const key=[0,1].map(p=>'<span class="crib-key-item"><i class="crib-key-dot" style="background:'+(p?'var(--cpu)':'var(--me)')+'"></i>'+who[p]+' · '+G.score[p]+'/'+target+'</span>').join('');
  host.innerHTML='<div class="crib-board-head"><span>CRIBBAGE BOARD</span><span class="crib-board-key">'+key+'</span></div><div class="crib-board-grid" role="img" aria-label="Shared cribbage board. You: '+G.score[0]+' points. Computer: '+G.score[1]+' points. Each player has a previous and current peg.">'+holes.join('')+'</div><div class="crib-board-foot"><span>Two pegs per player</span><span>121-hole track · '+target+' point game</span></div>';
 };
})();
