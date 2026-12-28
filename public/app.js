"use strict";
const $=s=>document.getElementById(s),{R,H,E,A,P,links,bysec,arts}=JSON.parse($('data').textContent);
const entries=Object.entries,keys=Object.keys,all=(obj,fn)=>entries(obj).map(([k,v],i)=>fn(k,v,i)).join(''), esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),norm=s=>s.toLowerCase().replaceAll('œ','oe').normalize('NFD').replace(/[^a-z0-9]/g,''),icon=n=>ICONS[n]||'',go=(d,s,c='',attrs='')=>'<button class="'+c+'" data-go="'+esc(d)+'" '+attrs+'>'+s+'</button>',btn=(d,i,t,c='inline')=>go(d,icon(i)+(c=='square'?'':'<span>'+t+'</span>'),c,'aria-label="'+esc(t)+'" title="'+esc(t)+'"'),pic=i=>'url("'+ART[i]+'")',bg=(i,d='linear-gradient(0deg,#05141ff2,#07182108)')=>"style='background-image:"+d+','+pic(i)+"'",banner=(i,t,l,tight=false)=>'<div class="banner '+(tight?'tight':'')+'" '+bg(i,'linear-gradient(transparent,transparent)')+'><div class="small">'+l+'</div><h1>'+t+'</h1></div>',pad=s=>'<div class="pad">'+s+'</div>',title=s=>'<h3>'+s+'</h3>',little=s=>'<div class="smalltext">'+s+'</div>',div=(c,s)=>'<div class="'+c+'">'+s+'</div>',chip=(k,t,yes=false)=>go(k,t,'chip'+(yes?' on':'')),group=s=>div('buttons',s),fmt=i=>String(i).padStart(2,'0'),hname=k=>H[k].n;
const heroes=keys(H).sort((a,b)=>hname(a).localeCompare(hname(b),'fr')),regions=keys(R),world=keys(E),books=keys(P),nav=[['home','Map','Carte'],['heroes','Users','Champions'],['time','History','Chronologie'],['book','BookOpen','Livre']];
let route='home',trail=[],steps=[],pos=0,mode='',selected='',active='',playing=false,ended=false,voice='system',rate=1,token=0,timer,context,source,worker,req=0,job,loading,uttering,delayed,filterR='',query='';
const scenes=heroes.flatMap(k=>H[k].s.map((s,i)=>({k,i,match:norm(s.t+' '+s.d)})));
const qs={jinx:'powder',vi:'violet',warwick:'vander',missfortune:'sarahfortune',xinzhao:'viscero',maitreyi:'masteryi',pantheon:'atreus',nunuetwillump:'nunu willump',mordekaiser:'sahnuzal',brand:'keganrodhe',swain:'jericho',twistedfate:'tobiasfelix',lux:'luxanna',thresh:'erlokgrael',jarvaniv:'j4',caitlyn:'kiramman'};
const pageText=Object.fromEntries(entries(P).map(([n,p])=>[n,norm([p.t,p.sec,...p.items.flat()].join(' '))]));
const heroRE=new RegExp('(^|[^\\p{L}\\p{N}])('+heroes.map(hname).sort((a,b)=>b.length-a.length).map(s=>s.replaceAll('.','\\.')).join('|')+')(?=$|[^\\p{L}\\p{N}])','gu');
function linked(s){return esc(s).replace(heroRE,(a,b,c)=>H[norm(c)]?b+go('hero/'+norm(c),c,'linkname'):a)}
function art(k){return R[k]?.a??16}
function row(d,t,u,i,idx=''){return go(d,(i!=null?'<span class="thumb" '+bg(i,'linear-gradient(#07182133,#07182155)')+'>'+idx+'</span>':'<span class="num">'+idx+'</span>')+'<span><b>'+t+'</b><small>'+u+'</small></span>'+icon('ChevronRight'),'item')}
function herow(k){let h=H[k];return row('hero/'+k,h.n,h.t+' · '+h.s.length+' étapes',art(h.r),icon(R[h.r].ic))}
function tiles(list){return div('tiles',list.map(r=>go('zone/'+r,icon(R[r].ic)+'<b>'+R[r].n+'</b><small>'+R[r].events.length+' événements</small>','tile',bg(art(r)))).join(''))}
function pageRow(n){let p=P[n];return row('page/'+n,p.t,p.sec,null,fmt(n))}
function regionLinks(rs){return group([...new Set(rs)].map(k=>chip('zone/'+k,icon(R[k].ic)+R[k].n)).join(''))}
function stepList(ss,d,sel=-1,labels=true,spot){
 let a=-1;return ss.map((s,i)=>{let show=labels&&s.a!==undefined&&a!==s.a;a=s.a;return (show?title(A[s.a]):'')+go(d+'/'+i+(spot!=null?'/'+spot:''),'<b>'+s.t+'</b><small>'+fmt(i+1)+' · '+(s.spots?.[d.split('/')[1]]?s.spots[d.split('/')[1]]+' · ':'')+[...s.rs].map(k=>R[k].n).join(' / ')+'</small>','track'+(sel===i?' on':''),sel===i?'aria-current="step"':'')}).join('')
}
function bookmark(){
 try {
  const [k,p,rev]=JSON.parse(localStorage.getItem('atlas-lecture'));const i=rev===2?p:(H[k]?.oldSteps?.[p]??p);
  if(!heroes.includes(k)||!Number.isInteger(i)||!H[k].s[i])return '';
  return btn('hero/'+k+'/'+i,'BookOpen','Reprendre · '+H[k].n+' · '+(i+1)+'/'+H[k].s.length,'action wide')
 }catch{return ''}
}
function explore(){
 return banner(16,'Terres de Runeterra','Atlas narratif · 173 champions')+pad(bookmark()+div('prose','Choisis un lieu sur la carte pour remonter son histoire, ou suis les pas d’un personnage.')+group(btn('hero/jinx','Play','Suivre Jinx','action main')+btn('hero/viego','Crown','Viego','action')+btn('hero/yasuo','Wind','Yasuo','action'))+title('Les régions et les cités')+tiles(regions.filter(r=>R[r].xy))+title('Au-delà de la carte')+tiles(regions.filter(r=>!R[r].xy))+little('Les récits dévoilent les deux saisons d’Arcane. Les repères montrent les grandes régions du récit, sans localiser précisément chaque scène.')+btn('info','Info','Sources et mode d’emploi'))
}
function spotsFor(k){return [...new Set(R[k].events.map(id=>E[id].spots?.[k]).filter(Boolean))]}
function zoneEvents(k,spot){let place=spotsFor(k)[spot];return R[k].events.map(id=>E[id]).filter(e=>!place||e.spots?.[k]===place)}
function zone(k,tab,spot){
 let places=spotsFor(k),ss=zoneEvents(k,spot),suf=spot!=null?'/0/'+spot:'';
 let f=places.length?'<select class="wide" id="placefilter" aria-label="Lieu de la frise"><option value="">Tous les lieux · '+R[k].n+'</option>'+places.map((p,i)=>'<option value="'+i+'" '+(String(i)===spot?'selected':'')+'>'+p+' · '+zoneEvents(k,i).length+'</option>').join('')+'</select>':'';
 let z=R[k],others=heroes.filter(a=>H[a].r!==k&&H[a].s.some(s=>s.rs.includes(k)));
 return banner(z.a,z.n,z.tag)+pad((k=='P'||k=='Z'?group(chip('zone/P','Piltover',k=='P')+chip('zone/Z','Zaun',k=='Z'))+'<br>':'')+div('prose',z.d)+(tab==='timeline'?f+btn('start/region/'+k+suf,'Play',ss.length===1?'Écouter l’événement':'Écouter la frise · '+ss.length+' événements','action main wide'):'')+div('tabs',[['timeline','Frise'],['people','Personnages'],['read','Récits']].map(([a,b])=>go('zone/'+k+'/'+a,b,a==tab?'on':'')).join(''))+
 (tab==='people'?title('Figures associées')+z.heroes.map(herow).join('')+(others.length?title('Leurs chemins passent ici')+others.map(herow).join(''):''):tab==='read'?z.p.map(pageRow).join(''):stepList(ss,'region/'+k,-1,true,spot)))
}
function time(){return banner(14,'Au fil du temps','Chronologie · '+world.length+' événements')+pad(little('Les époques donnent des repères. Les arcs récents peuvent se chevaucher et les récits non datés sont regroupés à la fin.')+btn('start/world/all','Play','Écouter la chronologie','action main wide')+stepList(world.map(k=>E[k]),'world/all'))}
function book(){return banner(7,'Les chroniques','Le livre intégral · 12 chapitres')+pad(little('Chaque section peut se lire et s’écouter. Les noms soulignés ouvrent le replay du personnage.')+bysec.map((s,i)=>'<details '+(!i?'open':'')+'><summary>'+fmt(i+1)+' &nbsp; '+s+'</summary>'+books.filter(n=>P[n].sec==s).map(pageRow).join('')+'</details>').join(''))}
function personList(k){let list=heroes.filter(a=>!k||H[a].r==k);return pad('<h1>Champions</h1>'+little('Les '+list.length+' portraits sont classés par région associée. Le replay suit les lieux mentionnés dans chaque histoire.')+'<select id="homefilter" class="wide" aria-label="Région associée"><option value="">Toutes les régions</option>'+all(R,(r,z)=>'<option value="'+r+'" '+(k==r?'selected':'')+'>'+z.n+'</option>')+'</select>'+list.map(herow).join(''))}
function find(){
 let q=norm(query);if(!q)return pad(little('Entre un nom ou un lieu pour lancer la recherche.'));
 const found=q.length<3?[]:scenes.filter(s=>s.match.includes(q));
 const lieux=regions.flatMap(r=>spotsFor(r).map((name,i)=>({r,name,i}))).filter(l=>norm(l.name).includes(q));
 let h=heroes.filter(k=>norm(hname(k)+' '+(qs[k]||'')).includes(q)),r=regions.filter(k=>norm(R[k].n+' '+R[k].tag).includes(q)),e=world.filter(k=>norm(E[k].t+' '+E[k].d).includes(q)),p=books.filter(n=>pageText[n].includes(q));
 return pad('<h2>Résultats pour « '+esc(query)+' »</h2>'+(!h.length&&!r.length&&!e.length&&!p.length&&!found.length&&!lieux.length?little('Aucun résultat. Essaie un autre nom ou un mot du récit.'):'')+(r.length?tiles(r):'')+(h.length?title('Champions · '+h.length)+h.map(herow).join(''):'')+(lieux.length?title('Lieux · '+lieux.length)+lieux.map(({r,name,i})=>row('zone/'+r+'/timeline/'+i,name,R[r].n,art(r))).join(''):'')+(e.length?title('Événements · '+e.length)+e.map(k=>row('world/all/'+world.indexOf(k),E[k].t,A[E[k].a],art(E[k].r))).join(''):'')+(found.length?title('Dans les portraits · '+found.length)+found.map(({k,i})=>{let s=H[k].s[i];return row('hero/'+k+'/'+i,H[k].n+' · '+s.t,R[s.r].n,null,fmt(i+1))}).join(''):'')+(p.length?title('Dans le livre · '+p.length)+p.map(pageRow).join(''):''))
}
function info(){return pad('<h1>À propos de l’atlas</h1>'+title('Explorer')+div('reading','<p>Fais glisser la carte ou utilise les boutons de zoom. Touche un blason pour voir sa frise. Piltover et Zaun partagent un même emplacement. Les entrées au bas de la carte représentent les lieux hors champ et les récits sans position fixe.</p><p>Le menu des lieux filtre les événements qui se déroulent dans la zone choisie. L’accueil retient la dernière étape d’un portrait sur cet appareil si le stockage local est disponible. Les traits relient les régions d’un même événement ou deux décors successifs. Les trajets sont indicatifs et le fond de carte reste celui de la même époque. Une même région peut rester à l’écran pendant plusieurs étapes.</p>')+title('Écouter')+div('reading','<p>Dans un replay, sélectionne une étape ou lance la lecture continue. Narrateur et Narratrice utilisent Supertonic 3. Ces deux voix françaises de synthèse partagent un modèle d’environ 111 Mo. Kokoro utilise un autre modèle d’environ 92 Mo. Le premier lancement télécharge le modèle et son moteur. Le navigateur les garde en cache si possible. La synthèse se fait sur ton appareil et peut prendre du temps sur mobile. Les voix de ton système peuvent utiliser un service distant. Les réglages de voix et de vitesse sont mémorisés localement.</p><p>Le mode sans voix avance selon la longueur du texte. Les replays personnels et régionaux s’arrêtent à la dernière étape. Dans le livre, la voix lit la section choisie.</p>')+title('Repères et continuité')+div('reading','<p>Cette adaptation reprend les 66 sections des Chroniques de Runeterra, avec 173 biographies et une sélection de rôles secondaires. Les frises proposent un ordre de lecture. Les scènes de légendes, les versions antérieures et les événements sans date sont signalés lorsque leur place est incertaine. Arcane sert de fil conducteur pour les cités sœurs.</p>')+title('Sources et crédits')+links.map(([a,u])=>external(a,u)).join('')+external('Relief de Runeterra · Riot Games via EarlyGame','https://earlygame.com/lol/lol-lore-runeterra')+external('Carte du monde · Riot Games','https://map.leagueoflegends.com/fr_FR')+arts.map((u,i)=>external('Illustration · '+(regions.find(k=>R[k].a===i)?R[regions.find(k=>R[k].a===i)].n:'Accueil'),u)).join('')+external('Supertonic 3 · Supertone, voix M1 et F1','https://huggingface.co/Supertone/supertonic-3')+external('Version quantifiée · safwan-o','https://huggingface.co/safwan-o/supertonic-3-int8')+external('Conditions des voix Supertonic · OpenRAIL-M','https://huggingface.co/safwan-o/supertonic-3-int8/blob/main/LICENSE')+external('Kokoro · modèle ONNX et voix ff_siwis','https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX')+external('Prononciation française · Piper Plus G2P','https://www.npmjs.com/package/@piper-plus/g2p')+external('Icônes · Lucide','https://lucide.dev/license')+external('Règles des projets de fans','https://www.riotgames.com/en/legal')+little('Projet de fans non officiel et non commercial. Atlas des légendes was created under Riot Games’ “Legal Jibber Jabber” policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.'))}
function external(a,u){return '<a class="out" target="_blank" rel="noopener noreferrer" href="'+esc(u)+'">'+esc(a)+' '+icon('ArrowUpRight')+'</a>'}
const names={M1:'Narrateur',F1:'Narratrice',kokoro:'Kokoro'};
const neural=v=>Object.hasOwn(names,v);
const rates=[.8,.9,.95,1,1.1,1.2,1.5,2];
const french=()=>Array.from(window.speechSynthesis?.getVoices()||[]).filter(v=>/^fr[-_]?/i.test(v.lang));
const prime=v=>/natural|premium|naturelle|améliorée|enhanced|neural/i.test(v.name);
function options(){
 const rows=[['M1','Narrateur · 111 Mo'],['F1','Narratrice · 111 Mo'],['kokoro','Kokoro FR · 92 Mo'],['system','Voix de l’appareil'],...french().map(v=>['sys:'+v.voiceURI,v.name]),['mute','Sans voix']];
 if(voice.startsWith('sys:')&&!rows.some(([v])=>v===voice))rows.push([voice,'Voix enregistrée']);
 return rows.map(([v,n])=>'<option value="'+esc(v)+'" '+(v==voice?'selected':'')+'>'+esc(n)+'</option>').join('')
}
function sources(h){
 return (h.bio?external('Biographie · Univers de Riot',h.bio):'')+external('Fiche officielle de '+h.n,h.url)
}
function portrait(k){
 const h=H[k];
 return banner(art(h.r),h.n,h.t,true)+pad(btn('start/hero/'+k,'Play','Tout écouter','action main wide')+little(h.s.length+' étapes · '+Math.max(1,Math.round(h.words/195))+' min de lecture · Touche un titre pour retrouver cette étape sur la carte.')+div('reading',h.s.map((s,i)=>go('hero/'+k+'/'+i,'<b>'+s.t+'</b><small>'+fmt(i+1)+' · '+R[s.r].n+'</small>','track')+'<p>'+linked(s.d)+'</p>').join(''))+sources(h))
}
function player(){
 return div('player',div('transport',btn('first','RotateCcw','Recommencer','square')+(mode=='page'?'':btn('prev','SkipBack','Étape précédente','square'))+go('play',icon('Play')+' Lire','play','id="play"')+(mode=='page'?'':btn('next','SkipForward','Étape suivante','square')))+
 (mode=='page'?'':div(steps.length>40?'meter long':'meter',steps.map((s,i)=>go('step/'+i,'',i===pos?'on':i<pos?'done':'','aria-label="'+esc(s.t)+'" title="'+esc(s.t)+'"')).join('')))+
 div('audio',icon('Volume2')+'<select aria-label="Narration" id="voice">'+options()+'</select><select id="rate" aria-label="Vitesse">'+rates.map(n=>'<option '+(n==rate?'selected':'')+' value="'+n+'">× '+String(n).replace('.',',')+'</option>').join('')+'</select>')+'<div role="status" id="status"></div>')
}
function page(n){
 let p=P[n],text=p.items.map(([k,a,b])=>k==='name'?a+'. '+b+'.':k==='sub'?a+'.':a).join(' ');
 steps=[{r:p.r,rs:p.r,t:p.t,d:text,p:n}];return banner(art(p.r),p.t,p.sec+' · p. '+n,true)+pad(player()+div('reading',p.items.map(([k,a,b])=>k==='name'?'<h2>'+go('hero/'+norm(a),a,'linkname')+'</h2><em>'+b+'</em>':k==='p'?'<p>'+linked(a)+'</p>':k==='sub'?'<h2>'+a+'</h2>':'<blockquote>'+linked(a)+'</blockquote>').join(''))+div('row',(n>4?btn('page/'+(n-1),'ChevronLeft','Précédent','action'):'')+(n<69?btn('page/'+(n+1),'ChevronRight','Suivant','action'):btn('book','Book','Sommaire','action'))))
}
function storyline(kind,key,i,spot){
 let hero=kind==='hero'?H[key]:null;
 steps=hero?hero.s:kind==='region'?zoneEvents(key,spot):world.map(k=>E[k]);
 pos=Math.min(steps.length-1,Math.max(0,+i||0));let s=steps[pos],r=s.r;
 let n=hero?hero.n:kind==='region'?R[key].n:'Runeterra';let place=s.spots?.[key]||s.spots?.[r];
 let others=heroes.filter(h=>h!==key&&(H[h].s.some(e=>e.id&&e.id===s.id)||new RegExp('(^|[^\\p{L}])'+H[h].n.replaceAll('.','\\.')+'(?=$|[^\\p{L}])','u').test(s.d)));
 return banner(art(r),n,(hero?'Replay':'Frise')+' · '+(pos+1)+' / '+steps.length+' · '+R[r].n,true)+pad(player()+'<div class="small">'+(s.a!==undefined?A[s.a]:hero.t)+'</div>'+(place?div('where',icon('MapPin')+place):'')+'<h2 aria-live="polite">'+s.t+'</h2>'+div('prose',linked(s.d))+(hero?btn('portrait/'+key,'BookOpen','Lire le portrait complet','action wide'):'')+regionLinks([...s.rs])+btn('page/'+s.p,'BookOpen','Lire le passage · p. '+s.p,'action wide')+(others.length?title('Personnages liés')+group(others.map(k=>chip('hero/'+k,H[k].n)).join('')):'')+title(hero?'Son histoire en '+steps.length+' étapes':'Tous les événements')+stepList(steps,kind+'/'+key,pos,!hero,spot)+(hero?sources(hero):''))
}
const field=$('field'),pins=$('pins'),cam={x:531,y:554,z:1},points=new Map(),normal=k=>k==='Z'?'P':k;
let base=1,hold=null,moved=false,prevRegion='',connected=[],focusArea='',blockClick=0;
function mapSetup(){
 $('logo').innerHTML=icon('Compass');$('lens').innerHTML=icon('Search');$('info').innerHTML=icon('Info');
 $('zoom').innerHTML=btn('plus','Plus','Zoom avant','square')+btn('minus','Minus','Zoom arrière','square')+btn('fit','Maximize2','Voir toute la carte','square');
 pins.innerHTML=regions.filter(k=>R[k].xy&&k!=='Z').map(k=>go('zone/'+k,'<i>'+icon(R[k].ic)+'</i><strong>'+(k==='P'?'Piltover · Zaun':R[k].n)+'</strong>','pin','id="pin'+k+'" aria-label="'+(k=='P'?'Piltover et Zaun':R[k].n)+'"')).join('');
 $('beyond').innerHTML=regions.filter(k=>!R[k].xy).map(k=>btn('zone/'+k,R[k].ic,k=='M'?'Mythes':R[k].n)).join('');
 new ResizeObserver(drawMap).observe(field);
}
function rect(){return field.getBoundingClientRect()}
const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
function drawMap(){
 const {width:w,height:h}=rect();if(!w||!h)return;
 base=Math.min(w/900,h/630);
 const z=base*cam.z,dx=w/2-z*cam.x,dy=h/2-z*cam.y;
 $('layer').style.cssText='width:'+1024*z+'px;height:'+1024*z+'px;transform:translate('+dx+'px,'+dy+'px)';
 const compact=base<.65,mini=base<.46,small=base<.34,dia=clamp(base*43,small?21:mini?24:28,46);
 const point=k=>R[k].xy.map((a,i)=>a*z+(i?dy:dx));
 let visible=[],listed=regions.filter(k=>k!=='Z'&&R[k].xy).sort((a,b)=>(b===normal(focusArea))-(a===normal(focusArea)));
 for(let k of listed){
  const [x,y]=point(k),b=$('pin'+k),on=k===normal(focusArea),rel=connected.map(normal).includes(k);
  b.className='pin'+(on?' chosen':rel?' related':focusArea?' faint':'');
  b.style.cssText='left:'+x+'px;top:'+y+'px;--dia:'+dia+'px';
  const label=b.querySelector('strong');
  label.textContent=k==='P'?(mini?'Cités sœurs':focusArea==='Z'?'Zaun':focusArea==='P'?'Piltover':'Piltover · Zaun'):R[k].n;
  label.style.cssText='font-size:'+(mini?11:compact?12:clamp(base*14,12,17))+'px;'+(compact?'padding:2px 3px;margin-top:5px;text-transform:none;letter-spacing:0':'');
  label.hidden=false;
  const lw=label.offsetWidth,lh=label.offsetHeight,box=[x-lw/2,y+dia/2+4,x+lw/2,y+dia/2+lh+8];
  if(box[2]>w-2)label.style.transform='translateX('+(w-3-box[2])+'px)';
  if(box[0]<2)label.style.transform='translateX('+(3-box[0])+'px)';
  if(!on&&(visible.some(v=>box[0]<v[2]&&box[2]>v[0]&&box[1]<v[3]&&box[3]>v[1])))label.hidden=true;
  if(!label.hidden)visible.push(box);
  b.style.visibility=x<0||y<0||x>w||y>h?'hidden':'visible';
 }
 let path='';
 if(focusArea&&R[focusArea].xy){
  for(let k of new Set(connected.map(normal))){
   if(!R[k].xy||normal(focusArea)===k)continue;
   const [x,y]=point(k),[a,b]=point(focusArea);
   path+='<path d="M'+x+' '+y+' Q '+((x+a)/2)+' '+((y+b)/2-Math.min(55,Math.hypot(x-a,y-b)*.18))+' '+a+' '+b+'" stroke="#fae2a2" stroke-width="2" fill="none" stroke-dasharray="5 6"/>';
  }
 }
 $('routes').innerHTML=path;
}
function focusMap(k='',links=[],caption=''){
 focusArea=k;connected=links;let outside=k&&!R[k].xy;pins.inert=!!outside;
 $('realm').className=outside?'show':'';
 $('realm').style.backgroundImage=outside?pic(art(k)):'none';
 $('realm').innerHTML=outside?btn('returnmap','Map','Voir la carte','action')+div('over','<div class="small">'+R[k].tag+'</div><h1>'+R[k].n+'</h1>'+ (caption?'<div>'+esc(caption)+'</div>':'')):'';
 $('cue').textContent=outside?'':caption;
 $('zoom').style.display=outside?'none':'';
 $('beyond').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.go==='zone/'+k));
 let pts=[...new Set([k,...links].filter(t=>R[t]?.xy).map(normal))];
 if(pts.length>1){
  const xs=pts.map(k=>R[k].xy[0]),ys=pts.map(k=>R[k].xy[1]),m=a=>Math.min(...a),M=a=>Math.max(...a);
  Object.assign(cam,{x:(m(xs)+M(xs))/2,y:(m(ys)+M(ys))/2+14,z:clamp(Math.min(660/(M(xs)-m(xs)||1),400/(M(ys)-m(ys)||1)),1.04,1.56)});
 }else if(k&&!outside){let [x,y]=R[k].xy;Object.assign(cam,{x,y:y+18,z:1.75})}
 else Object.assign(cam,{x:531,y:554,z:1});drawMap()
}
function adjustZoom(f,x=0,y=0){
 let old=base*cam.z;cam.z=clamp(cam.z*f,1,4.5);cam.x+=x*(1/old-1/(base*cam.z));cam.y+=y*(1/old-1/(base*cam.z));if(cam.z<=1)Object.assign(cam,{x:531,y:554});limit()
}
function limit(){cam.x=clamp(cam.x,128,916);cam.y=clamp(cam.y,274,814);drawMap()}
function resetDrag(){const p=[...points.values()];hold=p.length?{...cam,pt:p[0],dist:p[1]?Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y):0}:null}
field.addEventListener('pointerdown',e=>{if(e.target.closest('#zoom,#realm')||e.button!==0)return;if(!points.size)moved=false;points.set(e.pointerId,{x:e.clientX,y:e.clientY});resetDrag()});
window.addEventListener('pointermove',e=>{if(!points.has(e.pointerId)||!hold)return;const x=e.clientX,y=e.clientY;points.set(e.pointerId,{x,y});const [a,b]=points.values(),dx=a.x-hold.pt.x,dy=a.y-hold.pt.y;
 if(!moved&&Math.hypot(dx,dy)<5&&!b)return;moved=true;
 if(b&&hold.dist)cam.z=clamp(hold.z*Math.hypot(a.x-b.x,a.y-b.y)/hold.dist,1,4.5);
 else{cam.x=hold.x-dx/(base*hold.z);cam.y=hold.y-dy/(base*hold.z)}limit()});
