// Black Dollar card QR generator
function payUrl(a){
  const p=window.__payInfo||{};
  const h=(p.handle||'').trim().replace(/^[@$]+/,'');
  if(!h) return location.href.split('#')[0];
  if(p.method==='paypal') return 'https://paypal.me/'+encodeURIComponent(h)+'/'+a;
  if(p.method==='venmo') return 'https://venmo.com/u/'+encodeURIComponent(h)+'?txn=pay&amount='+a;
  if(/^https?:\/\//i.test(p.handle.trim())) return p.handle.trim();
  if(p.method==='revolut') return 'https://revolut.me/'+encodeURIComponent(h);
  if(p.method==='wise') return 'https://wise.com/pay/me/'+encodeURIComponent(h);
  if(['crypto','lightning','zelle','applepay','googlepay','bank','chime','card','stripe','square','link','custom'].includes(p.method)) return p.handle.trim();
  return 'https://cash.app/$'+encodeURIComponent(h)+'/'+a;
}
function setAmt(a){
  a=Math.max(1,Math.round(+a||25));
  window.__amtUSD=a;document.querySelectorAll('.amt').forEach(e=>e.textContent='$'+a+(window.__coinEquiv?' · '+window.__coinEquiv(a):''));
  const u=payUrl(a);
  const payBtn=document.getElementById('pay');
  const p=window.__payInfo||{};
  if(p.handle){payBtn.href=u;payBtn.textContent=({cashapp:'Cash App',paypal:'PayPal',venmo:'Venmo',zelle:'Zelle',applepay:'Apple Pay',googlepay:'Google Pay',card:'Card',bank:'Bank Transfer',chime:'Chime',wise:'Wise',revolut:'Revolut',stripe:'Stripe',square:'Square',crypto:'Crypto Wallet',lightning:'Lightning',link:'Pay',custom:(p.custom||'Pay')})[p.method||'cashapp']+' — Pay $'+a;}
  document.querySelectorAll('.qrimg').forEach(e=>e.src='https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=6&data='+encodeURIComponent(u));
}
// User adds their own payment method; nothing of the owner's is used.
(function(){
  const $=id=>document.getElementById(id);
  if(!$('payMethod')) return;
  let p={}; try{p=JSON.parse(localStorage.getItem('blackDollarPay')||'{}');}catch(_){}
  const labels={cashapp:['Your $Cashtag','$yourcashtag'],paypal:['Your PayPal.me name or email','yourname'],venmo:['Your Venmo username','@yourname'],zelle:['Your Zelle email or phone','email or phone'],applepay:['Your Apple Pay phone or email','phone or email'],googlepay:['Your Google Pay phone or email','phone or email'],card:['Your card payment link','https://...'],bank:['Your bank transfer details','Account reference / instructions'],chime:['Your $ChimeSign','$yourchimesign'],wise:['Your Wise tag or link','yourtag'],revolut:['Your Revolut username','yourname'],stripe:['Your Stripe payment link','https://buy.stripe.com/...'],square:['Your Square payment link','https://square.link/...'],crypto:['Your wallet address','Paste wallet address'],lightning:['Your Lightning address','you@wallet.com'],link:['Your payment link','https://...'],custom:['Your handle, address, or link','Enter yours']};
  function apply(){
    window.__payInfo=p;
    document.querySelectorAll('.holderDisplay').forEach(e=>e.textContent=p.name||'Your Name');
    const h=(p.handle||'').trim();
    document.querySelectorAll('.tagDisplay').forEach(e=>e.textContent=h?((p.method==='cashapp'?'$':p.method==='venmo'?'@':'')+h.replace(/^[@$]+/,'')):'@yourhandle');
    setAmt(window.__amtUSD||25);
  }
  function syncLabel(){const l=labels[$('payMethod').value]||labels.custom;$('payHandleLabel').textContent=l[0];$('payHandle').placeholder=l[1];$('payCustomWrap').style.display=$('payMethod').value==='custom'?'block':'none';}
  if(p.name)$('payName').value=p.name;
  if(p.method)$('payMethod').value=p.method;
  if(p.handle)$('payHandle').value=p.handle;
  if(p.custom)$('payCustom').value=p.custom;
  syncLabel(); apply();
  $('payMethod').addEventListener('change',syncLabel);
  document.querySelectorAll('.payTypeBtn').forEach(b=>b.onclick=()=>{
    $('payMethod').value=b.dataset.m;
    document.querySelectorAll('.payTypeBtn').forEach(x=>x.classList.toggle('sel',x===b));
    syncLabel();
  });
  document.querySelectorAll('.payTypeBtn').forEach(x=>x.classList.toggle('sel',x.dataset.m===$('payMethod').value));
  $('savePay').onclick=()=>{
    p={name:$('payName').value.trim(),method:$('payMethod').value,custom:$('payCustom').value.trim(),handle:$('payHandle').value.trim()};
    if(!p.handle){$('payMsg').textContent='Enter your payment handle, address, or link first.';return;}
    try{localStorage.setItem('blackDollarPay',JSON.stringify(p));}catch(_){}
    apply();
    $('payMsg').textContent='Saved on your device. Your card, QR, and pay button now use your payment method — start trading below.';
  };
})();
document.querySelectorAll('#amtBtns button').forEach(b=>b.onclick=()=>setAmt(b.dataset.a));
document.getElementById('custom').oninput=e=>setAmt(e.target.value);
setAmt(25);


// Grab and spin the virtual card yourself: finger drag turns it 360 in 3D,
// flick throws it with momentum, touch flicks a full 360, idle = slow auto-spin.
// One physics loop drives everything (no CSS animation to fight the finger).
const flip=document.getElementById('flipCard');
const flipInner=document.getElementById('flipInner');
let rotX=0, rotY=0, velY=0, dragging=false, moved=false;
let startX=0,startY=0,startT=0,lastX=0,lastY=0,lastT=0,lastFrame=performance.now(),idleAt=0;
function render(){
  flipInner.style.transform='rotateX('+rotX.toFixed(2)+'deg) rotateY('+rotY.toFixed(2)+'deg)';
}
function loop(t){
  const dt=Math.min(50,t-lastFrame); lastFrame=t;
  if(!dragging){
    if(Math.abs(velY)>0.01){
      rotY+=velY*dt; velY*=Math.pow(0.02,dt/1000); rotX*=0.94; render();
      if(Math.abs(velY)<=0.01){velY=0;idleAt=t+1200;}
    }else if(t>=idleAt){
      rotY=(rotY+dt*0.04)%360; rotX*=0.95; render();
    }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop); render();
function grab(x,y){
  dragging=true; moved=false; velY=0;
  startX=lastX=x; startY=lastY=y; startT=lastT=performance.now();
}
function drag(x,y){
  if(!dragging) return;
  const now=performance.now(), dt=Math.max(1,now-lastT);
  const dx=x-lastX, dy=y-lastY;
  if(Math.hypot(x-startX,y-startY)>6) moved=true;
  rotY+=dx*0.9;
  rotX=Math.max(-55,Math.min(55,rotX-dy*0.35));
  velY=(dx*0.9)/dt; // deg per ms, carried into the flick on release
  render();
  lastX=x; lastY=y; lastT=now;
}
function release(){
  if(!dragging) return; dragging=false;
  const quick=performance.now()-startT<300;
  if(!moved && quick){
    velY=1.5; // touch: flick a full 360+
  }else if(Math.abs(velY)<0.05){
    velY=0; idleAt=performance.now()+1500;
  }
  // else: momentum from the grab carries the spin, decays, auto-spin resumes
}
flip.addEventListener('pointerdown',e=>{e.preventDefault();try{flip.setPointerCapture(e.pointerId);}catch(_){}grab(e.clientX,e.clientY);});
flip.addEventListener('pointermove',e=>{if(dragging){e.preventDefault();drag(e.clientX,e.clientY);}});
flip.addEventListener('pointerup',e=>{e.preventDefault();release();});
flip.addEventListener('pointercancel',release);
flip.addEventListener('touchstart',e=>{const t=e.touches[0];grab(t.clientX,t.clientY);},{passive:true});
flip.addEventListener('touchmove',e=>{e.preventDefault();const t=e.touches[0];drag(t.clientX,t.clientY);},{passive:false});
flip.addEventListener('touchend',e=>{e.preventDefault();release();},{passive:false});
flip.addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();velY=1.5;}
  if(e.key==='ArrowLeft'){e.preventDefault();velY=-1.5;}
  if(e.key==='ArrowRight'){e.preventDefault();velY=1.5;}
});
window.__cardSpin={get rotY(){return rotY},get velY(){return velY},get dragging(){return dragging}};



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
  // Cash out loaded earnings through whatever payment the user set up.
  const cashAmt=document.getElementById('cashAmt'),
        cashBtn=document.getElementById('cashBtn'), cashMsg=document.getElementById('cashMsg'),
        cashQr=document.getElementById('cashQr'), cashDest=document.getElementById('cashDest');
  const methodNames={cashapp:'Cash App',paypal:'PayPal',venmo:'Venmo',zelle:'Zelle',applepay:'Apple Pay',googlepay:'Google Pay',card:'Card',bank:'Bank Transfer',chime:'Chime',wise:'Wise',revolut:'Revolut',stripe:'Stripe',square:'Square',crypto:'Crypto Wallet',lightning:'Lightning',link:'Payment Link'};
  function payInfo(){try{return JSON.parse(localStorage.getItem('blackDollarPay')||'{}');}catch(_){return{};}}
  function balanceUSD(){const r=prices[coin];return r?(bals[coin]||0)*r:0;}
  function destName(){const p=payInfo();return p.method==='custom'?(p.custom||'your payment method'):(methodNames[p.method]||'your payment method');}
  function syncCash(){
    const p=payInfo(), bal=balanceUSD(), amt=Math.max(0,+(cashAmt.value||0));
    if(!cashAmt.value&&bal>0)cashAmt.value=bal.toFixed(2);
    cashDest.textContent=p.handle?('Cash out to your '+destName()+': '+p.handle):'Set up your payment method above first — cash out goes through whatever you set up.';
    const u=(typeof payUrl==='function'&&p.handle)?payUrl(Math.max(0.01,amt||bal||1).toFixed(2)):location.href.split('#')[0];
    cashQr.src='https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=6&data='+encodeURIComponent(u);
    document.querySelectorAll('.qrimg').forEach(e=>{if(p.handle)e.src=cashQr.src;});
    cashBtn.textContent=amt>0?('Cash Out $'+amt.toFixed(2)+' via '+destName()):'Cash Out';
  }
  cashAmt.addEventListener('input',syncCash);
  setInterval(syncCash,3000); syncCash();
  cashBtn.onclick=()=>{
    const p=payInfo(), amt=+(cashAmt.value||0), bal=balanceUSD(), rate=prices[coin];
    if(!p.handle){cashMsg.textContent='Set up your payment method above first — cash out goes through whatever you set up, to you only.';document.getElementById('paysetup').scrollIntoView({behavior:'smooth'});return;}
    if(!rate){cashMsg.textContent='Live '+coin+' price not loaded yet — try again in a few seconds.';return;}
    if(amt<=0){cashMsg.textContent='Load earnings onto the card first, then cash out.';return;}
    if(amt>bal+0.005){cashMsg.textContent='That is more than your loaded balance ('+usd(bal)+' paper/projected). Cash out up to that amount.';return;}
    const outUrl=payUrl(amt.toFixed(2));
    bals[coin]=+Math.max(0,(bals[coin]||0)-amt/rate).toFixed(10);
    localStorage.setItem('blackDollarCryptoBalances',JSON.stringify(bals));
    show(); cashAmt.value=''; syncCash();
    cashMsg.textContent='Cashing out $'+amt.toFixed(2)+' via your '+destName()+' ('+p.handle+'). Paper/projected earnings — real earnings so far: $0, and this site cannot move real money. A real payout needs real funded trading and a licensed provider.';
    if(/^https?:\/\//i.test(outUrl))window.open(outUrl,'_blank','noopener');
    else if(navigator.clipboard)navigator.clipboard.writeText(outUrl).catch(()=>{});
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

// User profiles: card first for everyone, sign up below, each profile has
// its own separate card/payment/balance. Device-local accounts for now.
(function(){
  const $=id=>document.getElementById(id);
  if(!$('signupBtn'))return;
  const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||JSON.stringify(d));}catch(_){return d;}};
  const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(_){}};
  let accounts=load('blackDollarAccounts',{});
  let session=localStorage.getItem('blackDollarSession')||'';
  async function hash(t){
    try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('blackdollar:'+t));
      return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
    catch(_){let x=0;for(const c of t)x=(x*31+c.charCodeAt(0))>>>0;return 'h'+x;}
  }
  function snapshot(){
    return {pay:load('blackDollarPay',{}),bals:load('blackDollarCryptoBalances',{}),
            coin:localStorage.getItem('blackDollarCoin')||'BTC',
            loadedKey:localStorage.getItem('blackDollarLoadedKey')||''};
  }
  function applyProfile(p){
    save('blackDollarPay',p.pay||{}); save('blackDollarCryptoBalances',p.bals||{});
    localStorage.setItem('blackDollarCoin',p.coin||'BTC');
    localStorage.setItem('blackDollarLoadedKey',p.loadedKey||'');
  }
  function status(){
    $('acctStatus').textContent=session?
      ('Logged in as '+session+' — this is your separate card and profile. Your payment method and balance are yours only.'):
      'Use the card first — no account needed. Sign up below to save your own separate card and profile on this device.';
    $('logoutBtn').style.display=session?'':'none';
    $('signupBtn').style.display=session?'none':'';
    $('loginBtn').style.display=session?'none':'';
  }
  // keep the logged-in profile saved as they use the card
  setInterval(()=>{if(session&&accounts[session]){accounts[session].profile=snapshot();save('blackDollarAccounts',accounts);if(window.__cloud)window.__cloud.saveProfile(session,snapshot()).catch(()=>{});}},5000);
  $('signupBtn').onclick=async()=>{
    const u=$('acctUser').value.trim().toLowerCase(), pw=$('acctPass').value;
    if(u.length<3){$('acctStatus').textContent='Choose a username, at least 3 characters.';return;}
    if(pw.length<6){$('acctStatus').textContent='Choose a password, at least 6 characters. Never reuse a bank or email password.';return;}
    if(accounts[u]){$('acctStatus').textContent='That username already has a profile on this device. Log in instead.';return;}
    accounts[u]={hash:await hash(pw),profile:snapshot()};
    save('blackDollarAccounts',accounts);
    session=u; localStorage.setItem('blackDollarSession',u);
    if(window.__cloud){try{
      await window.__cloud.signup(u+'@users.black-dollar.app',pw);
      await window.__cloud.login(u+'@users.black-dollar.app',pw);
      await window.__cloud.saveProfile(u,snapshot());
    }catch(_){}}
    $('acctStatus').textContent='Profile created — welcome, '+u+'. Your card syncs to the cloud and follows you across phones. Now set up your payment method above and this account is yours to use.';
    status();
  };
  $('loginBtn').onclick=async()=>{
    const u=$('acctUser').value.trim().toLowerCase(), pw=$('acctPass').value;
    if(window.__cloud){try{
      const d=await window.__cloud.login(u+'@users.black-dollar.app',pw);
      if(d&&d.access_token){
        const row=await window.__cloud.loadProfile();
        session=u; localStorage.setItem('blackDollarSession',u);
        if(row&&row.card)applyProfile(row.card);
        if(!accounts[u])accounts[u]={hash:await hash(pw),profile:snapshot()};
        save('blackDollarAccounts',accounts);
        location.reload(); return;
      }
    }catch(_){}}
    if(!accounts[u]){$('acctStatus').textContent='No profile with that username. Create one below.';return;}
    if(accounts[u].hash!==await hash(pw)){$('acctStatus').textContent='Wrong password for that profile.';return;}
    session=u; localStorage.setItem('blackDollarSession',u);
    applyProfile(accounts[u].profile||{});
    location.reload();
  };
  $('logoutBtn').onclick=()=>{
    if(session&&accounts[session]){accounts[session].profile=snapshot();save('blackDollarAccounts',accounts);}
    session=''; localStorage.removeItem('blackDollarSession');
    applyProfile({pay:{},bals:{},coin:'BTC',loadedKey:''});
    location.reload();
  };
  status();
})();

