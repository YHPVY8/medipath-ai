// Local review server only. Synthetic country/quote fixtures; all mutations refused.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');const port=Number(process.env.PORT||4195);
const quote={standardDisplayedPrice:99,launchDisplayedPrice:49,trialDays:14,effectiveLaunchOfferActive:true,websiteVisible:true,emergencyPaused:false,founderHeadline:'Condição especial de lançamento para os primeiros médicos Medipath.',founderCopy:'Ative sua assinatura nos primeiros 14 dias e garanta R$49/mês enquanto sua assinatura permanecer ativa.'};
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.ttf':'font/ttf','.mp4':'video/mp4'};
http.createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex, nofollow');
 const json=v=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(v));};
 if(req.method==='POST'&&['/api/public/website/visit','/api/public/website/cta'].includes(new URL(req.url,'http://localhost').pathname)){res.writeHead(204);return res.end();}
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(403);return res.end('Local preview: submissions disabled.');}
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/api/public/visitor-country'){const c=/medipath_review_country=([A-Z]{2})/.exec(req.headers.cookie||'')?.[1]||'BR';return json({country:c==='XX'?null:c});}
 if(u.pathname==='/api/public/commercial/pricing')return json(quote);
 if(u.pathname==='/api/public/commercial/international-offer')return json({available:u.searchParams.get('country')!=='AQ',signupAvailable:false,currency:'USD',monthlyAmountMinor:2400,trialDays:14,environment:'live'});
 if(u.pathname.startsWith('/__review/')){const review='/private/tmp/medipath-global-review';const rel=u.pathname.slice('/__review/'.length)||'index.html';const file=path.resolve(review,rel);if(!file.startsWith(review+'/')){res.writeHead(403);return res.end();}try{res.setHeader('Content-Type',types[path.extname(file)]||'text/plain');return res.end(fs.readFileSync(file));}catch{res.writeHead(404);return res.end();}}
 let file=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403);return res.end();}
 try{if(fs.statSync(file).isDirectory()){if(!u.pathname.endsWith('/')){res.writeHead(302,{Location:u.pathname+'/'+u.search});return res.end();}file=path.join(file,'index.html');}let data=fs.readFileSync(file);
 if(['onboarding-config.js','commercial-routing.js'].includes(path.basename(file)))data=Buffer.from(data.toString().replace('https://app.medipath-ai.com',`http://127.0.0.1:${port}`));
 if(path.basename(file)==='onboarding-config.js')data=Buffer.from(data.toString().replace(/turnstileSiteKey:\s*"[^"]+"/,'turnstileSiteKey: "1x00000000000000000000AA"'));
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');res.end(data);
 }catch{res.writeHead(404);res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log(`Review http://127.0.0.1:${port}/ — fixtures; submissions disabled`));
