'use strict';
/* Crônicas do Eclipse. Sem dependências: os dados ficam em /dados. */
const REPO='Wruthing/cronicas-do-eclipse';
const CHAVE='eclipse.v2';
const $=id=>document.getElementById(id);
const main=$('conteudo');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const ATR=['Força','Resistência','Velocidade','QI'];
const CASAS=['Poder','Raça','Passiva','Artefato',...ATR];
const LISTAS=['poderes','racas','passivas','artefatos'];
const TETO=[50,30,30,30,20,20,20,20];
const SIT={vivo:'Vivo',morto:'Morto',incerto:'Destino incerto'};
const cat=i=>CATALOGO[LISTAS[i]];
const novoId=t=>t+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const sorte=n=>{const a=new Uint32Array(1),max=4294967296-4294967296%n;do crypto.getRandomValues(a);while(a[0]>=max);return a[0]%n+1};
const um=l=>l[sorte(l.length)-1];
const junta=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l.at(-1);

/* ---------- Dados: publicados + deste aparelho ---------- */
const idOk=s=>typeof s==='string'&&/^[a-z0-9-]{1,60}$/.test(s);
const txt=(s,n)=>typeof s==='string'?s.slice(0,n):'';
const imgOk=s=>typeof s==='string'&&s.length<900000&&/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s);
const valoresOk=v=>Array.isArray(v)&&v.length===8&&v.every((n,i)=>Number.isInteger(n)&&n>=1&&n<=TETO[i]);
const nomePassiva=s=>cat(2).some(c=>c[0]===s);
const BASE_P=new Map(PERSONAGENS.map(p=>[p.id,p])),BASE_B=new Map(BATALHAS.map(b=>[b.id,b]));

function limpaP(o){
  if(!o||!idOk(o.id))return null;
  const r={id:o.id,mod:+o.mod||1};
  if(o.removido)return{...r,removido:true};
  if(imgOk(o.retrato))r.retrato=o.retrato;
  if(txt(o.historia,4000))r.historia=txt(o.historia,4000);
  if(BASE_P.has(o.id))return r;
  if(o.genero==='f'||o.genero==='m')r.genero=o.genero;
  if(!txt(o.nome,64).trim()||!valoresOk(o.valores))return null;
  return{...r,nome:txt(o.nome,64).trim(),valores:[...o.valores],criado:+o.criado||r.mod};
}
function limpaB(o){
  if(!o||!idOk(o.id))return null;
  const r={id:o.id,mod:+o.mod||1};
  if(o.removido)return{...r,removido:true};
  if(txt(o.texto,300000))r.texto=txt(o.texto,300000);
  if(BASE_B.has(o.id))return r;
  const ids=l=>Array.isArray(l)?[...new Set(l.filter(idOk))].slice(0,24):[];
  const participantes=ids(o.participantes);
  if(!txt(o.titulo,120).trim()||participantes.length<2)return null;
  const pares=(d,ok)=>Object.fromEntries(Object.entries(d&&typeof d==='object'?d:{}).filter(([k,v])=>participantes.includes(k)&&ok(v)));
  return{...r,titulo:txt(o.titulo,120).trim(),arena:txt(o.arena,240),formato:txt(o.formato,40)||'Todos contra todos',desfecho:txt(o.desfecho,600),participantes,
    vencedores:ids(o.vencedores).filter(x=>participantes.includes(x)),
    quedas:(Array.isArray(o.quedas)?o.quedas:[]).filter(q=>Array.isArray(q)&&q.length===2&&q[0]!==q[1]&&q.every(x=>participantes.includes(x))).slice(0,24),
    palpites:(Array.isArray(o.palpites)?o.palpites:[]).filter(x=>txt(x?.quem,30).trim()&&participantes.includes(x.em)).slice(0,8).map(x=>({quem:txt(x.quem,30).trim(),em:x.em})),destinos:pares(o.destinos,v=>Object.hasOwn(SIT,v)),passivas:pares(o.passivas,nomePassiva),criado:+o.criado||r.mod};
}
function limpa(d){
  const f=(l,fn)=>(Array.isArray(l)?l:[]).map(fn).filter(Boolean);
  return{personagens:f(d?.personagens,limpaP),batalhas:f(d?.batalhas,limpaB)};
}
function une(a,b){
  const f=(x,y)=>{const m=new Map(x.map(o=>[o.id,o]));for(const o of y)if(!m.has(o.id)||m.get(o.id).mod<=o.mod)m.set(o.id,o);return[...m.values()]};
  return{personagens:f(a.personagens,b.personagens),batalhas:f(a.batalhas,b.batalhas)};
}
let publicado={personagens:[],batalhas:[]},local={personagens:[],batalhas:[]};
try{local=limpa(JSON.parse(localStorage.getItem(CHAVE)||'{}'))}catch{}
let P=new Map(),B=[];

const semente=v=>v[1]+'-'+v[0];
function monta(){
  const n=une(publicado,local);
  P=new Map(PERSONAGENS.map(p=>[p.id,{...p,passivas:[...p.passivas],v:0,d:0,e:0,k:0,lutas:[]}]));
  for(const o of n.personagens){
    if(o.removido){if(!BASE_P.has(o.id))P.delete(o.id);continue}
    if(P.has(o.id)){const p=P.get(o.id);if(o.retrato&&!p.retrato){p.retrato=o.retrato;p.retratoNosso=true}continue}
    const v=o.valores;
    P.set(o.id,{id:o.id,nome:o.nome,poder:cat(0)[v[0]-1][0],raca:cat(1)[v[1]-1][0],passivas:[cat(2)[v[2]-1][0]],artefato:cat(3)[v[3]-1][0],atributos:v.slice(4),
      valores:v,situacao:'vivo',genero:o.genero,historia:o.historia||'',retrato:o.retrato,semente:semente(v),estreia:999,novo:true,criado:o.criado,v:0,d:0,e:0,k:0,lutas:[]});
  }
  B=BATALHAS.map(b=>({...b}));
  for(const o of n.batalhas.filter(o=>BASE_B.has(o.id)&&o.texto))B.find(b=>b.id===o.id).colado=o.texto;
  n.batalhas.filter(o=>!BASE_B.has(o.id)&&!o.removido).sort((a,b)=>a.criado-b.criado).forEach(o=>B.push({...o,n:B.length+1,colado:o.texto,nova:true}));
  for(const b of B)for(const id of b.participantes){
    const p=P.get(id);if(!p)continue;
    p.lutas.push(b);
    if(!b.vencedores.length)p.e++;else if(!b.vencedores.includes(id))p.d++;else if(!b.anulada)p.v++;
    if(b.destinos?.[id])p.situacao=b.destinos[id];
    p.k+=(b.quedas||[]).filter(q=>q[1]===id).length;
    const g=b.passivas?.[id];if(g&&!p.passivas.includes(g))p.passivas.push(g);
  }
  for(const p of P.values()){p.hall=p.situacao==='vivo'&&p.v>0;p.busca=norm([p.nome,p.raca,p.poder,p.passivas.join(' '),p.artefato].join(' '))}
}
function grava(tipo,...itens){
  const antes=local;
  local=une(local,{personagens:[],batalhas:[],[tipo]:itens.map(i=>({...i,mod:Date.now()}))});
  try{localStorage.setItem(CHAVE,JSON.stringify(local))}
  catch{local=antes;avisa('Não coube na memória deste navegador. Baixe uma cópia em Compartilhar e tente um retrato menor.');return false}
  monta();return true;
}
const pessoa=id=>P.get(id)||{id,nome:'Personagem não encontrado',raca:'?',poder:'?',passivas:[],artefato:'?',atributos:[0,0,0,0],situacao:'incerto',historia:'',v:0,d:0,e:0,k:0,lutas:[],falta:true};
const batalha=id=>B.find(b=>b.id===id);
const nossos=()=>[...P.values()].filter(p=>p.novo).sort((a,b)=>b.criado-a.criado);

/* ---------- Peças ---------- */
let relogio;
function avisa(t,acao,fn){
  clearTimeout(relogio);const a=$('aviso');a.textContent=t;
  if(acao){const b=document.createElement('button');b.textContent=acao;b.onclick=()=>{a.textContent='';fn()};a.append(b)}
  relogio=setTimeout(()=>a.textContent='',acao?8000:4200);
}
function efeito(i,nome){
  const c=cat(i).find(c=>c[0]===nome)||cat(i).find(c=>c[0].startsWith(nome+' ('));
  return CATALOGO.antigos[nome]||c?.[1]||'';
}
function bonus(p){
  const b=[0,0,0,0];if(p.estreia<7)return b;           // fichas das primeiras listas não tinham bônus
  const m=(efeito(3,p.artefato).split(' · ')[1]||'').match(/^\+(\d) (.+)$/);
  if(m)b[ATR.indexOf(m[2])]=+m[1];return b;
}
function arte(p,classe=''){
  const alt=classe.includes('mudo')?'':'Retrato de '+p.nome;classe=classe.replace('mudo','');
  if(p.retrato)return`<img class="arte ${classe}" src="${esc(p.retrato)}" alt="${esc(alt)}" loading="lazy" width="512" height="512">`;
  return`<svg class="arte ${classe}" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" ${alt?`role="img" aria-label="${esc(alt)}"`:'aria-hidden="true"'}>${Retrato.desenha(p)}</svg>`;
}
const cartao=(p,semFim)=>`<a class="lutador ${semFim===true?'':p.situacao}" href="#/personagem/${p.id}" data-previa="${p.id}">${arte(p,'mudo')}<span>${esc(p.nome)}</span></a>`;
const rank=n=>n>=20?'S':n>=17?'A':n>=13?'B':n>=9?'C':n>=5?'D':'E';
function atributos(p,lider=[],comRank){
  const b=bonus(p);
  return`<div class="atributos ${comRank?'com-rank':''}">${ATR.map((a,i)=>`<div class="atr c${i} ${lider[i]?'lider':''}"><span>${a}</span><i style="--v:${p.atributos[i]*5}%;--b:${Math.min(100,(p.atributos[i]+b[i])*5)}%"></i><b>${p.atributos[i]}${b[i]?` <small title="Bônus do artefato">+${b[i]}</small>`:''}</b>${comRank?`<em title="Rank do atributo">${rank(p.atributos[i])}</em>`:''}</div>`).join('')}</div>`;
}
const placar=p=>p.lutas.length?`${p.v} ${p.v===1?'vitória':'vitórias'}, ${p.d} ${p.d===1?'derrota':'derrotas'}${p.e?`, ${p.e} ${p.e===1?'empate':'empates'}`:''}`:'Ainda não lutou';
const situacao=p=>`<span class="sit ${p.situacao}">${p.hall?'No Hall dos Vencedores':SIT[p.situacao]}</span>`;
const opcoes=(l,v)=>l.map(([k,t])=>`<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(t)}</option>`).join('');
const abas=(acao,l,v)=>`<div class="abas">${l.map(([k,t])=>`<button data-a="${acao}" data-v="${k}" aria-pressed="${String(k)===String(v)}">${t}</button>`).join('')}</div>`;

