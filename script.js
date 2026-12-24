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


// Original Black Star site spin code, brought back at Jawanza's direction
// (2026-12-23): continuous slow spin (CSS cardspin 9s on .flip-wrap.spinning),
// touch stops and flips, touch again resumes. Drag rotates in 3D, flick spins.
// New dark color/design kept; only the spin code is the original.
const flip=document.getElementById('flipCard');
const flipInner=document.getElementById('flipInner');
let rotX=0, rotY=0, dragging=false, moved=false, wasSpinning=true;
let startX=0,startY=0,startT=0,lastX=0,lastY=0,lastT=0,flickVel=0,suppressClick=false,spinAnim=null;
function render(){
  flipInner.style.transform='rotateX('+rotX.toFixed(2)+'deg) rotateY('+rotY.toFixed(2)+'deg)';
}
function spinTo(target,dur,done){
  spinAnim={fromY:rotY,fromX:rotX,toY:target,t0:performance.now(),dur:dur||900,done:done};
  requestAnimationFrame(function step(t){
    if(!spinAnim) return;
    const k=Math.min(1,(t-spinAnim.t0)/spinAnim.dur);
    const e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
    rotY=spinAnim.fromY+(spinAnim.toY-spinAnim.fromY)*e;
    rotX=spinAnim.fromX*(1-e);
    render();
    if(k<1) requestAnimationFrame(step);
    else{rotY=spinAnim.toY%360;rotX=0;const d=spinAnim.done;spinAnim=null;render();if(d)d();}
  });
}
function resumeSpin(){ rotX=0; rotY=0; render(); flip.classList.add('spinning'); }
flip.classList.add('spinning'); render();
flip.addEventListener('pointerdown',e=>{
  wasSpinning=flip.classList.contains('spinning');
  if(wasSpinning){
    // Catch the card at its current spin angle so touch never snaps it flat.
    try{const m=new DOMMatrixReadOnly(getComputedStyle(flip).transform);
      rotY=Math.atan2(-m.m13,m.m11)*180/Math.PI; rotX=0;}catch(_){}
  }
  flip.classList.remove('spinning');
  render();
  dragging=true; moved=false; flickVel=0; spinAnim=null;
  startX=lastX=e.clientX; startY=lastY=e.clientY; startT=lastT=performance.now();
  try{flip.setPointerCapture(e.pointerId);}catch(_){}
});
flip.addEventListener('pointermove',e=>{
  if(!dragging) return;
  const now=performance.now(), dt=Math.max(1,now-lastT);
  flickVel=(e.clientX-lastX)/dt;
  if(Math.hypot(e.clientX-startX,e.clientY-startY)>6) moved=true;
  rotY+=(e.clientX-lastX)*0.9;
  rotX=Math.max(-55,Math.min(55,rotX-(e.clientY-lastY)*0.35));
  render();
  lastX=e.clientX; lastY=e.clientY; lastT=now;
});
function endDrag(e){
  if(!dragging) return; dragging=false; suppressClick=true;
  const quick=performance.now()-startT<400;
  const nearest=Math.round(rotY/180)*180;
  if(moved && Math.abs(flickVel)>0.22){
    // Grab, spin, let go: flick carries the card around, then auto-spin resumes.
    const turns=Math.min(1080,Math.max(360,Math.round(Math.abs(flickVel)*540/360)*360));
    spinTo(nearest+Math.sign(flickVel)*turns,Math.min(1800,700+turns),resumeSpin);
  }else if(!moved && wasSpinning){
    // Touch stops and flips (original behavior).
    spinTo(nearest+180,800);
  }else if(!moved){
    // Touch again resumes the spin (original behavior).
    spinTo(Math.round(rotY/360)*360,600,resumeSpin);
  }else{
    spinTo(nearest,600,resumeSpin);
  }
}
flip.addEventListener('pointerup',endDrag);
flip.addEventListener('pointercancel',()=>{dragging=false;resumeSpin();});
flip.addEventListener('click',e=>{if(suppressClick){suppressClick=false;e.preventDefault();}});
flip.addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();
    if(flip.classList.contains('spinning')){flip.classList.remove('spinning');spinTo(Math.round(rotY/180)*180+180,800);}
    else spinTo(Math.round(rotY/360)*360,600,resumeSpin);}
});
window.__cardSpin={get rotY(){return rotY},get spinning(){return flip.classList.contains('spinning')}};
const resetBtn=document.getElementById('resetCard');
if(resetBtn) resetBtn.addEventListener('click',resumeSpin);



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

