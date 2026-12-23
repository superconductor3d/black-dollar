// Black Dollar card QR generator
function setAmt(a){
  a=Math.max(1,Math.round(+a||25));
  window.__amtUSD=a;document.querySelectorAll('.amt').forEach(e=>e.textContent='$'+a+(window.__coinEquiv?' · '+window.__coinEquiv(a):''));
  const u='https://cash.app/$jawanzaycharles/'+a;
  document.getElementById('pay').href=u;
  document.querySelectorAll('.qrimg').forEach(e=>e.src='https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=6&data='+encodeURIComponent(u));
}
document.querySelectorAll('#amtBtns button').forEach(b=>b.onclick=()=>setAmt(b.dataset.a));
document.getElementById('custom').oninput=e=>setAmt(e.target.value);
setAmt(25);


// Card: stable like Cash App. Stays centered; finger drags corners to tilt
// in 3D (rotateX/rotateY following the finger), springs back smooth on
// release. Quick flick = one controlled spin, then settles front readable.
const flip=document.getElementById('flipCard');
const flipInner=document.getElementById('flipInner');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let rotX=0, rotY=0, velX=0, velY=0, dragging=false, moved=false;
let startX=0,startY=0,startT=0,lastX=0,lastT=0,flickVel=0,suppressClick=false;
function render(){
  flipInner.style.transform='rotateX('+rotX.toFixed(2)+'deg) rotateY('+rotY.toFixed(2)+'deg)';
  flip.style.setProperty('--mx',(50+rotY*1.6)+'%');
  flip.style.setProperty('--my',(50-rotX*1.6)+'%');
}
let prevT=performance.now();
function loop(t){
  const dt=Math.min(32,t-prevT); prevT=t;
  if(!dragging && !reduced){
    // Spring back to flat front (nearest full turn), well damped = stable.
    const targetY=Math.round(rotY/360)*360;
    velY+=(-(rotY-targetY)*0.00012 - velY*0.012)*dt;
    velX+=(-rotX*0.00012 - velX*0.012)*dt;
    rotY+=velY*dt; rotX+=velX*dt;
    if(Math.abs(rotY-targetY)<0.05 && Math.abs(velY)<0.001){rotY=targetY;velY=0;}
    if(Math.abs(rotX)<0.05 && Math.abs(velX)<0.001){rotX=0;velX=0;}
    render();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop); render();
function tiltTo(e){
  const r=flip.getBoundingClientRect();
  const nx=Math.max(-1,Math.min(1,((e.clientX-r.left)/r.width)*2-1));
  const ny=Math.max(-1,Math.min(1,((e.clientY-r.top)/r.height)*2-1));
  // Corner follows finger: right side toward viewer-right, etc.
  const targetY=nx*24, targetX=-ny*17;
  rotY+=(targetY-rotY)*0.35;
  rotX+=(targetX-rotX)*0.35;
  render();
}
flip.addEventListener('pointerdown',e=>{
  dragging=true; moved=false; velX=0; velY=0; flickVel=0;
  startX=lastX=e.clientX; startY=e.clientY; startT=lastT=performance.now();
  try{flip.setPointerCapture(e.pointerId);}catch(_){}
  tiltTo(e);
});
flip.addEventListener('pointermove',e=>{
  if(!dragging) return;
  const now=performance.now(), dt=Math.max(1,now-lastT);
  flickVel=(e.clientX-lastX)/dt; // px/ms
  lastX=e.clientX; lastT=now;
  if(Math.hypot(e.clientX-startX,e.clientY-startY)>6) moved=true;
  tiltTo(e);
});
function endDrag(e){
  if(!dragging) return; dragging=false; suppressClick=true;
  const quick=performance.now()-startT<400;
  if(moved && quick && Math.abs(flickVel)>0.55){
    // Controlled spin: capped velocity, spring settles it front.
    velY=Math.max(-1.15,Math.min(1.15,flickVel*0.85));
    velX=0;
  }else if(!moved){
    // Tap: one gentle flip, settles front.
    velY=0.9; velX=0;
  }
  // Otherwise spring in loop returns it flat and centered.
}
flip.addEventListener('pointerup',endDrag);
flip.addEventListener('pointercancel',()=>{dragging=false;});
flip.addEventListener('click',e=>{if(suppressClick){suppressClick=false;e.preventDefault();}});
flip.addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();velY=0.9;}
  if(e.key==='ArrowLeft'){e.preventDefault();velY=-0.9;}
  if(e.key==='ArrowRight'){e.preventDefault();velY=0.9;}
});
const resetBtn=document.getElementById('resetCard');
if(resetBtn) resetBtn.addEventListener('click',()=>{velX=0;velY=0;rotX=0;rotY=Math.round(rotY/360)*360;render();});