for(let evt of ['pointerup','pointercancel'])window.addEventListener(evt,e=>{if(!points.delete(e.pointerId))return;if(moved)blockClick=Date.now()+240;resetDrag()});
field.addEventListener('wheel',e=>{if($('realm').className||e.ctrlKey)return;e.preventDefault();const r=rect();adjustZoom(e.deltaY>0?.83:1.2,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)},{passive:false});
function show(dest,{save=true,keep=false}={}){
 if(!keep)halt();
 if(save&&route!==dest){trail.push([route,$('scroll').scrollTop,query]);if(trail.length>100)trail.shift()}
 route=dest;let [m,k,x,f]=route.split('/');mode=m;selected=k;steps=[];pos=0;ended=false;
 if(mode!=='find'){$('q').value='';query=''}
 document.body.classList.remove('maponly');
 if(['home','zone'].includes(m))document.body.classList.remove('expanded');
 if((m==='portrait'||m==='page')&&window.innerWidth<861)document.body.classList.add('expanded');
 if(m!=='page'&&!keep&&['region','hero','world'].includes(m))document.body.classList.remove('expanded');
 const html=m==='hero'||m==='region'||m==='world'?storyline(m,k,x,f):m==='zone'?zone(k,x||'timeline',f):m==='portrait'?portrait(k):m==='page'?page(+k):m==='time'?time():m==='book'?book():m==='heroes'?personList(k):m==='find'?find():m==='info'?info():explore();
 $('panel').innerHTML=html;$('scroll').scrollTop=0;
 if(mode==='hero')try{localStorage.setItem('atlas-lecture',JSON.stringify([selected,pos,2]))}catch{}
 let s=steps[pos],r=s?.r||(m==='zone'?k:m==='portrait'?H[k].r:''),rel=s?[...s.rs].filter(a=>a!==r):[];
 if(m==='hero'&&pos&&steps[pos-1].r!==r)rel.push(steps[pos-1].r);
 let caption=s&&m!=='page'?(m==='hero'?H[k].n:'Événement')+'  ·  '+(pos+1)+'/'+steps.length+'  —  '+(s.spots?.[k]||s.spots?.[r]||s.t):'';
 focusMap(r,rel,caption);
 $('nav').innerHTML=nav.map(([a,i,t])=>go(a,icon(i)+t,a===({zone:'home',region:'home',hero:'heroes',portrait:'heroes',page:'book',world:'time'})[m]||m===a?'on':'')).join('');
 $('tools').innerHTML=(trail.length?btn('back','ArrowLeft','Retour'):div('small','Explorer'))+btn('fit','Scan','Vue globale')+btn('expand','BookOpen','Lecture','inline onlysmall')+btn('bigmap','Map','Carte','inline onlysmall');
 if(steps.length){for(const [n,b] of [['next',pos===steps.length-1],['prev',pos===0]]){let el=$('panel').querySelector('[data-go="'+n+'"]');if(el)el.disabled=b}updatePlay()}
}
function back(){let p=trail.pop();if(!p){show('home',{save:false});return}query=p[2];$('q').value=query;show(p[0],{save:false});$('scroll').scrollTop=p[1]}
function jump(i,auto=false){if(i<0||i>=steps.length)return;
 let dest=mode==='page'?route:mode+'/'+selected+'/'+i+(route.split('/')[3]!=null?'/'+route.split('/')[3]:'');
 halt();show(dest,{save:false,keep:true});if(auto)play()}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-go]');if(!b||b.disabled||(b.closest('#field')&&Date.now()<blockClick&&e.detail))return;
 let d=b.dataset.go,[a,k]=d.split('/');
 if(a==='fit'||a==='returnmap'){document.body.classList.remove('expanded');focusMap();return}
 if(a==='plus'||a==='minus'){adjustZoom(a==='plus'?1.32:1/1.32);return}
 if(a==='expand'){document.body.classList.remove('maponly');document.body.classList.toggle('expanded');return}
 if(a==='bigmap'){document.body.classList.remove('expanded');document.body.classList.toggle('maponly');return}
 if(a==='back')return back();
 if(a==='play')return playing?pause():play();
 if(a==='first')return jump(0,true);
 if(a==='next'||a==='prev'||a==='step')return jump(a==='next'?pos+1:a==='prev'?pos-1:+k,playing);
 if(a==='start'){show(d.slice(6));return play()}
 if(['world','region','hero'].includes(a)&&mode===a&&k===selected&&(d.split('/').length===3||d.split('/')[3]===route.split('/')[3]&&d.split('/').length===4))return jump(+d.split('/')[2],playing);
 show(d)
});
$('q').addEventListener('input',e=>{let q=e.target.value.trim();if(!q){if(mode==='find')back();return}
 if(mode!=='find'){trail.push([route,$('scroll').scrollTop,'']);document.body.classList.remove('expanded')}query=q;show('find',{save:false})});
