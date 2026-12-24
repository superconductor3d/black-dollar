const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"content-type,authorization,apikey","Access-Control-Allow-Methods":"POST,OPTIONS"};
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 const key=Deno.env.get("OPENAI_API_KEY");
 if(!key)return Response.json({error:"AI key not set yet"},{status:500,headers:cors});
 const {message,image}=await req.json();
 if(image){const ir=await fetch("https://api.openai.com/v1/images/generations",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},body:JSON.stringify({model:"gpt-image-1",prompt:String(image).slice(0,500),size:"1024x1024"})});const id=await ir.json();return Response.json({image:id.data?.[0]?.b64_json||null},{headers:cors});}
 const r=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},body:JSON.stringify({model:"gpt-4o-mini",messages:[{role:"system",content:"You are Black Dollar assistant. Child-simple words, short. Help with Add Money (5% transfer fee buys BDC), Cash Out, card/wallet last4, referral tree paid in BDC from fees, Kalshi/Polymarket connect steps, scanner deals. Never promise earnings. Never ask passwords, card numbers, SSN, private keys. Money confirm taps stay with user."},{role:"user",content:String(message||"").slice(0,1000)}],max_tokens:220})});
 const d=await r.json();
 return Response.json({reply:d.choices?.[0]?.message?.content||"Try again."},{headers:cors});
});