function textoFicha(p,comHistoria){
  const b=bonus(p),linha=(r,i,n)=>`${r}: ${n}${efeito(i,n)?' — '+efeito(i,n):''}`;
  return[`Nome: ${p.nome}`,linha('Raça',1,p.raca),linha('Poder',0,p.poder),...p.passivas.map(x=>linha('Passiva',2,x)),linha('Artefato',3,p.artefato),
    ATR.map((a,i)=>`${a}: ${p.atributos[i]}${b[i]?` (+${b[i]} do artefato)`:''}`).join(' | '),...(comHistoria&&p.historia?[`Trajetória: ${p.historia}`]:[])].join('\n');
}
async function copia(t,ok='Copiado.'){
  try{await navigator.clipboard.writeText(t)}
  catch{const x=document.createElement('textarea');x.value=t;x.style.cssText='position:fixed;opacity:0';document.body.append(x);x.select();const deu=document.execCommand('copy');x.remove();if(!deu)return avisa('O navegador não deixou copiar.')}
  avisa(ok);
}
function baixa(nome,t){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
const linkFicha=p=>location.href.split('#')[0]+'#/recebida/'+btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([p.nome,...p.valores])))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function lerLink(s){try{const[n,...v]=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));return typeof n==='string'&&n.trim()&&valoresOk(v)?{nome:n.trim().slice(0,64),valores:v}:null}catch{return null}}
async function lerImagem(arq){
  const im=await createImageBitmap(arq),l=Math.min(im.width,im.height),c=document.createElement('canvas');c.width=c.height=480;
  c.getContext('2d').drawImage(im,(im.width-l)/2,im.height>im.width?(im.height-l)*.2:0,l,l,0,0,480,480);
  const w=c.toDataURL('image/webp',.82);return w.startsWith('data:image/webp')?w:c.toDataURL('image/jpeg',.84);
}
/* Relatos colados: aceita o texto puro ou a marcação que o chat usa (#, **, *, ---, listas). */
function marca(t){
  const em=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<em>$2</em>');
  const saida=[];let lista=[];const fecha=()=>{if(lista.length)saida.push('<ul>'+lista.map(x=>`<li>${x}</li>`).join('')+'</ul>');lista=[]};
  for(const bruto of t.replace(/\r/g,'').split('\n')){
    const l=bruto.trim();let m;
    if(m=l.match(/^[-*•]\s+(.*)/)){lista.push(em(m[1]));continue}
    fecha();if(!l)continue;
    if(/^([-*_])\1{2,}$/.test(l))saida.push('<hr>');
    else if(m=l.match(/^(#{1,6})\s+(.*)/))saida.push(`<h${m[1].length<3?2:3}>${em(m[2])}</h${m[1].length<3?2:3}>`);
    else if(m=l.match(/^>\s?(.*)/))saida.push(`<blockquote><p>${em(m[1])}</p></blockquote>`);
    else saida.push(`<p>${em(l)}</p>`);
  }
  fecha();return saida.join('\n');
}
const relatoDe=b=>b.colado?marca(b.colado):RELATOS[b.id]?.texto||'';

/* ---------- Páginas ---------- */
const PAG={};
const MENU=[['','Hall'],['roleta','Roleta'],['duelo','Duelo'],['batalhas','Batalhas'],['catalogo','Catálogo'],['universo','Universo'],['regras','Regras'],['compartilhar','Compartilhar']];

/* Hall */
const hall={quem:'hall',q:'',raca:'',ordem:'0'};
PAG['']={titulo:'Hall dos Vencedores',html(){
  const u=B.at(-1),[a,b]=u.participantes.map(pessoa);
  return`<section class="cartaz" aria-label="Última batalha"><a href="#/personagem/${a.id}">${arte(a)}</a><a href="#/personagem/${b.id}">${arte(b)}</a><span class="disco" aria-hidden="true">x</span></section>
  <div class="manchete"><div><h1>${esc(u.participantes.length>2?u.titulo:a.nome+' contra '+b.nome)}</h1><p>Última batalha: ${esc(u.titulo)}.</p></div><div class="linha"><a class="bt forte" href="#/batalha/${u.id}">Ler a batalha</a><a class="bt" href="#/duelo">Simular batalha</a><a class="bt" href="#/roleta">Criar personagem</a></div></div>
  <div id="abas-hall"></div>
  <div class="filtros"><input type="search" data-i="hallq" value="${esc(hall.q)}" placeholder="Buscar nome, raça, poder ou artefato" aria-label="Buscar personagem"><select data-i="hallraca" aria-label="Raça"><option value="">Todas as raças</option>${opcoes([...new Set([...P.values()].map(p=>p.raca))].sort((a,b)=>a.localeCompare(b,'pt')).map(r=>[r,r]),hall.raca)}</select><select data-i="hallordem" aria-label="Ordem">${opcoes([['0','Ordem de estreia'],['nome','Nome, de A a Z'],['v','Mais vitórias'],['k','Quem mais derrubou'],['a0','Maior Força'],['a1','Maior Resistência'],['a2','Maior Velocidade'],['a3','Maior QI']],hall.ordem)}</select></div>
  <div class="selecao"><aside class="previa" id="previa" aria-hidden="true"></aside><div><p class="ajuda" id="conta" aria-live="polite"></p><div class="grade" id="grade"></div></div></div>`},
  depois(){desenhaHall()}};
function desenhaHall(){
  const t=[...P.values()],f={hall:p=>p.hall,todos:()=>1,morto:p=>p.situacao==='morto',incerto:p=>p.situacao==='incerto',nossos:p=>p.novo};
  $('abas-hall').innerHTML=abas('quem',[['hall','Hall'],['todos','Todos'],['morto','Mortos'],['incerto','Destino incerto'],['nossos','Novos']].map(([k,n])=>[k,`${n} (${t.filter(f[k]).length})`]),hall.quem);
  const o=hall.ordem,l=t.filter(p=>f[hall.quem](p)&&(!hall.raca||p.raca===hall.raca)&&p.busca.includes(norm(hall.q.trim())));
  if(o==='nome')l.sort((a,b)=>a.nome.localeCompare(b.nome,'pt'));else if(o==='v')l.sort((a,b)=>b.v-a.v||a.d-b.d);else if(o==='k')l.sort((a,b)=>b.k-a.k||b.v-a.v);else if(o[0]==='a')l.sort((a,b)=>b.atributos[o[1]]-a.atributos[o[1]]);
  $('conta').textContent=l.length===1?'1 personagem':l.length+' personagens';
  $('grade').innerHTML=l.map(cartao).join('');
  if(!l.length)$('grade').outerHTML=`<div class="vazio" id="grade">${hall.quem==='nossos'&&!t.some(p=>p.novo)?'Nenhum personagem novo ainda. <a href="#/roleta">Gire a roleta</a> para criar o primeiro.':'Nada encontrado com esses filtros. <button class="liso" data-a="limpar">Limpar filtros</button>'}</div>`;
  else if(!$('grade').classList.contains('grade'))$('grade').className='grade';
  if(l[0])previa(l[0].id);else $('previa').innerHTML='';
}
function previa(id){
  const p=P.get(id),c=$('previa');if(!c||!p||c.dataset.id===id&&c.innerHTML)return;c.dataset.id=id;
  c.className='previa '+p.situacao;c.innerHTML=arte(p,'mudo')+`<div class="corpo"><h2>${esc(p.nome)}</h2><div>${esc(p.raca)}</div>${atributos(p)}<div><b>${esc(p.poder)}</b></div><div class="placar">${placar(p)}</div></div>`;
  document.querySelectorAll('.lutador.alvo').forEach(x=>x.classList.remove('alvo'));document.querySelector(`#grade [data-previa="${id}"]`)?.classList.add('alvo');
}

/* Ficha */
PAG.personagem={menu:'',titulo:id=>pessoa(id).nome,html(id){
  const p=P.get(id);if(!p)return nada('Este personagem não está neste aparelho.','Peça ao seu amigo o link da ficha ou importe o arquivo em <a href="#/compartilhar">Compartilhar</a>.');
  const dom=(r,i,n)=>`<div><dt>${r}</dt><dd><b>${esc(n)}</b><p>${esc(efeito(i,n))}</p></dd></div>`;
  const editavel=local.personagens.some(x=>x.id===id&&!x.removido)||p.novo;
  return`<article class="ficha"><div>${arte(p)}
    ${!BASE_P.get(id)?.retrato?`<div class="linha" style="margin-top:10px"><button data-a="retrato" data-id="${id}">${p.retrato?'Trocar retrato':'Adicionar retrato'}</button><button class="liso" data-a="pedirRetrato" data-id="${id}">Copiar pedido de retrato</button></div>`:''}</div>
  <div><h1>${esc(p.nome)}</h1><p>${situacao(p)}<br><span class="placar">${placar(p)}</span></p>
  ${atributos(p,[],true)}
  <div class="linha"><button class="forte" data-a="chamar" data-id="${id}">Levar para o duelo</button><button data-a="copiarFicha" data-id="${id}">Copiar ficha</button>${p.novo?`<button data-a="linkar" data-id="${id}">Enviar link da ficha</button>`:''}</div>
  <dl class="dons">${dom('Raça',1,p.raca)}${dom('Poder',0,p.poder)}${p.passivas.map(x=>dom('Passiva',2,x)).join('')}${dom('Artefato',3,p.artefato)}</dl>
  ${p.destaque?`<h3>Em combate</h3><p>${esc(p.destaque)}</p>`:''}
  ${p.historia?`<details><summary>Trajetória (conta resultados)</summary><p>${esc(p.historia)}</p></details>`:''}
  ${relacoes(p)}
  ${p.lutas.length?`<h2>Batalhas</h2><ul class="lutas">${p.lutas.map(b=>`<li><a href="#/batalha/${b.id}"><span>${b.n}. ${esc(b.titulo)}</span><span class="placar">${!b.vencedores.length?'Empate':b.vencedores.includes(id)?(b.anulada?'Vitória anulada':'Vitória'):'Derrota'}</span></a></li>`).join('')}</ul>`:''}
  ${p.novo&&editavel?`<details><summary>Editar</summary><label>Nome<input id="ed-nome" maxlength="64" value="${esc(p.nome)}"></label><label>Nas histórias, tratar como<select id="ed-gen">${opcoes([['m','Ele'],['f','Ela']],genero(p))}</select></label><label>História<textarea id="ed-hist" rows="5" maxlength="4000">${esc(p.historia)}</textarea></label><div class="linha"><button class="forte" data-a="salvarP" data-id="${id}">Salvar</button><button data-a="excluirP" data-id="${id}">Excluir personagem</button></div></details>`:''}
  </div></article>${vizinhos(id)}`}};
/* Quem derrubou quem e quem lutou junto, tirado das batalhas */
function relacoes(p){
  const derrubou=[],caiu=[],junto=[];
  for(const b of p.lutas){
    for(const[v,a]of b.quedas||[]){if(a===p.id)derrubou.push(v);if(v===p.id)caiu.push(a)}
    for(const d of b.duplas||[])if(d.includes(p.id))junto.push(...d.filter(x=>x!==p.id));
  }
  const g=[['Derrubou',derrubou],['Caiu diante de',caiu],['Lutou ao lado de',junto]].filter(x=>x[1].length);
  return g.length?`<h2>Relações</h2><div class="relacoes">${g.map(([t,l])=>`<div><h3>${t}</h3><div class="fila">${[...new Set(l)].map(x=>cartao(pessoa(x),true)).join('')}</div></div>`).join('')}</div>`:'';
}
function vizinhos(id){
  const l=[...P.values()],i=l.findIndex(p=>p.id===id),a=l[i-1],b=l[i+1];
  return`<div class="passo">${a?`<a class="bt" href="#/personagem/${a.id}">Anterior: ${esc(a.nome)}</a>`:'<span></span>'}${b?`<a class="bt" href="#/personagem/${b.id}">Próximo: ${esc(b.nome)}</a>`:''}</div>`;
}
const nada=(t,s)=>`<h1>${t}</h1><p class="guia">${s}</p><a class="bt" href="#/">Ir para o Hall</a>`;

PAG.recebida={menu:'roleta',titulo:()=>'Ficha recebida',html(d){
  const o=lerLink(d);if(!o)return nada('Este link está incompleto.','Peça para copiarem o link da ficha de novo.');
  const p={id:'recebida',nome:o.nome,raca:cat(1)[o.valores[1]-1][0],poder:cat(0)[o.valores[0]-1][0],passivas:[cat(2)[o.valores[2]-1][0]],artefato:cat(3)[o.valores[3]-1][0],atributos:o.valores.slice(4),semente:semente(o.valores),estreia:999};
  return`<h1>${esc(p.nome)}</h1><p class="guia">Alguém enviou esta ficha para você. Guarde para usar nas batalhas deste aparelho.</p><div class="ficha"><div>${arte(p)}</div><div>${atributos(p,[],true)}<dl class="dons">${[['Raça',1,p.raca],['Poder',0,p.poder],['Passiva',2,p.passivas[0]],['Artefato',3,p.artefato]].map(([r,i,n])=>`<div><dt>${r}</dt><dd><b>${esc(n)}</b><p>${esc(efeito(i,n))}</p></dd></div>`).join('')}</dl><button class="forte" data-a="receber" data-d="${esc(d)}">Guardar personagem</button></div></div>`}};

/* Roleta */
const rol={v:Array(8).fill(0),fixo:Array(8).fill(false),nome:'',casa:0,rot:0,girando:false,pular:null};
PAG.roleta={titulo:'Roleta',html(){return`<h1>Roleta</h1><p class="guia">Sorteie uma ficha inteira ou gire uma categoria por vez. Fixe o que quiser manter antes de girar de novo.</p>
  <div class="mesa"><div><div class="roda" id="roda"><svg id="disco" viewBox="0 0 300 300" aria-hidden="true"></svg><div class="miolo" id="miolo"></div></div><div class="saiu" id="saiu" aria-live="polite"></div>
  <div class="linha" style="justify-content:center"><button class="forte" id="girar" data-a="girarTudo">Girar ficha completa</button><button id="girar1" data-a="girarUma"></button></div></div>
  <div><div class="nascendo"><div id="nasce"></div><label>Nome do personagem<input id="r-nome" data-i="rnome" maxlength="64" value="${esc(rol.nome)}" placeholder="Dê um nome ao lutador"><span class="ajuda" style="display:block;margin-top:8px">O retrato se forma com a raça, o poder e o artefato sorteados.</span></label></div><div class="casas" id="casas"></div>
  <div class="linha"><button class="forte" data-a="guardar">Guardar personagem</button><button data-a="copiarRolagem">Copiar ficha</button><button class="liso" data-a="zerar">Começar outra</button></div></div></div>
  <h2>Personagens novos</h2><div id="novos"></div>`},
  depois(){rol.girando=false;disco();casas();const l=nossos();$('novos').innerHTML=l.length?`<div class="fila">${l.map(cartao).join('')}</div><p style="margin-top:16px"><button data-a="copiarNovos">Copiar todas as fichas</button></p><p class="ajuda">Ficam guardados neste aparelho. Para seu amigo ver, use <a href="#/compartilhar">Compartilhar</a>.</p>`:'<div class="vazio">Os personagens que vocês guardarem aparecem aqui.</div>'}};
function disco(){
  const m=TETO[rol.casa],a=Math.PI/m,x=146*Math.sin(a),y=146*Math.cos(a);let s='';
  for(let j=0;j<m;j++)s+=`<g transform="translate(150 150) rotate(${360*j/m})"><path d="M0 0L${-x} ${-y}A146 146 0 0 1 ${x} ${-y}Z" fill="${j%2?'#2c2759':'#3d3578'}"/><text y="-127" text-anchor="middle" fill="#f4efe2" font-family="Alegreya Sans" font-weight="500" font-size="${m>30?11:15}" style="font-variant-numeric:lining-nums">${j+1}</text></g>`;
  const d=$('disco');d.innerHTML=s+'<circle cx="150" cy="150" r="147" fill="none" stroke="#ffc24d" stroke-width="2.5"/>';d.style.transition='none';rol.rot=-360*(Math.max(1,rol.v[rol.casa])-1)/m;d.style.transform=`rotate(${rol.rot}deg)`;d.getBoundingClientRect();d.style.transition='';mostraCasa();
}
function mostraCasa(){
  const i=rol.casa,n=rol.v[i];$('miolo').textContent=n||'?';$('girar1').textContent='Girar só '+CASAS[i];
  $('saiu').innerHTML=n?(i<4?`<b>${esc(cat(i)[n-1][0])}</b><p>${esc(cat(i)[n-1][1])}</p>`:`<b>${CASAS[i]} ${n}</b>`):`<b>${CASAS[i]}</b><p>De 1 a ${TETO[i]}</p>`;
}
function casas(){
  const nv=rol.v,pr=nv[1]&&{id:'r',nome:'Personagem em criação',raca:cat(1)[nv[1]-1][0],poder:nv[0]?cat(0)[nv[0]-1][0]:'',artefato:nv[3]?cat(3)[nv[3]-1][0]:'',semente:semente(nv)};
  $('nasce').innerHTML=pr?arte(pr):'<div class="arte sem" role="img" aria-label="Aguardando a raça"><span class="eclipse"></span></div>';
  $('casas').innerHTML=CASAS.map((c,i)=>{const n=rol.v[i];return`<div class="casa ${i===rol.casa?'vez':''}"><span>${c}</span><button class="liso" style="text-align:left;text-decoration:none;color:inherit" data-a="casa" data-v="${i}" aria-label="Mostrar ${c} na roda"><b>${n?(i<4?`${n}. ${esc(cat(i)[n-1][0])}`:`${n} <small class="rk">rank ${rank(n)}</small>`):'Sortear'}</b></button><button data-a="fixar" data-v="${i}" aria-pressed="${rol.fixo[i]}" ${n?'':'disabled'}>${rol.fixo[i]?'Fixado':'Fixar'}</button></div>`}).join('');
}
const calmo=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
function espera(ms){return new Promise(r=>{const t=setTimeout(fim,ms);function fim(){clearTimeout(t);rol.pular=null;r()}rol.pular=fim})}
async function gira(lista){
  if(rol.girando)return;
  const alvo=lista.filter(i=>!rol.fixo[i]);if(!alvo.length)return avisa('Solte alguma categoria para girar.');
  rol.girando=true;let salta=false;$('girar1').disabled=true;const g=$('girar');
  if(alvo.length>1){g.textContent='Pular animação';g.dataset.a='pularGiro'}else g.disabled=true;
  rol.apressa=()=>{salta=true;rol.pular?.()};
  const vivo=()=>location.hash==='#/roleta'&&$('disco');
  for(const i of alvo){
    const n=sorte(TETO[i]);
    if(!vivo()||salta||calmo()){rol.v[i]=n;rol.casa=i;continue}
    rol.casa=i;disco();casas();$('miolo').textContent='';$('saiu').innerHTML=`<b>${CASAS[i]}</b>`;$('roda').classList.remove('caiu');
    const dur=alvo.length>1?750:1500;$('roda').style.setProperty('--giro',dur+'ms');
    rol.rot=Math.ceil(rol.rot/360)*360+(alvo.length>1?720:1440)-360*(n-1)/TETO[i];$('disco').style.transform=`rotate(${rol.rot}deg)`;
    await espera(dur+30);rol.v[i]=n;if(!vivo())continue;
    mostraCasa();casas();$('roda').classList.add('caiu');if(!salta&&alvo.length>1)await espera(520);
  }
  rol.girando=false;if(!vivo())return;
  g.textContent='Girar ficha completa';g.dataset.a='girarTudo';g.disabled=false;$('girar1').disabled=false;$('roda').classList.remove('caiu');disco();casas();
}
const rolagem=()=>valoresOk(rol.v)?{nome:$('r-nome').value.trim(),valores:[...rol.v]}:null;
const deValores=o=>({id:'x',nome:o.nome||'Sem nome',raca:cat(1)[o.valores[1]-1][0],poder:cat(0)[o.valores[0]-1][0],passivas:[cat(2)[o.valores[2]-1][0]],artefato:cat(3)[o.valores[3]-1][0],atributos:o.valores.slice(4),estreia:999});

/* Duelo */
const LUGAR=['Um farol abandonado','Uma estação de trem subterrânea','Um circo desmontado','Uma biblioteca infinita','Um navio-prisão','Uma feira noturna deserta','Um observatório no pico de uma montanha','Uma represa rachada','Um cemitério de satélites','Uma catedral de corais','Uma mina de sal','Um cassino flutuante','Um templo de areia','Uma usina de vidro','Um estádio coberto de mata','Uma ponte entre dois vulcões','Um aquário gigante','Uma vila congelada no tempo','Um labirinto de espelhos','Um aeroporto engolido pelo deserto'];
const CONDICAO=['com neblina que esconde tudo a três metros','onde a gravidade muda a cada poucos minutos','alagando aos poucos','sob chuva de granizo','com o chão cedendo a cada impacto','no escuro quase total','tomado por plantas carnívoras','com ventos que arrastam quem estiver no alto','sob um eclipse que dura a luta inteira','cercado por lava','com máquinas antigas voltando a funcionar','onde todo som ecoa e confunde','coberto de gelo fino','com o teto desabando em partes'];
const duelo={quem:[],formato:'Todos contra todos',arena:'',extra:'',historia:true,palpites:[],fim:'morte',modos:{}};
const MODO={decide:['Vocês decidem','A luta para nas encruzilhadas, e vocês escolhem.'],caos:['Aleatoriedades','Qualquer coisa pode aparecer e mudar a luta.'],energia:['Energia desconhecida','De 1 a 10 bênçãos sorteadas para cada um. As absurdas costumam cobrar.'],chefe:['Contra a Entidade','Todos juntos contra um ser cósmico.'],embaralha:['Fichas embaralhadas','Poder, passiva e artefato novos, só nesta luta.'],zebra:['Vale a zebra','Atributos mais próximos. O fraco tem chance.']},MODO_BIT={caos:1,energia:2,chefe:4,embaralha:8,zebra:16,decide:32};
const abasLink=(l,v)=>`<div class="abas" style="margin:18px 0 24px">${l.map(([k,t])=>`<a href="#/${k}" ${k===v?'aria-current="page"':''}>${t}</a>`).join('')}</div>`;
const ABAS_DUELO=[['duelo','Montar duelo'],['torneio','Torneio']],ABAS_BATALHA=[['batalhas','Relatos'],['recordes','Recordes']];
PAG.duelo={titulo:'Duelo',html(){return`<h1>Duelo</h1>${abasLink(ABAS_DUELO,'duelo')}<p class="guia">Escolha os lutadores e a arena. O site decide a luta pelas fichas e conta a história, capítulo por capítulo.</p>
  <div class="linha"><select data-i="entra" aria-label="Adicionar lutador" style="width:min(360px,100%)">${escolha()}</select><button data-a="desafiante">Sortear um campeão</button></div><div id="ringue"></div>
  <div class="tres"><label>Formato<select data-i="formato">${opcoes(['Todos contra todos','Duplas'].map(x=>[x,x]),duelo.formato)}</select></label><label>A luta vai até<select data-i="fimLuta">${opcoes([['morte','A morte'],['rendicao','A rendição']],duelo.fim)}</select></label><label>Arena<span class="linha" style="flex-wrap:nowrap;margin-top:5px"><input id="arena" data-i="arena" maxlength="240" value="${esc(duelo.arena)}" placeholder="Escreva ou sorteie"><button data-a="arena">Sortear</button></span></label></div>
  <fieldset class="modos"><legend>Modos</legend><div>${Object.entries(MODO).map(([k,[n,t]])=>`<label><input type="checkbox" data-i="modo" data-v="${k}" ${duelo.modos[k]?'checked':''}><span><b>${n}</b>${t}</span></label>`).join('')}</div><button class="liso" data-a="modoSurpresa">Me surpreenda</button></fieldset>
  <div class="linha"><button class="forte" data-a="simular">Simular batalha</button><button data-a="verChances">Ver chances</button></div><div id="chances" aria-live="polite"></div>
  <fieldset class="palpites" style="margin-top:24px"><legend>Palpites</legend><p class="ajuda">Cada um aposta antes da luta. Os acertos entram em Recordes quando a batalha for registrada.</p><div id="palpites"></div></fieldset>
  <h2>Narrar no chat</h2><p class="guia">Para uma luta com regras próprias, copie o pedido e cole no chat que narra as batalhas de vocês.</p>
  <label>Contexto ou regras especiais<textarea data-i="extra" rows="3" maxlength="3000" placeholder="Ex.: Tyranus ainda está sem o olho direito. Quem vencer ganha uma passiva nova.">${esc(duelo.extra)}</textarea></label>
  <label class="marca-ok"><input type="checkbox" data-i="comhist" ${duelo.historia?'checked':''}>Incluir a trajetória de cada lutador no pedido</label>
  <div class="linha"><button data-a="copiarPedido">Copiar pedido da batalha</button><button data-a="registrarDuelo">Registrar resultado</button></div>
  <details class="pedido" style="margin-top:16px"><summary>Ver o pedido</summary><textarea id="pedido" rows="16" readonly aria-label="Pedido da batalha"></textarea></details>`},
  depois(){ringue()}};
function escolha(){
  const g=[['Hall',p=>p.hall],['Novos',p=>p.novo&&!p.hall&&p.situacao!=='morto'],['Outros vivos',p=>p.situacao==='vivo'&&!p.hall&&!p.novo],['Destino incerto',p=>p.situacao==='incerto'&&!p.novo],['Mortos',p=>p.situacao==='morto']];
  return'<option value="">Adicionar lutador</option>'+g.map(([n,f])=>{const l=[...P.values()].filter(p=>f(p)&&!duelo.quem.includes(p.id)).sort((a,b)=>a.nome.localeCompare(b.nome,'pt'));return l.length?`<optgroup label="${n}">${opcoes(l.map(p=>[p.id,p.nome]))}</optgroup>`:''}).join('');
}
function ringue(){
  duelo.quem=duelo.quem.filter(id=>P.has(id));
  const l=duelo.quem.map(pessoa),tot=p=>p.atributos.map((a,i)=>a+bonus(p)[i]),max=[0,1,2,3].map(i=>Math.max(...l.map(p=>tot(p)[i])));
  $('ringue').innerHTML=l.length?`<div class="ringue">${l.map((p,k)=>`<div class="canto">${arte(p,'mudo')}<button class="tirar" data-a="tirar" data-id="${p.id}" aria-label="Tirar ${esc(p.nome)}">Tirar</button><div class="corpo">${duelo.formato==='Duplas'?`<div class="dupla">Dupla ${Math.floor(k/2)+1}</div>`:''}<h3><a href="#/personagem/${p.id}" style="color:inherit">${esc(p.nome)}</a></h3><div>${esc(p.poder)}</div>${atributos(p,l.length>1?max.map((m,i)=>tot(p)[i]===m):[])}</div></div>`).join('')}</div>${l.length>1?'<p class="ajuda">Em dourado, o maior valor de cada atributo já com o bônus do artefato. A soma não prevê o vencedor.</p>':''}${encontros(duelo.quem)}`:'<div class="vazio" style="margin:18px 0">Adicione pelo menos dois lutadores.</div>';
  document.querySelector('[data-i=entra]').innerHTML=escolha();$('chances').innerHTML='';palpites();pedido();
}
function encontros(q){
  const l=B.filter(b=>q.filter(x=>b.participantes.includes(x)).length>1);
  return l.length&&q.length>1?`<p>Já estiveram na mesma arena: ${junta(l.map(b=>`<a href="#/batalha/${b.id}">${esc(b.titulo)}</a>`))}.</p>`:'';
}
function palpites(){
  duelo.palpites=duelo.palpites.filter(p=>!p.em||duelo.quem.includes(p.em));
  $('palpites').innerHTML=duelo.palpites.map((p,i)=>`<div class="palpite"><input data-i="palpiteQuem" data-n="${i}" maxlength="30" value="${esc(p.quem)}" placeholder="Seu nome" aria-label="Quem aposta"><select data-i="palpiteEm" data-n="${i}" aria-label="Aposta em"><option value="">Aposta em quem?</option>${opcoes(duelo.quem.map(x=>[x,pessoa(x).nome]),p.em)}</select><button class="liso" data-a="tiraPalpite" data-n="${i}">Tirar</button></div>`).join('')+(duelo.palpites.length<8?'<button data-a="novoPalpite">Adicionar palpite</button>':'');
}
function falta(){
  if(duelo.quem.length<2)return'Adicione pelo menos dois lutadores.';
  if(duelo.formato==='Duplas'&&(duelo.quem.length<4||duelo.quem.length%2))return'Duplas precisam de 4, 6 ou mais lutadores em número par.';
  return'';
}
function pedido(){
  const l=duelo.quem.map(pessoa),d=duelo.formato==='Duplas';
  const t=`Narre uma batalha das Crônicas do Eclipse entre os personagens abaixo.

FORMATO: ${d?'duplas. '+l.reduce((a,p,i)=>(i%2?a[a.length-1]+=' e '+p.nome:a.push(`Dupla ${i/2+1}: ${p.nome}`),a),[]).join('; '):l.length===2?'duelo':'todos contra todos'}
ARENA: ${duelo.arena||'aleatória, criada por você'}
${duelo.extra.trim()?`CONTEXTO E REGRAS ESPECIAIS: ${duelo.extra.trim()}\n`:''}
FICHAS (atributos de 1 a 20)

${l.map(p=>textoFicha(p,duelo.historia)).join('\n\n')}

REGRAS
- Conte como uma história cinematográfica, com capítulos, diálogos, reviravoltas, desgaste e lesões. Use o ambiente e os poderes ao máximo.
- Use os atributos com justiça. Força é impacto, Resistência é tolerância a dano, Velocidade é deslocamento e reação, QI é planejamento e criatividade. Some o bônus do artefato quando houver.
- Respeite os limites descritos em cada poder. Não invente poderes para salvar alguém e não favoreça ninguém.
- A luta vai até a ${duelo.fim==='morte'?'morte':'rendição, sem mortes'}, salvo se o contexto disser outra coisa. Alianças e traições podem acontecer se fizerem sentido.
- Não entregue o resultado nos títulos dos capítulos. Revele o vencedor só no fim e explique tecnicamente por que venceu.
- Termine dizendo quem venceu, quem morreu, quem sobreviveu e em que estado.`;
  if($('pedido'))$('pedido').value=t;return t;
}

/* Simulação: a luta inteira cabe no endereço, então o mesmo link conta a mesma história */
const genero=p=>p.genero||(/Harpia|Sereia/.test(p.raca)?'f':'m');
const b64=o=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const deB64=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
const codigo=(quem,arena,duplas,fim,modos={})=>b64([quem.map(id=>{const p=P.get(id);return p.novo?[id,p.nome,genero(p),...p.valores]:id}),arena,duplas?1:0,fim==='rendicao'?1:0,sorte(4294967295),Object.keys(MODO_BIT).reduce((s,k)=>s+(modos[k]?MODO_BIT[k]:0),0)]);
function lerSim(s){
  try{
    const[l,arena,d,r,n,mb=0,es=[]]=deB64(s);if(!Number.isInteger(mb)||!Array.isArray(es)||es.length>16||es.some(x=>!Number.isInteger(x)||x<0||x>9))return null;if(!Array.isArray(l)||l.length<2||l.length>16||!Number.isInteger(n))return null;
    const quem=l.map(e=>{if(typeof e==='string')return P.get(e);const[id,nome,g,...v]=e;if(!idOk(id)||!valoresOk(v)||!txt(nome,64).trim())return null;return P.get(id)||{...deValores({nome:txt(nome,64).trim(),valores:v}),id,genero:g==='f'?'f':'m',semente:semente(v),valores:v,novo:true,visita:true,situacao:'vivo',lutas:[],v:0}});
    if(quem.some(p=>!p)||new Set(quem.map(p=>p.id)).size<quem.length||d&&(quem.length<4||quem.length%2))return null;
    return{quem,arena:txt(arena,240),duplas:!!d,fim:r?'rendicao':'morte',semente:n,modos:Object.fromEntries(Object.entries(MODO_BIT).filter(([,b])=>mb&b).map(([k])=>[k,true])),escolhas:es};
  }catch{return null}
}
const paraSim=p=>{const u=p.lutas.at(-1);return{id:p.id,nome:p.nome,raca:p.raca,poder:p.poder,passivas:p.passivas,artefato:p.artefato,atributos:p.atributos,bonus:bonus(p),g:genero(p),situacao:p.situacao,hall:p.hall,novo:p.novo,ultima:u&&{titulo:u.titulo,venceu:u.vencedores.includes(p.id),empate:!u.vencedores.length}}};
const passado=()=>B.flatMap(b=>[...(b.duplas||[]).map(d=>({a:d[0],b:d[1],tipo:'dupla',titulo:b.titulo})),...(b.quedas||[]).map(([v,a])=>({a,b:v,tipo:'queda',titulo:b.titulo}))]);
const elenco=quem=>[...P.values()].filter(p=>!p.novo&&!quem.some(q=>q.id===p.id)).map(paraSim);
let sim=null;const lidos=new Map();
PAG.simulacao={menu:'duelo',titulo:'Simulação',html(s){
  const o=lerSim(s);if(!o)return nada('Esta simulação não abre neste aparelho.','O link pode estar incompleto, ou falta aqui um dos lutadores.');
  if(sim?.s!==s)sim={s,...o,r:Simulador.conta(o.quem.map(paraSim),{arena:o.arena,duplas:o.duplas,fim:o.fim,modos:o.modos,escolhas:o.escolhas,elenco:elenco(o.quem),passado:passado()},o.semente)};
  return`<div class="leitura sim"><div><h1>${esc(sim.r.titulo)}</h1><p class="guia">Simulação. ${o.modos.chefe?'Contra a Entidade':o.duplas?'Duplas':o.quem.length===2?'Duelo':'Todos contra todos'}, até a ${o.fim==='morte'?'morte':'rendição'}.${Object.keys(o.modos).filter(k=>k!=='chefe').length?` ${junta(Object.keys(MODO).filter(k=>o.modos[k]&&k!=='chefe').map(k=>MODO[k][0]))}.`:''} Nada muda no Hall até a batalha ser registrada.</p>
  <div class="relato" id="relato"></div><div id="segue"></div></div><aside class="vidas" id="vidas" aria-label="Vida dos lutadores"></aside></div>`},
  depois(){
    if(!$('vidas'))return;
    try{main.style.setProperty('--letra',localStorage.getItem('eclipse.letra')||1)}catch{}
    mostraSim(lidos.get(sim.s)||2);
  }};
function mostraSim(n){
  const r=sim.r,c=r.capitulos,ultimo=c.length-1;if(!r.pend&&n>=ultimo||n>c.length)n=c.length;   // o epílogo e o resultado aparecem juntos
  lidos.set(sim.s,n);
  $('relato').innerHTML=c.slice(0,n).map((x,i)=>`<section id="sc${i}" tabindex="-1">${x.titulo?`<h2>${esc(x.titulo)}</h2>`:''}${marca(x.texto)}</section>`).join('');
  vidaSim();
  if(n<c.length){$('segue').innerHTML=`<div class="linha" style="margin-top:26px"><button class="forte" data-a="proximoCap">Próximo capítulo</button><button data-a="tudoSim">${r.pend?'Ir até a próxima decisão':'Mostrar até o fim'}</button></div>`;return}
  if(r.pend){
    const p=pessoaSim(r.pend.quem);
    $('segue').innerHTML=`<div class="decisao"><div class="quem">${arte(p,'mudo')}<div><span>Decisão ${r.pend.k+1}</span><h2>${esc(r.pend.pergunta)}</h2></div></div>${r.pend.ops.map((o,i)=>`<button data-a="decide" data-v="${i}"><b>${esc(o.n)}</b><span>${esc(o.r)}</span></button>`).join('')}<button class="liso" data-a="decide" data-v="?">Deixar o destino escolher</button></div>`;return}
  const t=!sim.modos.chefe&&sim.quem.length===2&&lutaPendente(sim.quem.map(p=>p.id));
  $('segue').innerHTML=`${r.escolhas.length?`<div class="escolhas"><h2>E se tivesse sido diferente?</h2><p class="ajuda">Volte a uma encruzilhada e troque a escolha. O começo continua igual, e o resto da luta se reescreve.</p><ol>${r.escolhas.map(x=>`<li><p><b>${esc(x.quem)}</b>: ${esc(x.ops[x.feita].n.toLowerCase())}</p><div class="linha">${x.ops.map((o,i)=>i===x.feita?'':`<button data-a="ese" data-k="${x.k}" data-v="${i}">${esc(o.n)}</button>`).join('')}</div></li>`).join('')}</ol></div>`:''}
  <div class="depois"><h2>E agora?</h2><div class="linha"><button class="forte" data-a="registraSim">Registrar esta batalha</button>${t&&r.vencedores.length===1?`<button data-a="avancaSim">Avançar ${esc(pessoaSim(r.vencedores[0]).nome)} no torneio</button>`:''}<button data-a="outraSim">Simular outra vez</button><button data-a="linkSim">Enviar link</button></div>
  <p class="ajuda">${Object.values(r.destinos).includes('morto')?'Registrar torna oficial: quem morreu aqui passa a constar como morto.':'Registrar leva a batalha para a lista e atualiza vitórias e derrotas.'}${sim.modos.energia||sim.modos.embaralha?' As fichas continuam como eram.':''} O link conta esta mesma história para quem abrir.</p>
  <div class="linha"><button class="liso" data-a="copiaSim">Copiar história</button><button class="liso" data-a="ampliaSim">Copiar para o chat ampliar</button></div></div>`;
}
/* A barra mostra como cada um entrou no capítulo aberto, para não entregar quem cai nele. Visitas só aparecem depois de chegar. */
function vidaSim(){
  const r=sim.r,c=r.capitulos,n=lidos.get(sim.s),v=n>=c.length?r.vidaAgora||c.at(-1).vida:c[n-2].vida;
  $('vidas').innerHTML=r.vidas.map((x,i)=>{
    if(x.visita&&(v[i]===undefined||n<=x.desde))return'';
    const h=v[i]??1,p=x.ent?null:pessoaSim(x.rosto)||pessoa(x.rosto);
    return`<div class="vida ${h<=0?'morto':h<.3?'fraca':''} ${x.ent?'ente':''}" style="--vida:${Math.round(Math.max(0,h)*100)}%" title="${h<=0?'Fora da luta':Math.round(h*100)+'% de vida'}">${p?arte(p,'mudo'):'<div class="arte sem"><span class="eclipse"></span></div>'}<div><b>${esc(x.nome)}</b><i></i></div></div>`}).join('');
}
const comEscolhas=(e,semente)=>{const d=deB64(sim.s);return b64([...d.slice(0,4),semente??d[4],d[5]||0,e])};
const pessoaSim=id=>sim.quem.find(p=>p.id===id);
function lutaPendente(ids){if(tor)for(let r=0;r<rodadas();r++)for(let i=0;i<tor.quem.length/2**(r+1);i++)if(!tor.v[r]?.[i]&&lutaT(r,i).every(x=>x&&ids.includes(x)))return[r,i];return null}
function chances(){
  const l=duelo.quem.map(pessoa),d=duelo.formato==='Duplas'&&!duelo.modos.chefe,c=Simulador.chances(l.map(paraSim),{arena:duelo.arena||'',duplas:d,fim:duelo.fim,modos:duelo.modos,elenco:elenco(l)},400);
  const g=d?l.filter((_,i)=>i%2===0).map((p,i)=>[p.nome+' e '+l[i*2+1].nome,c.p[i*2]]):l.map((p,i)=>[p.nome,c.p[i]]);
  $('chances').innerHTML=`<div class="chances"><h3>Chances nesta arena</h3>${g.sort((a,b)=>b[1]-a[1]).map(([n,x])=>`<div class="media"><span>${esc(n)}</span><i style="width:${Math.max(.5,x*100)}%"></i><b>${x>0&&x<.01?'<1':Math.round(x*100)}%</b></div>`).join('')}<p class="ajuda">Resultado de 400 lutas simuladas com estas fichas, sem contar a história. Quem tem pouca chance ainda pode ganhar.${duelo.modos.chefe?' Vencer aqui é sobreviver à queda da Entidade.':''}${c.empate>=.005?` Em ${Math.round(c.empate*100)}% das vezes, ninguém venceu.`:''}</p></div>`;
}

/* Registrar batalha */
let reg=null;
PAG.registrar={menu:'batalhas',titulo:'Registrar batalha',html(id){
  const b=id&&batalha(id);
  if(b?.nova)reg={...b,texto:b.colado||''};
  else if(!reg||reg.id)reg={participantes:duelo.quem.filter(x=>P.has(x)),vencedores:[],destinos:{},passivas:{},titulo:'',arena:duelo.arena,formato:duelo.formato==='Duplas'?'Duplas':duelo.quem.length===2?'Duelo':'Todos contra todos',desfecho:'',texto:'',quedas:[],palpites:duelo.palpites.filter(p=>p.quem.trim()&&p.em)};
  reg.quedas??=[];reg.palpites??=[];
  return`<h1>${reg.id?'Editar batalha':'Registrar batalha'}</h1><p class="guia">O Hall, as vitórias e os mortos se atualizam sozinhos com o que você marcar aqui.</p>
  <div class="dois"><label>Título<input id="g-titulo" maxlength="120" value="${esc(reg.titulo)}" placeholder="Ex.: Santuário das Mil Badaladas"></label><label>Arena<input id="g-arena" maxlength="240" value="${esc(reg.arena)}"></label></div>
  <label>Formato<select id="g-formato">${opcoes(['Todos contra todos','Duelo','Duplas','Torneio em duplas','Contra a Entidade'].map(x=>[x,x]),reg.formato)}</select></label>
  <h3>Quem lutou</h3><div class="destinos" id="destinos"></div>
  <label>Adicionar participante<select data-i="participa" id="participa"></select></label>
  <label>Desfecho em uma frase (opcional)<input id="g-desfecho" maxlength="600" value="${esc(reg.desfecho)}" placeholder="Ex.: Venceu por um triz, com o braço quebrado."></label>
  <label>Relato<textarea id="g-texto" rows="12" placeholder="Cole aqui a história que o chat escreveu.">${esc(reg.texto)}</textarea></label>
  <div class="linha"><button class="forte" data-a="salvarB">Salvar batalha</button><a class="bt" href="#/batalhas">Voltar sem salvar</a></div>`},
  depois(){destinos()}};
function destinos(){
  $('destinos').innerHTML=reg.participantes.map(pessoa).map(p=>`<div class="destino">${arte(p,'mudo')}<div><b>${esc(p.nome)}</b> <button class="liso" data-a="sai" data-id="${p.id}" aria-label="Tirar ${esc(p.nome)}">Tirar</button></div><label class="marca-ok"><input type="checkbox" data-i="venceu" data-id="${p.id}" ${reg.vencedores.includes(p.id)?'checked':''}>Venceu</label><label><select data-i="destino" data-id="${p.id}" aria-label="Como ${esc(p.nome)} terminou">${opcoes([['','Terminou como?'],['vivo','Vivo'],['morto','Morto'],['incerto','Destino incerto']],reg.destinos[p.id]||'')}</select></label><label><select data-i="ganhou" data-id="${p.id}" aria-label="Passiva ganha por ${esc(p.nome)}"><option value="">Nenhuma passiva nova</option><option value="?">Sortear passiva</option>${opcoes(cat(2).map(c=>[c[0],'Ganhou '+c[0]]),reg.passivas[p.id]||'')}</select></label><label><select data-i="queda" data-id="${p.id}" aria-label="Quem derrubou ${esc(p.nome)}"><option value="">Ninguém derrubou</option>${opcoes(reg.participantes.filter(x=>x!==p.id).map(x=>[x,'Derrubado por '+pessoa(x).nome]),(reg.quedas.find(q=>q[0]===p.id)||[])[1]||'')}</select></label></div>`).join('')||'<div class="vazio">Adicione quem participou da luta.</div>';
  $('participa').innerHTML='<option value="">Escolher</option>'+opcoes([...P.values()].filter(p=>!reg.participantes.includes(p.id)).sort((a,b)=>a.nome.localeCompare(b.nome,'pt')).map(p=>[p.id,p.nome]));
}

/* Batalhas */
const bat={q:'',spoiler:false};
let buscaB=new Map();
PAG.batalhas={titulo:'Batalhas',html(){return`<h1>Batalhas</h1>${abasLink(ABAS_BATALHA,'batalhas')}<p class="guia">Os relatos na ordem em que foram narrados.</p>
  <div class="filtros" style="grid-template-columns:1fr auto"><input type="search" data-i="batq" value="${esc(bat.q)}" placeholder="Buscar personagem, arena ou trecho da história" aria-label="Buscar batalha"><a class="bt forte" href="#/registrar">Registrar batalha</a></div>
  <label class="marca-ok"><input type="checkbox" data-i="spoiler" ${bat.spoiler?'checked':''}>Mostrar quem venceu</label><ol class="cronica" id="cronica"></ol>`},
  depois(){buscaB=new Map(B.map(b=>[b.id,norm([b.titulo,b.arena,b.participantes.map(x=>pessoa(x).nome).join(' '),relatoDe(b).replace(/<[^>]+>/g,'')].join(' '))]));listaB()}};
function listaB(){
  const q=norm(bat.q.trim()),l=B.filter(b=>buscaB.get(b.id).includes(q));
  $('cronica').innerHTML=l.map(b=>`<li><span class="num">${b.n}</span><div><h2><a href="#/batalha/${b.id}">${esc(b.titulo)}</a></h2><p>${esc(b.formato)}. ${esc(b.arena)}</p>${bat.spoiler?`<p class="venceu">${resultado(b)}</p>`:''}</div><div class="rostos" aria-hidden="true">${b.participantes.map(x=>arte(pessoa(x),'mudo '+(b.participantes.length>4?'pq':''))).join('')}</div></li>`).join('')||'<li class="vazio" style="display:block">Nenhuma batalha com esse termo.</li>';
}
const resultado=b=>b.vencedores.length?`${b.vencedores.length>1?'Venceram':'Venceu'} ${junta(b.vencedores.map(x=>esc(pessoa(x).nome)))}.`:'Empate.';
PAG.batalha={menu:'batalhas',titulo:id=>batalha(id)?.titulo||'Batalha',html(id){
  const b=batalha(id);if(!b)return nada('Esta batalha não está neste aparelho.','Importe o arquivo em <a href="#/compartilhar">Compartilhar</a>.');
  const i=B.indexOf(b),t=relatoDe(b),antes=!b.colado&&RELATOS[b.id]?.antes;
  return`<div class="leitura"><div><h1>${esc(b.titulo)}</h1><p class="guia">Batalha ${b.n}. ${esc(b.formato)}. ${esc(b.arena)}.</p>
  <div class="fila" style="margin-bottom:22px">${b.participantes.map(x=>cartao(pessoa(x),true)).join('')}</div>
  ${b.id==='19'&&!t?'<p><button data-a="abreFim">Mostrar o que se sabe do desfecho</button></p>':''}
  ${antes?`<details><summary>Pedido original da batalha</summary><div class="relato" style="--letra:.85">${antes}</div></details>`:''}
  ${t?`<div class="linha" style="margin:18px 0"><button data-a="letra" data-v="-1">Letra menor</button><button data-a="letra" data-v="1">Letra maior</button></div><div class="relato" id="relato">${t}</div>`
   :`<div class="vazio"><p>O relato completo desta batalha ainda não está no site.</p><label>Relato<textarea id="colar" rows="7" placeholder="Cole aqui a história que o chat escreveu."></textarea></label><button class="forte" data-a="colar" data-id="${b.id}">Salvar relato</button></div>`}
  <details id="fim" style="margin-top:26px"><summary>Resultado registrado</summary><p>${resultado(b)}${b.desfecho?' '+esc(b.desfecho):''}</p>${b.id==='19'?`<p>${esc(pessoa('tyranus').historia)}</p><p>${esc(pessoa('figamesdasilva').historia)}</p>`:''}${b.passivas&&Object.keys(b.passivas).length?`<p>${Object.entries(b.passivas).map(([k,v])=>`${esc(pessoa(k).nome)} ganhou ${esc(v)}.`).join(' ')}</p>`:''}${b.quedas?.length?`<p>${b.quedas.map(([v,a])=>`${esc(pessoa(a).nome)} derrubou ${esc(pessoa(v).nome)}.`).join(' ')}</p>`:''}${b.palpites?.length?`<p>Palpites: ${b.palpites.map(x=>`${esc(x.quem)} apostou em ${esc(pessoa(x.em).nome)} e ${b.vencedores.includes(x.em)?'acertou':'errou'}`).join('; ')}.</p>`:''}</details>
  ${b.nova?`<div class="linha" style="margin-top:18px"><a class="bt" href="#/registrar/${b.id}">Editar</a><button data-a="excluirB" data-id="${b.id}">Excluir batalha</button></div>`:''}
  <div class="passo">${B[i-1]?`<a class="bt" href="#/batalha/${B[i-1].id}">Anterior: ${esc(B[i-1].titulo)}</a>`:'<span></span>'}${B[i+1]?`<a class="bt" href="#/batalha/${B[i+1].id}">Próxima: ${esc(B[i+1].titulo)}</a>`:''}</div></div>
  <aside class="indice" id="indice" aria-label="Capítulos"></aside></div>`},
  depois(){
    if(!$('indice'))return;
    try{main.style.setProperty('--letra',localStorage.getItem('eclipse.letra')||1)}catch{}
    const c=[...document.querySelectorAll('#relato h1,#relato h2,#relato h3')].filter(h=>!/resultado|vencedor|an[áa]lise|por que terminou/i.test(h.textContent));
    c.forEach((h,i)=>h.id='cap'+i);$('indice').innerHTML=c.map((h,i)=>`<button data-a="cap" data-v="${i}">${esc(h.textContent)}</button>`).join('');
  }};

/* Recordes */
PAG.recordes={menu:'batalhas',titulo:'Recordes',html(){
  const l=[...P.values()].filter(p=>p.lutas.length),top=f=>[...l].sort((a,b)=>f(b)-f(a)||a.estreia-b.estreia).filter(p=>f(p)>0),corta=(f,n=5)=>{const t=top(f),x=t.slice(0,n),u=x.at(-1);return t[n]&&f(t[n])===f(u)&&f(x[0])>f(u)?x.filter(p=>f(p)>f(u)):x};
  const quadro=(t,f,sing,plur)=>{const x=corta(f),m=x[0]?f(x[0]):1;return`<section><h2>${t}</h2><ol class="podio">${x.map(p=>`<li><a href="#/personagem/${p.id}">${arte(p,'mudo')}<span><b>${esc(p.nome)}</b><i style="width:${f(p)/m*100}%"></i></span><em>${f(p)} ${f(p)===1?sing:plur}</em></a></li>`).join('')}</ol></section>`};
  const med=(q,i)=>{let s=0,n=0;for(const b of B)if(b.vencedores.length)for(const x of b.participantes)if(b.vencedores.includes(x)===q&&P.has(x)){s+=P.get(x).atributos[i];n++}return s/n};
  const camp=l.filter(p=>p.v>0),men=i=>{const m=Math.min(...camp.map(p=>p.atributos[i]));return[m,camp.filter(p=>p.atributos[i]===m)]};
  const[mf,qf]=men(0),[mq,qq]=men(3),soma=[...camp].sort((a,b)=>a.atributos.reduce((x,y)=>x+y)-b.atributos.reduce((x,y)=>x+y))[0],cheia=[...B].sort((a,b)=>b.participantes.length-a.participantes.length)[0];
  const racas={};l.forEach(p=>racas[p.raca]=(racas[p.raca]||0)+1);const rmax=Math.max(...Object.values(racas)),nomes=x=>junta(x.map(p=>`<a href="#/personagem/${p.id}">${esc(p.nome)}</a>`));
  const pal={};for(const b of B)for(const x of b.palpites||[]){const k=norm(x.quem),o=pal[k]??={quem:x.quem,ok:0,n:0};o.n++;if(b.vencedores.includes(x.em))o.ok++}
  return`<h1>Recordes</h1>${abasLink(ABAS_BATALHA,'recordes')}<p class="guia">Contas feitas sobre as ${B.length} batalhas. Esta página conta resultados.</p>
  <div class="quadros">${quadro('Quem mais derrubou',p=>p.k,'queda','quedas')}${quadro('Mais vitórias',p=>p.v,'vitória','vitórias')}${quadro('Mais batalhas',p=>p.lutas.length,'luta','lutas')}</div>
  <h2>O que os vencedores têm</h2><p>Média de cada atributo entre quem venceu e quem perdeu.</p>
  <div class="medias">${ATR.map((a,i)=>`<div class="c${i}"><h3>${a}</h3>${[['Venceu',med(true,i)],['Perdeu',med(false,i)]].map(([t,x],j)=>`<div class="media"><span>${t}</span><i style="width:${x*5}%;${j?'opacity:.45':''}"></i><b>${x.toFixed(1).replace('.',',')}</b></div>`).join('')}</div>`).join('')}</div>
  <h2>Curiosidades</h2><ul class="texto"><li>Menor Força a vencer uma batalha: ${mf}, de ${nomes(qf)}.</li><li>Menor QI a vencer uma batalha: ${mq}, de ${nomes(qq)}.</li><li>Campeão com a menor soma de atributos: ${nomes([soma])}, com ${soma.atributos.reduce((x,y)=>x+y)} pontos.</li><li>Arena mais cheia: <a href="#/batalha/${cheia.id}">${esc(cheia.titulo)}</a>, com ${cheia.participantes.length} lutadores.</li><li>${Object.values(racas).filter(x=>x===rmax).length>1?'Raças que mais lutaram':'Raça que mais lutou'}: ${junta(Object.keys(racas).filter(k=>racas[k]===rmax))}, com ${rmax} personagens${Object.values(racas).filter(x=>x===rmax).length>1?' cada':''}.</li></ul>
  <h2>Placar de palpites</h2>${Object.keys(pal).length?`<ul class="texto">${Object.values(pal).sort((a,b)=>b.ok-a.ok||a.n-b.n).map(o=>`<li><b>${esc(o.quem)}</b>: ${o.ok} ${o.ok===1?'acerto':'acertos'} em ${o.n} ${o.n===1?'palpite':'palpites'}</li>`).join('')}</ul>`:'<p>Ninguém apostou ainda. Os palpites são feitos na página <a href="#/duelo">Duelo</a>, antes da luta.</p>'}`}};

/* Torneio */
const CH_T='eclipse.torneio';let tor=null;
try{const t=JSON.parse(localStorage.getItem(CH_T)||'null');if(t&&[4,8,16].includes(t.quem?.length)&&t.quem.every(idOk)&&Array.isArray(t.v))tor={quem:t.quem,v:t.v.map(r=>(Array.isArray(r)?r:[]).map(x=>idOk(x)?x:null)),arenas:t.arenas&&typeof t.arenas==='object'?t.arenas:{}}}catch{}
const gravaT=()=>{try{tor?localStorage.setItem(CH_T,JSON.stringify(tor)):localStorage.removeItem(CH_T)}catch{}};
const rodadas=()=>Math.log2(tor.quem.length);
const lutaT=(r,i)=>r?[tor.v[r-1]?.[i*2]||null,tor.v[r-1]?.[i*2+1]||null]:[tor.quem[i*2],tor.quem[i*2+1]];
const op={tam:'8',grupo:'hall'};
const GRUPO={hall:['Campeões do Hall',p=>p.hall],vivos:['Todos os vivos',p=>p.situacao==='vivo'],novos:['Só personagens novos',p=>p.novo&&p.situacao!=='morto'],todos:['Todo mundo, até os mortos',()=>true]};
PAG.torneio={menu:'duelo',titulo:'Torneio',html(){return`<h1>Torneio</h1>${abasLink(ABAS_DUELO,'torneio')}<div id="torneio"></div>`},depois(){torneio()}};
function torneio(){
  const c=$('torneio');if(!c)return;
  if(!tor){c.innerHTML=`<p class="guia">Sorteie uma chave de mata-mata. Cada luta vai para o Duelo, e o vencedor avança.</p><div class="dois"><label>Lutadores<select data-i="torTam">${opcoes([['4','4, com semifinal e final'],['8','8, a partir das quartas'],['16','16, a partir das oitavas']],op.tam)}</select></label><label>Quem pode entrar<select data-i="torGrupo">${opcoes(Object.entries(GRUPO).map(([k,[n,f]])=>[k,`${n} (${[...P.values()].filter(f).length})`]),op.grupo)}</select></label></div><button class="forte" data-a="sorteiaT">Sortear chave</button>`;return}
  const n=rodadas(),NOME=['Final','Semifinal','Quartas de final','Oitavas de final'],camp=tor.v[n-1]?.[0];
  c.innerHTML=`<p class="guia">Simule cada luta, com os modos que estiverem ligados em Duelo, ou toque em um lutador para marcar que ele venceu. Registrar a batalha também avança a chave. O torneio fica neste aparelho.</p>
  ${camp?`<div class="campeao"><a href="#/personagem/${esc(camp)}">${arte(pessoa(camp),'mudo')}</a><div><h2>${esc(pessoa(camp).nome)} venceu o torneio</h2><p>Pela tradição do Eclipse, o campeão pode ganhar uma passiva nova. Marque o prêmio ao registrar a final.</p></div></div>`:''}
  <div class="chave">${Array.from({length:n},(_,r)=>`<section><h2>${NOME[n-1-r]}</h2><div class="lutas-t">${Array.from({length:tor.quem.length/2**(r+1)},(_,i)=>{const p=lutaT(r,i),v=tor.v[r]?.[i];return`<div class="luta-t">${p.map(id=>id?`<button data-a="venceT" data-r="${r}" data-n="${i}" data-id="${esc(id)}" aria-pressed="${v===id}" class="${v&&v!==id?'caiu':''}">${arte(pessoa(id),'mudo')}<span>${esc(pessoa(id).nome)}</span></button>`:'<div class="espera">A definir</div>').join('')}${p.every(Boolean)&&!v?`<button class="liso" data-a="simulaT" data-r="${r}" data-n="${i}">Simular luta</button><button class="liso" data-a="levaT" data-r="${r}" data-n="${i}">Levar para o duelo</button>`:''}</div>`}).join('')}</div></section>`).join('')}</div>
  <p style="margin-top:24px"><button data-a="fimT">Apagar e sortear outra chave</button></p>`;
}
function venceT(r,i,id){
  const n=rodadas();tor.v[r]??=[];tor.v[r][i]=tor.v[r][i]===id?null:id;
  for(let k=r+1,j=i>>1;k<n;k++,j>>=1){const p=lutaT(k,j);if(tor.v[k]?.[j]&&!p.includes(tor.v[k][j]))tor.v[k][j]=null}   // desfaz o que dependia da troca
  gravaT();
}
function avancaTorneio(b){
  if(!tor||b.vencedores.length!==1||b.participantes.length!==2)return false;
  for(let r=0;r<rodadas();r++)for(let i=0;i<tor.quem.length/2**(r+1);i++){const p=lutaT(r,i);if(p.every(x=>b.participantes.includes(x))&&!tor.v[r]?.[i]){venceT(r,i,b.vencedores[0]);return true}}
  return false;
}

/* Catálogo */
const ctg={aba:0,q:''};
PAG.catalogo={titulo:'Catálogo',html(){return`<h1>Catálogo da roleta</h1><p class="guia" id="dica"></p><div id="abas-cat"></div><div class="filtros" style="grid-template-columns:1fr"><input type="search" data-i="catq" value="${esc(ctg.q)}" placeholder="Buscar número, nome ou efeito" aria-label="Buscar no catálogo"></div><div class="itens" id="itens"></div>`},depois(){catalogo()}};
function catalogo(){
  const i=ctg.aba,q=norm(ctg.q.trim()),usa=n=>[...P.values()].filter(p=>[[p.poder],[p.raca],p.passivas,[p.artefato]][i].some(x=>x===n||n.startsWith(x+' (')));
  $('abas-cat').innerHTML=abas('abaCat',['Poderes','Raças','Passivas','Artefatos'].map((n,k)=>[k,`${n} (${cat(k).length})`]),i);
  $('dica').textContent=['Limites para personagens novos. Recargas sem unidade contam rodadas.','A anatomia permite ações próprias da raça. Os atributos têm prioridade.','Passivas ganhas em eventos se somam à original.','Os bônus podem passar do limite natural de 20.'][i];
  $('itens').innerHTML=cat(i).map(([n,t],k)=>{if(q&&!(/^\d+$/.test(q)?+q===k+1:norm(n+' '+t).includes(q)))return'';const u=usa(n);return`<div class="item"><span class="num">${k+1}</span><div><b>${esc(n)}</b><p>${esc(t.replace(' · — · ',' · '))}</p>${u.length?`<p class="quem">${u.map(p=>`<a href="#/personagem/${p.id}">${esc(p.nome)}</a>`).join(', ')}</p>`:''}</div></div>`}).join('')||'<p>Nenhuma opção encontrada.</p>';
}

/* Universo e regras */
const modelo=id=>$(id).innerHTML;
PAG.universo={titulo:'Universo',html:()=>modelo('t-universo'),depois(){
  main.querySelectorAll('[data-lista]').forEach(e=>e.innerHTML=[...P.values()].filter(p=>p.situacao===e.dataset.lista).map(cartao).join(''));
  main.querySelectorAll('[data-caps]').forEach(e=>{const[a,b]=e.dataset.caps.split('-').map(Number);e.innerHTML=(a===b?'Batalha ':'Batalhas ')+junta(B.filter(x=>x.n>=a&&x.n<=b).map(x=>`<a href="#/batalha/${x.id}" title="${esc(x.titulo)}">${x.n}</a>`))})}};
PAG.regras={titulo:'Regras',html:()=>modelo('t-regras'),depois(){main.querySelector('[data-arquivo]').innerHTML=ARQUIVO}};

/* Compartilhar */
const pacote=()=>JSON.stringify({versao:2,...une(publicado,local)},null,1);
const pendentes=()=>['personagens','batalhas'].reduce((n,t)=>n+local[t].filter(o=>(publicado[t].find(x=>x.id===o.id)?.mod||0)<o.mod).length,0);
PAG.compartilhar={titulo:'Compartilhar',html(){const n=pendentes();return`<h1>Compartilhar</h1><p class="guia">O que vocês criam fica guardado só neste aparelho até alguém publicar.</p>
  <p><b>${n?`${n===1?'1 mudança':n+' mudanças'} ainda sem publicar.`:'Nada pendente. Tudo o que está aqui já está no site.'}</b></p>
  <h2>Publicar para todos</h2><p>Precisa de uma conta do GitHub com acesso ao projeto.</p>
  <ol class="passos"><li>Copie os dados deste aparelho.<br><button class="forte" data-a="copiarPacote" style="margin-top:8px">Copiar dados</button></li><li>Abra o arquivo do site no GitHub, selecione tudo o que está nele e cole por cima.<br><a class="bt" style="margin-top:8px" href="https://github.com/${REPO}/edit/main/dados/novidades.json" target="_blank" rel="noopener">Abrir no GitHub</a></li><li>Toque em Commit changes. Em um ou dois minutos o site muda para todos.</li></ol>
  <h2>Trocar por arquivo</h2><p>Quem não tem acesso ao GitHub pode mandar o arquivo para o outro importar. A importação junta os dados e fica com a versão mais recente de cada item.</p>
  <div class="linha"><button data-a="baixarPacote">Baixar cópia</button><button data-a="importar">Importar arquivo</button></div>
  <h2>Mandar um personagem</h2><p>Abra a ficha de um personagem novo e toque em Enviar link da ficha. O link leva nome e números, sem retrato.</p>`}};
function importa(d){
  if(d?.edicao===1&&Array.isArray(d.grupo))d={personagens:d.grupo.map(o=>({id:novoId('p'),nome:o?.nome,valores:o?.valores,mod:Date.now()}))};  // grupos do site antigo
  const l=limpa(d),n=l.personagens.length+l.batalhas.length;if(!n)return avisa('Este arquivo não tem personagens nem batalhas do Eclipse.');
  const antes=local;local=une(local,l);
  try{localStorage.setItem(CHAVE,JSON.stringify(local))}catch{local=antes;return avisa('Não coube na memória deste navegador.')}
  monta();rota();avisa(n===1?'1 item importado.':n+' itens importados.');
}
function arquivo(tipo,fn){const i=document.createElement('input');i.type='file';i.accept=tipo;i.onchange=()=>i.files[0]&&fn(i.files[0]);i.click()}

/* ---------- Ações ---------- */
const A={
  pular(e,ev){ev.preventDefault();main.focus()},
  quem(e){hall.quem=e.dataset.v;desenhaHall()},
  limpar(){Object.assign(hall,{q:'',raca:'',quem:'todos'});rota()},
  chamar(e){if(!duelo.quem.includes(e.dataset.id))duelo.quem.push(e.dataset.id);location.hash='#/duelo'},
  copiarFicha(e){copia(textoFicha(pessoa(e.dataset.id),true),'Ficha copiada.')},
  async linkar(e){const p=pessoa(e.dataset.id),url=linkFicha(p);if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:p.nome,url});return}catch(x){if(x.name==='AbortError')return}}copia(url,'Link copiado.')},
  retrato(e){arquivo('image/*',async f=>{try{const id=e.dataset.id,at=local.personagens.find(x=>x.id===id)||publicado.personagens.find(x=>x.id===id)||{id};if(grava('personagens',{...at,retrato:await lerImagem(f)})){rota(true);avisa('Retrato salvo neste aparelho.')}}catch{avisa('Não consegui abrir essa imagem. Tente JPG ou PNG.')}})},
  pedirRetrato(e){const p=pessoa(e.dataset.id);copia(`Retrato quadrado em estilo de anime, com traço de tinta forte e cores vivas, busto de frente, fundo escuro com detalhes que lembrem o poder. Personagem: ${p.nome}, ${p.raca} (${efeito(1,p.raca)}) Poder: ${p.poder}. Artefato: ${p.artefato}. Expressão marcante, sem texto na imagem.`,'Pedido copiado. Cole em um gerador de imagens.')},
  salvarP(e){const n=$('ed-nome').value.trim();if(!n)return avisa('Dê um nome ao personagem.');const o=une(publicado,local).personagens.find(x=>x.id===e.dataset.id);if(grava('personagens',{...o,nome:n,genero:$('ed-gen').value,historia:$('ed-hist').value.trim()})){rota(true);avisa('Personagem salvo.')}},
  excluirP(e){const o=une(publicado,local).personagens.find(x=>x.id===e.dataset.id),n=pessoa(o.id).nome;grava('personagens',{id:o.id,removido:true});location.hash='#/';avisa(n+' excluído.','Desfazer',()=>{grava('personagens',o);location.hash='#/personagem/'+o.id;rota()})},
  receber(e){const o=lerLink(e.dataset.d),j=nossos().find(p=>p.nome===o.nome&&p.valores.join()===o.valores.join());if(j){location.hash='#/personagem/'+j.id;return avisa('Você já tinha este personagem.')}const id=novoId('p');if(grava('personagens',{id,...o,criado:Date.now()})){location.hash='#/personagem/'+id;avisa('Personagem guardado.')}},
  girarTudo(){gira([0,1,2,3,4,5,6,7])},girarUma(){gira([rol.casa])},pularGiro(){rol.apressa?.()},
  casa(e){if(rol.girando)return;rol.casa=+e.dataset.v;disco();casas()},
  fixar(e){if(rol.girando)return;const i=+e.dataset.v;rol.fixo[i]=!rol.fixo[i];casas();document.querySelectorAll('[data-a=fixar]')[i].focus()},
  zerar(){if(rol.girando)return;Object.assign(rol,{v:Array(8).fill(0),fixo:Array(8).fill(false),nome:'',casa:0});rota(true)},
  guardar(){if(rol.girando)return;const o=rolagem();if(!o)return avisa('Sorteie as oito categorias antes de guardar.');if(!o.nome){$('r-nome').focus();return avisa('Dê um nome ao personagem.')}const id=novoId('p');if(grava('personagens',{id,...o,criado:Date.now()})){Object.assign(rol,{v:Array(8).fill(0),fixo:Array(8).fill(false),nome:'',casa:0});location.hash='#/personagem/'+id;avisa(o.nome+' guardado neste aparelho.')}},
  copiarRolagem(){if(rol.girando)return;const o=rolagem();o?copia(textoFicha(deValores(o)),'Ficha copiada.'):avisa('Sorteie as oito categorias antes de copiar.')},
  copiarNovos(){copia(nossos().map(p=>textoFicha(p,true)).join('\n\n'),'Fichas copiadas.')},
  tirar(e){duelo.quem=duelo.quem.filter(x=>x!==e.dataset.id);ringue()},
  desafiante(){const l=[...P.values()].filter(p=>p.hall&&!duelo.quem.includes(p.id));if(!l.length)return avisa('Todos os campeões já estão no duelo.');duelo.quem.push(um(l).id);ringue()},
  arena(){duelo.arena=um(LUGAR)+' '+um(CONDICAO);$('arena').value=duelo.arena;pedido()},
  copiarPedido(){const f=falta();f?avisa(f):copia(pedido(),'Pedido copiado. Cole no chat que narra a batalha.')},
  simular(){const f=falta();if(f)return avisa(f);if(duelo.quem.length>12)return avisa('O simulador aceita até 12 lutadores.');if(!duelo.arena.trim())A.arena();location.hash='#/simulacao/'+codigo(duelo.quem,duelo.arena.trim(),duelo.formato==='Duplas',duelo.fim,duelo.modos)},
  verChances(){const f=falta();f?avisa(f):chances()},
  proximoCap(){const n=lidos.get(sim.s);mostraSim(n+1);const e=$('sc'+n);e.focus({preventScroll:true});e.scrollIntoView({behavior:'smooth'})},
  tudoSim(){const n=lidos.get(sim.s);mostraSim(99);$('sc'+n).focus({preventScroll:true})},
  outraSim(){location.hash='#/simulacao/'+comEscolhas([],sorte(4294967295))},
  decide(e){
    const l=sim.r.pend.ops.length,v=e.dataset.v==='?'?sorte(l)-1:+e.dataset.v,s=comEscolhas([...sim.escolhas,v]),n=sim.r.capitulos.length;
    lidos.set(s,n+1);history.replaceState(history.state,'','#/simulacao/'+s);rota(true);const c=$('sc'+Math.min(n,sim.r.capitulos.length-1));if(c){c.focus({preventScroll:true});c.scrollIntoView({behavior:'smooth'})}},
  ese(e){
    const k=+e.dataset.k,x=sim.r.escolhas,s=comEscolhas([...x.slice(0,k).map(y=>y.feita),+e.dataset.v]),n=x[k].cap;
    lidos.set(s,n+1);location.hash='#/simulacao/'+s;setTimeout(()=>$('sc'+n)?.scrollIntoView(),60)},
  modoSurpresa(){const l=Object.keys(MODO),q=sorte(3);duelo.modos={};while(Object.keys(duelo.modos).length<q)duelo.modos[um(l)]=true;document.querySelectorAll('[data-i=modo]').forEach(i=>i.checked=!!duelo.modos[i.dataset.v]);$('chances').innerHTML='';avisa('Saiu: '+junta(l.filter(k=>duelo.modos[k]).map(k=>MODO[k][0]))+'.')},
  linkSim(){copia(location.href,'Link da simulação copiado.')},
  copiaSim(){copia(`# ${sim.r.titulo}\n\n${sim.r.texto}`,'História copiada.')},
  ampliaSim(){copia(`Reescreva a batalha abaixo como uma história mais longa das Crônicas do Eclipse, com mais diálogos, detalhes e emoção. Mantenha os acontecimentos, a ordem das quedas, os ferimentos e o vencedor. Não entregue o resultado nos títulos.\n\nFICHAS\n\n${sim.quem.map(p=>textoFicha(p,true)).join('\n\n')}\n\nBATALHA\n\n${sim.r.texto}`,'Copiado. Cole no chat que narra as batalhas.')},
  avancaSim(){const l=lutaPendente(sim.quem.map(p=>p.id));if(l){venceT(...l,sim.r.vencedores[0]);location.hash='#/torneio'}},
  registraSim(){
    const fora=sim.quem.find(p=>!P.has(p.id));if(fora)return avisa(`${fora.nome} ainda não está neste aparelho. Peça o link da ficha antes de registrar.`);
    const r=sim.r,q=sim.quem.map(p=>p.id);
    reg={participantes:q,vencedores:[...r.vencedores],destinos:{...r.destinos},passivas:{},titulo:r.titulo,arena:sim.arena,formato:sim.modos.chefe?'Contra a Entidade':sim.duplas?'Duplas':q.length===2?'Duelo':'Todos contra todos',desfecho:r.desfecho,texto:r.texto,quedas:r.quedas.map(x=>[...x]),palpites:duelo.palpites.filter(p=>p.quem.trim()&&q.includes(p.em))};
    location.hash='#/registrar'},
  simulaT(e){location.hash='#/simulacao/'+codigo(lutaT(+e.dataset.r,+e.dataset.n),um(LUGAR)+' '+um(CONDICAO),false,duelo.fim,{...duelo.modos,chefe:false})},
  registrarDuelo(){const f=falta();if(f)return avisa(f);reg=null;location.hash='#/registrar'},
  novoPalpite(){duelo.palpites.push({quem:'',em:''});palpites();[...document.querySelectorAll('[data-i=palpiteQuem]')].at(-1).focus()},
  tiraPalpite(e){duelo.palpites.splice(+e.dataset.n,1);palpites()},
  sorteiaT(){const l=[...P.values()].filter(GRUPO[op.grupo][1]),n=+op.tam;if(l.length<n)return avisa(`Esse grupo só tem ${l.length}. Escolha menos lutadores ou outro grupo.`);for(let i=l.length-1;i>0;i--){const j=sorte(i+1)-1;[l[i],l[j]]=[l[j],l[i]]}tor={quem:l.slice(0,n).map(p=>p.id),v:[],arenas:{}};gravaT();torneio()},
  venceT(e){venceT(+e.dataset.r,+e.dataset.n,e.dataset.id);torneio()},
  levaT(e){const[r,i]=[+e.dataset.r,+e.dataset.n];Object.assign(duelo,{quem:lutaT(r,i),formato:'Todos contra todos',arena:um(LUGAR)+' '+um(CONDICAO),palpites:[]});location.hash='#/duelo'},
  fimT(){const a=tor;tor=null;gravaT();torneio();avisa('Chave apagada.','Desfazer',()=>{tor=a;gravaT();torneio()})},
  mais(){$('nav').classList.toggle('aberto');const e=document.querySelector('[data-a=mais]');e?.setAttribute('aria-expanded',$('nav').classList.contains('aberto'))},
  sai(e){const id=e.dataset.id;reg.participantes=reg.participantes.filter(x=>x!==id);reg.vencedores=reg.vencedores.filter(x=>x!==id);delete reg.destinos[id];delete reg.passivas[id];reg.quedas=reg.quedas.filter(q=>!q.includes(id));destinos()},
  salvarB(){
    const t=$('g-titulo').value.trim();if(!t){$('g-titulo').focus();return avisa('Dê um título à batalha.')}
    if(reg.participantes.length<2)return avisa('Adicione pelo menos dois participantes.');
    const sem=reg.participantes.find(x=>!reg.destinos[x]);if(sem)return avisa(`Diga como ${pessoa(sem).nome} terminou.`);
    const o=limpaB({id:reg.id||novoId('b'),criado:reg.criado||Date.now(),titulo:t,arena:$('g-arena').value.trim(),formato:$('g-formato').value,desfecho:$('g-desfecho').value.trim(),texto:$('g-texto').value.trim(),participantes:reg.participantes,vencedores:reg.vencedores,destinos:reg.destinos,passivas:reg.passivas,quedas:reg.quedas,palpites:reg.palpites});
    if(grava('batalhas',o)){reg=null;duelo.quem=[];duelo.palpites=[];duelo.arena=duelo.extra='';const av=avancaTorneio(o);location.hash='#/batalha/'+o.id;avisa(av?'Batalha salva. A chave do torneio avançou.':'Batalha salva neste aparelho.')}
  },
  excluirB(e){const o=une(publicado,local).batalhas.find(x=>x.id===e.dataset.id);grava('batalhas',{id:o.id,removido:true});location.hash='#/batalhas';avisa('Batalha excluída.','Desfazer',()=>{grava('batalhas',o);location.hash='#/batalha/'+o.id;rota()})},
  colar(e){const t=$('colar').value.trim();if(!t)return avisa('Cole o relato antes de salvar.');const o=une(publicado,local).batalhas.find(x=>x.id===e.dataset.id)||{id:e.dataset.id};if(grava('batalhas',{...o,texto:t})){rota();avisa('Relato salvo neste aparelho.')}},
  abreFim(){$('fim').open=true;$('fim').scrollIntoView({block:'center',behavior:'smooth'})},
  letra(e){const v=Math.min(1.5,Math.max(.8,(parseFloat(main.style.getPropertyValue('--letra'))||1)+.1*e.dataset.v)).toFixed(1);main.style.setProperty('--letra',v);try{localStorage.setItem('eclipse.letra',v)}catch{}},
  cap(e){$('cap'+e.dataset.v).scrollIntoView({behavior:'smooth'})},
  abaCat(e){ctg.aba=+e.dataset.v;ctg.q='';document.querySelector('[data-i=catq]').value='';catalogo()},
  copiarPacote(){copia(pacote(),'Dados copiados. Agora abra o arquivo no GitHub e cole.')},
  baixarPacote(){baixa('novidades.json',pacote())},
  importar(){arquivo('.json,application/json',async f=>{let d;try{d=JSON.parse(await f.text())}catch{return avisa('Este arquivo não é um JSON válido.')}importa(d)})}
};
const I={
  hallq(e){hall.q=e.value;if(e.value&&hall.quem==='hall')hall.quem='todos';desenhaHall()},hallraca(e){hall.raca=e.value;desenhaHall()},hallordem(e){hall.ordem=e.value;desenhaHall()},
  rnome(e){rol.nome=e.value},
  entra(e){if(e.value){duelo.quem.push(e.value);ringue()}},formato(e){duelo.formato=e.value;ringue()},arena(e){duelo.arena=e.value;$('chances').innerHTML='';pedido()},extra(e){duelo.extra=e.value;pedido()},comhist(e){duelo.historia=e.checked;pedido()},fimLuta(e){duelo.fim=e.value;pedido()},modo(e){if(e.checked)duelo.modos[e.dataset.v]=true;else delete duelo.modos[e.dataset.v];$('chances').innerHTML=''},
  participa(e){if(e.value){reg.participantes.push(e.value);destinos()}},
  venceu(e){const id=e.dataset.id;reg.vencedores=e.checked?[...reg.vencedores,id]:reg.vencedores.filter(x=>x!==id)},
  destino(e){if(e.value)reg.destinos[e.dataset.id]=e.value;else delete reg.destinos[e.dataset.id]},
  ganhou(e){const id=e.dataset.id;let v=e.value;if(v==='?'){v=um(cat(2).filter(c=>!pessoa(id).passivas.includes(c[0])))[0];avisa(`${pessoa(id).nome} ganhou ${v}.`)}if(v)reg.passivas[id]=v;else delete reg.passivas[id];destinos()},
  queda(e){const id=e.dataset.id;reg.quedas=reg.quedas.filter(q=>q[0]!==id);if(e.value)reg.quedas.push([id,e.value])},
  palpiteQuem(e){duelo.palpites[+e.dataset.n].quem=e.value},palpiteEm(e){duelo.palpites[+e.dataset.n].em=e.value},torTam(e){op.tam=e.value},torGrupo(e){op.grupo=e.value},
  batq(e){bat.q=e.value;listaB()},spoiler(e){bat.spoiler=e.checked;listaB()},catq(e){ctg.q=e.value;catalogo()}
};
document.addEventListener('click',ev=>{const e=ev.target.closest('[data-a]');if(e)A[e.dataset.a]?.(e,ev)});
document.addEventListener('input',ev=>{const e=ev.target.closest('[data-i]');if(e)I[e.dataset.i]?.(e)});
for(const t of['pointerover','focusin'])document.addEventListener(t,ev=>{const e=ev.target.closest?.('#grade [data-previa]');if(e)previa(e.dataset.previa)});