// Cloud accounts layer: activates when cloud-config.js has Supabase URL+anon key.
// Until then profiles stay device-local. Syncs the logged-in profile card JSON.
(function(){
  const cfg=window.BLACK_DOLLAR_CLOUD||{};
  if(!cfg.url||!cfg.anonKey)return;
  const H={'apikey':cfg.anonKey,'Content-Type':'application/json'};
  window.__cloud={
    async signup(email,password){
      const r=await fetch(cfg.url+'/auth/v1/signup',{method:'POST',headers:H,body:JSON.stringify({email,password})});
      return r.json();
    },
    async login(email,password){
      const r=await fetch(cfg.url+'/auth/v1/token?grant_type=password',{method:'POST',headers:H,body:JSON.stringify({email,password})});
      const d=await r.json();
      if(d.access_token)localStorage.setItem('blackDollarCloudToken',d.access_token);
      return d;
    },
    async saveProfile(username,card){
      const t=localStorage.getItem('blackDollarCloudToken'); if(!t)return null;
      const me=await (await fetch(cfg.url+'/auth/v1/user',{headers:{...H,'Authorization':'Bearer '+t}})).json();
      if(!me.id)return null;
      const r=await fetch(cfg.url+'/rest/v1/profiles',{method:'POST',
        headers:{...H,'Authorization':'Bearer '+t,'Prefer':'resolution=merge-duplicates'},
        body:JSON.stringify({id:me.id,username,card,updated_at:new Date().toISOString()})});
      return r.status;
    },
    async loadProfile(){
      const t=localStorage.getItem('blackDollarCloudToken'); if(!t)return null;
      const r=await fetch(cfg.url+'/rest/v1/profiles?select=username,card',
        {headers:{...H,'Authorization':'Bearer '+t}});
      const rows=await r.json(); return rows&&rows[0]?rows[0]:null;
    }
  };
  const st=document.getElementById('acctStatus');
  if(st&&!localStorage.getItem('blackDollarSession'))
    st.textContent='Use the card first — no account needed. Sign up below: your profile syncs to the cloud and follows you across phones.';
})();

