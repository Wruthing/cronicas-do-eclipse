'use strict';
/* Decide a luta pelas fichas. A mesma semente sempre dá a mesma luta. Devolve a lista de acontecimentos que o narrador transforma em história. */
(function(){
const limpo=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function dado(n){let a=n>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const PO=window.SIM_PODERES,RA=window.SIM_RACAS,AR=window.SIM_ARTEFATOS;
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

function lugar(texto){
  const t=limpo(texto),l=window.SIM_LUGARES.find(x=>x.r.test(t)),c=window.SIM_CONDICOES.filter(x=>x.r.test(t)&&!(l&&/lava|mata|agua/.test(l.t.join())&&x.t.some(k=>l.t.includes(k)&&/lava|carniv/.test(k)))).slice(0,2);
  const b=[l||(c.length?null:window.SIM_LIVRE),...c].filter(Boolean);
  return{nome:texto,blocos:b,tags:new Set(b.flatMap(x=>x.t))};
}
function cria(p,i,dupla){
  const b=p.bonus||[0,0,0,0],[F,R,V,Q]=p.atributos.map((a,k)=>a+b[k]),pas=new Set(p.passivas),art=AR[p.artefato]||{w:['o '+p.artefato,'ms']},raca=RA[p.raca]||RA.Humano,an=raca.an;
  const f={id:p.id,p,i,time:dupla?Math.floor(i/2):i,F,R,V,Q,pas,art,raca,an,fixo:art.fixo||{},poder:PO[nomePoder(p.poder)],nomePoder:nomePoder(p.poder),st:{},escudo:0,rec:{poder:0,art:0,raca:0,amb:0,combo:0},usos:{},salvou:{},acertosArma:0,raiva:0,
    est:{dano:{},total:0,acertos:0,erros:0,desvios:0,salvo:{},absorvido:0,curado:0,quedas:[],sofrido:0}};
  if(pas.has('Força Sobre-humana'))f.F+=3;if(pas.has('Campo Gravitacional'))f.V+=2;if(f.fixo.pesa)f.V=Math.max(1,f.V-f.fixo.pesa);
  f.max=f.hp=66+4.2*R;return f;
}
function luta(fichas,op,semente,rapido){
  const r=dado(semente),L=op.lugar||lugar(op.arena),fs=fichas.map((p,i)=>cria(p,i,op.duplas)),ev=[];let n=0,pacto=null,acabou=false;
  const vivos=()=>fs.filter(f=>f.hp>0),times=()=>new Set(vivos().map(f=>f.time));
  const log=e=>{if(!rapido){e.n=n;e.vida=fs.map(f=>Math.max(0,f.hp/f.max));ev.push(e)}return e};
  const st=(f,k)=>f.st[k]>0,poe=(f,k,t)=>{f.st[k]=Math.max(f.st[k]||0,t)};
  const Fo=f=>Math.max(1,f.F+(st(f,'forte')?5:0)-(st(f,'fraco')?4:0)),Ve=f=>Math.max(1,f.V+(st(f,'veloz')?6:0)-(st(f,'lento')?4:0)+(L.tags.has('escuro')&&f.pas.has('Agilidade Sombria')?2:0)+(st(f,'alto')?3:0));
  const dupla=f=>op.duplas?fs.find(x=>x!==f&&x.time===f.time&&x.hp>0):null;
  const aliado=(a,b)=>a.time===b.time||pacto&&((pacto.a===a&&pacto.b===b)||(pacto.a===b&&pacto.b===a));
  const rivais=f=>vivos().filter(x=>x!==f&&!aliado(f,x));
  const imuneA=(d,el)=>{const p=(IMUNE[el]||[]).find(x=>d.pas.has(x));if(p)return p;if(el==='bio'&&d.an==='maquina'&&d.p.raca==='Autômato Arcano')return'corpo';if(el==='mente'&&d.p.raca==='Autômato Arcano')return'corpo';return''};
  const baseGolpe=f=>{const a=f.art;return(9+1.85*(a.longe?Fo(f)*.45+f.Q*.42:Fo(f)))*(a.arma?1.12:1)*(f.fixo.fraca||1)};
  const basePoder=(f,p)=>p.pot*(.74+f.Q*.021+Fo(f)*.006);

  function morre(d,a,e){
    if(d.pas.has('Alma Imortal')&&!d.usos.alma){d.usos.alma=1;d.hp=d.max*.35;d.st={};e.depois=()=>log({t:'renasce',a:d});return false}
    d.hp=0;e.morte=true;if(a&&a!==d){a.est.quedas.push(d);d.algoz=a}
    if(pacto&&(pacto.c===d||pacto.a===d||pacto.b===d)){const q=pacto;pacto=null;if(q.c===d&&vivos().length===2)e.fimPacto=q}
    if(times().size<=1)acabou=true;return true;
  }
  /* o = {como, base, el, ac, st, arma, longe} */
  function ataca(a,d,o){
    const e={t:'acao',a,d,como:o.como,nome:o.nome,el:o.el,arma:o.arma,sub:[],dano:0};
    const fim=()=>{log(e);a.ultimo=o.como;a.ultimoAlvo=d;delete a.st.oculto;e.depois?.();if(e.fimPacto&&!acabou)log({t:'fimPacto',a:e.fimPacto.a.hp>0?e.fimPacto.a:e.fimPacto.b,b:e.fimPacto.b,c:e.fimPacto.c});return e};
    const erra=(k,por)=>{e.falha=k;e.por=por;a.est.erros++;d.est.desvios++;if(por)d.est.salvo[por]=(d.est.salvo[por]||0)+1;return fim()};
    const certa=o.arma&&a.fixo.certeira;
    if(st(d,'intangivel')){delete d.st.intangivel;return erra('intangivel')}
    if(st(d,'leitura')&&!certa&&r()<.8){delete d.st.leitura;poe(a,'exposto',2);return erra('leitura')}
    if(st(d,'oculto')&&!ve(a)&&r()<.5)return erra('invisivel');
    const im=imuneA(d,o.el);
    if(im){if(im==='Absorção de Energia'){d.hp=Math.min(d.max,d.hp+10);d.est.curado+=10}a.sabe=a.sabe||{};a.sabe[d.i+o.como]=1;return erra('imune',im)}
    let c=(o.como==='golpe'||o.como==='combo'?.68+.0125*(Ve(a)-Ve(d))+.005*(a.Q-d.Q):.68+.009*(Ve(a)-Ve(d))+.009*(a.Q-d.Q))+(o.ac||0)+(o.arma?a.fixo.ac||0:0)-(st(a,'cego')?.24:0)+(st(d,'preso')?.25:0)+(st(a,'folego')?.08:0)-(st(d,'alto')&&!a.art.longe&&o.como==='golpe'&&a.an!=='asas'?.2:0);
    c=certa?.95:Math.max(.2,Math.min(.94,c));
    if(r()>=c)return erra('erro');
    for(const p of d.pas){const s=SALVA[p];if(!s||(d.salvou[p]||0)>=s[1]||s[2]&&!s[2](a,d,o,L))continue;if(r()<s[0]*(certa?.4:1)){d.salvou[p]=(d.salvou[p]||0)+1;return erra('salva',p)}}
    if(d.fixo.reflete&&(a.art.longe&&o.arma||o.el==='energia'||o.el==='luz')&&r()<.25){a.hp=Math.max(1,a.hp-o.base*.5);d.est.total+=o.base*.5;return erra('reflete')}
    let x=o.base*(.7+r()*.6);if(r()<.09){x*=1.6;e.cheio=1}
    x*=1-Math.max(0,d.R*(1-(o.arma?a.fixo.fura||0:0)))*.0145;
    const fis=FISICO.has(o.el);
    if(fis){if(d.nomePoder==='Super Resistência')x*=.74;if(d.an==='gel'||d.an==='etereo')x*=.82;if(d.an==='pedra')x*=.92}
    if(d.pas.has('Pele Grossa')&&(o.el==='corte'||o.el==='perfura')){x*=.8;if(!d.usos.pele){d.usos.pele=1;e.sub.push('Pele Grossa')}}
    if(d.pas.has('Supressão da Dor'))x*=.92;if(d.fixo.casca)x-=d.fixo.casca;
    if(o.el==='fogo'&&/Troll|Vampiro/.test(d.p.raca)||o.el==='luz'&&/Vampiro/.test(d.p.raca))x*=1.3;
    if(st(d,'exposto')){x*=1.22;delete d.st.exposto}
    if(o.como!=='golpe'&&st(a,'amplo')){x*=1.45;delete a.st.amplo}
    if(st(a,'folego'))x*=1.3;if(o.arma&&a.fixo.pontos)x+=2;if(o.arma&&a.fixo.acumula){x+=a.raiva;a.raiva=Math.min(10,a.raiva+a.fixo.acumula)}
    if(d.fixo.terror&&!a.pas.has('Presença Calmante'))x*=.93;
    x*=1+Math.max(0,n-7)*.1;x=Math.max(3,x);
    const par=dupla(d);
    if(par&&x>d.hp*.5&&par.hp>d.hp&&!par.usos.cobre&&r()<.45){par.usos.cobre=1;e.cobre=d;e.d=d=par;par.est.salvo.parceiro=1}
    const ax=d.art.x;
    if(ax?.auto&&!d.usos.auto&&(ax.auto===1?x>d.max*.13:d.hp-x<d.max*ax.auto)){d.usos.auto=1;const q=Math.min(x,ax.escudo);x-=q;d.est.absorvido+=q;e.sub.push('auto');if(x<4){e.dano=0;e.contido=1;a.est.erros++;return fim()}}
    if(d.escudo>0){if(o.arma&&a.fixo.semEscudo)d.escudo=0;else{const q=Math.min(x,d.escudo);d.escudo-=q;x-=q;d.est.absorvido+=q;if(x<4){e.contido=1;e.sub.push('escudo');a.est.erros++;return fim()}e.sub.push('quebra')}}
    d.hp-=x;e.dano=x;e.frac=x/d.max;a.est.acertos++;a.est.total+=x;d.est.sofrido+=x;a.est.dano[o.como]=(a.est.dano[o.como]||0)+x;d.bateu=a;
    if(a.fixo.dreno&&o.arma){a.hp=Math.min(a.max,a.hp+x*a.fixo.dreno);a.est.curado+=x*a.fixo.dreno}
    if(o.cura){a.hp=Math.min(a.max,a.hp+o.cura);a.est.curado+=o.cura}
    if(d.hp<=0){morre(d,a,e);return fim()}
    if(o.arma&&a.fixo.veneno&&++a.acertosArma%3===0)aplica(d,'veneno',a);
    if(o.arma&&a.fixo.fogo&&r()<.3)aplica(d,'queima',a);
    if(o.st&&r()<.62+.015*(a.Q-d.Q)&&aplica(d,o.st,a))e.st=o.st;
    if(d.pas.has('Sangue Ácido')&&!a.art.longe&&(o.como==='golpe'||o.como==='combo')){a.hp=Math.max(1,a.hp-5);e.sub.push('Sangue Ácido')}
    return fim();
  }
  function aplica(d,k,a){
    if(k==='veneno'&&(d.pas.has('Resistência a Venenos')||/maquina|pedra|etereo/.test(d.an))||k==='queima'&&d.pas.has('Imunidade a Fogo')||k==='sangra'&&/maquina|pedra|etereo|gel/.test(d.an)||k==='exposto'&&d.pas.has('Equilíbrio Perfeito'))return false;
    if(k==='preso'){if((d.folga||0)>n)return false;d.folga=n+3;poe(d,'preso',1);return true}
    poe(d,k,k==='exposto'?2:3);if(/veneno|queima|sangra/.test(k))d['de_'+k]=a;return true;
  }
  function usaEfeito(a,d,x,como){                                    // efeito no próprio corpo ou estado no outro, sem golpe
    if(x.eu)poe(a,x.eu,x.eu==='leitura'||x.eu==='intangivel'?2:x.eu==='amplo'?3:3);
    if(x.escudo){a.escudo=Math.max(a.escudo,x.escudo*(.8+a.R*.02))}
    if(x.cura){const q=Math.min(a.max-a.hp,x.cura*(1+a.Q*.01)*Math.max(.1,1-Math.max(0,n-9)*.12));a.hp+=q;a.est.curado+=q}
    if(x.ex)aplica(d,x.ex,a);
    log({t:'si',a,d,como,nome:como==='poder'?a.nomePoder:como==='art'?a.p.artefato:a.p.raca});
  }
  function escolheAlvo(f){
    const l=rivais(f);if(!l.length)return null;if(l.length===1)return l[0];
    if(pacto&&(pacto.a===f||pacto.b===f)&&pacto.c.hp>0)return pacto.c;
    let m=null,mv=-1;for(const d of l){const v=(1+(1-d.hp/d.max)*f.Q*.07+(f.bateu===d?.5:0)+(d.F+d.Q)*.006*f.Q*.1)*(.45+r()*(1.25-f.Q*.03));if(v>mv){mv=v;m=d}}return m;
  }
  function age(f){
    const d=escolheAlvo(f);if(!d)return;
    const falta=f.max-f.hp,b=baseGolpe(f),p=f.poder,ax=f.art.x,rx=f.raca.x,sabe=k=>f.sabe?.[d.i+k],op2=[];
    const ruido=()=>1+(r()-.5)*(1.7-f.Q*.055),rep=k=>f.ultimo===k?.6:1;
    op2.push(['golpe',b*.68]);
    if(f.rec.poder<=0){
      if(p.t==='atq')op2.push(['poder',(basePoder(f,p)*(f.nomePoder==='Controle do Clima'&&L.tags.has('fechado')?.75:1)+(p.st?4:0)+5)*.68*(1+(p.ac||0))*(sabe('poder')&&f.Q>7?0:1)*(n===1?1.5:1)]);
      else{let v=0;if(p.eu)v=st(f,p.eu)?0:b*.68+(n<3?9:4);if(p.escudo)v=f.escudo>4?0:b*.5+10;if(p.cura)v=falta>p.cura?b*.4+p.cura*.75*(falta/f.max+.4):0;op2.push(['si',v])}
      if(f.usos.poder&&f.rec.combo<=0&&f.Q>=6&&(f.usos.combo||0)<3)op2.push(['combo',(b*1.2+(p.pot||14)*.4)*.7]);
    }
    if(ax&&!ax.auto&&f.rec.art<=0&&(f.usos.art||0)<(ax.uma?1:3)){
      const forte=ax.dano?ax.dano+Fo(f)*.5+f.Q*.35:0;
      op2.push(['art',ax.dano?(forte+(ax.ef?4:0))*.68:ax.cura?(falta>22?b*.3+ax.cura*.9:0):ax.escudo?(f.escudo>4?0:b*.4+10):ax.ef?(st(d,ax.ef)?0:b*.4+8):st(f,ax.eu)?0:b*.5+8]);
    }
    if(rx&&f.rec.raca<=0&&(f.usos.raca||0)<2)op2.push(['raca',rx.dano?(rx.dano+Fo(f)*.35+5)*.68:rx.cura?(falta>24?b*.35+rx.cura:0):rx.escudo?(f.escudo>4?0:b*.4+7):b*.45+7]);
    if(f.Q>=6&&f.rec.amb<=0&&n>1&&(f.usos.amb||0)<2)op2.push(['amb',(9+f.Q*.85)*.72]);
    let k='golpe',kv=-1;for(const[x,v]of op2){const w=v*ruido()*rep(x);if(w>kv){kv=w;k=x}}
    f.usos[k]=(f.usos[k]||0)+1;
    const golpe=()=>ataca(f,d,{como:'golpe',base:b,el:f.fixo.caos?['fogo','gelo','raio'][Math.floor(r()*3)]:f.art.arma||'impacto',arma:!!f.art.arma,longe:f.art.longe});
    const segue=()=>{if(!acabou&&d.hp>0&&r()<.42+Ve(f)*.017)golpe()};
    if(k==='golpe')golpe();
    else if(k==='poder'){f.rec.poder=1+(p.rec||0);if(p.escudo)f.escudo=Math.max(f.escudo,p.escudo);if(p.custo)f.hp=Math.max(1,f.hp-p.custo);ataca(f,d,{como:'poder',nome:f.nomePoder,base:basePoder(f,p)*(f.nomePoder==='Controle do Clima'&&L.tags.has('fechado')?.75:1),el:p.el,ac:p.ac,st:p.st,cura:p.cura})}
    else if(k==='si'){f.usos.poder=1;f.rec.poder=1+(p.rec||1);usaEfeito(f,d,p,'poder');segue()}
    else if(k==='combo'){f.rec.poder=1+(p.rec||0);f.rec.combo=3;ataca(f,d,{como:'combo',nome:f.nomePoder,base:b*1.2+(p.pot||14)*.4*(.7+f.Q*.02),el:f.art.arma||'impacto',arma:!!f.art.arma,ac:.04})}
    else if(k==='art'){f.rec.art=1+(ax.rec||2);if(ax.dano){for(const q of ax.todos?rivais(f).filter(q=>q===d||r()<.4):[d]){if(acabou||f.hp<=0)break;ataca(f,q,{como:'art',nome:f.p.artefato,base:ax.dano+Fo(f)*.5+f.Q*.35,el:ax.el,ac:ax.ac,st:ax.ef,arma:!!f.art.arma})}}
      else{if(ax.ef)aplica(d,ax.ef,f);usaEfeito(f,d,ax,'art');segue()}}
    else if(k==='raca'){f.rec.raca=4;if(rx.dano)ataca(f,d,{como:'raca',nome:f.p.raca,base:rx.dano+Fo(f)*.35+4,el:rx.el,st:rx.ef,cura:rx.cura});else{if(rx.ef)aplica(d,rx.ef,f);usaEfeito(f,d,rx,'raca');segue()}}
    else{f.rec.amb=3;ataca(f,d,{como:'amb',base:9+f.Q*.95,el:'lugar',st:'exposto',ac:-.03})}
  }
  function fazPacto(){
    if(op.duplas||pacto||vivos().length<3||n%2)return;
    const l=vivos(),peso=f=>f.hp+f.F*4+f.Q*2,c=[...l].sort((a,b)=>peso(b)-peso(a))[0],o=l.filter(x=>x!==c).sort((a,b)=>b.Q-a.Q),[a,b]=o;
    if(peso(c)<1.1*peso(a)&&r()<.6)return;
    if(r()<(a.Q>=9&&b.Q>=6?.55:.15)){pacto={a,b,c};log({t:'pacto',a,b,c})}
  }
  while(!acabou&&n<40){
    n++;fazPacto();
    for(const f of vivos()){let q=(f.fixo.regen||0)+(f.pas.has('Regeneração Leve')?4:0)+(f.pas.has('Aura Curativa')?3:0)+(/Troll/.test(f.p.raca)?4:0);const z=dupla(f);if(z?.pas.has('Aura Curativa'))q+=4;if(q&&f.hp<f.max&&n<14){q=Math.min(q,f.max-f.hp);f.hp+=q;f.est.curado+=q;f.regenerou=(f.regenerou||0)+q}}
    if(n>1&&r()<.3){const l=vivos(),d=l[Math.floor(r()*l.length)];if(d.pas.has('Adaptação Ambiental'))log({t:'adapta',d});else if(d.hp>26){const x=Math.min(d.hp-8,10+r()*9);d.hp-=x;d.est.sofrido+=x;log({t:'lugar',d,dano:x,frac:x/d.max})}}
    for(const f of vivos().map(f=>[Ve(f)+r()*7,f]).sort((a,b)=>b[0]-a[0]).map(x=>x[1])){
      if(acabou)break;if(f.hp<=0)continue;
      for(const[k,q]of[['queima',7],['sangra',5],['veneno',6]])if(st(f,k)&&f.hp>0){
        const a=f['de_'+k];f.hp-=q;f.est.sofrido+=q;if(a){a.est.total+=q;a.est.dano.dot=(a.est.dano.dot||0)+q}
        const e={t:'dot',a:f,k,por:a};if(f.hp<=0)morre(f,a,e);log(e);e.depois?.();if(e.fimPacto&&!acabou)log({t:'fimPacto',a:e.fimPacto.a,b:e.fimPacto.b,c:e.fimPacto.c})}
      if(f.hp<=0||acabou)continue;
      if(!f.usos.folego&&f.hp<f.max*.25&&r()<.7){f.usos.folego=1;poe(f,'folego',2);const d=escolheAlvo(f);if(d)log({t:'folego',a:f,d})}
      if(st(f,'preso')){delete f.st.preso;log({t:'preso',a:f})}
      else{
        if(pacto&&pacto.a===f&&pacto.c.hp<pacto.c.max*.5&&f.Q>=11&&r()<.2){const{a,b}=pacto;pacto=null;log({t:'trai',a,b});poe(b,'exposto',2);ataca(a,b,{como:'golpe',base:baseGolpe(a)*1.15,el:a.art.arma||'impacto',arma:!!a.art.arma,ac:.2})}
        else age(f);
        const z=dupla(f);if(z&&!acabou&&/^Cura/.test(f.nomePoder)&&z.hp<z.max*.5&&!f.usos.curaD){f.usos.curaD=1;z.hp=Math.min(z.max,z.hp+28);log({t:'curaDupla',a:f,d:z})}
      }
      for(const k in f.st)if(!/exposto|preso/.test(k))f.st[k]--;
    }
    for(const f of fs){for(const k in f.rec)f.rec[k]--;if(f.st.exposto)f.st.exposto--}
  }
  const v=vivos();return{fs,ev,L,rodadas:n,vencedores:times().size===1?v:[],semente};
}
function chances(fichas,op,vezes=400){
  const c=fichas.map(()=>0),L=lugar(op.arena);let e=0,rod=0;
  for(let i=0;i<vezes;i++){const x=luta(fichas,{...op,lugar:L},(i+1)*2654435761,true);rod+=x.rodadas;x.vencedores.length?x.vencedores.forEach(f=>c[f.i]++):e++}
  if(op.duplas)for(let i=0;i<c.length;i+=2)c[i]=c[i+1]=Math.max(c[i],c[i+1]);
  return{p:c.map(x=>x/vezes),empate:e/vezes,rodadas:rod/vezes};
}
window.Simulador={luta,chances,lugar,dado,nomePoder,limpo};
})();
