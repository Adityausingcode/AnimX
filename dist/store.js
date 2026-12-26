const $=s=>document.querySelector(s)
const icons={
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
function bag(review=false){
 if(!cart.length)return show('Your bag','<p>Your bag is empty.</p>'+action('shop','Shop All'))
 let total=0
 const lines=cart.map(({i,q,size},j)=>{
 const [name,p]=products[i]
 total+=q*p
 return `<div class="line">${photo(i)}<div>${name}<small>${size?size+' · ':''}${q} × ${price(p)}</small>${review?'':`<div class="qty" data-i="${j}"><button data-action="minus" aria-label="Decrease quantity">−</button>${q}<button data-action="plus" aria-label="Increase quantity">+</button><button data-action="remove" aria-label="Remove item">${icon('close')}</button></div>`}</div></div>`
 }).join('')
 show(review?'Demo checkout':'Your bag',lines+'<p class="row">Total <b>'+price(total)+'</b></p>'+(review?'<p>This is a preview. No payment or shipment will be made.</p><button data-action="cart">Edit bag</button>'+action('finish','Place demo order'):action('checkout','Checkout')))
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
 case 'checkout':bag(true);break
 case 'finish':cart=[];render();show('Demo complete','<p>No order was submitted and no payment was taken.</p>'+action('shop','Continue shopping'));break
 }
})
render()