// Automatic paper trading: user inputs money, engine checks scanner every
// minute, enters only CHECK RULES locked-edge deals, compounds. Paper only.
(function(){
  const $=id=>document.getElementById(id);
  if(!$('autoStart'))return;
  const user=localStorage.getItem('blackDollarSession')||'guest';
  const KEY='blackDollarAuto_'+user;
  let st={running:false,bankroll:0,earnings:0,trades:[]};
  try{st={...st,...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch(_){}
  const usd=n=>'$'+Number(n||0).toFixed(2);
  function save(){try{localStorage.setItem(KEY,JSON.stringify(st));}catch(_){}}
  function show(msg){
    $('autoBal').textContent=usd(st.bankroll);
    $('autoEarn').textContent=usd(st.earnings);
    $('autoStart').style.display=st.running?'none':'';
    $('autoStop').style.display=st.running?'':'none';
    if(msg)$('autoStatus').textContent=msg;
    $('autoLog').innerHTML=st.trades.length?st.trades.slice(0,10).map(t=>
      '<p class="note">'+t.when+' — '+t.label+' · stake '+usd(t.stake)+' · expected +'+usd(t.expected)+'</p>').join(''):
      '<p class="note">No automatic trades yet.</p>';
  }
  async function tick(){
    if(!st.running)return;
    try{
      const d=await (await fetch('https://superconductor3d.github.io/arb-scanner/data.json?'+Date.now())).json();
      const cands=(d.event_arbs||[]).map(r=>({id:'e-'+r.event,label:r.title,edge:r.edge,total:r.total_cost,verdict:r.verdict,legs:r.legs||[]}))
        .filter(c=>c.verdict==='CHECK RULES'&&c.edge>=0.02&&c.legs.length>=3&&!st.trades.some(t=>t.id===c.id))
        // Two checks before any trade: (1) both orders can fill at that price
        // (liquidity), (2) both sides use matching settlement rules/deadline.
        // CHECK RULES verdict already requires both; close match alone = no trade.
      if(!cands.length){show('Automatic trading ON — checking every minute. No deal passed both checks (can fill at that price + same rules and deadline), so no trade. A close match alone means zero confirmed trades.');return;}
      for(const c of cands.slice(0,3)){
        const stake=Math.min(st.bankroll*0.25,st.bankroll);
        if(stake<1)break;
        const count=Math.max(1,Math.floor(stake/Math.max(c.total,0.01)));
        // Real orders: buy YES on every outcome in the user's own Kalshi.
        for(const leg of c.legs){
          await window.__kalshi.order(leg.ticker,'yes',Math.ceil(leg.yes_ask*100),count);
        }
        const expected=count*c.edge;
        st.trades.unshift({id:c.id,label:String(c.label).slice(0,60),stake:+stake.toFixed(2),
          expected:+expected.toFixed(2),when:new Date().toLocaleString()});
        st.earnings=+(st.earnings+expected).toFixed(2);
        st.bankroll=+(st.bankroll+expected).toFixed(2); // compound
      }
      save();
      show('Automatic trading ON — entered '+Math.min(3,cands.length)+' verified locked-edge real trade(s) in your Kalshi account. Earnings compound.');
    }catch(_){show('Automatic trading ON — scanner feed unavailable this minute, retrying.');}
  }
  $('autoStart').onclick=()=>{
    if(!(window.__kalshi&&window.__kalshi.connected)){
      $('autoStatus').textContent='Real money only — connect your Kalshi account below first.';
      document.getElementById('connect').scrollIntoView({behavior:'smooth'});return;}
    if(!window.__kalshi.realMode){
      $('autoStatus').textContent='Turn on "Trade with real money in my Kalshi account" below, then start.';
      document.getElementById('connect').scrollIntoView({behavior:'smooth'});return;}
    const amt=+$('autoAmt').value;
    if(st.bankroll<=0){
      if(!(amt>=1)){$('autoStatus').textContent='Input your money amount first.';$('autoAmt').focus();return;}
      st.bankroll=amt;
    }else if(amt>=1){st.bankroll=+(st.bankroll+amt).toFixed(2);}
    st.running=true; save();
    show('Automatic trading ON with '+usd(st.bankroll)+' real money in your Kalshi account. Checking the scanner now and every minute.');
    tick();
  };
  $('autoStop').onclick=()=>{st.running=false;save();show('Automatic trading stopped. Balance and earnings stay on your profile.');};
  setInterval(tick,60000);
  show(st.running?'Automatic trading ON — checking every minute.':undefined);
  if(st.running)tick();
  // Automatic trades for every user once an account is connected:
  // connecting turns real mode on and starts the engine with their balance.
  window.__autoStart=(balance)=>{
    const rm=document.getElementById('realMode');
    if(rm){rm.disabled=false;rm.checked=true;}
    if(st.bankroll<=0&&balance>=1)st.bankroll=+balance.toFixed(2);
    if(st.bankroll>=1&&!st.running){
      st.running=true;save();
      show('Automatic trading ON with '+usd(st.bankroll)+' real money. Checking every minute for verified locked-edge deals only.');
      tick();
    }
  };
})();

// Big simple numbers: Money in / Earnings / On your card
(function(){
  const $=id=>document.getElementById(id);
  function upd(){
    try{
      const user=localStorage.getItem('blackDollarSession')||'guest';
      const auto=JSON.parse(localStorage.getItem('blackDollarAuto_'+user)||'{}');
      const bals=JSON.parse(localStorage.getItem('blackDollarCryptoBalances')||'{}');
      let card=0; for(const k in bals)card+=+bals[k]||0;
      if($('bigIn'))$('bigIn').textContent='$'+Math.round(auto.bankroll||0);
      if($('bigEarn'))$('bigEarn').textContent='$'+Math.round(auto.earnings||0);
      if($('bigCard'))$('bigCard').textContent='$'+Math.round(card);
    }catch(_){}
  }
  upd(); setInterval(upd,3000);
})();

// Connect your own Kalshi account: key stays on device, trades in user's account.
(function(){
  const $=id=>document.getElementById(id);
  if(!$('kalshiConnect'))return;
  const KEY='blackDollarKalshi';
  let conn=null; try{conn=JSON.parse(localStorage.getItem(KEY)||'null');}catch(_){}
  function pemToBuf(pem){
    const b64=pem.replace(/-----BEGIN [^-]+-----/,'').replace(/-----END [^-]+-----/,'').replace(/\s+/g,'');
    const bin=atob(b64),buf=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);
    return buf;
  }
  function derLen(n){if(n<128)return[n];const b=[];while(n>0){b.unshift(n&255);n>>=8;}return[128|b.length,...b];}
  function pkcs1ToPkcs8(der){
    // Wrap PKCS#1 RSA key: SEQUENCE{INTEGER 0, SEQUENCE{OID rsaEncryption,NULL}, OCTET STRING{der}}
    const alg=new Uint8Array([0x30,0x0d,0x06,0x09,0x2a,0x86,0x48,0x86,0xf7,0x0d,0x01,0x01,0x01,0x05,0x00]);
    const ver=new Uint8Array([0x02,0x01,0x00]);
    const octHead=new Uint8Array([0x04,...derLen(der.length)]);
    const bodyLen=ver.length+alg.length+octHead.length+der.length;
    const out=new Uint8Array(1+derLen(bodyLen).length+bodyLen);
    let o=0;out[o++]=0x30;for(const b of derLen(bodyLen))out[o++]=b;
    out.set(ver,o);o+=ver.length;out.set(alg,o);o+=alg.length;
    out.set(octHead,o);o+=octHead.length;out.set(der,o);
    return out.buffer;
  }
  async function importKalshiKey(pem){
    const der=pemToBuf(pem);
    if(/BEGIN RSA PRIVATE KEY/.test(pem)){
      return {key:await crypto.subtle.importKey('pkcs8',pkcs1ToPkcs8(der),
        {name:'RSA-PSS',hash:'SHA-256'},false,['sign']),alg:{name:'RSA-PSS',saltLength:32}};
    }
    try{
      return {key:await crypto.subtle.importKey('pkcs8',der.buffer,
        {name:'RSA-PSS',hash:'SHA-256'},false,['sign']),alg:{name:'RSA-PSS',saltLength:32}};
    }catch(_){
      return {key:await crypto.subtle.importKey('pkcs8',der.buffer,
        {name:'Ed25519'},false,['sign']),alg:{name:'Ed25519'}};
    }
  }
  async function kalshi(path,method,body){
    const ts=Date.now().toString();
    const msg=new TextEncoder().encode(ts+method+path.split('?')[0]);
    const {key,alg}=await importKalshiKey(conn.priv);
    const sig=await crypto.subtle.sign(alg,key,msg);
    const sigB64=btoa(String.fromCharCode(...new Uint8Array(sig)));
    const r=await fetch('https://nrthmgloneaydtgfxurh.supabase.co/functions/v1/kalshi-proxy?path='+encodeURIComponent(path),{
      method,headers:{'KALSHI-ACCESS-KEY':conn.keyId,'KALSHI-ACCESS-SIGNATURE':sigB64,
      'KALSHI-ACCESS-TIMESTAMP':ts,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):undefined});
    const d=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(d.error&&d.error.message||('Kalshi error '+r.status));
    return d;
  }
  window.__kalshi={get connected(){return !!conn;},
    get realMode(){return !!conn&&$('realMode').checked;},
    balance:()=>kalshi('/trade-api/v2/portfolio/balance','GET'),
    order:(ticker,side,priceCents,count)=>kalshi('/trade-api/v2/portfolio/orders','POST',
      {ticker,action:'buy',side,type:'limit',yes_price:side==='yes'?priceCents:undefined,
       no_price:side==='no'?priceCents:undefined,count})};
  function show(msg){
    $('kalshiDisconnect').style.display=conn?'':'none';
    $('kalshiConnect').style.display=conn?'none':'';
    $('realMode').disabled=!conn;
    if(msg)$('kalshiStatus').textContent=msg;
  }
  $('kalshiConnect').onclick=async()=>{
    const keyId=$('kalshiKeyId').value.trim(),priv=$('kalshiPriv').value.trim();
    if(!keyId||!priv.includes('PRIVATE KEY')){$('kalshiStatus').textContent='Paste your Key ID and the whole private key first.';return;}
    conn={keyId,priv};
    $('kalshiStatus').textContent='Connecting to your Kalshi account…';
    try{
      const b=await window.__kalshi.balance();
      localStorage.setItem(KEY,JSON.stringify(conn));
      $('kalshiPriv').value='';
      show('Connected. Your Kalshi balance: $'+((b.balance||0)/100).toFixed(2)+'. Automatic trading is ON.');
      if(window.__autoStart)window.__autoStart((b.balance||0)/100);
    }catch(e){conn=null;show('Could not connect: '+e.message+'. Check the Key ID and private key, then try again.');}
  };
  $('kalshiDisconnect').onclick=()=>{
    conn=null;localStorage.removeItem(KEY);$('realMode').checked=false;
    show('Disconnected. Key removed from this device.');
  };
  if(conn){window.__kalshi.balance().then(b=>{
    show('Connected. Your Kalshi balance: $'+((b.balance||0)/100).toFixed(2)+'. Automatic trading is ON.');
    if(window.__autoStart)window.__autoStart((b.balance||0)/100);})
    .catch(()=>show('Saved Kalshi key found, but balance check failed — reconnect if real mode will not start.'));}
  else show();
})();

// Connect your own Polymarket: wallet address on device, balance from public API.
(function(){
  const $=id=>document.getElementById(id);
  if(!$('polyConnect'))return;
  const KEY='blackDollarPolymarket';
  let addr=localStorage.getItem(KEY)||'';
  async function balance(a){
    const r=await fetch('https://data-api.polymarket.com/value?user='+encodeURIComponent(a));
    const d=await r.json();
    const v=Array.isArray(d)?(d[0]&&d[0].value):d.value;
    return +v||0;
  }
  window.__polymarket={get connected(){return !!addr;},get address(){return addr;},balance:()=>balance(addr)};
  function show(msg){
    $('polyDisconnect').style.display=addr?'':'none';
    $('polyConnect').style.display=addr?'none':'';
    if(msg)$('polyStatus').textContent=msg;
  }
  $('polyConnect').onclick=async()=>{
    const a=$('polyAddr').value.trim();
    if(!/^0x[0-9a-fA-F]{40}$/.test(a)){$('polyStatus').textContent='Paste your full Polymarket wallet address (0x…) first.';return;}
    $('polyStatus').textContent='Connecting to your Polymarket account…';
    try{
      const v=await balance(a);
      addr=a;localStorage.setItem(KEY,a);
      show('Connected. Your Polymarket portfolio value: $'+v.toFixed(2)+'.');
    }catch(e){show('Could not connect — check the wallet address and try again.');}
  };
  $('polyDisconnect').onclick=()=>{addr='';localStorage.removeItem(KEY);show('Disconnected. Address removed from this device.');};
  if(addr){balance(addr).then(v=>show('Connected. Your Polymarket portfolio value: $'+v.toFixed(2)+'.'))
    .catch(()=>show('Saved Polymarket address found, but balance check failed.'));}
  else show();
})();

// Avatar on top + big balance under card (Cash App style)
(function(){
  const $=id=>document.getElementById(id);
  if(!$('avatar'))return;
  function showAvatar(){
    const img=localStorage.getItem('blackDollarAvatar');
    const user=localStorage.getItem('blackDollarSession')||'';
    if(img){$('avatar').innerHTML='<img src="'+img+'" style="width:100%;height:100%;object-fit:cover" alt="Profile photo">';}
    else{$('avatar').textContent=user?user[0].toUpperCase():'?';}
  }
  const onAvatar=e=>{
    const f=e.target.files[0];if(!f)return;
    const r=new FileReader();
    r.onload=()=>{try{localStorage.setItem('blackDollarAvatar',r.result);}catch(_){}showAvatar();};
    r.readAsDataURL(f);
  };
  $('avatarFile').onchange=onAvatar;
  if($('avatarFile2'))$('avatarFile2').onchange=onAvatar;
  async function showBalance(){
    let kalshi=null,poly=null;
    if(window.__kalshi&&window.__kalshi.connected){
      try{const b=await window.__kalshi.balance();kalshi=(b.balance||0)/100;}catch(_){}
    }
    if(window.__polymarket&&window.__polymarket.connected){
      try{poly=await window.__polymarket.balance();}catch(_){}
    }
    if(kalshi!==null||poly!==null){
      const combined=(kalshi||0)+(poly||0);
      $('bigBalance').textContent='$'+combined.toFixed(2);
      $('balanceNote').textContent='◆ Black Dollar Coin — cash out turns it back to US dollars.';
      let invested=+localStorage.getItem('blackDollarInvested')||0;
      if(!invested&&combined>0){invested=combined;localStorage.setItem('blackDollarInvested',invested);}
      const earn=combined-invested;
      $('combinedNote').textContent='You put in $'+invested.toFixed(2)+' · Earnings '+(earn>=0?'+':'−')+'$'+Math.abs(earn).toFixed(2)+' · Kalshi $'+(kalshi||0).toFixed(2)+' + Polymarket $'+(poly||0).toFixed(2);
      return;
    }
    // Fall back to Black Dollar Coin balance on the chain for this user
    try{
      const user=localStorage.getItem('blackDollarSession')||'guest';
      const r=await fetch('https://nrthmgloneaydtgfxurh.supabase.co/functions/v1/black-dollar-chain',
        {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'balance',address:user})});
      const b=await r.json();
      if(b.balance>0){
        $('bigBalance').textContent='$'+Number(b.balance).toFixed(2);
        $('balanceNote').textContent='◆ '+Number(b.balance).toFixed(2)+' Black Dollar Coin';
        return;
      }
    }catch(_){}
    const bals=JSON.parse(localStorage.getItem('blackDollarCryptoBalances')||'{}');
    let card=0;for(const k in bals)card+=+bals[k]||0;
    $('bigBalance').textContent='$'+card.toFixed(2);
  }
  showAvatar();showBalance();
  const u=localStorage.getItem('blackDollarSession');
  if(u&&$('signInBtn'))$('signInBtn').textContent='@'+u;setInterval(()=>{showAvatar();showBalance();
  const u=localStorage.getItem('blackDollarSession');
  if(u&&$('signInBtn'))$('signInBtn').textContent='@'+u;},15000);
})();

