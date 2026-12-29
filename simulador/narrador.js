'use strict';
/* Transforma os acontecimentos da luta em capítulos. Tem o próprio dado, para que o texto nunca mude o resultado. */
(function(){
const CO=window.SIM_COLA,FA=window.SIM_FALAS,CP=window.SIM_CORPO,PS=window.SIM_PASSIVAS;
const ART={'':{ms:'o ',fs:'a ',mp:'os ',fp:'as '},de:{ms:'do ',fs:'da ',mp:'dos ',fp:'das '},a:{ms:'ao ',fs:'à ',mp:'aos ',fp:'às '},em:{ms:'no ',fs:'na ',mp:'nos ',fp:'nas '},por:{ms:'pelo ',fs:'pela ',mp:'pelos ',fp:'pelas '}};
const NUM=['zero','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze'];
const junta=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l.at(-1);
const M='\u0001';                                                    // protege nomes que começam com minúscula
function conta(fichas,op,semente){
  const R=Simulador.luta(fichas,op,semente),{fs,ev,L}=R,r=Simulador.dado(semente^0x5bd1e995),usado={};
  const um=(l,k)=>{                                                  // sorteia sem repetir até acabar a lista
    if(!Array.isArray(l))l=[l];k=k||l[0];const u=usado[k]=usado[k]||[];let livre=l.map((_,i)=>i).filter(i=>!u.includes(i));
    if(!livre.length){const ult=u.at(-1);usado[k]=[];livre=l.map((_,i)=>i).filter(i=>l.length<2||i!==ult)}
    const i=livre[Math.floor(r()*livre.length)];usado[k].push(i);return l[i];
  };
  const novo=(l,k)=>{const n=(usado['n'+k]=usado['n'+k]||0);if(n>=l.length)return null;usado['n'+k]++;return um(l,k)};   // só o que ainda não foi contado
  const filtra=(l,k,ok)=>{const u=usado[k]=usado[k]||[];let v=l.map((_,i)=>i).filter(i=>ok(l[i])),x=v.filter(i=>!u.includes(i));if(!x.length){usado[k]=u.filter(i=>!v.includes(i));x=v.length>1?v.filter(i=>i!==u.at(-1)):v}const i=x[Math.floor(r()*x.length)];usado[k].push(i);return l[i].replace(/^#/,'')};
  const chance=x=>r()<x;
  /* nomes */
  for(const f of fs){f.nome=f.p.nome;f.g=f.p.g==='f'?'f':'m';f.lesoes=[];f.falou=0}
  for(const f of fs){const e=(f.g==='f'?f.raca.ef:f.raca.e)[0];f.epi=fs.some(x=>x!==f&&(x.g==='f'?x.raca.ef:x.raca.e)[0]===e)?null:[e,(/^a /.test(e)?'f':'m')+'s']}
  const np=([t,gn],mod,s,p)=>{
    if(mod==='v')return/p$/.test(gn)?p:s;if(mod==='o')return{ms:'o',fs:'a',mp:'os',fp:'as'}[gn];
    return ART[mod==='c'?'':mod||''][gn]+t.replace(/^(os|as|o|a) /,'');
  };
  const pes=(f,mod)=>{const F=f.g==='f';switch(mod){case undefined:return M+f.nome;case'o':return F?'a':'o';case'ele':return F?'ela':'ele';case'dele':return F?'dela':'dele';case'nele':return F?'nela':'nele';case'F':case'R':case'V':case'Q':return f[mod];default:return({de:'de ',a:'a ',em:'em ',por:'por '}[mod]||'')+M+f.nome}};
  const CARNE=/carne|asas|fera|escamas|cascos/;
  const consequencia=(l,k,d,semParte)=>{const an=CO.anat[d.an];if(k==='media'&&an&&chance(.4)){const x=novo(an,'an'+d.i);if(x&&!(semParte&&/\{pD/.test(x)))return x}return filtra(l,k,x=>!(semParte&&/\{pD/.test(x))&&(x[0]!=='#'||CARNE.test(d.an)))};
  /* título de batalha antiga dentro de uma frase: "no Torneio do Eclipse", "na trégua do Petrel-III" */
  const titulo=(t,mod)=>{let g;const m=t.match(/^(os|as|o|a) (.+)/i);if(m){g={o:'ms',a:'fs',os:'mp',as:'fp'}[m[1].toLowerCase()];t=m[2]}else g=/^(Cidadela|Cratera|Petro|Torre)/.test(t)?'fs':/^Ruínas/.test(t)?'fp':/^(Trono|Coração|Bio-Domo|Jardim|Torneio|Cemitério|Santuário)/.test(t)?'ms':'';return(g?ART[mod||''][g]:mod?{de:'de ',em:'em '}[mod]:'')+M+t};
  const arma=f=>f.art.arma?f.art.w:f.raca.nat;
  const partes=f=>CP[f.an]||CP.carne;
  const lista=f=>f.lesoes.length?junta(f.lesoes.slice(-2)):f.hp/f.max>.75?'alguns arranhões':'cortes por todo lado';
  function escreve(t,c){
    const s=t.replace(/\{(\w+)(?:\.(\w+))?(?:\|([^|}]*)\|([^}]*))?\}/g,(x,k,mod,s1,p1)=>{
      const f=c[k.at(-1)];
      if(k==='T')return titulo(c.T,mod);
      if(/^[ABCD]$/.test(k))return pes(f,mod);
      switch(k[0]){
        case'e':return f.epi?np(f.epi,mod):pes(f,mod==='c'?undefined:mod);
        case't':return np(f.art.w,mod);
        case'w':return np(k==='wA'&&c.arma?c.arma:arma(f),mod,s1,p1);
        case'p':return k==='pA'||k==='pD'?np(c.parte||partes(f).p[0],mod,s1,p1):x;
        case's':return np(partes(f).sg,mod);
        case'l':return k==='lD'?(c.parte||partes(f).p[0])[2]:k==='lA'?lista(f):c[k]??x;
      }
      return c[k]??x;
    });
    return s.replace(/(^|(?<!\.\.)[.!?"”] +|\n)([a-zà-ú])/g,(x,a,b)=>a+b.toUpperCase()).replaceAll(M,'');
  }
  /* falas */
  const jeito=f=>f.an==='maquina'&&f.p.raca!=='Ciborgue Avançado'||f.p.raca==='Ciborgue Avançado'&&f.i%2&&f.Q<17?'m':f.Q<=5?0:f.Q<=11?1:f.Q<=16?2:3;
  let ultimoFalou=null;
  function fala(f,tipo,x={},solta){
    const j=jeito(f),c={A:f,...x},t=escreve(um(FA[tipo][j],'F'+tipo+j),c).replace(/^([a-zà-ú])/,m=>m.toUpperCase());f.falou++;ultimoFalou=f;
    if(solta)return`— *${t}*`;
    const v=escreve('§'+um(CO.diz[j],'V'+j),c).slice(1);
    return`— *${t.replace(/(?<!\.)\.$/,'')}* — ${v}.`;
  }
  const passado=(a,b)=>(op.passado||[]).filter(x=>(x.a===a.id&&x.b===b.id)||(x.a===b.id&&x.b===a.id)).at(-1);
  function encontro(a,b){                                             // o que um já viveu com o outro
    const p=passado(a,b);if(!p)return null;const c={T:p.titulo};
    if(p.tipo==='dupla')return[fala(a,'amigo',c)];
    const perdeu=p.a===a.id?b:a,ganhou=perdeu===a?b:a;return[fala(perdeu,'rival',c),fala(ganhou,'rival2',c)];
  }

  /* capítulo de abertura */
  const abre=[];
  const nomeArena=(op.arena||'A arena').trim().replace(/\.$/,'');
  abre.push(`**Arena:** ${nomeArena}.`);
  for(const b of L.blocos)abre.push(b.d);
  const chegada=[];
  const ordem=[...fs].sort(()=>r()-.5);if(op.duplas)ordem.sort((a,b)=>a.time-b.time);
  ordem.forEach((f,i)=>{
    const c={A:f,P:f.nomePoder},ap=um(f.raca.ap,'ap'+f.p.raca),p=[/\{A[.}]/.test(ap)?ap:ap.replace(/\{eA/,'{A')],lu=f.p.ultima,hk=f.p.hall?'hall':lu?(lu.empate?'':lu.venceu?'venceu':'perdeu'):f.p.novo?'novo':'';c.T=lu?.titulo;
    if(f.p.situacao==='morto')p.push(um(CO.morto));else if(hk)p.push(um(CO.hist[hk],'hi'+hk));
    const e=[f.p.atributos[0]<=3?'f1':f.F>=18?'f2':'',f.p.atributos[1]<=4?'r1':f.R>=18?'r2':'',f.p.atributos[2]<=3?'v1':f.V>=17?'v2':''].filter(x=>x&&!usado['co'+x]);
    if(e.length)p.push(um(CO.corpo[e[Math.floor(r()*e.length)]],'co'+e[0]));
    p.push(um(CO.mente[f.Q<=5?0:f.Q<=11?1:f.Q<=16?2:3],'me'+(f.Q<=5?0:f.Q<=11?1:f.Q<=16?2:3)));
    if(fs.length<=5||i%2)p.push(um(CO.arma,'arma'));
    if(fs.length<=4||i%2===0)p.push(um(CO.poder,'poder'));
    let t=escreve(p.join(' '),{...c,arma:f.art.w});const k=t.indexOf(f.nome);if(k>=0)t=t.slice(0,k)+`**${f.nome}**`+t.slice(k+f.nome.length);
    chegada.push(t);
    if(op.duplas&&i%2){const a=ordem[i-1],q=(op.passado||[]).find(x=>x.tipo==='dupla'&&[x.a,x.b].includes(a.id)&&[x.a,x.b].includes(f.id));chegada.push(q?escreve('{A} e {B} já tinham lutado juntos {T.em}. Não precisaram combinar nada.',{A:a,B:f,T:q.titulo}):escreve(um(CO.par,'par'),{A:a,B:f}))}
  });
  let papo=null;for(const a of ordem)for(const b of ordem)if(!papo&&a!==b&&a.time!==b.time)papo=encontro(a,b);
  if(papo)chegada.push(...papo);
  else{const a=um(ordem,'q1'),b=ordem.find(x=>x.time!==a.time&&x!==a);chegada.push(fala(a,'abre'));if(b&&chance(.8))chegada.push(fala(b,'abre'))}

  /* cada acontecimento vira um ou mais parágrafos */
  const muita=ev.filter(e=>e.t==='acao').length,denso=muita>26?.6:muita>17?.3:0;
  let ultimaParte=null,seq=0;
  const parteDe=f=>{const l=partes(f).p;let p=l[Math.floor(r()*l.length)];if(p===ultimaParte)p=l[(l.indexOf(p)+1)%l.length];return ultimaParte=p};
  const cenaCaos={fogo:'uma bola de fogo',gelo:'uma rajada de gelo',raio:'um raio torto'};
  function acao(e){
    const{a,d}=e,suave=op.fim==='rendicao',c={A:a,D:e.cobre||d,parte:parteDe(d),caos:cenaCaos[e.el]||'uma faísca'},po=window.SIM_PODERES[e.nome],ax=a.art,s=[],out=[];
    const erro=e.falha==='erro',errou=!!e.falha;
    if(!errou&&!e.morte&&!e.cheio&&e.frac<.13&&!e.sub.length&&chance(denso))return[];
    if(erro&&e.como==='golpe'&&chance(denso))return[];
    if(seq&&chance(.16)&&ultimoFalou!==a)s.push(um(CO.liga,'liga'));seq++;
    /* a tentativa */
    let t='';const usaMorte=e.morte&&!e.cobre;
    const dentro=e.nome==='Controle do Clima'&&L.tags.has('fechado');c.P=e.nome;
    if(e.como==='poder')t=erro?novo(po.m,'pm'+e.nome)||um(CO.denovo.poderErro,'dpe'):usaMorte&&!suave?(dentro?po.fd:po.f[0]):novo(dentro?po.hd:po.h,'ph'+e.nome)||um(CO.denovo.poder,'dp');
    else if(e.como==='combo')t=novo([po.u],'u'+a.i)||um(CO.denovo.combo,'dc');
    else if(e.como==='art')t=novo([ax.x.tx],'ax'+a.i)||um(CO.denovo.dano,'dd');
    else if(e.como==='raca')t=novo([a.raca.x.tx],'rx'+a.i)||um(CO.golpe,'golpe');
    else if(e.como==='amb'){const b=L.blocos[Math.floor(r()*L.blocos.length)];t=novo(b.u,'u'+b.d)||um(['{A} usou o lugar a seu favor mais uma vez, e {D} descobriu outro defeito do chão.','{A} atraiu {D} para o pior canto da arena e atacou ali.','{A} já conhecia cada armadilha daquele lugar. {D} estava conhecendo agora.'],'ug')}
    else if(ax.arma&&chance(.75))t=erro?novo(ax.m,'am'+a.i)||um(CO.esquiva,'esq'):usaMorte&&ax.f&&!suave?ax.f:novo(ax.h,'ah'+a.i)||um(CO.golpe,'golpe');
    else t=erro?um(CO.esquiva,'esq'):usaMorte?(chance(.6)&&!ax.arma&&!suave?a.raca.f:um(CO.fim,'fim')):!ax.arma&&chance(.6)&&novo(a.raca.h,'rh'+a.i)||um(CO.golpe,'golpe');
    if(e.como==='poder'&&!/\{[ew]?A[.}|]/.test(t))t=um(CO.usa,'usa')+' '+t;
    const contra={A:a,D:d,parte:c.parte};
    if(errou&&!erro){                                                 // alguma defesa resolveu
      const inicio=e.como==='poder'?`{A} usou ${e.nome}.`:e.como==='combo'?`{A} juntou ${e.nome} e {wA} no mesmo ataque.`:e.como==='art'?`{A} recorreu {wA.a}.`:e.como==='raca'?um(["{A} atacou com o que a própria raça ensina.","{A} deixou o instinto do próprio sangue escolher o ataque."],'ri'):e.como==='amb'?um(["{A} tentou usar o lugar contra {D}.","{A} procurou no cenário uma arma maior que a própria."],'ai'):um(["{A} avançou com {wA}.","{A} buscou a distância curta, com {wA}.","{A} atacou sem aviso."],'ii');
      s.push(e.como==='art'?escreve(inicio,{...contra,arma:ax.w}):escreve(inicio,contra));
      const k=e.falha==='salva'||e.falha==='imune'?e.por:'';
      if(k&&PS[k]&&k!=='corpo'){const x=novo(PS[k],'ps'+k+d.i);s.push(x||um(CO.salva2,'s2').replace('{K}',M+k))}
      else if(k==='corpo')s.push("Não havia mente nem carne em {D} para aquilo alcançar. {D} continuou andando.");
      else if(e.falha==='reflete')s.push(`O ataque bateu ${escreve('{wD.em}',{D:d})} e voltou pelo mesmo caminho. {A} provou do próprio golpe.`);
      else s.push(um(CO[e.falha],e.falha));
    }else{
      s.push(e.como==='art'?escreve(t,{...c,arma:ax.w}):t);
      if(e.cobre){s.push(escreve(um(CO.cobre,'cobre'),{A:d,D:e.cobre}))}
      if(erro){if(d.V-a.V>=6&&chance(.3))s.push(um(CO.numE,'numE'))}
      else if(e.morte){
        if(!usaMorte)s.push(um(CO.fim,'fim'));
        else if(e.como!=='poder'&&e.como!=='golpe'||suave&&chance(.5))s.push("Foi o último golpe que {D} recebeu.");
        s.push(op.fim==='rendicao'?um(CO.rende,'rende'):um(CO.morte[d.an]||CO.morte.carne,'mo'+(CO.morte[d.an]?d.an:'carne')));
      }else{
        const temParte=/\{pD/.test(t);
        if(e.sub.includes('auto'))s.push(escreve(d.art.x.tx,{A:d,D:a,arma:d.art.w}));
        else if(e.sub.includes('escudo'))s.push(um(CO.escudo,'esc'));
        else{
          if(e.sub.includes('quebra'))s.push(um(CO.quebra,'que'));
          if(e.sub.includes('Pele Grossa'))s.push(PS['Pele Grossa'][0]);
          const grav=e.frac>=.3?'grave':e.frac>=.14?'media':'leve',fis=e.como==='golpe'||e.como==='combo';
          if(grav==='grave'){if(d.lesoes.includes(c.parte[2]))s.push(consequencia(CO.media,'media',d,temParte));else{s.push(consequencia(CO.grave,'grave',d,temParte));d.lesoes.push(c.parte[2])}}
          else if(grav==='media')s.push(consequencia(CO.media,'media',d,temParte));
          else if(e.como!=='poder'||chance(.75))s.push(consequencia(CO.leve,'leve',d,temParte));
          if(fis&&!ax.longe&&a.F-d.R>=6&&grav!=='leve'&&chance(.4))s.push(um(CO.numF,'numF'));
          else if(fis&&d.R-a.F>=7&&grav==='leve'&&chance(.5))s.push(um(CO.numR,'numR'));
          else if(a.V-d.V>=6&&chance(.2))s.push(um(CO.numV,'numV'));
        }
        if(e.sub.includes('Sangue Ácido'))s.push(PS['Sangue Ácido'][0]);
      }
    }
    const cc=e.cobre?{A:a,D:d,parte:c.parte,caos:c.caos}:c;
    out.push(s.map((x,i)=>/\{/.test(x)?escreve(x,i===s.length-1||!e.cobre?cc:c):x).join(' '));
    if(e.morte){if(fs.filter(f=>f.vidaNarrada>0&&f!==d).length)d.vidaNarrada=0;}
    else if(chance(.32)){
      const q=errou?d:chance(.6)?a:d,tipo=errou?'erra':q===a?'acerta':'apanha';
      if(q!==ultimoFalou&&!(tipo==='acerta'&&e.contido))out.push(fala(q,tipo));
    }
    return out;
  }
  function paragrafos(e){
    const c={A:e.a,D:e.d,B:e.b,C:e.c};
    switch(e.t){
      case'acao':return acao(e);
      case'si':{const o=e.como==='poder'?window.SIM_PODERES[e.nome]:e.como==='art'?e.a.art.x:e.a.raca.x,x=e.como==='poder'&&novo(o.h,'ph'+e.nome)||e.como!=='poder'&&novo([o.tx],(e.como==='art'?'ax':'rx')+e.a.i)||um(CO.denovo[o.cura?'cura':o.escudo?'escudo':o.eu?'eu':'ef'],'de'+(o.cura?'c':o.escudo?'s':o.eu?'u':'f'));return[escreve(x,{...c,parte:parteDe(e.d),...(e.como==='art'?{arma:e.a.art.w}:{})})]}
      case'dot':return e.morte?[escreve(CO.tomba[e.k]+' '+(op.fim==='rendicao'?um(CO.rende,'rende').replaceAll('{A} parou.','A luta parou.'):um(CO.morte[e.a.an]||CO.morte.carne,'mo'+e.a.an)),{A:e.a,D:e.a})]:chance(.4-denso*.3)?[escreve(um(CO[e.k],e.k),c)]:[];
      case'preso':return[escreve(um(CO.preso,'preso'),c)];
      case'folego':return[escreve(um(CO.folego,'folego'),c),fala(e.a,'folego')];
      case'renasce':return[escreve(PS['Alma Imortal'][0],{D:e.a,A:e.a})];
      case'lugar':{const b=L.blocos.find(b=>!usado['x'+b.d]),p=parteDe(e.d);if(!b)return[];usado['x'+b.d]=[1];return[escreve(b.x+(e.frac>.13?' '+consequencia(CO.media.slice(0,9),'media',e.d,true):''),{D:e.d,A:e.d,parte:p})]}
      case'adapta':return[escreve(PS['Adaptação Ambiental'][0],{D:e.d,A:e.d})];
      case'pacto':return[escreve(`{A} olhou para {C}, depois para {B}, e fez uma conta simples.`,c),fala(e.a,'pacto',{C:e.c}),fala(e.b,'aceita',{C:e.c})];
      case'trai':return[escreve(`{B} estava de costas, confiando no acordo. {A} olhou para aquelas costas por um segundo a mais do que devia.`,c),fala(e.a,'trai')];
      case'fimPacto':return e.a.vidaNarrada===0||e.b.vidaNarrada===0||e.a===e.b?[]:[escreve(um(CO.fimPacto,'fp'),c)];
      case'curaDupla':return[escreve(um(CO.curaDupla,'cd'),c)];
    }return[];
  }
  /* divisão em capítulos */
  for(const f of fs)f.vidaNarrada=1;
  const fatal=ev.findLastIndex(e=>e.morte),nFim=Math.max(1,(ev[fatal]?.n||R.rodadas)-(R.rodadas>4?1:0)),meios=Math.max(1,Math.min(6,Math.round((nFim-1)/(fs.length>4?1.6:2.3))||1));
  const caps=[{titulo:um(CO.titulos[1],'t1'),p:chegada,vida:fs.map(()=>1)}],fila=[...Array(meios)].map((_,i)=>({ev:[],k:i===0?2:i<meios/2?3:i%2?4:3}));fila.push({ev:[],k:'fim'});
  ev.forEach((e,i)=>{const k=e.n>=nFim&&nFim>1?meios:Math.min(meios-1,Math.floor((e.n-1)/Math.max(1,nFim-1)*meios));fila[i>fatal?meios:k].ev.push(e)});
  let vivosN=fs.length;
  fila.filter(c=>c.ev.length).forEach((c,ix,todos)=>{
    const p=[],ultimo=ix===todos.length-1;
    const deQuem=()=>fs.filter(f=>f.vidaNarrada>0);
    if(ultimo&&!op.duplas&&deQuem().length===2){const[a,b]=deQuem();p.push(escreve(um(CO.vesp,'vesp'),{A:a,B:b}))}
    else if(ix>0&&chance(.8)){const v=deQuem();p.push(chance(.5)||!v.length?escreve(um(CO.respiro,'resp'),{vivos:v.length>4?'Os que restavam':junta(v.map(f=>f.nome))}):escreve(um(CO.cansaco,'cans'),{A:um(v.filter(f=>f.lesoes.length).length?v.filter(f=>f.lesoes.length):v,'cq'+ix)}))}
    if(ix>0){const v=deQuem(),q=um(v,'pq'),o=v.find(x=>x.time!==q.time);if(o&&chance(ultimo?.45:.75))p.push(escreve(um(CO.pensa[q.Q<=5?0:q.Q<=11?1:q.Q<=16?2:3],'pe'+(q.Q<=5?0:q.Q<=11?1:q.Q<=16?2:3)),{A:q,D:o}))}
    let ante=null;
    for(const e of c.ev){
      const x=paragrafos(e);
      if(ante&&ante.t==='si'&&ante.a===e.a&&e.t==='acao'&&x.length&&p.length&&!p.at(-1).startsWith('—'))p[p.length-1]+=' '+x.shift();
      p.push(...x);ante=e;
      if(e.morte){
        const m=e.t==='acao'?e.d:e.a;m.vidaNarrada=0;vivosN--;
        if(op.fim!=='rendicao'&&chance(.7)&&e.t==='acao')p.push(fala(m,'cai').replace(/ — [^—]*$/,` — foi a última coisa que ${m.nome} disse.`));
        const par=op.duplas&&fs.find(f=>f!==m&&f.time===m.time&&f.vidaNarrada>0);
        if(par)p.push(fala(par,'luto'));
        else if(vivosN>2)p.push(um(CO.restam,'rest').replace('{n}',NUM[vivosN]||vivosN));
        else if(vivosN===2&&fs.length>2&&!op.duplas)p.push('Restavam dois.');
      }
    }
    if(!ultimo&&chance(.55)){const v=deQuem(),q=um(v,'gq'),o=v.find(x=>x.time!==q.time);if(o)p.push(escreve(um(CO.gancho,'gan'),{A:q,D:o}))}
    const tipo=c.ev.some(e=>e.t==='trai')?'trai':c.ev.some(e=>e.t==='pacto')?'pacto':ultimo?'fim':c.k;
    caps.push({titulo:um(CO.titulos[tipo],'t'+tipo),p:p.filter(Boolean),vida:c.ev.at(-1).vida});
  });
  /* epílogo */
  const V=R.vencedores,D=fs.filter(f=>!V.includes(f)),ult=ev[fatal],epi=[];
  const lugarCurto=nomeArena.split(/,| com | onde | sob | sobre | no escuro| alagando| tomad| cercad| cobert/)[0].replace(/^Uma? /,x=>x==='Uma '?'A ':'O ').replace(/^./,x=>x.toUpperCase());
  if(V.length){
    epi.push(escreve(um(CO.epi,'epi'),{lugar:M+lugarCurto}));
    for(const v of V)epi.push(escreve(um(CO.epiV,'epiV'),{A:v}));
    epi.push(fala(V.length>1?um(V,'fv'):V[0],'vence'));
    const mm=D.find(f=>f.id==='maismenos');if(mm&&op.fim!=='rendicao')epi.push(escreve(CO.maismenos,{A:mm}));
    else if(chance(.5))epi.push(um(CO.epiO,'epiO'));
  }else epi.push('Ninguém ficou de pé para contar como terminou.');
  /* resultado e explicação */
  const estado=f=>{const h=f.hp/f.max,o=f.g==='f'?'a':'o';return V.includes(f)?`viv${o}, ${h>.7?'quase inteir'+o:h>.35?'ferid'+o:'por um fio'}, com ${lista(f)}`:op.fim==='rendicao'?`derrotad${o}, mas viv${o}, com ${lista({...f,hp:0})}`:f.id==='maismenos'?`mort${o} na arena e trazid${o} de volta pela proteção d'O Cara`:`mort${o}`};
  const res=[],pct=(x,t)=>Math.round(x/t*100);
  res.push(V.length?`**${V.length>1?'Venceram':'Venceu'} ${junta(V.map(f=>f.nome))}.**`:'**Empate.**');
  res.push(fs.map(f=>`- **${f.nome}**: ${estado(f)}.`).join('\n'));
  let desfecho='Ninguém venceu.';
  if(V.length){
    const v=[...V].sort((a,b)=>b.est.total-a.est.total)[0],l=D.reduce((a,b)=>b.est.total>=(a?.est.total??-1)?b:a,null),x=[];
    const fonte={golpe:v.art.arma?np(v.art.w,'c'):'o ataque corpo a corpo',poder:v.nomePoder,combo:`a união de ${v.nomePoder} com ${np(arma(v),'c')}`,art:np(v.art.w,'c'),raca:'o que a raça lhe deu',amb:'o uso do terreno',dot:'o dano que continuou depois dos golpes'};
    const top=Object.entries(v.est.dano).sort((a,b)=>b[1]-a[1])[0];
    if(top&&v.est.total>0)x.push(`O que mais pesou foi ${fonte[top[0]]}: ${pct(top[1],v.est.total)}% de todo o estrago que ${v.nome} causou.`);
    const dif=[['V',v.V-l.V],['F',v.art.longe?-9:v.F-l.R],['R',l.art.longe?-9:v.R-l.F],['Q',v.Q-l.Q]].sort((a,b)=>b[1]-a[1])[0];
    const tent=l.est.erros+l.est.acertos;
    if(dif[1]>=3)x.push({V:`Velocidade ${v.V} contra ${l.V} pesou: ${l.nome} errou ${l.est.erros} de ${tent} ataques.`,F:`Força ${v.F} contra Resistência ${l.R} fez cada acerto valer mais.`,R:`Resistência ${v.R} deu a ${v.nome} o direito de errar mais vezes do que ${l.nome}, que atacava com Força ${l.F}.`,Q:`QI ${v.Q} contra ${l.Q} apareceu nas escolhas: ${v.nome} acertou ${v.est.acertos} de ${v.est.acertos+v.est.erros} ataques.`}[dif[0]]);
    else x.push(`As fichas eram parecidas, e a luta foi decidida nos detalhes: ${v.nome} acertou ${v.est.acertos} de ${v.est.acertos+v.est.erros} ataques, e ${l.nome}, ${l.est.acertos} de ${tent}.`);
    const sv=Object.entries(v.est.salvo).filter(([k])=>PS[k]).sort((a,b)=>b[1]-a[1])[0];
    if(sv)x.push(`${sv[0]} salvou ${v.nome} ${sv[1]===1?'uma vez':sv[1]===2?'duas vezes':NUM[sv[1]]+' vezes'}, e sem isso a conta seria outra.`);
    else if(v.est.absorvido>12)x.push(`As defesas de ${v.nome} absorveram parte importante do que ${l.nome} lançou.`);
    else if(v.est.curado>18)x.push(`Curar-se no meio da luta comprou o tempo que faltava a ${v.nome}.`);
    if(l.est.total>v.est.total*.85&&fs.length===2)x.push(`${l.nome} chegou a causar quase o mesmo estrago. Com um acerto a mais, o nome lá em cima poderia ser outro.`);
    res.push('### Por que terminou assim',x.join(' '));
    const h=v.hp/v.max;desfecho=`${junta(V.map(f=>f.nome))} ${V.length>1?'venceram':'venceu'} ${h>.6?'com folga':h>.3?'com ferimentos sérios':'por um triz'}. ${ult&&ult.t==='acao'?`O golpe final veio de ${ult.a.nome}, com ${{golpe:np(arma(ult.a),'c'),poder:ult.nome,combo:ult.nome+' e '+np(arma(ult.a),'c'),art:np(ult.a.art.w,'c'),raca:'o ataque da própria raça',amb:'a ajuda do cenário'}[ult.como]}.`:'O último a cair não resistiu aos ferimentos.'}`;
  }
  const ROM=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  const capitulos=[{titulo:'',texto:abre.join('\n\n'),vida:fs.map(()=>1)},...caps.map((c,i)=>({titulo:`Capítulo ${ROM[i]}: ${c.titulo}`,texto:c.p.join('\n\n'),vida:c.vida})),
    {titulo:'Epílogo: '+um(CO.titulos.epi,'tepi'),texto:epi.join('\n\n'),vida:ev.at(-1).vida,fim:1},{titulo:'Resultado final',texto:res.join('\n\n'),vida:ev.at(-1).vida,fim:1}];
  const id=f=>f.id;
  return{capitulos,texto:capitulos.map(c=>(c.titulo?`## ${c.titulo}\n\n`:'')+c.texto).join('\n\n---\n\n').replace(/\n\n---\n\n(?=## Resultado)/,'\n\n'),titulo:lugarCurto,desfecho,
    vencedores:V.map(id),quedas:D.map(f=>[f.id,(f.algoz||f.bateu)?.id]).filter(q=>q[1]&&q[0]!==q[1]),
    destinos:Object.fromEntries(fs.map(f=>[f.id,V.includes(f)||op.fim==='rendicao'||f.id==='maismenos'?'vivo':'morto'])),rodadas:R.rodadas};
}
window.Simulador.conta=conta;
})();
