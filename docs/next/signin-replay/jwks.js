const c=require('crypto'),fs=require('fs');const k=c.createPublicKey(fs.readFileSync(process.env.JWT_KEY)).export({format:'jwk'});
require('http').createServer((q,r)=>{r.setHeader('content-type','application/json');r.end(q.url.includes('jwks')?JSON.stringify({keys:[{...k,use:'sig',alg:'RS256',kid:'ins_x'}]}):'{}')}).listen(4199);