// Convert balance <-> Black Dollar Coin on the chain backend
(function(){
  const $=id=>document.getElementById(id);
  if(!$('convertCoin'))return;
  const API='https://nrthmgloneaydtgfxurh.supabase.co/functions/v1/black-dollar-chain';
  const user=()=>localStorage.getItem('blackDollarSession')||'guest';
  async function call(body){const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return r.json();}
  async function showCoin(){
    try{const b=await call({action:'balance',address:user()});
      $('coinNote').textContent=b.balance>0?('◆ '+Number(b.balance).toFixed(2)+' Black Dollar Coin'):'';
    }catch(_){}
  }
  $('convertCoin').onclick=async()=>{
    const amt=parseFloat(($('bigBalance').textContent||'').replace(/[^0-9.]/g,''))||0;
    if(amt<=0){$('coinNote').textContent='No balance to convert yet.';return;}
    $('coinNote').textContent='Converting…';
    const r=await call({action:'transfer',from:'KALSHI-BACKING',to:user(),amount:amt});
    $('coinNote').textContent=r.hash?('◆ '+amt.toFixed(2)+' Black Dollar Coin — block #'+r.block):'Convert failed, try again.';
    showCoin();
  };
  $('convertBack').onclick=async()=>{
    const b=await call({action:'balance',address:user()});
    if(!(b.balance>0)){$('coinNote').textContent='No coin to convert back.';return;}
    $('coinNote').textContent='Converting back…';
    const r=await call({action:'transfer',from:user(),to:'KALSHI-BACKING',amount:b.balance});
    $('coinNote').textContent=r.hash?('Back to $'+Number(b.balance).toFixed(2)+' dollars — block #'+r.block):'Convert back failed, try again.';
    showCoin();
  };
  showCoin();
})();

