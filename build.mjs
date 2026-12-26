import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync} from 'node:fs'
const files={}
for(const name of ['hero.png','products.png','index.html','store.js','style.css']){
 files['/'+name]=read('public/'+name,name.endsWith('.png')?'base64':'utf8')
}
const catalog=files['/store.js'].split('const products=')[1].split('const ids=')[0]
mkdirSync('dist/server',{recursive:true})
mkdirSync('dist/.openai',{recursive:true})
copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
write('dist/server/index.js','const files='+JSON.stringify(files)+';\nconst products='+catalog+';\n'+read('worker.mjs','utf8'))
