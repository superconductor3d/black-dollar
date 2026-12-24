// Stripe wallet backend. Secret key lives ONLY as Supabase secret STRIPE_SECRET_KEY.
// Actions: setup {customer?} -> SetupIntent client_secret; pay {amount, payment_method} -> PaymentIntent.
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type,apikey','Content-Type':'application/json'};
Deno.serve(async(req)=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors});
 const key=Deno.env.get('STRIPE_SECRET_KEY');
 if(!key)return new Response(JSON.stringify({error:'Stripe secret not set yet'}),{status:500,headers:cors});
 const body=await req.json().catch(()=>({}));
 const form=new URLSearchParams();
 let path='';
 if(body.action==='pay'){path='/v1/payment_intents';form.set('amount',String(Math.round(body.amount*100)));form.set('currency','usd');form.set('payment_method',body.payment_method);form.set('confirm','true');form.set('automatic_payment_methods[enabled]','true');form.set('automatic_payment_methods[allow_redirects]','never');}
 else{path='/v1/setup_intents';form.set('payment_method_types[]','card');}
 const r=await fetch('https://api.stripe.com'+path,{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/x-www-form-urlencoded'},body:form});
 return new Response(await r.text(),{status:r.status,headers:cors});
});