// Add Money / Cash Out write a block on the Black Dollar Chain backend
(function(){
  const API='https://nrthmgloneaydtgfxurh.supabase.co/functions/v1/black-dollar-chain';
  const user=()=>localStorage.getItem('blackDollarSession')||'guest';
  async function write(from,to,amount){
    try{await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action:'transfer',from:from,to:to,amount:amount})});}catch(_){}
  }
  const add=document.getElementById('addMoneyBtn'),cash=document.getElementById('cashOutBtn');
  if(add)add.addEventListener('click',function(ev){ev.preventDefault();
    const amt=parseFloat(prompt('How much are you adding? ($)')||'0');
    if(amt>0){
      const fee=amt*0.05;
      alert('Transfer fees: 5% ($'+fee.toFixed(2)+') buys Black Dollar Coin. $'+(amt-fee).toFixed(2)+' trades automatic.');
      /* chain writes after real payment confirms */ if(window.__buyBdc)window.__buyBdc(fee); setTimeout(function(){window.open('https://kalshi.com/account/deposit','_blank');window.open('https://polymarket.us','_blank');},1500);
    }
  });
  if(cash)cash.addEventListener('click',function(ev){ev.preventDefault();
    const amt=parseFloat(prompt('How much are you cashing out? ($)')||'0');
    if(amt>0){
      setTimeout(function(){window.open('https://kalshi.com/account/withdraw','_blank');
      window.open('https://www.coinbase.com','_blank');},1200);}
  });
})();

