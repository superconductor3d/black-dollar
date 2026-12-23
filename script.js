// Black Dollar card QR generator
function setAmt(a){
  a=Math.max(1,Math.round(+a||25));
  window.__amtUSD=a;document.querySelectorAll('.amt').forEach(e=>e.textContent='$'+a+(window.__coinEquiv?' · '+window.__coinEquiv(a):''));
  const u='https://cash.app/'+(window.__payTag||'$jawanzaycharles')+'/'+a;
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

// Open site: anyone's own profile/card, device-local only. No passwords/SSN/banking ever.
(function(){
  let joinCoin=localStorage.getItem('blackDollarCoin')||'BTC';
  const $=id=>document.getElementById(id);
  function applyProfile(pr){
    if(!pr)return;
    document.querySelectorAll('.holderDisplay').forEach(e=>e.textContent=pr.name||'Black Diamond Savings LLC');
    const tag=pr.cashtag?('$'+pr.cashtag.replace(/^\$/,'')):(pr.wallet?pr.wallet.slice(0,6)+'…'+pr.wallet.slice(-4):'$jawanzaycharles');
    document.querySelectorAll('.tagDisplay').forEach(e=>e.textContent=tag);
    if(pr.cashtag){window.__payTag='$'+pr.cashtag.replace(/^\$/,'');if(window.__amtUSD)setAmt(window.__amtUSD);}
    if(pr.coin){localStorage.setItem('blackDollarCoin',pr.coin);
      document.querySelectorAll('#coinBtns button').forEach(b=>{if(b.dataset.c===pr.coin)b.click();});}
  }
  document.querySelectorAll('#joinCoinBtns button').forEach(b=>b.onclick=()=>{
    joinCoin=b.dataset.c;
    document.querySelectorAll('#joinCoinBtns button').forEach(x=>x.style.outline=x===b?'3px solid #fff':'');});
  const saved=localStorage.getItem('blackDollarProfile');
  if(saved){try{const pr=JSON.parse(saved);$('jName').value=pr.name||'';$('jEmail').value=pr.email||'';
    $('jTag').value=pr.cashtag||'';$('jWallet').value=pr.wallet||'';joinCoin=pr.coin||joinCoin;applyProfile(pr);
    $('joinMsg').textContent='Welcome back, '+(pr.name||'')+' — your card is below, saved on this device only. Paper/projected earnings, not real money.';}catch(_){}}
  $('joinBtn').onclick=()=>{
    const name=$('jName').value.trim(),email=$('jEmail').value.trim(),
          cashtag=$('jTag').value.trim(),wallet=$('jWallet').value.trim();
    if(!name||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){
      $('joinMsg').textContent='Add your name and a real email to create your card. Never enter a password, SSN, bank or card number.';return;}
    const pr={name,email,cashtag,wallet,coin:joinCoin};
    localStorage.setItem('blackDollarProfile',JSON.stringify(pr));
    applyProfile(pr);
    $('joinMsg').textContent='Your Black Dollar card is ready below, '+name+' — '+joinCoin+' balance, scanner underneath, load paper/projected earnings onto your card. Saved on this device only; no server account yet, no guaranteed income.';
    document.getElementById('card').scrollIntoView({behavior:'smooth'});
  };
  $('clearProfile').onclick=()=>{
    localStorage.removeItem('blackDollarProfile');window.__payTag='$jawanzaycharles';
    document.querySelectorAll('.holderDisplay').forEach(e=>e.textContent='Black Diamond Savings LLC');
    document.querySelectorAll('.tagDisplay').forEach(e=>e.textContent='$jawanzaycharles');
    if(window.__amtUSD)setAmt(window.__amtUSD);
    $('joinMsg').textContent='Your info was removed from this device.';};
})();

// Charts & analysis from live scanner data (SVG bars, no libraries)
(function(){
  function bars(el,items,unit){
    if(!items.length){el.innerHTML='<p>No data right now.</p>';return;}
    const max=Math.max(...items.map(i=>Math.abs(i.v)),0.0001),W=640,rowH=34,H=items.length*rowH+8;
    el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto" role="img">'+items.map((i,n)=>{
      const y=n*rowH+4,w=Math.max(2,Math.abs(i.v)/max*(W-250)),pos=i.v>=0;
      return '<text x="0" y="'+(y+20)+'" fill="#fff" font-size="15" font-weight="700">'+i.label+'</text>'+
      '<rect x="150" y="'+y+'" width="'+w+'" height="24" rx="6" fill="'+(pos?'#3ddc84':'#ff7a7a')+'"></rect>'+
      '<text x="'+(158+w)+'" y="'+(y+18)+'" fill="#fff" font-size="14">'+i.v.toFixed(2)+unit+(i.note?' · '+i.note:'')+'</text>';}).join('')+'</svg>';
  }
  function draw(){
    fetch('https://superconductor3d.github.io/arb-scanner/data.json?'+Date.now()).then(r=>r.json()).then(d=>{
      bars(document.getElementById('chartCrypto'),
        (d.crypto||[]).map(c=>({label:c.coin,v:+c.net_pct,note:c.verdict})),'%');
      const pos=(d.paper&&d.paper.positions)||[];
      bars(document.getElementById('chartPaper'),
        pos.map(x=>({label:x.label.split('|')[0].trim().slice(0,18),v:+x.expected_profit})),'$');
      document.getElementById('paperSummary').textContent=d.paper?
        ('Paper bankroll $'+d.paper.bankroll.toFixed(2)+' · '+d.paper.open_positions+' open paper positions · expected locked profit $'+d.paper.expected_profit_open.toFixed(2)+' (paper/projected). Real earnings: $0.'):'';
      const deals=[...(d.rows||[]).map(r=>({label:(r.kalshi_title||'').slice(0,18),v:r.edge*100,note:r.verdict||'not proven'})),
                   ...(d.event_arbs||[]).map(r=>({label:r.outcomes+' outcomes',v:r.edge*100,note:r.verdict}))];
      bars(document.getElementById('chartDeals'),deals,'¢');
    }).catch(()=>{document.getElementById('chartCrypto').textContent='Charts unavailable right now.';});
  }
  draw();setInterval(draw,60000);
})();