// All-crypto card: balance + scanner earnings in chosen coin at live scanner price.
// Paper/projected only; no wallet address on file, QR stays Cash App funding route.
(function(){
  const COINS=['BTC','ETH','SOL','LTC','DOGE'];
  let coin=localStorage.getItem('blackDollarCoin')||'BTC'; if(!COINS.includes(coin))coin='BTC';
  let bals={}; try{bals=JSON.parse(localStorage.getItem('blackDollarCryptoBalances')||'{}')}catch(_){}
  let loadedKey=localStorage.getItem('blackDollarLoadedKey')||'';
  let prices={}, earningsUSD=0, key='';
  const usd=n=>'$'+n.toFixed(2);
  const fmtCoin=(n,c)=>{const d=n>=1?4:n>=0.01?6:8;return n.toFixed(d).replace(/0+$/,'').replace(/\.$/,'')+' '+c};
  window.__coinEquiv=a=>prices[coin]?fmtCoin(a/prices[coin],coin):'';
  function show(){
    const bal=bals[coin]||0, rate=prices[coin];
    document.querySelectorAll('.cardbal').forEach(e=>e.textContent=fmtCoin(bal,coin));
    document.querySelectorAll('.cardbalusd').forEach(e=>e.textContent=rate?'≈ '+usd(bal*rate):'≈ $—');
    document.getElementById('coinRate').textContent=rate?
      ('Live price: 1 '+coin+' = '+usd(rate)+' (scanner feed). Crypto prices move — balance value changes with the market.'):
      'Live coin price: checking…';
    document.querySelectorAll('#coinBtns button').forEach(b=>b.style.outline=b.dataset.c===coin?'3px solid #fff':'');
    const ec=document.getElementById('earnCoin');
    if(ec&&rate&&earningsUSD>0)ec.textContent='That loads as '+fmtCoin(earningsUSD/rate,coin)+' at the live rate ('+usd(earningsUSD)+' paper/projected).';
    if(window.__amtUSD&&typeof setAmt==='function')setAmt(window.__amtUSD);
  }
  document.querySelectorAll('#coinBtns button').forEach(b=>b.onclick=()=>{coin=b.dataset.c;localStorage.setItem('blackDollarCoin',coin);show();});
  show();
  fetch('https://superconductor3d.github.io/arb-scanner/data.json').then(r=>r.json()).then(d=>{
    (d.crypto||[]).forEach(c=>{if(COINS.includes(c.coin))prices[c.coin]=(+c.buy_ask + +c.sell_bid)/2;});
    earningsUSD=Math.max(0,(d.paper&&d.paper.expected_profit_open)||0);
    key=d.generated_at||'';
    document.getElementById('earnAmt').textContent=usd(earningsUSD);
    document.getElementById('earnNote').textContent='(paper/projected, '+(d.paper?d.paper.open_positions:0)+' open paper positions, scanner updated '+new Date(d.generated_at).toLocaleString()+')';
    show();
  }).catch(()=>{document.getElementById('earnAmt').textContent='unavailable right now';});
  document.getElementById('loadBtn').onclick=()=>{
    const msg=document.getElementById('loadMsg'), rate=prices[coin];
    if(!rate){msg.textContent='Live '+coin+' price not loaded yet — try again in a few seconds.';return;}
    if(earningsUSD<=0){msg.textContent='No scanner earnings to load yet. Paper/projected only — real earnings so far: $0.';return;}
    if(key&&key===loadedKey){msg.textContent='These earnings are already loaded on the card. New scanner earnings will load next time.';return;}
    const amt=earningsUSD/rate;
    bals[coin]=+(((bals[coin]||0)+amt)).toFixed(10); loadedKey=key;
    localStorage.setItem('blackDollarCryptoBalances',JSON.stringify(bals));
    localStorage.setItem('blackDollarLoadedKey',loadedKey);
    show();
    msg.textContent='Loaded '+fmtCoin(amt,coin)+' ('+usd(earningsUSD)+' paper/projected at 1 '+coin+' = '+usd(rate)+'). Card balance: '+fmtCoin(bals[coin],coin)+'. Not real money moved — real crypto loading needs your wallet address and a licensed provider. Crypto prices move.';
  };
})();