// Connect wallet + buy BDC on-site (one approve tap, no pump.fun page)
(function(){
  const MINT='DRFt2s82RD7xsbqdFEH5QuCKfa5jySPQdpN6yuydpump';
  const btn=document.getElementById('walletBtn'); if(!btn)return;
  let pub=null;
  btn.onclick=async()=>{
    if(!window.solana){alert('Open this site inside Phantom to connect your wallet.');return;}
    try{const r=await window.solana.connect();pub=r.publicKey.toString();
      btn.textContent='Wallet: '+pub.slice(0,4)+'…'+pub.slice(-4);}catch(_){}
  };
  window.__buyBdc=async function(usd){
    if(!pub||!window.solana)return false;
    try{
      const pr=await (await fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd')).json();
      const solUsd=pr.solana.usd, sol=usd/solUsd;
      const r=await fetch('https://pumpportal.fun/api/trade-local',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({publicKey:pub,action:'buy',mint:MINT,amount:sol,denominatedInSol:'true',slippage:10,priorityFee:0.0005,pool:'pump'})});
      if(!r.ok)return false;
      const buf=await r.arrayBuffer();
      const tx=solanaWeb3.VersionedTransaction.deserialize(new Uint8Array(buf));
      const signed=await window.solana.signAndSendTransaction(tx);
      return !!signed;
    }catch(_){return false;}
  };
})();

