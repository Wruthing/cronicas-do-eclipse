'use strict';
/* Decide a luta pelas fichas, pelas escolhas de cada lutador e pelos modos ligados. A mesma semente com as mesmas escolhas sempre dá a mesma luta.
   Devolve a lista de acontecimentos que o narrador transforma em história. */
(function(){
const limpo=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function dado(n){let a=n>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const PO=window.SIM_PODERES,RA=window.SIM_RACAS,AR=window.SIM_ARTEFATOS,BE=window.SIM_BENCAOS;
const nomePoder=n=>n.replace(/ \(.*/,'');
const FISICO=new Set(['impacto','corte','perfura']);
/* passiva que salva: [chance, usos, condição] */
const SALVA={
 'Sorte':[.16,3],'Sentido de Perigo':[.2,2],'Reflexos Aprimorados':[.15,3],'Intuição Sobrenatural':[.15,3],'Sentidos Aguçados':[.1,2],'Camuflagem Natural':[.14,2],
 'Visão Noturna':[.18,2,(a,d,o,L)=>L.tags.has('escuro')&&!a.pas.has('Visão Noturna')],'Agilidade Sombria':[.17,2,(a,d,o,L)=>L.tags.has('escuro')],
 'Campo Gravitacional':[.08,2],'Campo Magnético':[.22,3,(a,d,o)=>o.arma&&/corte|perfura|impacto/.test(o.el)],'Invisibilidade Constante':[.2,3,a=>!ve(a)],
 'Ecolocalização':[.1,2],'Aura de Medo':[.14,3,a=>a.Q<16&&!a.pas.has('Presença Calmante')],'Memória Cinética':[.55,3,(a,d,o)=>a.ultimo===o.como&&a.ultimoAlvo===d],
 'Equilíbrio Perfeito':[.12,2,(a,d,o)=>o.el==='impacto'||o.el==='pressao'],'Força Sobre-humana':[.07,2,(a,d,o)=>!o.longe&&FISICO.has(o.el)&&d.F>a.F]
};
const IMUNE={fogo:['Imunidade a Fogo'],gelo:['Imunidade a Gelo'],mente:['Escudo Telepático','Clareza Mental'],raio:['Absorção de Energia'],energia:['Absorção de Energia']};
const ve=f=>f.fixo.verdade||f.pas.has('Ecolocalização')||f.pas.has('Sentidos Aguçados');
/* humor do dia: ataque, precisão, defesa e pesos nas escolhas (ousadia, frieza, compaixão) */
const HUMOR={confiante:[1.04,.02,1.03,1.3,.8,1],cauteloso:[.96,.02,.93,.6,1.4,1.1],furioso:[1.1,-.03,1.07,1.8,.5,.3],inspirado:[1.05,.03,.97,1,1.2,1],cansado:[.95,-.02,1.03,.8,1,1.6],distraido:[1,-.04,1.02,1.1,.8,1.3],determinado:[1.03,.01,.95,1.1,1.1,.8],melancolico:[.97,0,1,.8,1.1,2.2]};
const HUMORES=Object.keys(HUMOR);

function lugar(texto){
  const t=limpo(texto),l=window.SIM_LUGARES.find(x=>x.r.test(t)),c=window.SIM_CONDICOES.filter(x=>x.r.test(t)&&!(l&&/lava|mata|agua/.test(l.t.join())&&x.t.some(k=>l.t.includes(k)&&/lava|carniv/.test(k)))).slice(0,2);
  const b=[l||(c.length?null:window.SIM_LIVRE),...c].filter(Boolean);
  return{nome:texto,blocos:b,tags:new Set(b.flatMap(x=>x.t))};
}
const NOME_ATR=['Força','Resistência','Velocidade','QI'];
const bonusDe=n=>{const b=[0,0,0,0],m=(window.CATALOGO.artefatos.find(c=>c[0]===n)?.[1].split(' · ')[1]||'').match(/^\+(\d) (.+)$/);if(m)b[NOME_ATR.indexOf(m[2])]=+m[1];return b};
function cria(p,i,time){
  const b=p.bonus||[0,0,0,0],[F,R,V,Q]=p.atributos.map((a,k)=>a+b[k]),pas=new Set(p.passivas),art=AR[p.artefato]||{w:['o '+p.artefato,'ms']},raca=RA[p.raca]||RA.Humano;
  const f={id:p.id,p,i,time,F,R,V,Q,pas,art,nomeArt:p.artefato,raca,an:raca.an,fixo:art.fixo||{},poder:PO[nomePoder(p.poder)],nomePoder:nomePoder(p.poder)};
  if(pas.has('Força Sobre-humana'))f.F+=3;if(pas.has('Campo Gravitacional'))f.V+=2;if(f.fixo.pesa)f.V=Math.max(1,f.V-f.fixo.pesa);
  return base(f,66+4.2*f.R);
}
function base(f,vida){
  return Object.assign(f,{st:{},escudo:0,rec:{poder:0,art:0,raca:0,amb:0,combo:0},usos:{},salvou:{},acertosArma:0,raiva:0,fez:{},fx:{},ativos:[],benc:[],humor:'determinado',max:vida,hp:vida,
    est:{dano:{},total:0,acertos:0,erros:0,desvios:0,salvo:{},absorvido:0,curado:0,quedas:[],sofrido:0}});
}
function entidade(e,i,vida,forca){
  return base({id:'entidade',p:{id:'entidade',nome:e.w[0],raca:'Entidade',artefato:'',passivas:[],atributos:[forca,14,14,20]},np:e.w,ent:e,i,time:99,F:forca,R:12,V:13,Q:19,pas:new Set(['Clareza Mental','Escudo Telepático']),art:{w:e.nat},nomeArt:'',fixo:{},
    raca:{nat:e.nat,h:e.h,m:e.m,f:e.f,e:[e.w[0]]},an:'etereo',poder:{t:'atq',pot:24+forca*.5,el:'pressao',h:e.h,m:e.m,f:[e.f],u:e.h[0]},nomePoder:'Entidade'},vida);
}
const PAUSA={};
function luta(fichas,op,semente,rapido){
  const r=dado(semente),rb=dado(semente^0x9e3779b9),rc=dado(semente^0x3c6ef372),m=op.modos||{},ev=[],escolhas=[];
  const umC=l=>l[Math.floor(rc()*l.length)];
  let L=op.lugar||lugar(op.arena),n=0,pacto=null,acabou=false,tregua=null,pend=null,cos=null,inverte=0,nCaos=0;const L0=L;
  /* preparação das fichas */
  let ps=fichas.map(p=>({...p}));const trocas=[];
  if(m.zebra){const md=[0,1,2,3].map(k=>ps.reduce((s,p)=>s+p.atributos[k],0)/ps.length);ps.forEach(p=>p.atributos=p.atributos.map((a,k)=>Math.round(a*.4+md[k]*.6)))}
  if(m.embaralha)ps.forEach(p=>{const C=window.CATALOGO,s=l=>l[Math.floor(rb()*l.length)][0];p.poder=s(C.poderes);p.passivas=[s(C.passivas)];p.artefato=s(C.artefatos);p.bonus=bonusDe(p.artefato);trocas.push([nomePoder(p.poder),p.passivas[0],p.artefato])});
  const duplas=op.duplas&&!m.chefe,fs=ps.map((p,i)=>cria(p,i,m.chefe?0:duplas?Math.floor(i/2):i)),orig=[...fs];
  for(const f of fs)f.humor=HUMORES[Math.floor(rb()*HUMORES.length)];
  function benze(f,b,semVida){
    f.benc.push(b);[b.at,b.preco].forEach(x=>x&&['F','R','V','Q'].forEach((k,i)=>f[k]=Math.max(1,f[k]+x[i])));
    if(b.v){f.max+=b.v;f.hp+=b.v}
    for(const k in b.fx||{})f.fx[k]=k==='imune'?[...(f.fx.imune||[]),...b.fx.imune]:(f.fx[k]||0)+b.fx[k];
    if(b.f0)f.hp-=f.max*b.f0;if(b.a)f.ativos.push({...b.a,n:b.n,rc:0});
  }
  const deuses=[];
  if(m.energia){
    const D=window.SIM_DIVINDADES,livres=[...D.keys()];
    for(const f of fs){f.max=f.hp=f.max*1.4;const q=1+Math.floor(rb()*10),pool=[...BE];if(!livres.length)livres.push(...D.keys());const dv=livres.splice(Math.floor(rb()*livres.length),1)[0];
      for(let i=0;i<q;i++)benze(f,pool.splice(Math.floor(rb()*pool.length),1)[0]);f.benc.sort((a,b)=>b.g-a.g);deuses.push(dv)}
  }
  let chefe=null;
  if(m.chefe){const e=window.SIM_ENTIDADES[Math.floor(rc()*window.SIM_ENTIDADES.length)],soma=fs.reduce((s,f)=>s+f.max*.75+f.F*4+f.Q*3,0);chefe=entidade(e,fs.length,soma*.74*(m.energia?1.5:1),14+fs.length*1.5);chefe.chefe=true;fs.push(chefe)}

  for(const f of fs){f.humor0=f.humor;f.benc0=[...f.benc]}
  const vivos=()=>fs.filter(f=>f.hp>0&&!f.fora),times=()=>new Set(vivos().filter(f=>!f.visita).map(f=>f.time));
  const foto=()=>fs.map(f=>({F:f.F,R:f.R,V:f.V,Q:f.Q,art:f.art,nomeArt:f.nomeArt,nomePoder:f.nomePoder,hp:Math.max(0,f.fora&&f.fora!=='rendido'?0:f.hp/f.max),fora:f.fora}));
  const ini=foto();
  const log=e=>{if(!rapido){e.n=n;e.est=foto();ev.push(e)}return e};
  const st=(f,k)=>f.st[k]>0,poe=(f,k,t)=>{f.st[k]=Math.max(f.st[k]||0,t)};
  const Fo=f=>{const x=Math.max(1,f.F+(st(f,'forte')?5:0)-(st(f,'fraco')?4:0)-(st(f,'mini')?5:0));return inverte>0&&!f.ent?Math.max(1,21-x):x};
  const Ve=f=>Math.max(1,f.V+(st(f,'veloz')?6:0)-(st(f,'lento')?4:0)+(L.tags.has('escuro')&&f.pas.has('Agilidade Sombria')?2:0)+(st(f,'alto')?3:0));
  const dupla=f=>duplas?fs.find(x=>x!==f&&x.time===f.time&&!x.visita&&x.hp>0&&!x.fora):null;
  const aliado=(a,b)=>a.time===b.time||pacto&&((pacto.a===a&&pacto.b===b)||(pacto.a===b&&pacto.b===a));
  const rivais=f=>cos&&cos.hp>0&&!cos.fora&&f!==cos?[cos]:vivos().filter(x=>x!==f&&!aliado(f,x));
  const imuneA=(d,el)=>{if(d.fx.imune?.includes(el))return'bênção';const p=(IMUNE[el]||[]).find(x=>d.pas.has(x));if(p)return p;if((el==='bio'||el==='mente')&&(d.p.raca==='Autômato Arcano'))return'corpo';return''};
  const cura=(f,q)=>{if(f.fx.semCura||f.hp<=0)return 0;q=Math.min(Math.max(0,f.max-f.hp),q);f.hp+=q;f.est.curado+=q;return q};
  const fere=(d,x,min=1)=>{x=Math.min(d.hp-min,x);if(x>0){d.hp-=x;d.est.sofrido+=x}return Math.max(0,x)};
  const baseGolpe=f=>{const a=f.art;return(9+1.85*(a.longe?Fo(f)*.45+f.Q*.42:Fo(f)))*(a.arma?1.12:1)*(f.fixo.fraca||1)};
  const basePoder=(f,p)=>p.pot*(.74+f.Q*.021+Fo(f)*.006)*(f.nomePoder==='Controle do Clima'&&L.tags.has('fechado')?.75:1);
  const golpeDe=(f,mais={})=>({como:'golpe',base:baseGolpe(f),el:f.fixo.caos?['fogo','gelo','raio'][Math.floor(r()*3)]:f.art.arma||'impacto',arma:!!f.art.arma,longe:f.art.longe,...mais});
  const fecha=()=>{if(times().size<=1||m.chefe&&chefe.hp<=0)acabou=true};

  function morre(d,a,e){
    if(d.visita){d.hp=0;d.fora='visita';e.morte=true;e.visitaCai=true;if(d===cos){cos=null;if(a&&!a.visita&&!a.chefe&&a.hp>0){const l=BE.filter(b=>b.g===2&&!b.p&&!a.benc.includes(b)),b=l[Math.floor(r()*l.length)];e.premio=()=>{benze(a,b);log({t:'premio',a,d,b})}}}return true}
    if(d.pas.has('Alma Imortal')&&!d.usos.alma){d.usos.alma=1;d.hp=d.max*.35;d.st={};e.depois=()=>log({t:'renasce',a:d});return false}
    if(d.fx.vida>0){d.fx.vida--;d.hp=d.max*.5;d.st={};e.depois=()=>log({t:'renasce2',a:d});return false}
    if(d.fx.imortal>=n){d.hp=1;e.depois=()=>log({t:'imortal',a:d});return false}
    d.hp=0;e.morte=true;if(a&&a!==d){a.est.quedas.push(d);d.algoz=a}
    if(pacto&&(pacto.c===d||pacto.a===d||pacto.b===d)){const q=pacto;pacto=null;if(q.c===d&&vivos().length===2)e.fimPacto=q}
    fecha();return true;
  }
  const depois=e=>{e.depois?.();e.premio?.();if(e.fimPacto&&!acabou){const q=e.fimPacto;log({t:'fimPacto',a:q.a.hp>0?q.a:q.b,b:q.b,c:q.c})}};
  /* o = {como, base, el, ac, st, arma, longe, po, ativo} */
  function ataca(a,d,o){
    const e={t:'acao',a,d,como:o.como,nome:o.nome,el:o.el,arma:o.arma,po:o.po,ativo:o.ativo,artA:a.art,sub:[],dano:0},hu=HUMOR[a.humor],hd=HUMOR[d.humor];
    const fim=()=>{log(e);a.ultimo=o.como;a.ultimoAlvo=d;delete a.st.oculto;depois(e);return e};
    const erra=(k,por)=>{e.falha=k;e.por=por;a.est.erros++;d.est.desvios++;if(por)d.est.salvo[por]=(d.est.salvo[por]||0)+1;return fim()};
    if(a.fx.custo&&(o.como==='golpe'||o.como==='combo'))fere(a,a.fx.custo);
    const certa=o.arma&&a.fixo.certeira;
    if(d.negados>0){d.negados--;return erra('nega')}
    if(d.armadilha&&!o.longe&&!a.art.longe&&(o.como==='golpe'||o.como==='combo')){const x=d.armadilha;d.armadilha=0;fere(a,x);d.est.total+=x;d.est.dano.amb=(d.est.dano.amb||0)+x;poe(a,'exposto',2);return erra('armadilha')}
    if(st(d,'intangivel')){delete d.st.intangivel;return erra('intangivel')}
    if(st(d,'leitura')&&!certa&&r()<.8){delete d.st.leitura;poe(a,'exposto',2);return erra('leitura')}
    if(st(d,'oculto')&&!ve(a)&&r()<.5)return erra('invisivel');
    const im=imuneA(d,o.el);
    if(im){if(im==='Absorção de Energia')cura(d,10);a.sabe=a.sabe||{};a.sabe[d.i+o.como]=1;return erra('imune',im)}
    let c=(o.como==='golpe'||o.como==='combo'?.68+.0125*(Ve(a)-Ve(d))+.005*(a.Q-d.Q):.68+.009*(Ve(a)-Ve(d))+.009*(a.Q-d.Q))+(o.ac||0)+(o.arma?a.fixo.ac||0:0)+(a.fx.ac||0)-(d.fx.esq||0)+(a.estudo||0)+hu[1]-(st(a,'cego')?.24:0)+(st(d,'preso')?.25:0)+(st(a,'folego')?.08:0)-(st(d,'alto')&&!a.art.longe&&o.como==='golpe'&&a.an!=='asas'?.2:0);
    c=certa?.95:Math.max(.15,Math.min(.95,c));
    if(r()>=c)return erra('erro');
    for(const p of d.pas){const s=SALVA[p];if(!s||(d.salvou[p]||0)>=s[1]||s[2]&&!s[2](a,d,o,L))continue;if(r()<s[0]*(certa?.4:1)){d.salvou[p]=(d.salvou[p]||0)+1;return erra('salva',p)}}
    if(d.fixo.reflete&&(a.art.longe&&o.arma||o.el==='energia'||o.el==='luz')&&r()<.25){fere(a,o.base*.5);d.est.total+=o.base*.5;return erra('reflete')}
    let x=o.base*(.7+r()*.6);if(r()<.09+(a.fx.crit||0)){x*=1.6;e.cheio=1}
    x*=1-Math.min(.75,Math.max(0,d.R*(1-(o.arma?a.fixo.fura||0:0)-(a.fx.fura||0)))*.0145);
    x*=hu[0]*hd[2]*(1+(a.fx.dano||0)+(a.fx.cresc||0)*n)*(1-(d.fx.defesa||0));
    if(FISICO.has(o.el)){if(d.nomePoder==='Super Resistência')x*=.74;if(d.an==='gel'||d.an==='etereo'&&!d.ent)x*=.82;if(d.an==='pedra')x*=.92}
    if(d.pas.has('Pele Grossa')&&(o.el==='corte'||o.el==='perfura')){x*=.8;if(!d.usos.pele){d.usos.pele=1;e.sub.push('Pele Grossa')}}
    if(d.pas.has('Supressão da Dor'))x*=.92;if(d.fixo.casca)x-=d.fixo.casca;if(st(d,'firme'))x*=.7;
    if(o.el==='fogo'&&/Troll|Vampiro/.test(d.p.raca)||o.el==='luz'&&/Vampiro/.test(d.p.raca))x*=1.3;
    if(st(d,'exposto')){x*=1.22;delete d.st.exposto}
    if(o.como!=='golpe'&&st(a,'amplo')){x*=1.45;delete a.st.amplo}
    if(st(a,'folego'))x*=1.3;if(o.arma&&a.fixo.pontos)x+=2;if(o.arma&&a.fixo.acumula){x+=a.raiva;a.raiva=Math.min(10,a.raiva+a.fixo.acumula)}
    if(d.fixo.terror&&!a.pas.has('Presença Calmante'))x*=.93;
    x*=1+Math.max(0,n-(m.chefe?12:8))*.1;x=Math.max(3,x);
    const par=dupla(d);
    if(par&&x>d.hp*.5&&par.hp>d.hp&&!par.usos.cobre&&r()<.45){par.usos.cobre=1;e.cobre=d;e.d=d=par;par.est.salvo.parceiro=1}
    const ax=d.art.x;e.artD=d.art;
    if(ax?.auto&&!d.usos.auto&&(ax.auto===1?x>d.max*.13:d.hp-x<d.max*ax.auto)){d.usos.auto=1;const q=Math.min(x,ax.escudo);x-=q;d.est.absorvido+=q;e.sub.push('auto');if(x<4){e.dano=0;e.contido=1;a.est.erros++;return fim()}}
    if(d.escudo>0){if(o.arma&&a.fixo.semEscudo)d.escudo=0;else{const q=Math.min(x,d.escudo);d.escudo-=q;x-=q;d.est.absorvido+=q;if(x<4){e.contido=1;e.sub.push('escudo');a.est.erros++;return fim()}e.sub.push('quebra')}}
    if(a.fx.exec&&(d.hp-x)<d.max*a.fx.exec&&!d.chefe&&d.hp>0){x=Math.max(x,d.hp);e.sub.push('exec')}
    d.hp-=x;e.dano=x;e.frac=x/d.max;a.est.acertos++;a.est.total+=x;d.est.sofrido+=x;a.est.dano[o.como]=(a.est.dano[o.como]||0)+x;d.bateu=a;
    if(a.fixo.dreno&&o.arma)cura(a,x*a.fixo.dreno);if(a.fx.dreno)cura(a,x*a.fx.dreno);if(o.cura)cura(a,o.cura);
    if(d.hp<=0){morre(d,a,e);return fim()}
    if(o.arma&&a.fixo.veneno&&++a.acertosArma%3===0)aplica(d,'veneno',a);
    if(o.arma&&a.fixo.fogo&&r()<.3)aplica(d,'queima',a);
    if(o.st&&r()<.62+.015*(a.Q-d.Q)&&aplica(d,o.st,a))e.st=o.st;
    const perto=!a.art.longe&&(o.como==='golpe'||o.como==='combo');
    if(d.pas.has('Sangue Ácido')&&perto){fere(a,5);e.sub.push('Sangue Ácido')}
    if(d.fx.espinho&&perto){fere(a,x*d.fx.espinho);if(!d.usos.esp){d.usos.esp=1;e.sub.push('espinho')}}
    return fim();
  }
  function aplica(d,k,a){
    if(k==='veneno'&&(d.pas.has('Resistência a Venenos')||/maquina|pedra|etereo/.test(d.an))||k==='queima'&&(d.pas.has('Imunidade a Fogo')||d.fx.imune)||k==='sangra'&&/maquina|pedra|etereo|gel/.test(d.an)||k==='exposto'&&d.pas.has('Equilíbrio Perfeito'))return false;
    if(k==='preso'){if((d.folga||0)>n||d.chefe||d===cos)return false;d.folga=n+3;poe(d,'preso',1);return true}
    poe(d,k,k==='exposto'?2:3);if(/veneno|queima|sangra/.test(k))d['de_'+k]=a;return true;
  }
  function usaEfeito(a,d,x,como,ativo){
    if(x.eu==='nega')a.negados=3;else if(x.eu)poe(a,x.eu,x.eu==='leitura'||x.eu==='intangivel'?2:3);
    if(x.escudo)a.escudo=Math.max(a.escudo,x.escudo*(.8+a.R*.02));
    if(x.cura)cura(a,x.cura*(1+a.Q*.01)*Math.max(.1,1-Math.max(0,n-9)*.12));
    if(x.ex)aplica(d,x.ex,a);
    log({t:'si',a,d,como,nome:como==='poder'?a.nomePoder:'',po:a.poder,artA:a.art,ativo});
  }
  function escolheAlvo(f){
    const l=rivais(f);if(!l.length)return null;if(l.length===1)return l[0];
    if(pacto&&(pacto.a===f||pacto.b===f)&&pacto.c.hp>0&&l.includes(pacto.c))return pacto.c;
    let q=null,mv=-1;for(const d of l){const v=(1+(1-d.hp/d.max)*f.Q*.07+(f.bateu===d?.5:0)+(d.F+d.Q)*.006*f.Q*.1)*(.45+r()*Math.max(.3,1.25-f.Q*.03));if(v>mv){mv=v;q=d}}return q;
  }
  const segueDe=(f,d,x=.42)=>{if(!acabou&&d.hp>0&&!d.fora&&f.hp>0&&r()<x+Ve(f)*.017)ataca(f,d,golpeDe(f))};
  function usaPoder(f,d,mult=1){
    const p=f.poder;f.usos.poder=(f.usos.poder||0)+1;f.rec.poder=1+(p.rec||0);
    if(p.t==='atq'){if(p.escudo)f.escudo=Math.max(f.escudo,p.escudo);if(p.custo)f.hp=Math.max(1,f.hp-p.custo);return ataca(f,d,{como:'poder',nome:f.nomePoder,po:p,base:basePoder(f,p)*mult,el:p.el,ac:p.ac,st:p.st,cura:p.cura})}
    f.rec.poder=1+(p.rec||1);usaEfeito(f,d,p,'poder');segueDe(f,d);
  }
  function usaAtivo(f,d,at){
    at.usou=1;at.rc=at.rec||2;if(at.custo)fere(f,f.max*at.custo);if(at.dorme)f.dorme=1;
    if(at.si){usaEfeito(f,d,at,'div',at);return segueDe(f,d)}
    if(at.aposta){const ganha=r()<.5,q=ganha?d:f;fere(q,q.hp*.5);return log({t:'aposta',a:f,d,ganha,ativo:at})}
    if(at.troca){const x=f.hp/f.max,y=d.hp/d.max;f.hp=Math.max(1,y*f.max);d.hp=Math.max(1,x*d.max);return log({t:'troca',a:f,d,ativo:at})}
    for(const q of at.todos?rivais(f):[d]){if(acabou||f.hp<=0)break;ataca(f,q,{como:'div',nome:at.n,ativo:at,base:at.pot*(.8+f.Q*.012),el:at.el,ac:(at.ac||0)+.06,st:at.st})}
  }
  function age(f){
    const d=escolheAlvo(f);if(!d)return;
    const falta=f.fx.semCura?0:f.max-f.hp,b=baseGolpe(f),p=f.poder,ax=f.art.x,rx=f.raca.x,sabe=k=>f.sabe?.[d.i+k],op2=[];
    const ruido=()=>1+(r()-.5)*Math.max(.35,1.7-f.Q*.055),rep=k=>f.ultimo===k?.6:1;
    op2.push(['golpe',b*.68]);
    if(f.rec.poder<=0){
      if(p.t==='atq')op2.push(['poder',(basePoder(f,p)+(p.st?4:0)+5)*.68*(1+(p.ac||0))*(sabe('poder')&&f.Q>7?0:1)*(n===1?1.5:1)]);
      else{let v=0;if(p.eu)v=st(f,p.eu)?0:b*.68+(n<3?9:4);if(p.escudo)v=f.escudo>4?0:b*.5+10;if(p.cura)v=falta>p.cura?b*.4+p.cura*.75*(falta/f.max+.4):0;op2.push(['poder',v])}
    }
    if(!f.ent&&f.usos.poder&&f.rec.poder<=0&&f.rec.combo<=0&&f.Q>=6&&(f.usos.combo||0)<3)op2.push(['combo',(b*1.2+(p.pot||14)*.4)*.7]);
    f.ativos.forEach((at,i)=>{if(at.rc>0||at.uma&&at.usou)return;let v=at.si?(at.cura?(falta>at.cura*.7?70:0):at.escudo?(f.escudo>5?0:48):at.eu?40:0):at.aposta?(f.hp/f.max<d.hp/d.max?55:12):at.troca?(d.hp/d.max-f.hp/f.max)*160:at.pot*1.1;if(at.uma&&n<2)v*=.4;op2.push(['at'+i,v])});
    if(ax&&!ax.auto&&f.rec.art<=0&&(f.usos.art||0)<(ax.uma?1:3)){
      const forte=ax.dano?ax.dano+Fo(f)*.5+f.Q*.35:0;
      op2.push(['art',ax.dano?(forte+(ax.ef?4:0))*.68:ax.cura?(falta>22?b*.3+ax.cura*.9:0):ax.escudo?(f.escudo>4?0:b*.4+10):ax.ef?(st(d,ax.ef)?0:b*.4+8):st(f,ax.eu)?0:b*.5+8]);
    }
    if(rx&&f.rec.raca<=0&&(f.usos.raca||0)<2)op2.push(['raca',rx.dano?(rx.dano+Fo(f)*.35+5)*.68:rx.cura?(falta>24?b*.35+rx.cura:0):rx.escudo?(f.escudo>4?0:b*.4+7):b*.45+7]);
    if(!f.ent&&f.Q>=6&&f.rec.amb<=0&&n>1&&(f.usos.amb||0)<2)op2.push(['amb',(9+Math.min(22,f.Q)*.85)*.72]);
    let k='golpe',kv=-1;for(const[x,v]of op2){const w=v*ruido()*rep(x);if(w>kv){kv=w;k=x}}
    if(k!=='poder')f.usos[k]=(f.usos[k]||0)+1;
    if(k==='golpe')ataca(f,d,golpeDe(f));
    else if(k==='poder')usaPoder(f,d);
    else if(k.startsWith('at'))usaAtivo(f,d,f.ativos[+k.slice(2)]);
    else if(k==='combo'){f.rec.poder=1+(p.rec||0);f.rec.combo=3;ataca(f,d,{como:'combo',nome:f.nomePoder,po:p,base:b*1.2+(p.pot||14)*.4*(.7+f.Q*.02),el:f.art.arma||'impacto',arma:!!f.art.arma,ac:.04})}
    else if(k==='art'){f.rec.art=1+(ax.rec||2);if(ax.dano){for(const q of ax.todos?rivais(f).filter(q=>q===d||r()<.4):[d]){if(acabou||f.hp<=0)break;ataca(f,q,{como:'art',nome:f.nomeArt,base:ax.dano+Fo(f)*.5+f.Q*.35,el:ax.el,ac:ax.ac,st:ax.ef,arma:!!f.art.arma})}}
      else{if(ax.ef)aplica(d,ax.ef,f);usaEfeito(f,d,ax,'art');segueDe(f,d)}}
    else if(k==='raca'){f.rec.raca=4;if(rx.dano)ataca(f,d,{como:'raca',nome:f.p.raca,base:rx.dano+Fo(f)*.35+4,el:rx.el,st:rx.ef,cura:rx.cura});else{if(rx.ef)aplica(d,rx.ef,f);usaEfeito(f,d,rx,'raca');segueDe(f,d)}}
    else{f.rec.amb=3;ataca(f,d,{como:'amb',base:9+Math.min(22,f.Q)*.95,el:'lugar',st:'exposto',ac:-.03})}
  }

  /* ---------- Encruzilhadas: cada escolha abre um caminho diferente ---------- */
  const maxEsc=m.decide?(orig.length>2?10:8):orig.length>2?7:6;
  function escolhe(tipo,f,d,l){                                       // l: [[opção, peso]]
    f.fez[tipo]=1;const x=r(),k=escolhas.length;let i=op.escolhas?.[k];
    if(!(Number.isInteger(i)&&i>=0&&i<l.length)){
      if(m.decide){pend={a:f,d,tipo,ops:l.map(o=>o[0]),k};throw PAUSA}
      const t=l.reduce((s,o)=>s+o[1],0);let y=x*t;i=l.findIndex(o=>(y-=o[1])<0);if(i<0)i=0;
    }
    escolhas.push({k,tipo,a:f,d,ops:l.map(o=>o[0]),op:i,n});return l[i][0];
  }
  const conta=(tipo,f,d,o,res)=>log({t:'escolha',tipo,a:f,d,op:o,res,k:escolhas.length-1});
  const sos=(f)=>vivos().filter(x=>!x.visita&&!x.chefe&&x!==f&&x.time===f.time);
  function encruzilhada(f){
    if(f.visita||f.ent||escolhas.length>=maxEsc)return false;
    const h=f.hp/f.max,[,,,ou,fr,co]=HUMOR[f.humor],z=f.Q,sorteio=r();
    if(pacto&&(pacto.a===f||pacto.b===f)&&!f.fez.acordo&&pacto.c.hp<pacto.c.max*.5&&!cos){
      const q=pacto.a===f?pacto.b:pacto.a,o=escolhe('acordo',f,q,[['cumprir',3+co],['trair',.7*ou+(z>=12?.6:0)]]);
      if(o==='trair'){pacto=null;conta('acordo',f,q,o,'ok');poe(q,'exposto',2);ataca(f,q,golpeDe(f,{base:baseGolpe(f)*1.4,ac:.2}));return true}
      poe(f,'forte',2);poe(q,'forte',2);conta('acordo',f,q,o,'ok');return false;
    }
    const d=escolheAlvo(f);if(!d)return false;
    const h2=d.hp/d.max,duelo=vivos().filter(x=>!x.visita).length===2&&!m.chefe&&!duplas&&!cos;
    if(!f.fez.limite&&h<.28){
      const l=[['tudo',1.3*ou],['resistir',1.1*fr],['sumir',.4+z*.05*fr]];
      if(duelo&&!d.visita)l.push(['tregua',.35*co]);
      const am=sos(f);if(am.length)l.push(['sacrificio',.35*co]);
      const o=escolhe('limite',f,d,l);
      if(o==='tudo'){conta('limite',f,d,o);const e=ataca(f,d,golpeDe(f,{base:baseGolpe(f)*2,ac:-.02}));if(e.falha&&f.hp>0){fere(f,8);poe(f,'exposto',2)}return true}
      if(o==='resistir'){cura(f,f.max*.12);poe(f,'firme',3);poe(f,'folego',3);conta('limite',f,d,o);return true}
      if(o==='sumir'){const ok=r()<.45+Math.min(20,z)*.02;if(ok){cura(f,f.max*.1);poe(f,'oculto',3);f.rec.amb=0}else fere(f,10);conta('limite',f,d,o,ok?'ok':'nao');return true}
      if(o==='tregua'){const[,,,,,c2]=HUMOR[d.humor],ok=r()<(.1+Math.min(20,d.Q)*.013+(h2<.5?.18:0))*Math.min(1.5,.5+c2*.6);if(ok){tregua={a:f,b:d};conta('limite',f,d,o,'ok');acabou=true}else{conta('limite',f,d,o,'nao');poe(f,'folego',2);if(r()<.5)ataca(d,f,golpeDe(d))}return true}
      if(o==='sacrificio'){const e=conta('limite',f,d,o);const x=d.chefe||d===cos?d.max*.22:d.max*.45;f.hp=0;f.sacrificio=1;f.algoz=d;d.hp-=x;d.est.sofrido+=x;f.est.total+=x;f.est.dano.golpe=(f.est.dano.golpe||0)+x;const e2={t:'sacrificio',a:f,d,morte:true};if(d.hp<=0){morre(d,f,e2);e2.levou=d.hp<=0}for(const q of am)poe(q,'folego',2);log(e2);fecha();depois(e2);return true}
    }
    if(!f.fez.vantagem&&h2<.36&&h>h2&&!d.ent&&!d.visita){
      const o=escolhe('vantagem',f,d,[['terminar',2*ou],['poupar',.7*co],['prolongar',.35*ou+(z<8?.5:.1)]]);
      if(o==='terminar'){conta('vantagem',f,d,o);const e=ataca(f,d,golpeDe(f,{base:baseGolpe(f)*1.3,ac:.1}));if(e.falha&&d.hp>0){poe(d,'folego',2);poe(f,'exposto',2)}return true}
      if(o==='poupar'){
        const c2=HUMOR[d.humor][5],x=r(),fg=d.Q>=12?.2:0,ac=fg+(.22+Math.min(20,d.Q)*.014+(h2<.2?.12:0))*Math.min(1.4,.6+c2*.4);
        if(x<fg){conta('vantagem',f,d,o,'finge');ataca(d,f,golpeDe(d,{base:baseGolpe(d)*1.7,ac:.3}))}
        else if(x<ac){d.fora='rendido';f.est.quedas.push(d);d.algoz=f;if(pacto&&[pacto.a,pacto.b,pacto.c].includes(d))pacto=null;conta('vantagem',f,d,o,'ok');fecha()}
        else{conta('vantagem',f,d,o,'nao');poe(d,'folego',2);poe(f,'firme',2)}
        return true}
      const ok=r()<.5;if(ok){cura(f,f.max*.1);poe(f,'forte',2);poe(f,'amplo',3)}else{poe(d,'forte',3);poe(d,'folego',2);cura(d,d.max*.08);poe(f,'exposto',2)}conta('vantagem',f,d,o,ok?'ok':'nao');return true;
    }
    if(!f.fez.ferido&&h<.62&&h>=.28&&(m.decide||sorteio<.8)){
      const o=escolhe('ferido',f,d,[['responder',1.4*ou],['recuar',.9*fr],['mudar',.4+Math.min(20,z)*.06*fr]]);
      if(o==='responder'){conta('ferido',f,d,o);ataca(f,d,golpeDe(f,{base:baseGolpe(f)*1.35}));poe(f,'exposto',2);return true}
      if(o==='recuar'){cura(f,f.max*.16);poe(f,'firme',2);conta('ferido',f,d,o);return true}
      const ok=r()<.35+Math.min(20,z)*.032;conta('ferido',f,d,o,ok?'ok':'nao');if(ok){f.rec.poder=0;if(f.poder.t==='atq'&&!f.sabe?.[d.i+'poder'])usaPoder(f,d,1.3);else ataca(f,d,golpeDe(f,{base:baseGolpe(f)*1.3,ac:.12}))}else ataca(d,f,golpeDe(d,{ac:.12}));return true;
    }
    if(!f.fez.abertura&&n<=2&&(orig.length<=3||m.decide&&orig.length<=4||f.i%2===semente%2)&&(m.decide||sorteio<.85)){
      const o=escolhe('abertura',f,d,[['tudo',1.3*ou],['estudar',(.4+Math.min(20,z)*.05)*fr],['terreno',(.2+Math.min(20,z)*.05)*fr]]);
      if(o==='tudo'){conta('abertura',f,d,o);poe(f,'forte',2);ataca(f,d,golpeDe(f,{base:baseGolpe(f)*1.15,ac:.05}));if(f.hp>0)poe(f,'exposto',2);return true}
      if(o==='estudar'){f.estudo=.07;poe(f,'leitura',2);conta('abertura',f,d,o);return true}
      const ok=r()<.35+Math.min(20,z)*.034;if(ok)f.armadilha=16+Math.min(20,z)*.7;else poe(f,'exposto',2);conta('abertura',f,d,o,ok?'ok':'nao');return true;
    }
    return false;
  }
  function fazPacto(){
    if(duplas||m.chefe||pacto||cos||vivos().filter(f=>!f.visita).length<3||n%2)return;
    const l=vivos().filter(f=>!f.visita),peso=f=>f.hp+f.F*4+f.Q*2,c=[...l].sort((a,b)=>peso(b)-peso(a))[0],o=l.filter(x=>x!==c).sort((a,b)=>b.Q-a.Q),[a,b]=o;
    if(peso(c)<1.1*peso(a)&&r()<.6)return;
    if(r()<(a.Q>=9&&b.Q>=6?.55:.15)){pacto={a,b,c};log({t:'pacto',a,b,c})}
  }

  /* ---------- Aleatoriedades ---------- */
  const usouCaos=new Set();
  function visitante(p,time,vida,rod){const f=cria(p,fs.length,time);f.visita=true;f.ate=n+rod;f.hp=f.max*vida;fs.push(f);return f}
  function mudaLugar(x){L={nome:x.n||'',blocos:[x],tags:new Set(x.t)}}
  const CAOS={
    feijao(){const x=window.SIM_LUGARES_CAOS.find(x=>x.so==='feijao');mudaLugar(x);return{L,destino:x}},
    portal(){const x=umC(window.SIM_LUGARES_CAOS.filter(x=>!x.so));mudaLugar(x);return{L,destino:x}},
    visitaAjuda(){const l=op.elenco||[];if(!l.length)return;const a=[...originais()].sort((x,y)=>x.hp/x.max-y.hp/y.max)[0],v=visitante(umC(l),a.time,.6,3);v.amigo=a;return{a,v}},
    visitaContra(){const l=op.elenco||[];if(!l.length)return;const v=visitante(umC(l),50+n,.6,3);return{v}},
    entidade(){if(m.chefe)return;const e=umC(window.SIM_ENTIDADES),q=originais().length;cos=entidade(e,fs.length,(95+45*q)*(m.energia?1.5:1),9+q);cos.visita=true;cos.ate=n+3;fs.push(cos);return{v:cos,ent:e}},
    reflexo(){if(m.chefe)return;const a=umC(originais()),v=visitante({...a.p,id:'reflexo',nome:'o Reflexo de '+a.p.nome},60+n,.45,3);v.np=['o Reflexo de '+a.p.nome,'ms'];v.reflexo=a;return{a,v}},
    trocaPoder(){const[a,d]=par();if(!d||d.ent||a.nomePoder===d.nomePoder)return;[a.poder,d.poder]=[d.poder,a.poder];[a.nomePoder,d.nomePoder]=[d.nomePoder,a.nomePoder];a.rec.poder=d.rec.poder=0;return{a,d,X:a.nomePoder,Y:d.nomePoder}},
    trocaVida(){const l=[...originais()].sort((x,y)=>x.hp/x.max-y.hp/y.max),a=l[0],d=l.at(-1);if(a===d||m.chefe||d.hp/d.max-a.hp/a.max<.15)return;const x=a.hp/a.max,y=d.hp/d.max;a.hp=y*a.max;d.hp=Math.max(1,x*d.max);return{a,d}},
    roleta(){const a=umC(originais()),k=Math.floor(rc()*4),c='FRVQ'[k],de=a[c],pr=1+Math.floor(rc()*20);if(pr===de)return;a[c]=pr;return{a,X:NOME_ATR[k],Y:de,Z:pr}},
    artefato(){const a=umC(originais()),nm=umC(window.CATALOGO.artefatos)[0];if(nm===a.nomeArt||!AR[nm])return;a.art=AR[nm];a.nomeArt=nm;a.fixo=a.art.fixo||{};a.rec.art=0;a.usos.art=0;a.usos.auto=0;return{a,novoArt:a.art}},
    peixes(){vivos().forEach(f=>{poe(f,'lento',2);poe(f,'exposto',2)});return{}},
    gravidade(){vivos().forEach(f=>fere(f,10+rc()*8,6));return{}},
    vendedor(){const a=umC(originais()),bom=rc()<.55;if(bom)cura(a,a.max*.35);else{fere(a,12,5);aplica(a,'veneno',null)}return{a,bom}},
    filhote(){const a=umC(originais());a.filhote=n+4;return{a}},
    relogio(){if(!hist)return;vivos().forEach(f=>{if(hist.has(f))f.hp=Math.max(1,hist.get(f))});return{}},
    encolhe(){vivos().forEach(f=>{if(!f.ent)poe(f,'mini',2)});return{}},
    meteoro(){const a=umC(originais());fere(a,a.max*(.2+rc()*.18),5);poe(a,'exposto',2);return{a}},
    banda(){vivos().forEach(f=>cura(f,f.max*.1));return{pula:1}},
    pato(){const a=umC(originais());fere(a,18+rc()*14,5);return{a}},
    bolo(){const a=umC(originais());cura(a,a.max*.3);poe(a,'forte',2);return{a}},
    telefone(){const a=umC(originais());poe(a,'preso',1);return{a}},
    eclipse(){vivos().forEach(f=>{poe(f,'amplo',4);f.rec.poder=0});return{}},
    fantasma(){const l=(op.elenco||[]).filter(p=>p.situacao==='morto'),[a,d]=par();if(!l.length||!d)return;poe(d,'exposto',3);poe(a,'forte',2);return{a,d,X:umC(l).nome}},
    inverte(){inverte=2;return{}},
    trampolim(){vivos().forEach(f=>{poe(f,'alto',2);poe(f,'forte',2);poe(f,'cego',1)});return{}},
    sombraPropria(){const a=umC(originais());a.V+=5;a.R=Math.max(1,a.R-4);return{a}},
    abelhas(){const a=umC(originais());fere(a,8,5);poe(a,'lento',2);poe(a,'cego',2);return{a}},
    tradutor(){vivos().forEach(f=>{if(!f.ent)f.humor='melancolico'});vivos().forEach(f=>f.estudo=(f.estudo||0)+.05);return{}}
  };
  const originais=()=>vivos().filter(f=>!f.visita&&!f.chefe),par=()=>{const l=originais(),a=umC(l),o=l.filter(x=>x.time!==a.time);return[a,o.length?umC(o):m.chefe?chefe:null]};
  const GRANDES=['entidade','feijao','portal','visitaAjuda','visitaContra','reflexo','trocaVida','trocaPoder'];
  let hist=null;
  function caos(){
    if(nCaos>=(orig.length>3?6:5)||cos)return false;
    const ids=Object.keys(CAOS).filter(k=>!usouCaos.has(k));if(!ids.length)return false;
    const quer=n===2||rc()<.62;if(!quer)return false;
    const pesos=ids.map(k=>k==='entidade'?3:GRANDES.includes(k)?2:1),t=pesos.reduce((a,b)=>a+b,0);let y=rc()*t,k=ids[ids.findIndex((_,i)=>(y-=pesos[i])<0)]||ids[0];
    const e=CAOS[k]();if(!e)return false;usouCaos.add(k);nCaos++;log({t:'caos',id:k,...e});return e.pula;
  }

  try{
    while(!acabou&&n<45){
      n++;let pula=false;
      if(m.caos&&n>1)pula=caos();
      if(!pula)fazPacto();
      hist=new Map(vivos().map(f=>[f,f.hp]));
      for(const f of vivos()){
        let q=(f.fixo.regen||0)+(f.pas.has('Regeneração Leve')?4:0)+(f.pas.has('Aura Curativa')?3:0)+(/Troll/.test(f.p.raca)?4:0);const z=dupla(f);if(z?.pas.has('Aura Curativa'))q+=4;if(n<14&&(q||f.fx.regen))cura(f,q+(f.fx.regen||0));
        if(f.fx.custoRodada)fere(f,f.fx.custoRodada);
        if(f.fx.imortal===n-1){fere(f,f.hp*.5);log({t:'prazo',a:f})}
        if(f.fx.aura&&n>1){for(const d of rivais(f))fere(d,f.fx.aura);if(n===2||n===5)log({t:'aura',a:f})}
        if(f.filhote>n){const d=rivais(f)[0];if(d){fere(d,9);if(!f.usos.fil){f.usos.fil=1;log({t:'filhote',a:f,d})}}}
      }
      if(n>1&&!pula&&r()<.28){const l=vivos().filter(f=>!f.ent),d=l[Math.floor(r()*l.length)];if(d.pas.has('Adaptação Ambiental'))log({t:'adapta',d});else if(d.hp>26){const x=fere(d,10+r()*9,8);log({t:'lugar',d,dano:x,frac:x/d.max})}}
      for(const f of vivos().map(f=>[Ve(f)+r()*7,f]).sort((a,b)=>b[0]-a[0]).map(x=>x[1])){
        if(acabou||pula)break;if(f.hp<=0||f.fora)continue;
        for(const[k,q]of[['queima',7],['sangra',5],['veneno',6]])if(st(f,k)&&f.hp>0&&!f.fora){
          const a=f['de_'+k];f.hp-=q;f.est.sofrido+=q;if(a){a.est.total+=q;a.est.dano.dot=(a.est.dano.dot||0)+q}
          const e={t:'dot',a:f,k,por:a};if(f.hp<=0)morre(f,a,e);log(e);depois(e)}
        if(f.hp<=0||f.fora||acabou)continue;
        if(f.dorme){f.dorme=0;log({t:'preso',a:f})}
        else if(st(f,'preso')){delete f.st.preso;log({t:'preso',a:f})}
        else if(!encruzilhada(f)&&!acabou&&f.hp>0){
          age(f);if(f.fx.extra&&!acabou&&f.hp>0&&r()<f.fx.extra){const d=escolheAlvo(f);if(d)ataca(f,d,golpeDe(f))}
          if(f.chefe&&orig.length>2&&!acabou&&r()<.25*orig.length){const d=escolheAlvo(f);if(d)ataca(f,d,golpeDe(f))}
          const z=dupla(f);if(z&&!acabou&&/^Cura/.test(f.nomePoder)&&z.hp<z.max*.5&&!f.usos.curaD){f.usos.curaD=1;cura(z,28);log({t:'curaDupla',a:f,d:z})}
        }
        for(const k in f.st)if(!/exposto|preso/.test(k))f.st[k]--;
      }
      inverte--;
      for(const f of fs){for(const k in f.rec)f.rec[k]--;f.ativos.forEach(a=>a.rc--);if(f.st.exposto)f.st.exposto--}
      if(!acabou)for(const f of vivos())if(f.visita&&f.ate<=n){f.fora='visita';if(f===cos)cos=null;log({t:'vai',a:f})}
    }
  }catch(e){if(e!==PAUSA)throw e}
  const v=pend||tregua?[]:m.chefe?(chefe.hp<=0?vivos().filter(f=>!f.visita):[]):times().size===1?vivos().filter(f=>!f.visita):[];
  return{fs,orig,ev,L:L0,ini,rodadas:n,vencedores:v,tregua,pend,escolhas,chefe,trocas,deuses,final:foto()};
}
function chances(fichas,op,vezes=400){
  const c=fichas.map(()=>0),L=lugar(op.arena),o={...op,modos:{...op.modos,decide:false},escolhas:null,lugar:L};let e=0;
  for(let i=0;i<vezes;i++){const x=luta(fichas,o,(i+1)*2654435761,true);x.vencedores.length?x.vencedores.forEach(f=>c[f.i]++):e++}
  if(op.duplas&&!op.modos?.chefe)for(let i=0;i<c.length;i+=2)c[i]=c[i+1]=Math.max(c[i],c[i+1]);
  return{p:c.map(x=>x/vezes),empate:e/vezes};
}
window.Simulador={luta,chances,lugar,dado,nomePoder,limpo};
})();
