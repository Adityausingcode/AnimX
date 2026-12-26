const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
const fail=(error,status=400)=>json({error},status)
function mode(env){
 const key=env.RAZORPAY_KEY_ID||''
 if(!env.RAZORPAY_KEY_SECRET)return 'off'
 if(key.startsWith('rzp_test_'))return 'test'
 return key.startsWith('rzp_live_')&&env.ANIMX_LIVE==='enabled'?'live':'off'
}
async function razor(env,path,body){
 const auth=btoa(env.RAZORPAY_KEY_ID+':'+env.RAZORPAY_KEY_SECRET)
 const r=await fetch('https://api.razorpay.com/v1/payment_links/'+path,{
  method:body?'POST':'GET',headers:{Authorization:'Basic '+auth,'Content-Type':'application/json'},
  body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(12000)
 })
 if(!r.ok)throw Error('Gateway unavailable')
 return r.json()
}
function quote(cart){
 if(!Array.isArray(cart)||!cart.length||cart.length>24)return
 let amount=0
 const lines=[]
 for(const item of cart){
  const {i,q,size}=item||{}
  if(!Number.isInteger(i)||!products[i]||!Number.isInteger(q)||q<1||q>20)return
  const [name,price,c]=products[i]
  if(c===1?!['S','M','L','XL','XXL'].includes(size):size!=='')return
  amount+=price*q*100
  lines.push({name,i,size,q,price})
 }
 return {amount,lines}
}
async function api(req,u,env){
 const owner=req.headers.get('oai-authenticated-user-id'),email=req.headers.get('oai-authenticated-user-email')
 const payment=mode(env)
 if(!owner||!email)return fail('Sign in to continue.',401)
 const db=env.DB
 if(req.method==='GET'&&u.pathname==='/api/me'){
  const {results}=await db.prepare('SELECT id,created,amount,items,state,mode FROM orders WHERE owner=? ORDER BY created DESC LIMIT 30').bind(owner).all()
  return json({email,payment,orders:results})
 }
 if(req.method!=='POST'||req.headers.get('Origin')!==u.origin||req.headers.get('Content-Type')!=='application/json')return fail('Invalid request.',403)
 const body=await req.json().catch(()=>null)
 if(!body)return fail('Invalid order.')
 if(u.pathname==='/api/orders'){
  if(payment==='off')return fail('Payments are not configured.',503)
  const order=quote(body.cart)
  if(!order)return fail('Check your sizes and quantities. Maximum 20 per item.')
  const ship={}
  for(const k of ['name','phone','address','city','state','pin']){
   const value=body.shipping?.[k]
   if(typeof value!=='string'||!value.trim()||value.length>200)return fail('Complete your delivery details.')
   ship[k]=value.trim()
  }
  if(!/^[6-9][0-9]{9}$/.test(ship.phone)||!/^\d{6}$/.test(ship.pin))return fail('Check your Indian phone number and PIN code.')
  const id=crypto.randomUUID(),now=Date.now()
  await db.prepare("INSERT INTO orders(id,owner,email,created,items,amount,shipping,mode,state) VALUES(?,?,?,?,?,?,?,?,'creating')").bind(id,owner,email,now,JSON.stringify(order.lines),order.amount,JSON.stringify(ship),payment).run()
  try{
   const link=await razor(env,'',{amount:order.amount,currency:'INR',reference_id:id,accept_partial:false,
    description:'AnimX order '+id.slice(0,8),callback_method:'get',callback_url:u.origin+'/?order='+id,
    expire_by:Math.floor(now/1000)+3600,notify:{sms:false,email:false}})
   if(!/^plink_\w+$/.test(link.id)||!/^https:\/\/(?:rzp\.io|rzp\.in|(?:[\w-]+\.)*razorpay\.com)\//.test(link.short_url))throw Error()
   await db.prepare("UPDATE orders SET link=?,url=?,state='pending' WHERE id=?").bind(link.id,link.short_url,id).run()
   return json({id,url:link.short_url})
  }catch{
   await db.prepare("UPDATE orders SET state='failed' WHERE id=? AND state='creating'").bind(id).run()
   return fail('Could not start Razorpay. Please try again later.',502)
  }
 }
 if(u.pathname==='/api/check'&&typeof body.id==='string'){
  const row=await db.prepare('SELECT * FROM orders WHERE id=? AND owner=?').bind(body.id,owner).first()
  if(!row)return fail('Order not found.',404)
  if(row.state!=='pending')return json({state:row.state})
  if(payment!==row.mode)return fail('Payment verification is unavailable.',503)
  const link=await razor(env,row.link)
  if(link.id!==row.link||link.reference_id!==row.id||link.currency!=='INR'||link.amount!==row.amount)return fail('Could not verify order.',409)
  let state='pending'
  if(link.status==='paid'&&link.amount_paid===row.amount)state='paid'
  if(['cancelled','expired'].includes(link.status))state=link.status
  if(state!=='pending')await db.prepare("UPDATE orders SET state=? WHERE id=? AND state='pending'").bind(state,row.id).run()
  return json({state,url:state==='pending'?row.url:null})
 }
 return fail('Unknown operation.',404)
}
export default {async fetch(req,env){
 const u=new URL(req.url)
 if(u.pathname.startsWith('/api/')){
  try{return await api(req,u,env)}catch{return fail('Service unavailable. Check your order history before retrying.',503)}
 }
 if(u.pathname==='/index.html')return Response.redirect(u.origin+'/'+u.search,301)
 const key=u.pathname==='/'?'/index.html':u.pathname==='/shop'?'/shop.html':u.pathname
 if(u.pathname==='/shop.html')return Response.redirect(u.origin+'/shop',301)
 if(!Object.hasOwn(files,key))return new Response('Not found',{status:404})
 const ext=key.split('.').pop()
 const mime={html:'text/html',png:'image/png',css:'text/css',js:'text/javascript',xml:'application/xml',txt:'text/plain'}[ext]
 return new Response(ext==='png'?Uint8Array.from(atob(files[key]),c=>c.charCodeAt(0)):files[key],{headers:{
 ...(ext==='html'&&['order','account','checkout'].some(k=>u.searchParams.has(k))?{'X-Robots-Tag':'noindex'}:{}),
 'Content-Type':mime+'; charset=utf-8','Cache-Control':ext==='png'?'private,max-age=86400':'no-cache','Referrer-Policy':'no-referrer'
 }})
}}
