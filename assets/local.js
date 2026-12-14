(()=>{
 const query=new URLSearchParams(location.search).get('lang')
 const locales=Object.keys(pages)
 function match(value){
  const lang=value.toLowerCase()
  if(lang.startsWith('zh'))return /hant|tw|hk|mo/.test(lang)?'zh-Hant':'zh-Hans'
  if(/^(nb|nn|no)\b/.test(lang))return 'no'
  if(/^es-(mx|us|419|ar|cl|co|pe)/.test(lang))return 'es-MX'
  if(/^en-(gb|au|nz|ie)/.test(lang))return 'en-GB'
  return locales.find(l=>l.toLowerCase()===lang)||locales.find(l=>l.split('-')[0]===lang.split('-')[0])
 }
 const current=locales.includes(query)?query:location.pathname.endsWith('.en.html')?'en-US':(navigator.languages||[navigator.language]).map(match).find(Boolean)||'en-US'
 const [title,html]=pages[current]
 document.documentElement.lang=current
 document.title=title+' · Chao Labs'
 document.querySelector('#app').innerHTML=html
 for(const link of document.querySelectorAll('a[href$=".html"]'))link.search='?lang='+current
 const menu=document.querySelector('.locale')
 document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus()}})
 const input=document.querySelector('input')
 if(input){
  const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
  input.oninput=()=>{
   let count=0
   for(const el of document.querySelectorAll('article')){
    el.hidden=!norm(el.dataset.tags+' '+el.textContent).includes(norm(input.value))
    if(!el.hidden)count++
   }
   document.querySelector('.row span').textContent=count
   document.querySelector('#empty').hidden=!!count
  }
  input.oninput()
 }
})()
