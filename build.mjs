import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync} from 'node:fs'
const files={}
for(const name of ['hero.png','products.png','index.html','store.js','style.css']){
 files['/'+name]=read('public/'+name,name.endsWith('.png')?'base64':'utf8')
}
const catalog=files['/store.js'].split('const products=')[1].split('const ids=')[0]
const base='https://animx-merch-shop.awakepelican512.chatgpt.site/'
const {default:items}=await import('data:text/javascript,'+encodeURIComponent('export default '+catalog))
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function grid(list){
 return '<div id="grid">'+list.map(([name,price,,description],i)=>
  `<article><span class="photo" style="background-position:${i%3*49.5+.5}% ${Math.floor(i/3)*49.5+.5}%"></span><strong>${escape(name)}</strong>₹${price.toLocaleString('en-IN')}<p>${escape(description)}</p></article>`
 ).join('')+'</div>'
}
const template=files['/index.html']
files['/index.html']=template.replace('<div id="grid"></div>',grid(items.slice(0,4)))
files['/shop.html']=template
 .replace(/<title>.*?<\/title>/,'<title>Shop Anime T-Shirts, Hoodies, Figures &amp; Decor | AnimX</title>')
 .replace(/name="description" content="[^"]*"/,'name="description" content="Browse the full AnimX collection of anime apparel, collectible figures, framed art and accessories. Compare prices and choose your size."')
 .replace('rel="canonical" href="'+base+'"','rel="canonical" href="'+base+'shop"')
 .replace('property="og:url" content="'+base+'"','property="og:url" content="'+base+'shop"')
 .replace(/<section class="hero">[\s\S]*?<\/section>/,'')
 .replace('<h2 id="title"><i></i>Trending Now</h2><a id="all"', '<h1 id="title" style="font-size:2rem"><i></i>Shop All</h1><a hidden id="all"')
 .replace('<div id="grid"></div>',grid(items))
files['/robots.txt']='User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: '+base+'sitemap.xml\n'
files['/sitemap.xml']='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['','shop'].map(path=>'<url><loc>'+base+path+'</loc></url>').join('')+'</urlset>'
mkdirSync('dist/server',{recursive:true})
mkdirSync('dist/.openai',{recursive:true})
copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
write('dist/server/index.js','const files='+JSON.stringify(files)+';\nconst products='+catalog+';\n'+read('worker.mjs','utf8'))
