const $=s=>document.querySelector(s)
const icons={
 account:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-1a8 6 0 0 1 16 0v1',
 menu:'M3 5h18M3 12h18M3 19h18',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 bag:'M4 7h16l1 14H3L4 7M8 9V6a4 4 0 0 1 8 0v3',
 heart:'M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z',
 close:'M5 5l14 14M5 19 19 5'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'
for(const k in icons) $(k==='close'?'.close':'#'+k).innerHTML=icon(k)
const cats=['Shop All','Apparel','Figures','Accessories','Home Decor']
const products=[
 ['Crimson Ronin Oversized Tee',999,1,'Black cotton tee with a relaxed fit and a red sun manga print.','Bestseller'],
 ['Gojo Hollow Purple Figure',2499,2,'A 20 cm display figure with swirling violet effects and a sculpted base.'],
 ['Sky Dragon Hoodie',1799,1,'A lavender fleece pullover with dragon graphics across the chest and sleeves.','New'],
 ['Red Cloud Mug',449,4,'Black ceramic mug with a contrasting cloud motif. Holds 330 ml.'],
 ['Kyoto Sunset Print',899,4,'A framed 30 × 40 cm print of a lantern-lit street under cherry blossoms.'],
 ['Ninja Neko Tote',599,3,'A natural canvas shoulder bag with a smiling ninja cat print.'],
 ['Great Wave Tee',899,1,'White crew neck tee with a blue wave print and a loose fit.'],
 ['Sakura Samurai Figure',1499,2,'A 12 cm chibi swordsman with a miniature garden base.'],
 ['Sharingan Cap',649,3,'Black cotton cap with embroidered red eyes and an adjustable strap.']
]
const ids=products.map((_,i)=>i), modal=$('dialog'),sort=$('select')
let saved=JSON.parse(localStorage.getItem('animx-saved')||'[]'),cart=JSON.parse(localStorage.getItem('animx-bag')||'[]'),category=-1
if(location.pathname==='/shop')category=0
const price=n=>'₹'+n.toLocaleString('en-IN')
const photo=i=>'<span class="photo" style="background-position:'+(i%3*49.5+.5)+'% '+(Math.floor(i/3)*49.5+.5)+'%"></span>'
const menu=cats.map((c,i)=>'<button data-action="category" data-i="'+i+'">'+c+'</button>')
function render(){
 localStorage.setItem('animx-saved',JSON.stringify(saved))
 localStorage.setItem('animx-bag',JSON.stringify(cart))
 const count=cart.reduce((n,x)=>n+x.q,0)
 $('#bag').innerHTML=icon('bag')+'<span class="count">'+count+'</span>'
 $('#heart').classList.toggle('saved',!!saved.length)
 $('nav').innerHTML=menu.join('')
 if(category>=0)$('nav').children[category].className='active'
 $('#title').innerHTML='<i></i>'+(cats[category]||'Trending Now')
 $('#all').hidden=category>=0
 sort.hidden=category<0
 const list=category<0?ids.slice(0,4):ids.filter(i=>!category||products[i][2]===category)
 if(sort.selectedIndex)list.sort((a,b)=>(products[a][1]-products[b][1])*(sort.selectedIndex===1?1:-1))
 $('#grid').innerHTML=list.map(i=>{
 const [name,p,c,,badge]=products[i]
 return `<article><button class="product" data-action="product" data-i="${i}">${photo(i)}${badge?'<span class="badge '+(badge==='New'?'new':'')+'">'+badge+'</span>':''}<small>${cats[c]}</small><strong>${name}</strong>${price(p)}</button><button aria-label="Save ${name}" aria-pressed="${saved.includes(i)}" class="like ${saved.includes(i)?'saved':''}" data-action="like" data-i="${i}">${icon('heart')}</button></article>`
 }).join('')
}
sort.onchange=render
function show(title,body){
 $('#content').innerHTML='<h3>'+title+'</h3>'+body
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function rows(list){
 return list.map(i=>`<button class="line" data-action="product" data-i="${i}">${photo(i)}<span>${products[i][0]}<small>${price(products[i][1])}</small></span></button>`).join('')||'<p>No matching products.</p>'
}
const action=(a,t)=>'<button class="primary" data-action="'+a+'">'+t+'</button>'
function bag(review=null){
 if(!cart.length)return show('Your bag','<p>Your bag is empty.</p>'+action('shop','Shop All'))
 let total=0
 const lines=cart.map(({i,q,size},j)=>{
 const [name,p]=products[i]
 total+=q*p
 return `<div class="line">${photo(i)}<div>${name}<small>${size?size+' · ':''}${q} × ${price(p)}</small>${review?'':`<div class="qty" data-i="${j}"><button data-action="minus" aria-label="Decrease quantity">−</button>${q}<button data-action="plus" aria-label="Increase quantity">+</button><button data-action="remove" aria-label="Remove item">${icon('close')}</button></div>`}</div></div>`
 }).join('')
 show(review?'Checkout':'Your bag',lines+'<p class="row">Total <b>'+price(total)+'</b></p>'+(review?'<button data-action="cart">Edit bag</button>'+delivery(review):action('checkout','Checkout')))
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]')
 if(!b)return
 const a=b.dataset.action,i=Number(b.closest('[data-i]')?.dataset.i)
 switch(a){
 case 'menu':show('Shop',menu.map(x=>x.replace('<button','<button class="line"')).join(''));break
 case 'close':modal.close();break
 case 'shop':case 'category':
 modal.close();category=i||0;sort.selectedIndex=0;render();$('#catalog').scrollIntoView();break
 case 'like':saved=saved.includes(i)?saved.filter(n=>n!==i):[...saved,i];render();break
 case 'wishlist':show('Wishlist',saved.length?rows(saved):'<p>Tap a heart to save an item here.</p>'+action('shop','Shop All'));break
 case 'search':
 show('Search AnimX','<input type="search" aria-label="Search products" placeholder="Search products…"><div id="results">'+rows(ids)+'</div>')
 $('input').focus()
 $('input').oninput=event=>$('#results').innerHTML=rows(ids.filter(n=>(products[n].join(' ')+' '+cats[products[n][2]]).toLowerCase().includes(event.target.value.trim().toLowerCase())))
 break
 case 'product':{
 const [name,p,c,d]=products[i]
 show(name,`<div class="detail">${photo(i)}</div><strong>${price(p)}</strong><p>${d}</p>${c===1?'<strong>Select size</strong><div class="sizes">'+['S','M','L','XL','XXL'].map(s=>'<button data-action="size">'+s+'</button>').join('')+'</div>':''}<div data-i="${i}">${action('add','Add to Bag')}</div>`)
 break}
 case 'size':$('.chosen')?.classList.remove('chosen');b.classList.add('chosen');break
 case 'add':{
 const size=$('.chosen')?.textContent||''
 if(products[i][2]===1&&!size){$('.sizes').previousElementSibling.textContent='Choose a size to continue';return}
 const item=cart.find(x=>x.i===i&&x.size===size)
 if(item)item.q++;else cart.push({i,size,q:1})
 render();bag();break}
 case 'remove':case 'minus':case 'plus':
 cart[i].q+=a==='plus'?1:-1
 if(!cart[i].q||a==='remove')cart.splice(i,1)
 render();bag();break
 case 'cart':bag();break
 case 'checkout':portal(true);break
 case 'account':portal(false);break
 case 'verify':verify(b.dataset.id);break
 }
})
render()
async function request(path,data){
 const res=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 if(res.status===401)return null
 const value=await res.json()
 if(!res.ok)throw Error(value.error)
 return value
}
function login(next){
 show('Sign in to AnimX','<p>Use your ChatGPT account to check out and view your orders.</p><a class="primary" target="_top" href="/signin-with-chatgpt?return_to='+encodeURIComponent(next)+'">Continue with ChatGPT</a>')
}
function issue(){
 show('Service unavailable','<p>We couldn’t load your account. If you just paid, check your orders again before retrying.</p>'+action('account','My orders'))
}
async function portal(checkout){
 show('AnimX','<p>Loading account…</p>')
 try{
  const user=await request('me')
  if(!modal.open)return
  if(!user)return login(checkout?'/?checkout=1':'/?account=1')
  if(checkout)return bag(user.payment)
  const list=user.orders.map(o=>{
   const lines=JSON.parse(o.items).map(x=>x.q+' × '+x.name+' '+x.size).join('<br>')
   return `<section class="order"><b>#${o.id.slice(0,8)} · ${price(o.amount/100)}</b><small>${new Date(o.created).toLocaleDateString('en-IN')} · ${o.mode==='test'?'Test · ':''}${o.state}</small>${lines}${o.state==='pending'?'<p><button data-action="verify" data-id="'+o.id+'">Check payment</button></p>':''}</section>`
  }).join('')
  show('My account','<div class="profile">'+icon('account')+'<b id="email"></b></div><a target="_top" href="/signout-with-chatgpt?return_to=%2F">Sign out</a><h4>Recent orders</h4>'+(list||'<p>No orders yet.</p>')+action('shop','Shop all'))
  $('#email').textContent=user.email
 }catch{issue()}
}
function delivery(mode){
 if(mode==='off')return '<p class="notice">Razorpay checkout is not yet available. Your bag is saved on this device.</p>'+action('shop','Continue shopping')
 return `<form id="delivery"><h4>Delivery in India</h4>
 <label>Full name<input name="name" autocomplete="name" required maxlength="100"></label>
 <label>Mobile number<input name="phone" autocomplete="tel-national" inputmode="numeric" pattern="[6-9][0-9]{9}" placeholder="10 digits" required></label>
 <label>Street address<input name="address" autocomplete="street-address" maxlength="200" required></label>
 <label>City<input name="city" autocomplete="address-level2" maxlength="90" required></label>
 <label>State<input name="state" autocomplete="address-level1" maxlength="90" required></label>
 <label>PIN code<input name="pin" autocomplete="postal-code" inputmode="numeric" pattern="[0-9]{6}" required></label>
 <p class="notice">${mode==='test'?'Test mode · Use fictional delivery details. No real charge or shipment.':'Complete payment on Razorpay. Shipping is included.'}</p>
 <div role="alert"></div><button class="primary">${mode==='test'?'Test payment':'Pay'} with Razorpay</button></form>`
}
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const form=e.target,button=form.querySelector('button')
 if(button.disabled)return
 button.disabled=true
 try{
  const result=await request('orders',{cart,shipping:Object.fromEntries(new FormData(form))})
  if(!result)return login('/?checkout=1')
  localStorage.setItem('animx-order-'+result.id,JSON.stringify(cart))
  location.assign(result.url)
 }catch(err){
  form.querySelector('[role=alert]').textContent=err.message||'Please check your order history.'
  button.disabled=false
 }
})
async function verify(id){
 show('Checking payment','<p>Contacting the store…</p>')
 try{
  const result=await request('check',{id})
  if(!result)return login('/?order='+encodeURIComponent(id))
  if(result.state==='paid'){
   const key='animx-order-'+id
   if(localStorage.getItem(key)===JSON.stringify(cart)){cart=[];render()}
   localStorage.removeItem(key)
  }
  show('Payment '+result.state,(result.url?'<p>Payment has not been confirmed. If you already paid, check again in a moment.</p><a class="primary" id="resume">Resume payment</a>':'')+action('account','My orders'))
  if(result.url)$('#resume').href=result.url
 }catch{issue()}
}
const params=new URLSearchParams(location.search)
if(params.has('order'))verify(params.get('order'))
else if(params.has('account')||params.has('checkout'))portal(params.has('checkout'))
if(location.search)history.replaceState({},'','/')