// Black Diamond Trust Account MODEL: earnings -> premium -> cash value -> credit line.
// Design model only. NOT a real trust, insurance policy, or credit line. No real money.
(function(){
  const $=id=>document.getElementById(id); if(!$('trust'))return;
  const usd=n=>'$'+(+n).toFixed(2);
  function profileKey(){try{const pr=JSON.parse(localStorage.getItem('blackDollarProfile')||'null');
    return 'blackDollarTrust_'+(pr&&pr.email?pr.email.toLowerCase():'default');}catch(_){return 'blackDollarTrust_default';}}
  let T={premiumPaid:0,cashValue:0,borrowed:0,allocatedUSD:0,history:[]};
  try{T={...T,...JSON.parse(localStorage.getItem(profileKey())||'{}')}}catch(_){}
  let availUSD=0;
  function save(){localStorage.setItem(profileKey(),JSON.stringify(T));}
  function bars(el,items){
    const max=Math.max(...items.map(i=>Math.abs(i.v)),0.01),W=640,rowH=34,H=items.length*rowH+8;
    el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto" role="img">'+items.map((i,n)=>{
      const y=n*rowH+4,w=Math.max(2,Math.abs(i.v)/max*(W-280));
      return '<text x="0" y="'+(y+20)+'" fill="#fff" font-size="15" font-weight="700">'+i.label+'</text>'+
      '<rect x="190" y="'+y+'" width="'+w+'" height="24" rx="6" fill="'+i.color+'"></rect>'+
      '<text x="'+(198+w)+'" y="'+(y+18)+'" fill="#fff" font-size="14">'+usd(i.v)+'</text>';}).join('')+'</svg>';
  }
  function proj(){
    const el=$('chartTrustProj'); if(!el)return;
    if(T.cashValue<=0){el.innerHTML='<p class="note">Allocate a premium above and the 10-year illustrative projection appears here.</p>';return;}
    const pts=[];for(let y=0;y<=10;y++)pts.push({y,v:T.cashValue*Math.pow(1.04,y)});
    const max=pts[10].v,W=640,H=220,pad=30;
    const xy=pts.map(p=>(pad+p.y/10*(W-2*pad))+','+(H-pad-(p.v/max)*(H-2*pad))).join(' ');
    el.innerHTML='<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto" role="img">'+
      '<polyline points="'+xy+'" fill="none" stroke="#c9a227" stroke-width="3"/>'+
      pts.map(p=>'<circle cx="'+(pad+p.y/10*(W-2*pad))+'" cy="'+(H-pad-(p.v/max)*(H-2*pad))+'" r="3" fill="#fff"/>').join('')+
      '<text x="'+pad+'" y="'+(H-6)+'" fill="#fff" font-size="13">Today '+usd(pts[0].v)+'</text>'+
      '<text x="'+(W-190)+'" y="20" fill="#fff" font-size="13">Year 10 '+usd(pts[10].v)+' (assumed)</text></svg>'+
      '<p class="note">Illustrative only at an assumed 4%/year — not a quote, not guaranteed. Real cash value comes only from a licensed carrier contract.</p>';
  }
  function show(){
    const credit=Math.max(0,T.cashValue*0.8-T.borrowed);
    $('trustAvail').textContent=usd(availUSD)+' (paper/projected loaded earnings, model)';
    $('trustPctLabel').textContent=$('trustPct').value+'%';
    $('trustAmt').textContent=usd(availUSD*(+$('trustPct').value)/100);
    $('trustPremiumPaid').textContent=usd(T.premiumPaid);
    $('trustCashValue').textContent=usd(T.cashValue);
    $('trustCredit').textContent=usd(credit);
    $('trustBorrowed').textContent=usd(T.borrowed)+(T.borrowed>0?' (assumed 5%/yr interest = '+usd(T.borrowed*0.05)+'/yr, model)':'');
    if(T.premiumPaid>0)bars($('chartTrust'),[
      {label:'Premium paid',v:T.premiumPaid,color:'#3ddc84'},
      {label:'Cash value',v:T.cashValue,color:'#c9a227'},
      {label:'Credit available',v:credit,color:'#7ab8ff'},
      {label:'Borrowed',v:T.borrowed,color:'#ff7a7a'}]);
    proj();
    $('trustHistory').textContent=T.history.length?('Model history: '+T.history.slice(-5).join(' · ')):'';
  }
  function refreshAvail(){
    fetch('https://superconductor3d.github.io/arb-scanner/data.json?'+Date.now()).then(r=>r.json()).then(d=>{
      const prices={};(d.crypto||[]).forEach(c=>prices[c.coin]=(+c.buy_ask+ +c.sell_bid)/2);
      let bals={};try{bals=JSON.parse(localStorage.getItem('blackDollarCryptoBalances')||'{}')}catch(_){}
      const loadedUSD=Object.keys(bals).reduce((a,c)=>a+(bals[c]||0)*(prices[c]||0),0);
      availUSD=Math.max(0,loadedUSD-(T.allocatedUSD||0));
      show();
    }).catch(()=>show());
  }
  $('trustPct').addEventListener('input',show);
  $('trustPremiumBtn').onclick=()=>{
    const amt=availUSD*(+$('trustPct').value)/100;
    if(amt<=0){$('trustMsg').textContent='No loaded earnings to allocate yet — load scanner earnings onto your card first. Paper/projected model only, not real insurance.';return;}
    T.premiumPaid+=amt; T.cashValue+=amt*0.9; T.allocatedUSD=(T.allocatedUSD||0)+amt;
    T.history.push('Premium '+usd(amt)+' allocated '+new Date().toLocaleDateString());
    save(); refreshAvail();
    $('trustMsg').textContent='Model: '+usd(amt)+' of paper earnings allocated as premium; cash value now '+usd(T.cashValue)+' (90% credited, illustrative). This is not a real policy, trust, or deposit — real version needs a licensed carrier and trustee.';
  };
  $('trustBorrowBtn').onclick=()=>{
    const amt=+$('trustBorrowAmt').value||0, credit=Math.max(0,T.cashValue*0.8-T.borrowed);
    if(amt<=0||amt>credit){$('trustMsg').textContent='Model credit available is '+usd(credit)+' (80% of cash value minus borrowed). Borrow that or less.';return;}
    T.borrowed+=amt; T.history.push('Borrowed '+usd(amt)+' '+new Date().toLocaleDateString()); save(); show();
    $('trustMsg').textContent='Model: borrowed '+usd(amt)+' against cash value. Not a real loan or credit line — real borrowing needs a licensed lender/carrier policy loan.';
  };
  $('trustRepayBtn').onclick=()=>{
    const amt=Math.min(+$('trustBorrowAmt').value||0,T.borrowed);
    if(amt<=0){$('trustMsg').textContent='Nothing borrowed in the model to repay.';return;}
    T.borrowed-=amt; T.history.push('Repaid '+usd(amt)+' '+new Date().toLocaleDateString()); save(); show();
    $('trustMsg').textContent='Model: repaid '+usd(amt)+'. Borrowed now '+usd(T.borrowed)+'.';
  };
  show(); refreshAvail(); setInterval(refreshAvail,60000);
})();