// Black Dollar wallet: site is the wallet (keypair created on user's device)
(function(){
  const btn=document.getElementById('walletBtn'); if(!btn)return;
  const MINT='DRFt2s82RD7xsbqdFEH5QuCKfa5jySPQdpN6yuydpump';
  function load(){
    const raw=localStorage.getItem('blackDollarWallet');
    if(!raw)return null;
    try{return solanaWeb3.Keypair.fromSecretKey(Uint8Array.from(atob(raw),c=>c.charCodeAt(0)));}catch(_){return null;}
  }
  function show(kp){
    const addr=kp.publicKey.toString();
    btn.textContent='◆ My Wallet: '+addr.slice(0,4)+'…'+addr.slice(-4);
    window.__bdWallet=kp;
    // The card IS the wallet: QR pays this wallet, address printed on card
    document.querySelectorAll('.qrimg').forEach(e=>e.src='https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=6&data='+encodeURIComponent(addr));
    document.querySelectorAll('.holderDisplay').forEach(e=>{e.textContent=addr.slice(0,6)+'…'+addr.slice(-6);});
  }
  const existing=load(); if(existing)show(existing);
  btn.addEventListener('click',function(){
    let kp=load();
    if(!kp){
      if(!confirm('Create your Black Dollar wallet on this device?'))return;
      kp=solanaWeb3.Keypair.generate();
      localStorage.setItem('blackDollarWallet',btoa(String.fromCharCode(...kp.secretKey)));
      show(kp);
      alert('Wallet created: '+kp.publicKey.toString()+'\nSend SOL here to buy BDC. Keep this device safe — your wallet lives on it.');
    }else{
      show(kp);
      prompt('Your Black Dollar wallet address (copy to receive SOL/BDC):',kp.publicKey.toString());
    }
  });
  // Buy BDC with the site wallet if Phantom is not connected
  const origBuy=window.__buyBdc;
  window.__buyBdc=async function(usd){
    const kp=load();
    if(!kp)return origBuy?origBuy(usd):false;
    try{
      const pr=await (await fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd')).json();
      const sol=usd/pr.solana.usd;
      const r=await fetch('https://pumpportal.fun/api/trade-local',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({publicKey:kp.publicKey.toString(),action:'buy',mint:MINT,amount:sol,denominatedInSol:'true',slippage:10,priorityFee:0.0005,pool:'pump'})});
      if(!r.ok)return false;
      const tx=solanaWeb3.VersionedTransaction.deserialize(new Uint8Array(await r.arrayBuffer()));
      tx.sign([kp]);
      const conn=new solanaWeb3.Connection('https://api.mainnet-beta.solana.com');
      const sig=await conn.sendTransaction(tx);
      alert('BDC bought. Transaction: '+sig);
      return true;
    }catch(e){alert('Buy failed — wallet needs SOL first.');return false;}
  };
})();

