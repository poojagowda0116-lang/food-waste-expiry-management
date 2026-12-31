const $=id=>document.getElementById(id);
const iso=(n=0)=>{const d=new Date();d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const left=e=>Math.round((Date.parse(e)-Date.parse(iso()))/864e5);
const st=i=>left(i.exp)<0?'Expired':left(i.exp)<=3?'Soon':'Fresh';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const num=n=>Math.round(n*100)/100;
let data={items:[],logs:[]},db,editing=null,target=null;

/* Database: IndexedDB */
function openDB(){return new Promise((ok,no)=>{const r=indexedDB.open('foodsaver',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=no})}
async function load(){try{db=await openDB();const v=await new Promise((ok,no)=>{const r=db.transaction('s').objectStore('s').get('data');r.onsuccess=()=>ok(r.result);r.onerror=no});if(v)data=v}catch(e){db=null;toast('Storage unavailable: records will not be saved.')}}
function save(){try{db&&db.transaction('s','readwrite').objectStore('s').put(data,'data')}catch(e){toast('Could not save.')}render()}

function toast(m){$('toast').textContent=m;$('toast').style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').style.display='none',3000)}
const table=(head,rows)=>rows.length?`<table><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table>`:'<p>No records yet.</p>';
const badge=i=>`<span class="${st(i)}">${st(i)==='Soon'?'Expiring Soon':st(i)}</span>`;
const days=i=>{const n=left(i.exp);return n<0?-n+' days ago':n?n+' days left':'Expires today'};
const btn=(a,i,t)=>`<button data-a="${a}" data-id="${i.id}">${t}</button>`;
const items=(list,full,label='Record')=>table(['Food','Category','Quantity',...(full?['Purchased']:[]),'Expiry','Remaining','Status','Actions'],[...list].sort((a,b)=>a.exp.localeCompare(b.exp)).map(i=>[esc(i.name),i.cat,num(i.qty)+' '+i.unit,...(full?[i.buy]:[]),i.exp,days(i),badge(i),btn('record',i,label)+(full?' '+btn('edit',i,'Edit')+' '+btn('del',i,'Delete'):'')]));
const totals=list=>{const t={};list.forEach(x=>t[x.unit]=(t[x.unit]||0)+x.qty);return Object.entries(t).map(([u,q])=>num(q)+' '+u).join(', ')||'0'};
const logs=list=>table(['Date','Food','Quantity','Action','Recipient','Contact'],[...list].reverse().map(l=>[l.date,esc(l.name),num(l.qty)+' '+l.unit,l.action,esc(l.org||'-'),esc(l.contact||'-')]));
const bars=list=>['Used','Sold','Donated','Wasted'].map(a=>{const n=list.filter(l=>l.action===a).length;return `<div class="bar ${a==='Wasted'?'w':''}"><span>${a}</span><span><i style="width:${list.length?n/list.length*100:0}%"></i></span><b>${n}</b></div>`}).join('');
const rate=list=>list.length?Math.round(list.filter(l=>l.action!=='Wasted').length/list.length*100)+'%':'No data';

function render(){
 const all=data.items,ok=all.filter(i=>st(i)!=='Expired'),soon=all.filter(i=>st(i)==='Soon'),bad=all.filter(i=>st(i)==='Expired'),don=data.logs.filter(l=>l.action==='Donated'),waste=data.logs.filter(l=>l.action==='Wasted');
 $('cards').innerHTML=[['Total food items',all.length],['Available stock',totals(ok)],['Expiring soon',soon.length],['Expired items',bad.length],['Donations made',don.length],['Wastage records',waste.length],['Saved from waste',rate(data.logs)]].map(c=>`<div class="box">${c[0]}<b>${c[1]}</b></div>`).join('');
 $('note').textContent=soon.length+bad.length?`Alert: ${soon.length} item(s) expiring soon and ${bad.length} expired.`:'';
 const col={Fresh:'var(--green)',Soon:'var(--soon)',Expired:'var(--bad)'},cnt=k=>all.filter(i=>st(i)===k).length;
 $('dist').innerHTML=Object.keys(col).map(k=>`<span style="background:${col[k]};width:${all.length?cnt(k)/all.length*100:0}%"></span>`).join('');
 $('legend').innerHTML=Object.keys(col).map(k=>`<span class="${k}">${k==='Soon'?'Expiring Soon':k}: ${cnt(k)}</span>`).join(' &nbsp; ');
 $('cats').innerHTML=[...$('cat').options].map(o=>{const n=all.filter(i=>i.cat===o.value).length;return `<div class="bar"><span>${o.value}</span><span><i style="width:${all.length?n/all.length*100:0}%"></i></span><b>${n}</b></div>`}).join('');
 $('chart').innerHTML=bars(data.logs);
 const q=$('q').value.toLowerCase(),c=$('fc').value,s=$('fs').value;
 $('inv').innerHTML=items(all.filter(i=>i.name.toLowerCase().includes(q)&&(!c||i.cat===c)&&(!s||st(i)===s)),true);
 const tip={Dairy:'Make curd, paneer or a milkshake.',Fruits:'Make a fruit salad or juice.',Vegetables:'Cook in sambar, soup or a stir-fry.',Grains:'Cook a larger batch and share extra.',Bakery:'Make toast or bread upma.','Cooked food':'Reheat well and eat today, or share.',Packaged:'Finish opened packs first.'};
 $('tips').innerHTML=soon.map(i=>`<p><b>${esc(i.name)}:</b> ${tip[i.cat]}</p>`).join('')||'<p>Nothing is expiring soon.</p>';
 $('avail').innerHTML=items(ok,false,'Donate');
 $('history').innerHTML=`<p>Total donated: ${totals(don)}</p>`+logs(don);
 const from=iso(-$('period').value),t=$('type').value,per=data.logs.filter(l=>l.date>=from);
 $('report').innerHTML=t==='inv'?`<p>Stock in hand: ${totals(ok)}</p>`+items(all,true):t==='ex'?items([...soon,...bad]):t==='don'?logs(per.filter(l=>l.action==='Donated')):`<p>Saved from waste: <b>${rate(per)}</b>. Wasted quantity: ${totals(per.filter(l=>l.action==='Wasted'))}</p>`+bars(per)+logs(per);
 if(t==='inv'||t==='ex')$('report').querySelectorAll('tr>:last-child').forEach(x=>x.remove());
}
function route(){const h=location.hash.slice(1),v=['items','donations','reports'].includes(h)?h:'items';document.querySelectorAll('section').forEach(s=>s.classList.toggle('on',s.id===v));document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+v))}
function reset(){editing=null;$('form').reset();$('buy').value=iso();$('saveBtn').textContent='Add item';$('addTitle').textContent='Add food item';$('ferr').textContent=''}

$('form').onsubmit=e=>{e.preventDefault();
 const i={name:$('name').value.trim(),cat:$('cat').value,qty:+$('qty').value,unit:$('unit').value,buy:$('buy').value,exp:$('exp').value};
 if(!i.name)return $('ferr').textContent=('Enter a food name.');
 if(!(i.qty>0))return $('ferr').textContent=('Quantity must be more than 0.');
 if(i.buy>iso())return $('ferr').textContent=('Purchase date cannot be in the future.');
 if(i.exp<i.buy)return $('ferr').textContent=('Expiry date cannot be before purchase date.');
 const old=data.items.find(x=>x.id===editing);
 old?Object.assign(old,i):data.items.push({id:Date.now(),...i});
 toast(old?'Item updated.':'Item added.');reset();$('addDlg').close();save()};
$('cancel').onclick=()=>{reset();$('addDlg').close()};
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{reset();$('addDlg').showModal()});
$('pills').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('fs').value=b.dataset.s;[...$('pills').children].forEach(x=>x.classList.toggle('on',x===b));render()};