// Trust setup: crypto wallet = bank; member inputs own-bank trust info (last-4 only, device-local).
(function(){
  const $=id=>document.getElementById(id); if(!$('trustSetupBtn'))return;
  function key(){try{const pr=JSON.parse(localStorage.getItem('blackDollarProfile')||'null');
    return 'blackDollarTrustSetup_'+(pr&&pr.email?pr.email.toLowerCase():'default');}catch(_){return 'blackDollarTrustSetup_default';}}
  function show(v){
    if(!v){$('trustSetupSummary').textContent='No trust setup saved yet.';return;}
    const coin=localStorage.getItem('blackDollarCoin')||'BTC';
    $('trustSetupSummary').innerHTML='<strong>Your setup:</strong> Crypto bank — '+coin+
      (v.wallet?' wallet '+v.wallet.slice(0,6)+'…'+v.wallet.slice(-4):' (no wallet entered)')+
      ' · Own-bank trust — '+(v.bank||'bank not entered')+
      (v.trustName?', "'+v.trustName+'"':'')+(v.ref?', ref •••'+v.ref:'')+
      (v.beneficiary?' · Beneficiary: '+v.beneficiary:'')+
      '<br>Premium from earnings → cash value → credit line, denominated in '+coin+'. Saved on this device only. Model/design — not a real trust, insurance, or credit line; your trust itself is set up directly with your bank.';
  }
  try{const v=JSON.parse(localStorage.getItem(key())||'null');
    if(v){$('tWallet').value=v.wallet||'';$('tBank').value=v.bank||'';$('tTrustName').value=v.trustName||'';
      $('tRef').value=v.ref||'';$('tBeneficiary').value=v.beneficiary||'';show(v);}}catch(_){}
  $('trustSetupBtn').onclick=()=>{
    const ref=$('tRef').value.trim();
    if(ref&&!/^\d{4}$/.test(ref)){$('trustSetupSummary').textContent='Trust reference must be last 4 digits only — never the full account number.';return;}
    const v={wallet:$('tWallet').value.trim(),bank:$('tBank').value.trim(),
      trustName:$('tTrustName').value.trim(),ref,beneficiary:$('tBeneficiary').value.trim()};
    localStorage.setItem(key(),JSON.stringify(v)); show(v);
  };
})();