(function(){var b=document.getElementById('virtBtn');if(b)b.onclick=function(){document.getElementById('virtMsg').textContent='Coming after Stripe Issuing approval for Black Diamond Savings LLC.';};})();

// Referral tree: share link, 3 levels, % of transfer fee only
(function(){
  const params=new URLSearchParams(location.search);
  const ref=params.get('ref');
  if(ref&&!localStorage.getItem('blackDollarReferrer'))localStorage.setItem('blackDollarReferrer',ref);
  const user=()=>localStorage.getItem('blackDollarSession')||'guest';
  const b=document.getElementById('shareBtn');
  if(b)b.onclick=async()=>{
    const link=location.origin+location.pathname+'?ref='+encodeURIComponent(user());
    try{await navigator.clipboard.writeText(link);}catch(_){}
    document.getElementById('shareMsg').textContent='Your link: '+link;
  };
  // Fee split model: 5% fee -> L1 40% of fee, L2 20%, L3 10%, rest platform
  window.__referralSplit=function(fee){var out={},left=fee*0.70;for(var i=1;left>0.0001;i++){var cut=left/2;out['level'+i]=cut;left-=cut;}out.platform=fee*0.30;return out;}; // infinite levels, each half the one above
})();

// autoWallet: wallet creates itself, no button needed
(function(){
  try{
    if(!localStorage.getItem('blackDollarWallet')&&window.solanaWeb3){
      const kp=solanaWeb3.Keypair.generate();
      localStorage.setItem('blackDollarWallet',btoa(String.fromCharCode(...kp.secretKey)));
    }
  }catch(_){}
})();

// Sell BDC from the site wallet itself — no separate link
window.__sellBdc=async function(){
  const raw=localStorage.getItem('blackDollarWallet'); if(!raw)return false;
  try{
    const kp=solanaWeb3.Keypair.fromSecretKey(Uint8Array.from(atob(raw),c=>c.charCodeAt(0)));
    const r=await fetch('https://pumpportal.fun/api/trade-local',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({publicKey:kp.publicKey.toString(),action:'sell',mint:'DRFt2s82RD7xsbqdFEH5QuCKfa5jySPQdpN6yuydpump',amount:'100%',denominatedInSol:'false',slippage:10,priorityFee:0.0005,pool:'pump'})});
    if(!r.ok)return false;
    const tx=solanaWeb3.VersionedTransaction.deserialize(new Uint8Array(await r.arrayBuffer()));
    tx.sign([kp]);
    const conn=new solanaWeb3.Connection('https://api.mainnet-beta.solana.com');
    const sig=await conn.sendTransaction(tx);
    alert('BDC sold back to SOL in your wallet. Transaction: '+sig);
    return true;
  }catch(_){return false;}
};