// Donor profile / referral (local demo; real balances via licensed provider)
(function(){
  const $=id=>document.getElementById(id);
  if(!$('donorName')) return;
  const money=n=>'$'+Number(n||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
  const cleanHandle=h=>(h||'').trim().toLowerCase().replace(/^@+/,'').replace(/[^a-z0-9_.-]/g,'').slice(0,30)||'yourhandle';
  let profile={name:'',handle:''}, ledger=[];
  try{profile=JSON.parse(localStorage.getItem('blackDollarDonor')||'{}');ledger=JSON.parse(localStorage.getItem('blackDollarLedger')||'[]');}catch(_){}
  if(profile.name)$('donorName').value=profile.name;
  if(profile.handle)$('donorHandle').value=profile.handle;
  const incoming=new URLSearchParams(location.search).get('ref');
  if(incoming){const b=$('refBanner');b.hidden=false;b.textContent='You arrived through @'+cleanHandle(incoming)+'’s Black Dollar card. Donate on GoFundMe or Cash App, or create your own profile below.';}
  function referralLink(){
    const h=cleanHandle($('donorHandle').value);
    return location.origin+location.pathname+'?ref='+encodeURIComponent(h)+'#donor';
  }
  function render(){
    const name=($('donorName').value.trim()||'Your Name');
    const h=cleanHandle($('donorHandle').value);
    $('donorCardName').textContent=name;
    $('donorCardHandle').textContent='@'+h;
    const link=referralLink();
    $('donorLink').value=link;
    $('donorQr').src='https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=6&data='+encodeURIComponent(link);
    $('donorGoFundMe').href='https://www.gofundme.com/f/black-star-generator-phase-1-bench-test?ref='+encodeURIComponent(h);
    const donors=Math.max(0,+$('calcDonors').value||0), avg=Math.max(0,+$('calcAvg').value||0);
    $('calcTotal').textContent=money(donors*avg);
    $('calcEarn').textContent=money(donors*avg*0.10);
    const bal=ledger.reduce((s,e)=>s+(+e.credit||0),0);
    $('demoBalance').textContent=money(bal);
    $('demoLedger').innerHTML=ledger.length?ledger.map(e=>'<li>'+e.date+' — donation '+money(e.donation)+' → 10% credit '+money(e.credit)+'</li>').join(''):'<li>No entries yet.</li>';
  }
  ['donorName','donorHandle','calcDonors','calcAvg'].forEach(id=>$(id).addEventListener('input',render));
  $('saveDonor').onclick=()=>{
    profile={name:$('donorName').value.trim(),handle:cleanHandle($('donorHandle').value)};
    try{localStorage.setItem('blackDollarDonor',JSON.stringify(profile));}catch(_){}
    $('donorMsg').textContent='Profile saved on this device: @'+profile.handle+'. Share your card or link to bring in donors.';
    render();
  };
  $('copyDonor').onclick=async()=>{
    try{await navigator.clipboard.writeText(referralLink());$('donorMsg').textContent='Referral link copied.';}
    catch(_){$('donorLink').select();document.execCommand&&document.execCommand('copy');$('donorMsg').textContent='Referral link ready to copy.';}
  };
  $('shareDonor').onclick=async()=>{
    const data={title:'Black Dollar Card — Superconductor 3D LLC',text:'Superconductor 3D LLC — support Black Star through my Black Dollar card:',url:referralLink()};
    if(navigator.share){try{await navigator.share(data);}catch(_){}}
    else{$('copyDonor').click();}
  };
  $('addDemo').onclick=()=>{
    const amt=Math.max(1,+$('demoAmt').value||25);
    ledger.unshift({date:new Date().toLocaleDateString(),donation:amt,credit:+(amt*0.10).toFixed(2)});
    try{localStorage.setItem('blackDollarLedger',JSON.stringify(ledger));}catch(_){}
    render();
  };
  $('clearDemo').onclick=()=>{ledger=[];try{localStorage.removeItem('blackDollarLedger');}catch(_){}render();};
  render();
})();

// Death benefit beneficiary — local record
(function(){
  const $=id=>document.getElementById(id);
  if(!$('benName')) return;
  try{const b=JSON.parse(localStorage.getItem('blackDollarBeneficiary')||'{}');
    if(b.name)$('benName').value=b.name; if(b.rel)$('benRel').value=b.rel; if(b.share)$('benShare').value=b.share;
    if(b.name)$('benMsg').textContent='Beneficiary on this device: '+b.name+' ('+(b.share||100)+'%).';
  }catch(_){}
  $('saveBen').addEventListener('click',()=>{
    const b={name:$('benName').value.trim(),rel:$('benRel').value.trim(),share:Math.min(100,Math.max(1,+$('benShare').value||100))};
    if(!b.name){$('benMsg').textContent='Enter beneficiary name.';return;}
    localStorage.setItem('blackDollarBeneficiary',JSON.stringify(b));
    $('benMsg').textContent='Beneficiary saved on this device: '+b.name+' ('+b.share+'%). Official designation completes with the licensed carrier.';
  });
})();



// Back to top (original Black Star site behavior)
(function(){const b=document.getElementById('topBtn');if(!b)return;
b.style.display='none';
window.addEventListener('scroll',()=>{b.style.display=window.scrollY>600?'block':'none';},{passive:true});
b.onclick=()=>window.scrollTo({top:0,behavior:'smooth'});})();
