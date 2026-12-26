import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import worker from './dist/server/index.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_orders.sql','utf8'))
const env={DB:{prepare(sql){const s=db.prepare(sql);return {bind:(...a)=>({run:()=>s.run(...a),all:()=>({results:s.all(...a)}),first:()=>s.get(...a)})}}}}
async function call(path,user,data,status=200){
 const headers={'Content-Type':'application/json',Origin:'https://local.test'}
 if(user)Object.assign(headers,{'oai-authenticated-user-id':user,'oai-authenticated-user-email':user+'@example.org'})
 const res=await worker.fetch(new Request('https://local.test/api/'+path,{headers,method:data?'POST':'GET',body:data?JSON.stringify(data):undefined}),env)
 const result=await res.json()
 assert.equal(res.status,status,JSON.stringify(result))
 return result
}
await call('me',null,null,401)
assert.equal((await call('me','A')).payment,'off')
const data={cart:[{i:0,q:2,size:'L',price:1}],shipping:{name:'Sample',phone:'9000000000',address:'Example',city:'Example',state:'Example',pin:'560001'}}
await call('orders','A',data,503)
env.RAZORPAY_KEY_ID='rzp_test_mock'
env.RAZORPAY_KEY_SECRET='mock'
let link
globalThis.fetch=async(url,opts)=>{
 if(opts.body)link={...JSON.parse(opts.body),id:'plink_mock',short_url:'https://rzp.io/mock'}
 return Response.json(link)
}
await call('orders','A',{...data,cart:[{i:0,q:-1,size:'L'}]},400)
const {id}=await call('orders','A',data)
assert.equal(link.amount,199800)
assert.equal((await call('me','B')).orders.length,0)
await call('check','B',{id},404)
link.status='paid'
link.amount_paid=1
assert.equal((await call('check','A',{id})).state,'pending')
link.amount_paid=199800
assert.equal((await call('check','A',{id})).state,'paid')
assert.equal((await call('me','A')).orders[0].state,'paid')
for(const path of ['/','/style.css','/store.js','/hero.png','/products.png']){
 const res=await worker.fetch(new Request('https://local.test'+path),env)
 assert.equal(res.status,200)
 assert.ok((await res.arrayBuffer()).byteLength>1000)
}
console.log('Account, checkout, payment status and assets passed')