/* ---------- Rotas ---------- */
const posicoes=new Map();let atual=null,visita=null;
if('scrollRestoration'in history)history.scrollRestoration='manual';
addEventListener('scroll',()=>{if(visita)posicoes.set(visita,scrollY)},{passive:true});
function rota(mesmoLugar){
  const h=location.hash,[nome,arg]=h.replace(/^#\/?/,'').split('/');
  const pg=Object.hasOwn(PAG,nome)?PAG[nome]:{titulo:'Página não encontrada',html:()=>nada('Página não encontrada.','O endereço pode ter sido digitado errado.')};
  const k=history.state?.k||novoId('v'),y=mesmoLugar===true?scrollY:posicoes.get(k)||0,troca=atual!==h;
  if(!history.state?.k)history.replaceState({k},'');visita=null;
  if(rol.girando&&nome!=='roleta')rol.apressa?.();
  main.innerHTML=pg.html(arg);pg.depois?.(arg);
  const m=pg.menu??nome;const lk=([k,t])=>`<a href="#/${k}" ${k===m?'aria-current="page"':''}>${t}</a>`;$('nav').className='';
  $('nav').innerHTML=MENU.slice(0,4).map(lk).join('')+`<button data-a="mais" aria-expanded="false" ${MENU.slice(4).some(x=>x[0]===m)?'class="aqui"':''}>Mais</button><div class="resto">${MENU.slice(4).map(lk).join('')}</div>`;
  document.title=(typeof pg.titulo==='function'?pg.titulo(arg):pg.titulo)+' | Crônicas do Eclipse';
  scrollTo(0,y);if(troca&&iniciou)main.focus({preventScroll:true});
  atual=h;visita=k;
}
let iniciou=false;
addEventListener('hashchange',ev=>{if(new URL(ev.oldURL).hash!==location.hash)rota()});
monta();rota();iniciou=true;
if(location.protocol.startsWith('http')){
  fetch('dados/novidades.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(d=>{
    if(!d)return;publicado=limpa(d);if(!publicado.personagens.length&&!publicado.batalhas.length)return;
    monta();const digitando=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
    if(!digitando&&!rol.girando&&!location.hash.startsWith('#/registrar'))rota(true);
  }).catch(()=>{});
  navigator.serviceWorker?.register('sw.js').catch(()=>{});
}
