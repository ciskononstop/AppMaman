'use strict';
const KEY='maison-douce.v1',PREV='maison-douce.previous.v1';
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localDate=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>localDate();
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00'))&&localDate(new Date(d+'T12:00'))===d;
const addDays=(d,n)=>{let x=new Date(d+'T12:00');x.setDate(x.getDate()+n);return localDate(x)};
const fmtDate=d=>validDate(d)?new Date(d+'T12:00').toLocaleDateString('fr-BE',{weekday:'long',day:'numeric',month:'long'}):'Sans date';
const euro=n=>Number(n).toLocaleString('fr-BE',{style:'currency',currency:'EUR'});
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const norm=x=>String(x||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const PAGES=[['home','⌂','Accueil'],['shop','🧺','Mes courses'],['stock','▤','Mes réserves'],['house','🏡','Ma maison'],['meals','🍲','Mes repas'],['appointments','▦','Mes rendez-vous'],['notes','✎','Mon carnet'],['settings','⚙','Réglages']];
const TILES=[['shop','🧺','Mes courses','Liste et magasins','cream'],['stock','▤','Mon frigo','Frigo, congélateur, placards','sage'],['house','🏡','Ma maison','Ménage et tâches','rose'],['meals','🍲','Mes repas','Menus et recettes','sand'],['appointments','▦','Mes rendez-vous','Ce qui est prévu','blue'],['notes','✎','Mon carnet','Notes et idées','lilac']];
const CATEGORIES=['Fruits et légumes','Pain et céréales','Viande et poisson','Produits laitiers et œufs','Épicerie','Surgelés','Boissons','Hygiène et entretien','Animaux','Autre'];
const LOCATIONS=['Frigo','Congélateur','Placards','Autre'];
const ROOMS=['Cuisine','Salle de bain','Salon','Chambre','Linge','Animaux','Jardin','Administratif','Autre'];
const REPEATS=['Aucune','Tous les jours','Toutes les semaines','Tous les mois'];
const INGREDIENTS=[{cat:CATEGORIES[0],re:/pomme(?! de terre)|poire|banane|citron|avocat|tomate|carotte|courgette|salade|chou|pomme de terre|oignon|fruit|legume|poivron|orange|fraise|ail|persil|champignon|concombre/},{cat:CATEGORIES[1],re:/pain|baguette|croissant|cereale|biscotte/},{cat:CATEGORIES[2],re:/poulet|dinde|boeuf|porc|saumon|thon|poisson|jambon|lardon|steak|viande/},{cat:CATEGORIES[3],re:/lait|oeuf|œuf|beurre|fromage|yaourt|creme|skyr/},{cat:CATEGORIES[4],re:/riz|pate|farine|sucre|huile|lentille|sel|poivre|cafe|chocolat|conserve|noisette|miel|sauce/},{cat:CATEGORIES[5],re:/surgele|glace/},{cat:CATEGORIES[6],re:/eau|jus|soda|the|limonade/},{cat:CATEGORIES[7],re:/lessive|savon|papier|shampoing|dentifrice|eponge|nettoyant/},{cat:CATEGORIES[8],re:/croquette|litiere|patee/}];
const category=name=>INGREDIENTS.find(x=>x.re.test(norm(name)))?.cat||'Autre';
const emptyState=()=>({version:1,profile:{name:'',large:false},shop:[],stock:[],tasks:[],appointments:[],recipes:[],notes:[],favorites:[],purchases:[],plan:[]});
function validate(o){
 if(!o||o.version!==1||!o.profile||typeof o.profile.name!=='string'||o.profile.name.length>60||typeof o.profile.large!=='boolean')throw Error('Ce fichier ne correspond pas à Maison Douce.');
 const out=emptyState();out.profile={name:o.profile.name,large:o.profile.large};
 const schema={shop:['name','qty','cat','store','checked'],stock:['name','qty','loc','expiry','low'],tasks:['title','room','due','repeat','done'],appointments:['title','date','time','place','note','done'],recipes:['title','ingredients','steps','minutes'],notes:['title','date','text'],favorites:['name','qty','cat','store'],purchases:['name','qty','store','date','price'],plan:['date','meal','recipe']};
 const booleans=['checked','low','done'],numbers=['price','minutes'],max={name:180,title:180,qty:80,cat:60,store:100,loc:60,room:60,repeat:60,expiry:10,due:10,date:10,time:5,place:300,note:4000,ingredients:8000,steps:8000,text:20000,meal:30,recipe:160};
 for(const [k,keys] of Object.entries(schema)){if(!Array.isArray(o[k])||o[k].length>10000)throw Error('Rubrique invalide : '+k);const seen=new Set();out[k]=o[k].map(a=>{if(!a||typeof a.id!=='string'||!a.id||a.id.length>120||seen.has(a.id))throw Error('Identifiant invalide.');seen.add(a.id);const r={id:a.id};for(const f of keys){const v=a[f];if(booleans.includes(f)){if(typeof v!=='boolean')throw Error('Valeur invalide : '+f)}else if(numbers.includes(f)){if(v!==null&&(!Number.isFinite(v)||v<0||v>10000000))throw Error('Nombre invalide : '+f)}else if(typeof v!=='string'||v.length>(max[f]||200)||(f==='date'&&!validDate(v))||(['due','expiry'].includes(f)&&v&&!validDate(v))||(f==='time'&&v&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)))throw Error('Champ invalide : '+f);r[f]=v}return r})}
 return out;
}
let S=emptyState(),storageProblem='',canWrite=true;
function bootState(){try{const raw=localStorage.getItem(KEY);if(raw){try{return validate(JSON.parse(raw))}catch(_){const old=localStorage.getItem(PREV);storageProblem='La dernière copie est illisible. La copie de secours a été chargée si elle existe. Exporte-la avant de continuer.';if(old){try{const v=validate(JSON.parse(old));canWrite=false;return v}catch(_){}}canWrite=false;return emptyState()}}return emptyState()}catch(_){storageProblem='Le stockage local est inaccessible. Tes changements ne seront pas enregistrés.';canWrite=false;return emptyState()}}
S=bootState();
let page='home',shopStore='all',shopView='all',stockLoc='all',stockQuery='',taskView='today',mealView='recipes',apptView='next',toastTimer,restoreCandidate=null;
function warn(msg){storageProblem=msg;const e=$('storage-warning');if(e){e.hidden=!msg;e.textContent=msg}}
function save(next=S){if(!canWrite){warn('Enregistrement bloqué. Exporte une sauvegarde ou restaure une copie valide depuis Réglages.');return false}try{const data=JSON.stringify(next),old=localStorage.getItem(KEY);if(old&&old!==data){try{validate(JSON.parse(old));localStorage.setItem(PREV,old)}catch(_){}}localStorage.setItem(KEY,data);if(localStorage.getItem(KEY)!==data)throw Error('Échec de vérification');warn('');return true}catch(_){warn('Enregistrement impossible. Exporte tes données avant de quitter. Vérifie l’espace libre.');return false}}
function commit(fn,msg){const previous=S;const draft=JSON.parse(JSON.stringify(S));fn(draft);if(!save(draft)){S=previous;return false}S=draft;render();if(msg)toast(msg);return true}
function toast(msg){const x=$('toast');x.textContent=msg;x.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>x.classList.remove('show'),3000)}
const btn=(a,t,k='',cls='secondary')=>'<button type="button" class="'+cls+'" data-action="'+esc(a)+'" data-id="'+esc(k)+'">'+esc(t)+'</button>';
const go=(p,t,cls='secondary')=>btn('go',t,p,cls);
const heading=(title,desc,action='')=>'<div class="heading"><div><h1>'+esc(title)+'</h1><p class="muted">'+esc(desc)+'</p></div>'+action+'</div>';
const card=(title,html,cl='')=>'<section class="card '+cl+'">'+(title?'<h2>'+esc(title)+'</h2>':'')+html+'</section>';
const empty=msg=>'<p class="empty">'+esc(msg)+'</p>';
const pill=(msg,cls='')=>'<span class="pill '+cls+'">'+esc(msg)+'</span>';
const check=(action,id,done,label)=>'<button class="check '+(done?'checked':'')+'" type="button" data-action="'+action+'" data-id="'+esc(id)+'" aria-label="'+esc(label)+'" role="checkbox" aria-checked="'+done+'">'+(done?'✓':'')+'</button>';
const edit=(type,id)=>btn('edit-'+type,'Modifier',id,'quiet no-print');
const remove=(type,id)=>'<button class="iconbtn no-print" type="button" data-action="remove-'+type+'" data-id="'+esc(id)+'" aria-label="Supprimer">×</button>';
const option=(v,label,selected)=>'<option value="'+esc(v)+'" '+(v===selected?'selected':'')+'>'+esc(label)+'</option>';
const select=(name,values,selected)=>'<select name="'+name+'">'+values.map(v=>Array.isArray(v)?option(v[0],v[1],selected):option(v,v,selected)).join('')+'</select>';
const field=(name,label,value='',type='text',attrs='')=>'<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+attrs+'></label>';
const area=(name,label,value='',max=4000)=>'<label>'+esc(label)+'<textarea name="'+name+'" maxlength="'+max+'">'+esc(value)+'</textarea></label>';
const section=(label,content)=>'<div class="section-label"><h2>'+esc(label)+'</h2></div>'+content;
const item=(main,sub,actions='',left='',done=false)=>'<div class="item">'+left+'<div class="item-main '+(done?'done':'')+'"><b>'+esc(main)+'</b>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</div>'+actions+'</div>';
const group=(arr,key,draw)=>{const m=new Map();for(const x of arr){const k=x[key]||'Sans magasin';if(!m.has(k))m.set(k,[]);m.get(k).push(x)}return [...m].map(([k,a])=>'<h3 class="group-title">'+esc(k)+'</h3>'+a.map(draw).join('')).join('')};
const get=(key,id)=>S[key].find(x=>x.id===id);
const dueTasks=()=>S.tasks.filter(t=>!t.done&&(!t.due||t.due<=today())).sort((a,b)=>a.due.localeCompare(b.due));
const nextAppts=()=>S.appointments.filter(a=>!a.done&&a.date>=today()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
const stockAlert=x=>x.expiry&&x.expiry<=addDays(today(),3);
const alertText=x=>x.expiry<today()?'Date dépassée':x.expiry===today()?'Date aujourd’hui':'Date proche';
const navHTML=(p,icon,label,cls='navlink')=>'<button class="'+cls+(page===p?' on':'')+'" data-action="go" data-id="'+p+'" '+(page===p?'aria-current="page"':'')+'><span class="symbol" aria-hidden="true">'+icon+'</span>'+esc(label)+'</button>';
function renderNav(){
 $('sidebar').innerHTML='<button class="brand" data-action="go" data-id="home"><img src="icon-192.png" alt=""><span><strong>Maison Douce</strong><small>Mon quotidien</small></span></button>'+PAGES.map(p=>navHTML(...p)).join('')+'<div class="aside-foot">Tes données restent sur ton appareil.</div>';
 $('top').innerHTML='<span class="toplabel">Maison Douce</span><button class="headerbtn" data-action="go" data-id="settings"><img src="icon-192.png" alt=""> Réglages</button>';
 $('mobile').innerHTML=[['home','⌂','Accueil'],['shop','🧺','Courses'],['stock','▤','Frigo'],['house','🏡','Maison'],['appointments','▦','RDV']].map(p=>navHTML(...p,'')).join('');
}
function home(){
 const t=today(),tasks=dueTasks(),aps=nextAppts(),td=S.appointments.filter(x=>!x.done&&x.date===t),shop=S.shop.filter(x=>!x.checked).length,alerts=S.stock.filter(stockAlert),name=S.profile.name.trim();
 const tiles=TILES.map(([p,i,n,d,c])=>'<button class="tile '+c+'" data-action="go" data-id="'+p+'"><span class="symbol" aria-hidden="true">'+i+'</span><span class="arrow" aria-hidden="true">↗</span><span><b>'+n+'</b><small>'+d+'</small></span></button>').join('');
 const taskList=tasks.slice(0,4).map(x=>item(x.title,x.room,'',check('task-done',x.id,false,'Terminer '+x.title))).join('')||empty('Rien d’urgent prévu.');
 const appts=(td.length?td:aps.slice(0,2)).map(x=>item(x.title,(td.length?'Aujourd’hui':fmtDate(x.date))+(x.time?' · '+x.time:'')+(x.place?' · '+x.place:''))).join('')||empty('Aucun rendez-vous à venir.');
 return '<section class="hero"><div class="hero-text"><div class="date">'+esc(fmtDate(t))+'</div><h1>Bonjour'+(name?' '+esc(name):'')+'</h1><p>Un petit pas à la fois, à ton rythme.</p><div class="actions"><button class="primary" data-action="quick">+ Ajouter quelque chose</button></div></div><div class="hero-image" role="img" aria-label="Cuisine chaleureuse éclairée par la lumière du matin"></div></section>'+
 section('Ma journée',card('', '<div class="daycard"><div class="summary-block"><span class="summary-icon">✓</span><div class="row"><h3>Mes petites choses à faire</h3>'+pill(tasks.length+' à faire')+'</div>'+taskList+go('house','Toutes mes tâches')+'</div><div class="summary-block"><span class="summary-icon">▦</span><h3>'+ (td.length?'Aujourd’hui':'Prochain rendez-vous')+'</h3>'+appts+go('appointments','Mes rendez-vous')+'</div></div>'))+
 '<div class="section-label"><h2>Mes espaces</h2></div><div class="home-grid">'+tiles+'</div>'+
 (alerts.length?card('Dans mes réserves','<p>'+alerts.length+' date(s) à vérifier.</p>'+go('stock','Voir mes réserves')):'')+
 (shop?card('Pour les prochaines courses','<p>'+shop+' article(s) à acheter.</p>'+go('shop','Ouvrir la liste')):'');
}
function shopPage(){
 const stores=[...new Set(S.shop.map(x=>x.store).filter(Boolean))].sort(),filtered=S.shop.filter(x=>(shopStore==='all'||x.store===shopStore)&&(shopView==='all'||(shopView==='done')===x.checked));
 const cnt=S.shop.length,done=S.shop.filter(x=>x.checked).length;
 const draw=x=>item(x.name,[x.qty,x.store].filter(Boolean).join(' · '),'<div class="actions">'+edit('shop',x.id)+remove('shop',x.id)+'</div>',check('shop-check',x.id,x.checked,(x.checked?'Décocher ':'Cocher ')+x.name),x.checked);
 return heading('Mes courses','Des listes simples, sans rien oublier.',btn('edit-shop','+ Ajouter un article','','primary'))+
 card('', '<p class="muted no-print">Tu peux aussi utiliser le micro du clavier pour dicter un produit.</p><form id="quick-shop" class="quickform no-print"><input name="name" aria-label="Article à ajouter" placeholder="Ex. lait, pommes, savon…" maxlength="180" required><button class="primary" type="submit">Ajouter</button></form><div class="row"><strong>'+done+' / '+cnt+' coché(s)</strong>'+pill(cnt-done+' à acheter')+'</div><div class="progress"><i data-progress="'+(cnt?100*done/cnt:0)+'"></i></div><div class="chips no-print">'+[['all','Tout'],['todo','À acheter'],['done','Achetés']].map(([k,n])=>btn('shop-view',n,k,'chip '+(shopView===k?'on':''))).join('')+'</div><label class="no-print">Magasin'+ '<select id="shop-store">'+option('all','Tous les magasins',shopStore)+stores.map(x=>option(x,x,shopStore)).join('')+'</select></label>'+
 (filtered.length?group(filtered.slice().sort((a,b)=>Number(a.checked)-Number(b.checked)||CATEGORIES.indexOf(a.cat)-CATEGORIES.indexOf(b.cat)),'cat',draw):empty('Ta liste est vide ici. Ajoute ce dont tu as besoin.'))+
 '<div class="actions no-print">'+btn('finish','Terminer les courses','','primary')+btn('share-shop','Partager la liste')+btn('print','Imprimer')+'</div>')+
 '<div class="grid no-print">'+card('Mes produits habituels',(S.favorites.length?S.favorites.map(x=>item(x.name,x.qty+(x.store?' · '+x.store:''),'<div class="actions">'+btn('favorite-add','Ajouter',x.id)+edit('favorites',x.id)+remove('favorites',x.id)+'</div>')).join(''):empty('Enregistre tes produits habituels ici pour les ajouter en un geste.'))+btn('edit-favorites','+ Produit habituel'))+
 card('Historique des prix',S.purchases.length?S.purchases.slice().reverse().slice(0,25).map(x=>{const prior=S.purchases.filter(y=>y.id!==x.id&&norm(y.name)===norm(x.name)&&norm(y.qty)===norm(x.qty)&&y.date<=x.date&&y.price!==null).slice().reverse()[0];return item(x.name,[x.qty,x.store,fmtDate(x.date),x.price===null?'Prix non renseigné':euro(x.price),prior&&x.price!==null?'Autre achat '+euro(prior.price):''].filter(Boolean).join(' · '),'<div class="actions">'+btn('purchase-stock','Ranger',x.id)+edit('purchases',x.id)+'</div>')}).join('')+btn('edit-purchases','+ Noter un prix'):empty('Note le prix payé et la quantité pour comparer tes achats.')+btn('edit-purchases','+ Noter un prix'))+'</div>';
}
function stockPage(){
 const list=S.stock.filter(x=>(stockLoc==='all'||x.loc===stockLoc)&&(!stockQuery||norm(x.name).includes(norm(stockQuery)))).sort((a,b)=>(a.expiry||'9999').localeCompare(b.expiry||'9999'));
 const draw=x=>'<div class="item"><div class="item-main"><b>'+esc(x.name)+'</b><small>'+esc(x.qty||'Quantité non précisée')+(x.expiry?' · '+esc(fmtDate(x.expiry)):'')+'</small><div class="actions">'+(stockAlert(x)?pill(alertText(x),x.expiry<today()?'expired':'warn'):'')+(x.low?pill('À racheter','warn'):'')+'</div></div><div class="actions">'+btn('stock-shop','Courses',x.id)+edit('stock',x.id)+remove('stock',x.id)+'</div></div>';
 return heading('Mes réserves','Ce que j’ai déjà à la maison.',btn('edit-stock','+ Ajouter un aliment','','primary'))+
 card('', '<div class="chips">'+[['all','Tout'],...LOCATIONS.map(x=>[x,x])].map(([k,l])=>btn('stock-loc',l,k,'chip '+(stockLoc===k?'on':''))).join('')+'</div><input id="stock-q" class="search" aria-label="Rechercher un aliment" placeholder="Rechercher…" value="'+esc(stockQuery)+'"><div id="stock-list">'+(list.length?group(list,'loc',draw):empty('Aucun aliment dans cette sélection.'))+'</div><p class="notice">Les dates sont celles que tu as saisies. Elles ne constituent pas une garantie de sécurité alimentaire.</p>')+
 card('Mes idées de repas','<p class="muted">Voir les recettes qui correspondent aux ingrédients enregistrés.</p>'+go('meals','Mes repas'));
}
function taskPage(){
 const filter=S.tasks.filter(t=>taskView==='done'?t.done:!t.done&&(taskView==='all'||!t.due||t.due<=today())).sort((a,b)=>a.due.localeCompare(b.due));
 const draw=x=>item(x.title,[x.room,x.due?fmtDate(x.due):'Sans date',x.repeat!=='Aucune'?x.repeat:''].filter(Boolean).join(' · '),'<div class="actions">'+(!x.done?btn('postpone','Demain',x.id):'')+edit('tasks',x.id)+remove('tasks',x.id)+'</div>',check(x.done?'task-undo':'task-done',x.id,x.done,(x.done?'Rouvrir ':'Terminer ')+x.title),x.done);
 return heading('Ma maison','À ton rythme, sans obligation.',btn('edit-tasks','+ Ajouter une tâche','','primary'))+
 card('Mes petites choses à faire','<div class="chips">'+[['today','Aujourd’hui'],['all','À venir / toutes'],['done','Terminées']].map(([k,l])=>btn('task-view',l,k,'chip '+(taskView===k?'on':''))).join('')+'</div>'+(filter.length?group(filter,'room',draw):empty('Aucune tâche ici.')))+
 card('Mes rituels','<p class="muted">Choisis des petits gestes récurrents. Rien n’est ajouté sans ton accord.</p><div class="chips">'+[['Évier propre','Cuisine'],['Ranger la cuisine','Cuisine'],['Lancer une lessive','Linge'],['Soigner les animaux','Animaux'],['Arroser les plantes','Jardin']].map(([n,r])=>btn('routine',n,n+'|'+r,'chip')).join('')+'</div>');
}
function apptPage(){
 const list=S.appointments.filter(x=>apptView==='done'?x.done:apptView==='past'?!x.done&&x.date<today():!x.done&&x.date>=today()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 const dateBox=d=>'<div class="datebox"><small>'+esc(new Date(d+'T12:00').toLocaleDateString('fr-BE',{month:'short'}))+'</small><b>'+Number(d.slice(8))+'</b></div>';
 return heading('Mes rendez-vous','Ce qui est prévu, simplement.',btn('edit-appointments','+ Nouveau rendez-vous','','primary'))+card('Mes prochains rendez-vous','<div class="chips">'+[['next','À venir'],['past','Dates passées'],['done','Terminés']].map(([k,l])=>btn('appt-view',l,k,'chip '+(apptView===k?'on':''))).join('')+'</div>'+
 (list.length?list.map(x=>'<div class="item">'+dateBox(x.date)+'<div class="item-main"><b>'+esc(x.title)+'</b><small>'+esc(fmtDate(x.date)+(x.time?' · '+x.time:'')+(x.place?' · '+x.place:''))+'</small>'+(x.note?'<p class="note-text muted">'+esc(x.note)+'</p>':'')+'</div><div class="actions">'+btn('appt-done',x.done?'Rouvrir':'Terminé',x.id)+edit('appointments',x.id)+remove('appointments',x.id)+'</div></div>').join(''):empty('Aucun rendez-vous dans cette liste.'))+'<p class="muted">Les rendez-vous apparaissent également sur l’accueil. Pas d’alerte automatique quand l’application est fermée.</p>');
}
const recipeIngredients=r=>r.ingredients.split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(x=>{const [n,...rest]=x.split('|');return {name:n.trim(),qty:rest.join('|').trim()}});
function recipeMatch(r){const ing=recipeIngredients(r),missing=ing.filter(x=>!S.stock.some(s=>norm(s.name)===norm(x.name)&&!s.low&&(!s.expiry||s.expiry>=today())));return {total:ing.length,missing}}
const STARTERS=[{title:'Omelette aux champignons',ingredients:'Œufs | 2\nChampignons | 150 g\nBeurre | 1 noix\nPersil',steps:'Nettoyer et couper les champignons. Les faire revenir. Battre les œufs, ajouter les champignons et cuire à feu doux. Assaisonner selon les goûts.',minutes:15},{title:'Soupe de carottes',ingredients:'Carottes | 500 g\nOignon | 1\nBouillon | 750 ml',steps:'Éplucher et couper les légumes. Faire mijoter avec le bouillon jusqu’à ce qu’ils soient tendres. Mixer.',minutes:35},{title:'Poulet et pommes de terre au four',ingredients:'Poulet\nPommes de terre\nHuile d’olive\nHerbes',steps:'Déposer les ingrédients dans un plat, assaisonner et cuire au four jusqu’à cuisson complète du poulet et des pommes de terre.',minutes:50}];
function mealsPage(){
 const r=S.recipes.slice().sort((a,b)=>mealView==='ideas'?recipeMatch(a).missing.length-recipeMatch(b).missing.length:a.title.localeCompare(b.title));
 const recipes=r.map(x=>{const m=recipeMatch(x);return '<article class="recipe"><div class="row"><h3>'+esc(x.title)+'</h3>'+pill(m.total-m.missing.length+' / '+m.total+' ingrédients notés')+'</div><small>'+ (x.minutes!==null?x.minutes+' min · ':'')+(m.missing.length===0?'Tout est noté dans les réserves':m.missing.length+' ingrédient(s) non trouvé(s)')+'</small><details><summary>Voir la recette</summary><p>'+esc(x.ingredients.replaceAll('|',' — '))+'</p><p>'+esc(x.steps)+'</p></details><div class="actions">'+btn('recipe-shop','Ingrédients manquants',x.id)+btn('plan-add','Prévoir ce repas',x.id)+edit('recipes',x.id)+remove('recipes',x.id)+'</div></article>'}).join('');
 return heading('Mes repas','Des idées simples et tes recettes préférées.',btn('edit-recipes','+ Nouvelle recette','','primary'))+
 card('', '<div class="chips">'+[['recipes','Mes recettes'],['ideas','Avec mes réserves'],['plan','Mes repas prévus']].map(([k,l])=>btn('meal-view',l,k,'chip '+(mealView===k?'on':''))).join('')+
 (mealView==='plan'?(S.plan.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(x=>item(get('recipes',x.recipe)?.title||'Recette supprimée',fmtDate(x.date)+' · '+x.meal,remove('plan',x.id))).join('')||empty('Aucun repas prévu. Choisis une recette puis « Prévoir ce repas ».')):recipes||empty('Ajoute tes propres recettes ou essaie l’une des idées ci-dessous.'))+
 (mealView==='ideas'?'<p class="notice">Correspondances basées sur le nom exact des aliments enregistrés ; les quantités disponibles ne sont pas vérifiées.</p>':'') )+
 card('Quelques idées à enregistrer',STARTERS.map((x,i)=>item(x.title,x.minutes+' min',btn('starter','Enregistrer',String(i)))).join(''));
}
function notesPage(){return heading('Mon carnet','Un espace pour tes idées et tes petites victoires.',btn('edit-notes','+ Écrire une note','','primary'))+card('Mes pages',S.notes.length?S.notes.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(x=>'<article class="recipe"><div class="row"><h3>'+esc(x.title)+'</h3><span class="muted">'+esc(fmtDate(x.date))+'</span></div><p class="note-text">'+esc(x.text)+'</p><div class="actions">'+edit('notes',x.id)+remove('notes',x.id)+'</div></article>').join(''):empty('Un carnet vide, prêt à accueillir tes pensées.'))}
function settingsPage(){return heading('Réglages','Maison Douce · Version 1')+'<div class="settings">'+card('Mon prénom et confort de lecture','<form id="profile-form">'+field('name','Prénom (facultatif)',S.profile.name,'text','maxlength="60"')+'<label><input type="checkbox" name="large" '+(S.profile.large?'checked':'')+'> Agrandir les textes</label><button class="primary" type="submit">Enregistrer</button></form>')+
 card('Mes sauvegardes','<p>Les données restent dans le stockage de cet appareil, sans compte ni serveur de données. Elles ne se synchronisent pas automatiquement entre appareils.</p><p class="notice">Fais régulièrement une sauvegarde, surtout avant une mise à jour ou un changement d’appareil. Le fichier contient tes informations personnelles : ne le mets jamais sur GitHub.</p><div class="actions">'+btn('export','Exporter mes données','','primary')+btn('restore-open','Importer une sauvegarde')+btn('export-previous','Exporter la copie précédente')+'</div><p class="muted">Sauvegarde JSON non chiffrée, à garder dans un emplacement privé.</p>')+
 card('Installer sur mon écran d’accueil','<p>Sur iPhone ou iPad : ouvre le site dans Safari, touche Partager puis Sur l’écran d’accueil. Utilise ensuite cette icône pour saisir tes données.</p><p class="muted">L’application peut fonctionner hors ligne une fois les fichiers mis en cache. Safari et l’icône peuvent disposer de stockages séparés.</p><button class="secondary" data-action="update">Vérifier la mise à jour</button>')+'</div>'}
const VIEWS={home,shop:shopPage,stock:stockPage,house:taskPage,appointments:apptPage,meals:mealsPage,notes:notesPage,settings:settingsPage};
function render(animated=false){renderNav();document.body.classList.toggle('large',S.profile.large);$('main').innerHTML=VIEWS[page]();document.querySelectorAll('[data-progress]').forEach(x=>x.style.width=Math.max(0,Math.min(100,+x.dataset.progress))+'%');if(animated){$('main').classList.remove('enter');void $('main').offsetWidth;$('main').classList.add('enter')}if(storageProblem)warn(storageProblem)}
function navigate(p){if(!VIEWS[p])return;close();page=p;render(true);window.scrollTo(0,0)}
function show(title,html){const d=$('dialog');$('modal').innerHTML='<div class="modal-head"><h2 id="modal-title">'+esc(title)+'</h2>'+btn('close','×','','iconbtn')+'</div>'+html;if(!d.open)d.showModal()}
function close(){if($('dialog')?.open)$('dialog').close()}
const form=(type,id,content)=>'<form id="edit-form" data-type="'+type+'" data-id="'+esc(id||'')+'">'+content+'<div class="form-error" id="form-error" role="alert"></div><div class="actions"><button type="submit" class="primary">Enregistrer</button>'+btn('close','Annuler')+'</div></form>';
function editor(type,id='',prefill={}){
 const x=id?get(type,id):prefill;if(!x)return;
 const title=({shop:'Article de courses',stock:'Aliment en réserve',tasks:'Petite chose à faire',appointments:'Rendez-vous',recipes:'Recette',notes:'Page du carnet',favorites:'Produit habituel',purchases:'Prix d’un achat',plan:'Repas prévu'})[type];if(!title)return;
 let html='';
 if(type==='shop'||type==='favorites'){html=field('name','Produit',x.name,'text','required maxlength="180" placeholder="Ex. pommes"')+field('qty','Quantité (facultatif)',x.qty,'text','maxlength="80" placeholder="Ex. 1 kg, 2 paquets"')+'<label>Rayon'+select('cat',[['auto','Automatique'],...CATEGORIES],x.cat||'auto')+'</label>'+field('store','Magasin (facultatif)',x.store,'text','maxlength="100" placeholder="Ex. Colruyt"')}
 if(type==='stock'){html=field('name','Aliment',x.name,'text','required maxlength="180"')+field('qty','Quantité (facultatif)',x.qty,'text','maxlength="80"')+'<label>Où est-il ?'+select('loc',LOCATIONS,x.loc||(stockLoc==='all'?'Frigo':stockLoc))+'</label>'+field('expiry','Date à surveiller (facultatif)',x.expiry,'date')+'<label><input type="checkbox" name="low" '+(x.low?'checked':'')+'> À racheter bientôt</label>'}
 if(type==='tasks'){html=field('title','Que dois-tu faire ?',x.title,'text','required maxlength="180"')+'<label>Pièce ou catégorie'+select('room',ROOMS,x.room||'Autre')+'</label>'+field('due','Date (facultative)',x.due??today(),'date')+'<label>Répéter'+select('repeat',REPEATS,x.repeat||'Aucune')+'</label><p class="dialog-note">Une tâche répétée réapparaît à la prochaine échéance après avoir été cochée.</p>'}
 if(type==='appointments'){html=field('title','Rendez-vous',x.title,'text','required maxlength="180"')+'<div class="fieldgrid">'+field('date','Date',x.date||today(),'date','required')+field('time','Heure',x.time,'time')+'</div>'+field('place','Lieu (facultatif)',x.place,'text','maxlength="300"')+area('note','À ne pas oublier',x.note)}
 if(type==='recipes'){html=field('title','Nom de la recette',x.title,'text','required maxlength="180"')+field('minutes','Durée en minutes',x.minutes??'','number','min="0" max="1440" step="1"')+area('ingredients','Ingrédients (un par ligne ; quantité après |)',x.ingredients,8000)+area('steps','Préparation',x.steps,8000)}
 if(type==='notes'){html=field('title','Titre',x.title,'text','required maxlength="180"')+field('date','Date',x.date||today(),'date','required')+area('text','Ma note',x.text,20000)}
 if(type==='purchases'){html=field('name','Produit',x.name,'text','required maxlength="180"')+field('qty','Quantité identique pour comparer les prix',x.qty,'text','maxlength="80"')+field('store','Magasin',x.store,'text','maxlength="100"')+field('date','Date',x.date||today(),'date','required')+field('price','Prix payé (€)',x.price??'','number','min="0" max="1000000" step="0.01"')}
 if(type==='plan'){html=field('date','Jour',x.date||today(),'date','required')+'<label>Repas'+select('meal',['Petit-déjeuner','Déjeuner','Dîner'],x.meal||'Dîner')+'</label><label>Recette'+select('recipe',S.recipes.map(r=>[r.id,r.title]),x.recipe||'')+'</label>'}
 show((id?'Modifier : ':'')+title,form(type,id,html));
}
function error(msg){const x=$('form-error');if(x)x.textContent=msg}
function upsert(type,id,data){const i=data[type].findIndex(x=>x.id===id);return i}
function formData(type,id,f){
 const text=(k,max=180)=>String(f.get(k)||'').trim().slice(0,max),date=(k,required=false)=>{const x=text(k,10);if((required||x)&&!validDate(x))throw Error('Choisis une date valide.');return x},num=(k,max)=>{const x=text(k,50);if(!x)return null;const n=Number(x);if(!Number.isFinite(n)||n<0||n>max)throw Error('Indique un nombre valide.');return n},pick=(k,arr)=>{const x=text(k);if(!arr.includes(x))throw Error('Choix invalide.');return x};
 const old=id?get(type,id):{},r={id:id||uid()};
 if(type==='shop'||type==='favorites'){Object.assign(r,{name:text('name'),qty:text('qty',80),cat:text('cat')==='auto'?category(text('name')):pick('cat',CATEGORIES),store:text('store',100)});if(type==='shop')r.checked=!!old.checked}
 if(type==='stock')Object.assign(r,{name:text('name'),qty:text('qty',80),loc:pick('loc',LOCATIONS),expiry:date('expiry'),low:f.has('low')});
 if(type==='tasks')Object.assign(r,{title:text('title'),room:pick('room',ROOMS),due:date('due'),repeat:pick('repeat',REPEATS),done:!!old.done});
 if(type==='appointments')Object.assign(r,{title:text('title'),date:date('date',true),time:text('time',5),place:text('place',300),note:text('note',4000),done:!!old.done});
 if(type==='recipes')Object.assign(r,{title:text('title'),ingredients:text('ingredients',8000),steps:text('steps',8000),minutes:num('minutes',1440)});
 if(type==='notes')Object.assign(r,{title:text('title'),date:date('date',true),text:text('text',20000)});
 if(type==='purchases')Object.assign(r,{name:text('name'),qty:text('qty',80),store:text('store',100),date:date('date',true),price:num('price',1000000)});
 if(type==='plan'){const recipe=text('recipe');if(!get('recipes',recipe))throw Error('Choisis une recette.');Object.assign(r,{date:date('date',true),meal:pick('meal',['Petit-déjeuner','Déjeuner','Dîner']),recipe})}
 if((Object.prototype.hasOwnProperty.call(r,'name')&&!r.name)||(Object.prototype.hasOwnProperty.call(r,'title')&&!r.title))throw Error('Indique un nom ou un titre.');
 if(r.time&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time))throw Error('Heure invalide.');
 return r;
}
function addShopTo(d,x){const existing=d.shop.find(s=>!s.checked&&norm(s.name)===norm(x.name)&&norm(s.store)===norm(x.store)&&norm(s.qty)===norm(x.qty));if(existing)return false;d.shop.push({id:uid(),name:x.name,qty:x.qty||'',cat:x.cat||category(x.name),store:x.store||'',checked:false});return true}
function nextDue(d,repeat,now=today()){
 const base=validDate(d)?d:now;
 if(repeat==='Tous les jours')return addDays(base>now?base:now,1);
 if(repeat==='Toutes les semaines'){let x=addDays(base,7);while(x<=now)x=addDays(x,7);return x}
 if(repeat==='Tous les mois'){let x=new Date(base+'T12:00'),a=x.getDate(),step=0;do{step++;x=new Date(+base.slice(0,4),+base.slice(5,7)-1+step,1,12);const max=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();x.setDate(Math.min(a,max))}while(localDate(x)<=now);return localDate(x)}
 return '';
}
function taskDone(d,id){const t=d.tasks.find(x=>x.id===id);if(!t||t.done)return;t.done=true;if(t.repeat!=='Aucune'){const due=nextDue(t.due,t.repeat);d.tasks.push({...t,id:uid(),due,done:false})}}
function download(name,obj){const u=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000)}
function shareShop(){const txt='Ma liste de courses\n'+S.shop.filter(x=>!x.checked&&(shopStore==='all'||x.store===shopStore)).map(x=>'• '+x.name+(x.qty?' — '+x.qty:'')+(x.store?' ('+x.store+')':'')).join('\n');if(navigator.share){navigator.share({title:'Mes courses',text:txt}).catch(()=>{})}else if(navigator.clipboard){navigator.clipboard.writeText(txt).then(()=>toast('Liste copiée.')).catch(()=>show('Ma liste',area('copy','Copier la liste',txt,50000)))}else show('Ma liste',area('copy','Copier la liste',txt,50000))}
function restoreOpen(){show('Importer une sauvegarde','<p class="dialog-note">Sélectionne le fichier JSON exporté. Il remplacera les données de cet appareil après confirmation.</p><input id="restore-file" type="file" accept=".json,application/json"><div id="restore-review" class="muted"></div><div class="actions">'+btn('restore-confirm','Restaurer','','primary')+btn('close','Annuler')+'</div>');restoreCandidate=null}
let restoreSequence=0;
async function inspectRestore(file){const seq=++restoreSequence,box=$('restore-review');restoreCandidate=null;if(!file)return;try{if(file.size>15e6)throw Error('Fichier trop volumineux.');const o=JSON.parse(await file.text());if(seq!==restoreSequence||!$('dialog').open||$('restore-review')!==box)return;restoreCandidate=validate(o.data||o);box.textContent=restoreCandidate.shop.length+' articles de courses · '+restoreCandidate.stock.length+' aliments · '+restoreCandidate.tasks.length+' tâches · '+restoreCandidate.appointments.length+' RDV · '+restoreCandidate.notes.length+' notes. Vérifie que cette sauvegarde est la bonne.'}catch(e){box.textContent=e.message||'Sauvegarde illisible.'}}
function restore(){if(!restoreCandidate){toast('Choisis d’abord une sauvegarde valide.');return}if(!confirm('Remplacer les données actuelles ? Exporte d’abord une copie si tu souhaites les conserver.'))return;const oldCan=canWrite;canWrite=true;if(save(restoreCandidate)){S=restoreCandidate;restoreCandidate=null;close();render();toast('Sauvegarde restaurée.')}else canWrite=oldCan}
function action(a,k){
 if(a==='go'){navigate(k);return}if(a==='close'){close();return}
 if(a==='quick'){show('Qu’ajouter ?','<div class="home-grid">'+[['shop','🧺','Courses'],['stock','▤','Réserves'],['tasks','🏡','Tâche'],['appointments','▦','Rendez-vous'],['recipes','🍲','Recette'],['notes','✎','Note']].map(([t,i,l])=>'<button class="tile sage" data-action="edit-'+t+'"><span class="symbol">'+i+'</span><b>'+l+'</b></button>').join('')+'</div>');return}
 if(a.startsWith('edit-')){editor(a.slice(5),k);return}
 if(a.startsWith('remove-')){const type=a.slice(7);if(!Array.isArray(S[type])||!confirm('Supprimer cet élément ?'))return;commit(d=>{d[type]=d[type].filter(x=>x.id!==k);if(type==='recipes')d.plan=d.plan.filter(x=>x.recipe!==k)},'Élément supprimé.');return}
 if(a==='shop-view'){shopView=k;render();return}if(a==='stock-loc'){stockLoc=k;render();return}if(a==='task-view'){taskView=k;render();return}if(a==='meal-view'){mealView=k;render();return}if(a==='appt-view'){apptView=k;render();return}
 if(a==='shop-check'){commit(d=>{const x=d.shop.find(x=>x.id===k);if(x)x.checked=!x.checked});return}
 if(a==='favorite-add'){const x=get('favorites',k);if(x)commit(d=>addShopTo(d,x),'Article ajouté à la liste.');return}
 if(a==='purchase-stock'){const x=get('purchases',k);if(x)editor('stock','',{name:x.name,qty:x.qty,loc:'Frigo'});return}
 if(a==='stock-shop'){const x=get('stock',k);if(x)commit(d=>addShopTo(d,{name:x.name,qty:'',cat:category(x.name)}),'Ajouté aux courses.');return}
 if(a==='task-done'){commit(d=>taskDone(d,k),'C’est fait !');return}
 if(a==='task-undo'){const x=get('tasks',k);if(!x)return;if(x.repeat!=='Aucune'){toast('Une nouvelle échéance a déjà été créée. Modifie cette tâche si besoin.');return}commit(d=>{d.tasks.find(t=>t.id===k).done=false},'Tâche rouverte.');return}
 if(a==='postpone'){commit(d=>{const x=d.tasks.find(x=>x.id===k);if(x)x.due=addDays(today(),1)},'Reportée à demain.');return}
 if(a==='routine'){const [title,room]=k.split('|');editor('tasks','',{title,room,due:today(),repeat:'Tous les jours'});return}
 if(a==='appt-done'){commit(d=>{const x=d.appointments.find(x=>x.id===k);if(x)x.done=!x.done},'Rendez-vous mis à jour.');return}
 if(a==='finish'){const list=S.shop.filter(x=>x.checked);if(!list.length){toast('Coche les articles achetés avant de terminer.');return}show('Terminer les courses','<p>'+list.length+' article(s) coché(s). Les autres restent dans ta liste.</p><p class="dialog-note">Les articles seront archivés dans l’historique des achats. Tu pourras ensuite noter leur prix.</p><div class="actions">'+btn('finish-confirm','Archiver les articles','','primary')+btn('close','Annuler')+'</div>');return}
 if(a==='finish-confirm'){if(commit(d=>{d.shop.filter(x=>x.checked).forEach(x=>d.purchases.push({id:uid(),name:x.name,qty:x.qty,store:x.store,date:today(),price:null}));d.shop=d.shop.filter(x=>!x.checked)},'Courses archivées.'))close();return}
 if(a==='share-shop'){shareShop();return}if(a==='print'){window.print();return}
 if(a==='starter'){const x=STARTERS[+k];if(x){editor('recipes','',x)}return}
 if(a==='recipe-shop'){const r=get('recipes',k);if(r){const m=recipeMatch(r);if(!m.missing.length){toast('Tous les ingrédients sont déjà notés dans tes réserves.');return}commit(d=>m.missing.forEach(x=>addShopTo(d,x)),'Ingrédients ajoutés à la liste.')}return}
 if(a==='plan-add'){editor('plan','',{recipe:k,date:today(),meal:'Dîner'});return}
 if(a==='export'){download('Maison-Douce-'+today()+'.json',{app:'maison-douce',data:S});toast('Sauvegarde prête.');return}
 if(a==='export-previous'){try{const raw=localStorage.getItem(PREV);if(!raw){toast('Aucune copie précédente.');return}download('Maison-Douce-copie-precedente.json',{app:'maison-douce',data:validate(JSON.parse(raw))});toast('Copie prête.')}catch(_){toast('Copie précédente illisible.')}return}
 if(a==='restore-open'){restoreOpen();return}if(a==='restore-confirm'){restore();return}
 if(a==='update'){(async()=>{try{const r=await navigator.serviceWorker?.getRegistration();if(r){await r.update();toast('Vérification terminée. Ferme et rouvre l’application.')}else toast('Recharge la page pour vérifier.')}catch(_){toast('Mise à jour indisponible hors ligne.')}})();return}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;action(b.dataset.action,b.dataset.id||'')});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target,fd=new FormData(f);
 if(f.id==='edit-form'){try{const type=f.dataset.type,id=f.dataset.id,r=formData(type,id,fd);if(commit(d=>{const i=upsert(type,id,d);if(i<0)d[type].push(r);else d[type][i]=r},'Enregistré.'))close();else error('Impossible d’enregistrer. Vérifie le message de stockage.')}catch(err){error(err.message)}return}
 if(f.id==='quick-shop'){const name=String(fd.get('name')||'').trim().slice(0,180);if(name)commit(d=>addShopTo(d,{name,qty:'',store:shopStore==='all'?'':shopStore}),'Ajouté aux courses.');return}
 if(f.id==='profile-form'){commit(d=>{d.profile={name:String(fd.get('name')||'').trim().slice(0,60),large:fd.has('large')}},'Préférences enregistrées.')}
});
document.addEventListener('change',e=>{const x=e.target;if(x.id==='shop-store'){shopStore=x.value;render()}if(x.id==='restore-file')inspectRestore(x.files[0])});
document.addEventListener('input',e=>{if(e.target.id==='stock-q'){stockQuery=e.target.value;const tmp=document.createElement('div');tmp.innerHTML=stockPage();$('stock-list').innerHTML=tmp.querySelector('#stock-list').innerHTML}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(!$('dialog').open&&document.activeElement?.tagName!=='INPUT'&&document.activeElement?.tagName!=='TEXTAREA')render()}});
render();
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