$('q').addEventListener('keydown',e=>{if(e.key==='Enter'){let a=$('panel').querySelector('button');if(a&&mode==='find'){e.target.blur();a.click()}}});
document.addEventListener('change',e=>{if(e.target.id==='placefilter')return show('zone/'+selected+'/timeline'+(e.target.value!==''?'/'+e.target.value:''),{save:false});if(e.target.id==='homefilter')return show('heroes/'+e.target.value,{save:false});if(!['rate','voice'].includes(e.target.id))return;
 const auto=playing;halt();if(e.target.id==='rate')rate=+e.target.value;else {voice=e.target.value;preferredSet=true;}
 try{localStorage.setItem('atlas-voix',JSON.stringify([voice,rate]))}catch{}
 updatePlay();if(auto)play();else statusText(neural(voice)?names[voice]+' · Synthèse locale à la première lecture.':'')
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(document.body.className)document.body.className='';else back();return}
 if(e.target.closest('input,select,button,a,summary')||!steps.length)return;
 if(e.key===' '){e.preventDefault();playing?pause():play()}
 if(e.key==='ArrowRight')jump(pos+1,playing);if(e.key==='ArrowLeft')jump(pos-1,playing)
});
let chunks=[],chunk=0,paused=false,nowKind='',runningVoice='',ms=0,until=0,pendingAudio=null,voiceNote='',pendingDone=false;
function statusText(t){if($('status'))$('status').textContent=t}
function updatePlay(){if(!$('play'))return;$('play').innerHTML=icon(playing?'Pause':ended?'RotateCcw':'Play')+(playing?'Pause':ended?'Rejouer':paused?'Reprendre':voice==='mute'?'Lecture':'Écouter')}
function silence(){
 clearTimeout(timer);clearTimeout(delayed);if(source){source.onended=null;try{source.stop()}catch{}source=null}
 if(uttering&&window.speechSynthesis){uttering.onend=uttering.onerror=null;speechSynthesis.cancel();uttering=null}
}
function halt(){token++;playing=false;paused=false;pendingAudio=null;pendingDone=false;silence();nowKind='';chunk=0;updatePlay()}
function pause(){
 if(!playing)return;playing=false;paused=true;
 if(nowKind==='system')speechSynthesis.pause();
 if(nowKind==='audio')context.suspend().catch(()=>{});
 if(nowKind==='wait'){ms=Math.max(0,until-Date.now());clearTimeout(timer)}
 if(nowKind==='system'){ms=Math.max(1500,until-Date.now());clearTimeout(timer)}
 updatePlay();statusText('En pause')
}
function waitFor(t,id,fn){
 clearTimeout(timer);ms=t;until=Date.now()+t;
 timer=setTimeout(()=>{if(id===token&&playing)fn()},t)
}
const aliases={Jinx:'Djinkss',Jayce:'Djeïsse',Vi:'Vaï',Zaun:'Zaune',Powder:'Paoudeur',Caitlyn:'Kéïtline',Silco:'Silko',Hextech:'ex-tèque',Ekko:'Éko',Viego:'Viégo',Thresh:'Trèche',Jhin:'Djine',Yasuo:'Yassouo',Lux:'Luxe',Noxus:'Noxusse',Shurima:'Chourima',Runeterra:'Rune Terra',Yone:'Yoné',Vander:'Vandeur',Warwick:'Warwik',Ryze:'Raïze',Ashe:'Ache',Aatrox:'Aatrokse',Hwei:'Houéï',Ionia:'Ionya'};
const aliasRE=new RegExp('(?<![\\p{L}])('+keys(aliases).join('|')+')(?![\\p{L}])','gu');
function fragments(i){
 const s=steps[i],prefix=mode==='hero'?(i===0?H[selected].n+'. ':''):s.t+'. ';
 const txt=(prefix+s.d).replace(/Jarvan III\b/g,'Jarvan trois').replace(/Jarvan IV\b/g,'Jarvan quatre').replace(/Jarvan Ier/g,'Jarvan premier').replace(/Dr\. Mundo/g,'Docteur Mundo').replace(/([.!?])\./g,'$1').replaceAll('’',"'").replace(aliasRE,m=>aliases[m]);
 const out=[];
 for(let sentence of txt.split(/(?<=[.!?…])\s+/)){
  while(sentence.length>180){
   let head=sentence.slice(0,177);
   let cut=Math.max(head.lastIndexOf(', '),head.lastIndexOf(' ;'),head.lastIndexOf(' :'));
   if(cut<65)cut=Math.max(head.lastIndexOf(' et '),head.lastIndexOf(' mais '),head.lastIndexOf(' quand '),head.lastIndexOf(' qui '));
   if(cut<65)cut=head.lastIndexOf(' ');
   if(cut<1)cut=176;
   out.push(sentence.slice(0,cut+1).trimEnd().replace(/[,;:]?$/,','));
   sentence=sentence.slice(cut+1).trimStart()
  }
  const last=out.length-1;
  if(last>=0&&out[last].length+sentence.length<(last===0?106:164))out[last]+=' '+sentence;
  else if(sentence)out.push(sentence)
 }
 return out
}
function play(){
 if(!steps.length||playing)return;
 if(ended){jump(0,true);return}
 const id=token;
 playing=true;
 if(paused){
  paused=false;updatePlay();statusText(voiceNote||(nowKind==='audio'?names[runningVoice]+' · Français · ':'Lecture · ')+(chunk+1)+' / '+chunks.length);
  if(pendingDone){pendingDone=false;advance(id);return}
  if(pendingAudio){const b=pendingAudio;pendingAudio=null;output(b,id);return}
  if(nowKind==='system'){speechSynthesis.resume();waitFor(ms,id,()=>systemFailure(id));return}
  if(nowKind==='audio'){context.resume().catch(()=>fallback(id));return}
  if(nowKind==='wait'){waitFor(ms,id,()=>advance(id));return}
  if(nowKind==='loading'){statusText('Synthèse en cours…');return}
  read(id);return
 }
 updatePlay();voiceNote='';runningVoice=voice;
 chunks=fragments(pos);chunk=0;
 if(neural(voice)){
  try{context??=new AudioContext();context.resume().catch(()=>{if(id===token)fallback(id)})}catch{return fallback(id)}
 }
 read(id)
}
function advance(id){
 if(id!==token)return;
 if(!playing){pendingDone=true;return}
 clearTimeout(timer);source=uttering=null;
 if(++chunk<chunks.length){read(id);return}
 if(pos+1<steps.length){jump(pos+1,true);return}
 halt();ended=true;updatePlay();statusText('Fin de la lecture')
}
function systemFailure(id){
 if(id!==token)return;silence();
 runningVoice='mute';voiceNote='Voix indisponible sur cet appareil. Défilement sans voix.';read(id)
}
function fallback(id,error){
 if(id!==token)return;
 console.warn(names[runningVoice],String(error||'Sortie audio non disponible'));
 voiceNote=names[runningVoice]+' indisponible. Relais par la voix de l’appareil.';voice='system';runningVoice='system';preferredSet=true;
 if($('voice'))$('voice').value=voice;
 silence();if(paused){nowKind='';return}read(id)
}
function output(pcm,id){
 if(id!==token)return;
 if(paused){pendingAudio=pcm;return}
 if(context.state!=='running'){fallback(id);return}
 const hz=runningVoice==='kokoro'?24000:44100;
 const gap=chunk===chunks.length-1?.42:/[,;:]$/.test(chunks[chunk])?.06:.16;
 const buffer=context.createBuffer(1,pcm.length+Math.floor(hz*gap/rate),hz);buffer.copyToChannel(pcm,0);
 source=context.createBufferSource();source.buffer=buffer;source.playbackRate.value=1;source.connect(context.destination);
 nowKind='audio';statusText(names[runningVoice]+' · Français · '+(chunk+1)+' / '+chunks.length);
 source.onended=()=>advance(id);source.start()
}
let jobs=new Map(),sampleCache=new Map();
function synth(txt){
 const key=runningVoice+' '+rate+' '+txt;
 if(sampleCache.has(key))return sampleCache.get(key);
 if(!worker){
  const u=URL.createObjectURL(new Blob([$('voicescript').textContent],{type:'text/javascript'}));
  worker=new Worker(u,{type:'module'});
  worker.onmessage=({data})=>{const job=jobs.get(data.id);if(!job)return;jobs.delete(data.id);clearTimeout(job.t);if(data.error)job.fail(Error(data.error));else job.ok(data.audio)};
  worker.onerror=(err)=>{for(const job of jobs.values()){clearTimeout(job.t);job.fail(Error(err.message||'Module vocal'))}jobs.clear();worker.terminate();worker=null;sampleCache.clear()}
 }
 const result=new Promise((ok,fail)=>{
  const id=++req;const t=setTimeout(()=>{jobs.delete(id);fail(Error('Délai dépassé'))},120000);
  jobs.set(id,{ok,fail,t});worker.postMessage({id,txt,voice:runningVoice,rate})
 });
 sampleCache.set(key,result);if(sampleCache.size>8)sampleCache.delete(sampleCache.keys().next().value);
 result.catch(()=>sampleCache.delete(key));return result
}
function read(id){
 if(id!==token||!playing)return;
 const txt=chunks[chunk];statusText(voiceNote||'Lecture · '+(chunk+1)+' / '+chunks.length);
 if(runningVoice==='mute'){nowKind='wait';waitFor(Math.max(1800,txt.split(/\s+/).length*350)/rate,id,()=>advance(id));return}
 if(neural(runningVoice)){
  nowKind='loading';statusText(names[runningVoice]+' · '+(worker?'Synthèse en cours…':'Chargement du modèle français…'));
  try{synth(txt).then(pcm=>{if(id!==token)return;output(pcm,id);const nextText=chunks[chunk+1]||(pos+1<steps.length?fragments(pos+1)[0]:'');if(nextText&&neural(runningVoice))synth(nextText).catch(()=>{})}).catch(e=>fallback(id,e))}catch(e){fallback(id,e)}
  return
 }
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return systemFailure(id);
 try{
 const u=uttering=new SpeechSynthesisUtterance(txt);u.lang='fr-FR';u.rate=rate;
 const vs=french(),fr=vs.find(v=>'sys:'+v.voiceURI===runningVoice)||vs.find(prime)||vs.find(v=>v.lang==='fr-FR')||vs[0];if(fr)u.voice=fr;
 u.onend=()=>{if(uttering===u)advance(id)};u.onerror=()=>{if(uttering===u)systemFailure(id)};nowKind='system';
 waitFor(14000+txt.length*155/rate,id,()=>systemFailure(id));speechSynthesis.resume();speechSynthesis.speak(u)
 }catch{systemFailure(id)}
}
let preferredSet=false;
try{
 const [v,speed]=JSON.parse(localStorage.getItem('atlas-voix'));
 if(neural(v)||v==='system'||v==='mute'||v.startsWith('sys:')){voice=v;preferredSet=true}
 if(rates.includes(speed))rate=speed
}catch{}
function chooseFrench(){
 if(!preferredSet&&!steps.length)voice='M1';
 if($('voice'))$('voice').innerHTML=options()
}
chooseFrench();
window.speechSynthesis?.addEventListener?.('voiceschanged',chooseFrench);
window.addEventListener('pagehide',halt);
mapSetup();show('home',{save:false});