document.querySelector('main').addEventListener('click',e=>{
 const b=e.target.closest('button[data-a]');if(!b)return;
 const i=data.items.find(x=>x.id==b.dataset.id),a=b.dataset.a;if(!i)return;
 if(a==='del'){if(b.textContent!=='Confirm?'){b.textContent='Confirm?';return}data.items=data.items.filter(x=>x!==i);if(editing===i.id)reset();toast('Item deleted.');return save()}
 if(a==='edit'){editing=i.id;['name','cat','qty','unit','buy','exp'].forEach(k=>$(k).value=i[k]);$('saveBtn').textContent='Save changes';$('addTitle').textContent='Edit food item';$('ferr').textContent='';$('addDlg').showModal();return}
 target=i;$('act').reset();$('err').textContent='';$('actTitle').textContent=i.name+' ('+num(i.qty)+' '+i.unit+' available)';
 $('kind').innerHTML=(st(i)==='Expired'?['Wasted']:['Used','Sold','Donated','Wasted']).map(k=>`<option>${k}</option>`).join('');
 if(b.textContent==='Donate')$('kind').value='Donated';
 $('aq').value=i.qty;$('who').hidden=$('kind').value!=='Donated';$('dlg').showModal()});
$('kind').onchange=()=>$('who').hidden=$('kind').value!=='Donated';
$('close').onclick=()=>$('dlg').close();
$('act').onsubmit=e=>{e.preventDefault();
 const q=+$('aq').value,k=$('kind').value,org=$('org').value.trim();
 if(!(q>0&&q<=target.qty))return $('err').textContent='Enter a quantity up to '+num(target.qty)+'.';
 if(k==='Donated'&&!org)return $('err').textContent='Enter the recipient or organization.';
 data.logs.push({date:iso(),name:target.name,cat:target.cat,qty:q,unit:target.unit,action:k,org:k==='Donated'?org:'',contact:k==='Donated'?$('contact').value.trim():''});
 target.qty=num(target.qty-q);if(target.qty<=0)data.items=data.items.filter(x=>x!==target);
 $('dlg').close();toast('Recorded as '+k+'.');save()};

$('sample').onclick=()=>{if(data.items.length||data.logs.length)return toast('Sample data loads only when there are no records.');
 data.items=[['Milk','Dairy',2,'L',-1,1],['Bread','Bakery',2,'packs',-2,2],['Spinach','Vegetables',1,'kg',-5,-1],['Rice','Grains',10,'kg',-10,120],['Apples','Fruits',3,'kg',-2,6]].map((a,n)=>({id:Date.now()+n,name:a[0],cat:a[1],qty:a[2],unit:a[3],buy:iso(a[4]),exp:iso(a[5])}));
 toast('Sample items loaded.');save()};
/* Login: accounts are kept in this browser only */
const getUsers=()=>{try{return JSON.parse(localStorage.getItem('fs-users'))||{}}catch(e){return {}}};
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).join('-');
const enter=()=>{document.body.classList.remove('locked');$('login').reset();$('lerr').textContent='';try{sessionStorage.setItem('fs-in','1')}catch(e){}};
async function auth(isNew){
 const u=$('user').value.trim().toLowerCase(),p=$('pass').value,list=getUsers(),known=Object.prototype.hasOwnProperty.call(list,u);
 if(u.length<3||p.length<6)return $('lerr').textContent='Use at least 3 characters for the username and 6 for the password.';
 const h=await hash(u+':'+p);
 if(isNew){if(known)return $('lerr').textContent='That username already exists. Log in instead.';list[u]=h;try{localStorage.setItem('fs-users',JSON.stringify(list))}catch(e){return $('lerr').textContent='This browser cannot save accounts.'}}
 else if(!known||list[u]!==h)return $('lerr').textContent='Wrong username or password. New here? Create an account.';
 enter()}
$('login').onsubmit=e=>{e.preventDefault();auth(false)};
$('register').onclick=()=>auth(true);
$('logout').onclick=()=>{try{sessionStorage.removeItem('fs-in')}catch(e){}document.body.classList.add('locked')};
try{if(sessionStorage.getItem('fs-in'))enter()}catch(e){}
$('fc').innerHTML='<option value="">All categories</option>'+$('cat').innerHTML;
['q','fc','fs','type','period'].forEach(k=>$(k).oninput=render);
addEventListener('hashchange',route);
let today=iso();setInterval(()=>{if(today!==iso()){today=iso();render()}},60000);
load().then(()=>{reset();route();render()});
