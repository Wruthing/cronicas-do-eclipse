'use strict';
/* Transforma os acontecimentos da luta em capítulos. Tem o próprio dado, para que o texto nunca mude o resultado.
   O começo da história não muda quando uma escolha nova é feita: cada trecho só depende do que já aconteceu. */
(function(){
const CO=window.SIM_COLA,FA=window.SIM_FALAS,CP=window.SIM_CORPO,PS=window.SIM_PASSIVAS,ES=window.SIM_ESCOLHAS,CE=window.SIM_CENAS;
const ART={'':{ms:'o ',fs:'a ',mp:'os ',fp:'as '},de:{ms:'do ',fs:'da ',mp:'dos ',fp:'das '},a:{ms:'ao ',fs:'à ',mp:'aos ',fp:'às '},em:{ms:'no ',fs:'na ',mp:'nos ',fp:'nas '},por:{ms:'pelo ',fs:'pela ',mp:'pelos ',fp:'pelas '}};
const NUM=['zero','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','catorze','quinze','dezesseis'];
const NUF={1:'uma',2:'duas'};
const ROM=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI','XXII','XXIII','XXIV','XXV'];
const MODOS={caos:'Aleatoriedades',energia:'Energia desconhecida',chefe:'Contra a Entidade',embaralha:'Fichas embaralhadas',zebra:'Vale a zebra',decide:'Vocês decidem'};
const GRAU=['','leve','forte','absurda'];
const junta=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l.at(-1);
const M='\u0001',N='\u0002';                                                    // protege nomes que começam com minúscula
function conta(fichas,op,semente){
  const R=Simulador.luta(fichas,op,semente),{fs,orig,ev,ini,pend}=R,m=op.modos||{},r=Simulador.dado(semente^0x5bd1e995),usado={};let L=R.L;
  const um=(l,k)=>{                                                  // sorteia sem repetir até acabar a lista
    if(!Array.isArray(l))l=[l];k=k||l[0];const u=usado[k]=usado[k]||[];let livre=l.map((_,i)=>i).filter(i=>!u.includes(i));
    if(!livre.length){const ult=u.at(-1);usado[k]=[];livre=l.map((_,i)=>i).filter(i=>l.length<2||i!==ult)}
    const i=livre[Math.floor(r()*livre.length)];usado[k].push(i);return l[i];
  };
  const novo=(l,k)=>{const n=(usado['n'+k]=usado['n'+k]||0);if(n>=l.length)return null;usado['n'+k]++;return um(l,k)};   // só o que ainda não foi contado
  const filtra=(l,k,ok)=>{const u=usado[k]=usado[k]||[];let v=l.map((_,i)=>i).filter(i=>ok(l[i])),x=v.filter(i=>!u.includes(i));if(!x.length){usado[k]=u.filter(i=>!v.includes(i));x=v.length>1?v.filter(i=>i!==u.at(-1)):v}const i=x[Math.floor(r()*x.length)];usado[k].push(i);return l[i].replace(/^#/,'')};
  const chance=x=>r()<x;
  /* nomes. z guarda como cada um estava no momento narrado */
  const vazio={hp:1,F:10,R:10,V:10,Q:10};
  const epit=f=>(f.g==='f'?f.raca.ef||f.raca.e:f.raca.e)[0];
  fs.forEach((f,i)=>{
    f.nome=f.p.nome;f.g=f.ent?f.ent.g:f.p.g==='f'?'f':'m';f.lesoes=[];f.z=ini[i]||{F:f.F,R:f.R,V:f.V,Q:f.Q,art:f.art,nomeArt:f.nomeArt,nomePoder:f.nomePoder,hp:1};f.naCena=i<ini.length?1:0;f.q0=ini[i]?.Q??f.Q;
    const e=epit(f),antes=i<orig.length?orig:fs.slice(0,i);f.epi=f.ent||f.reflexo||antes.some(x=>x!==f&&epit(x)===e)?null:[e,(/^a /.test(e)?'f':'m')+'s'];
  });
  const olha=e=>fs.forEach((f,i)=>{if(e.est[i])f.z=e.est[i]});
  const np=([t,gn],mod,s,p)=>{
    if(mod==='v')return/p$/.test(gn)?p:s;if(mod==='o')return{ms:'o',fs:'a',mp:'os',fp:'as'}[gn];
    return ART[mod==='c'?'':mod||''][gn]+t.replace(/^(os|as|o|a) /,'');
  };
  const pes=(f,mod)=>{const F=f.g==='f';switch(mod){case'o':return F?'a':'o';case'ele':return F?'ela':'ele';case'dele':return F?'dela':'dele';case'nele':return F?'nela':'nele';case'F':case'R':case'V':case'Q':return f.z[mod]}
    if(f.np)return(mod?'':N)+np(f.np,mod);return({de:'de ',a:'a ',em:'em ',por:'por '}[mod]||'')+M+f.nome};
  const CARNE=/carne|asas|fera|escamas|cascos/;
  const consequencia=(l,k,d,semParte)=>{const an=CO.anat[d.an];if(k==='media'&&an&&chance(.4)){const x=novo(an,'an'+d.i);if(x&&!(semParte&&/\{pD/.test(x)))return x}return filtra(l,k,x=>!(semParte&&/\{pD/.test(x))&&(x[0]!=='#'||CARNE.test(d.an)))};
  /* título de batalha antiga dentro de uma frase: "no Torneio do Eclipse", "na trégua do Petrel-III" */
  const titulo=(t,mod)=>{let g;const x=t.match(/^(os|as|o|a) (.+)/i);if(x){g={o:'ms',a:'fs',os:'mp',as:'fp'}[x[1].toLowerCase()];t=x[2]}else g=/^(Cidadela|Cratera|Petro|Torre)/.test(t)?'fs':/^Ruínas/.test(t)?'fp':/^(Trono|Coração|Bio-Domo|Jardim|Torneio|Cemitério|Santuário)/.test(t)?'ms':'';return(g?ART[mod||''][g]:mod?{de:'de ',em:'em '}[mod]:'')+M+t};
  const arma=f=>f.z.art?.arma?f.z.art.w:f.raca.nat;
  const partes=f=>CP[f.an]||CP.carne;
  const lista=f=>f.lesoes.length?junta(f.lesoes.slice(-2)):f.z.hp>.75?'alguns arranhões':'cortes por todo lado';
  const todos=()=>{const v=fs.filter(f=>f.naCena>0&&!f.ent);return v.length>3?'Todos':junta(v.map(f=>f.np?np(f.np):M+f.nome))};
  function escreve(t,c){
    const s=t.replace(/\{(\w+)(?:\.(\w+))?(?:\|([^|}]*)\|([^}]*))?\}/g,(x,k,mod,s1,p1)=>{
      if(k==='q')return c.q===1?s1:p1;
      if(k==='T')return titulo(c.T,mod);
      if(k==='todos')return todos();
      if(/^[ABCDV]$/.test(k))return pes(c[k],mod);
      const f=c[k.at(-1)];
      if(k.length===2&&f)switch(k[0]){
        case'e':return f.epi&&!/^(o|ele|dele|nele)$/.test(mod)?np(f.epi,mod):pes(f,mod==='c'?undefined:mod);
        case't':return np(f.z.art.w,mod);
        case'w':return np(k==='wA'&&c.arma?c.arma:arma(f),mod,s1,p1);
        case'p':return np(c.parte||partes(f).p[0],mod,s1,p1);
        case's':return np(partes(f).sg,mod);
        case'l':return k==='lD'?(c.parte||partes(f).p[0])[2]:lista(f);
      }
      return c[k]??x;
    });
    return s.replace(/\b(em|de|por|a) \u0002(o|a) /g,(x,p,g)=>ART[p][g==='o'?'ms':'fs']).replaceAll(N,'').replace(/ {2,}/g,' ').replace(/(^|(?<!\.\.)[.!?] +|[.!?]["”] +|\n)([a-zà-ú])/g,(x,a,b)=>a+b.toUpperCase()).replaceAll(M,'');
  }
  const cena=(k,c)=>escreve(um(CE[k],'ce'+k),c);
  /* falas */
  const jeito=f=>f.an==='maquina'&&(f.p.raca!=='Ciborgue Avançado'||f.i%2&&f.q0<17)?'m':f.z.Q<=5?0:f.z.Q<=11?1:f.z.Q<=16?2:3;
  let ultimoFalou=null;
  function fala(f,tipo,x={}){
    const j=jeito(f),c={A:f,...x},t=escreve(um(FA[tipo][j],'F'+tipo+j),c).replace(/^([a-zà-ú])/,y=>y.toUpperCase());ultimoFalou=f;
    const v=escreve('§'+um(CO.diz[j],'V'+j),c).slice(1);
    return`— *${t.replace(/(?<!\.)\.$/,'')}* — ${v}.`;
  }
  const mudo=f=>!!f.ent;
  const passado=(a,b)=>(op.passado||[]).filter(x=>(x.a===a.id&&x.b===b.id)||(x.a===b.id&&x.b===a.id)).at(-1);
  function encontro(a,b){                                             // o que um já viveu com o outro
    const p=passado(a,b);if(!p)return null;const c={T:p.titulo};
    if(p.tipo==='dupla')return[fala(a,'amigo',c)];
    const perdeu=p.a===a.id?b:a,ganhou=perdeu===a?b:a;return[fala(perdeu,'rival',c),fala(ganhou,'rival2',c)];
  }
  const faixa=f=>f.z.Q<=5?0:f.z.Q<=11?1:f.z.Q<=16?2:3;

  /* ---------- Abertura ---------- */
  const abre=[],chegada=[],caps=[],cheio=fs.map(()=>1);
  const nomeArena=(op.arena||'A arena').trim().replace(/\.$/,''),ligados=Object.keys(MODOS).filter(k=>m[k]);
  abre.push(`**Arena:** ${nomeArena}.${ligados.length?`\n\n**${ligados.length>1?'Modos':'Modo'}:** ${junta(ligados.map(k=>MODOS[k]))}.`:''}`);
  for(const b of L.blocos)abre.push(b.d);
  const ordem=[...orig].sort(()=>r()-.5),duplas=op.duplas&&!m.chefe;if(duplas)ordem.sort((a,b)=>a.time-b.time);
  if(m.chefe)chegada.push(cena('chefeAbre',{}));
  ordem.forEach((f,i)=>{
    const outro=ordem.find(x=>x.time!==f.time)||R.chefe||ordem.find(x=>x!==f),c={A:f,D:outro,P:f.z.nomePoder},ap=um(f.raca.ap,'ap'+f.p.raca),p=[/\{A[.}]/.test(ap)?ap:ap.replace(/\{eA/,'{A')],lu=f.p.ultima,hk=f.p.hall?'hall':lu?(lu.empate?'':lu.venceu?'venceu':'perdeu'):f.p.novo?'novo':'';c.T=lu?.titulo;
    if(f.p.situacao==='morto')p.push(um(CO.morto));else if(hk)p.push(um(CO.hist[hk],'hi'+hk));
    const e=[f.z.F<=3?'f1':f.z.F>=18?'f2':'',f.z.R<=4?'r1':f.z.R>=18?'r2':'',f.z.V<=3?'v1':f.z.V>=17?'v2':''].filter(x=>x&&!usado['co'+x]);
    if(e.length&&!m.energia){const k=e[Math.floor(r()*e.length)];p.push(um(CO.corpo[k],'co'+k))}
    if(orig.length<=6)p.push(um(window.SIM_HUMOR[f.humor0],'hu'+f.humor0));
    if(orig.length>4?i%2:chance(.7))p.push(um(CO.mente[faixa(f)],'me'+faixa(f)));
    if(orig.length<=5||i%2)p.push(um(CO.arma,'arma'));
    if(orig.length<=4||i%2===0)p.push(um(CO.poder,'poder'));
    let t=escreve(p.join(' '),{...c,arma:f.z.art.w});const k=t.indexOf(f.nome);if(k>=0)t=t.slice(0,k)+`**${f.nome}**`+t.slice(k+f.nome.length);
    chegada.push(t);
    if(duplas&&i%2){const a=ordem[i-1],q=(op.passado||[]).find(x=>x.tipo==='dupla'&&[x.a,x.b].includes(a.id)&&[x.a,x.b].includes(f.id));chegada.push(q?escreve('{A} e {B} já tinham lutado juntos {T.em}. Não precisaram combinar nada.',{A:a,B:f,T:q.titulo}):escreve(um(CO.par,'par'),{A:a,B:f}))}
  });
  if(m.embaralha)chegada.push('Então o Eclipse piscou, e nada mais era de ninguém. Poderes, passivas e artefatos trocaram de dono só para aquela luta:',orig.map((f,i)=>`- **${f.nome}** recebeu ${R.trocas[i][0]}, ${R.trocas[i][1]} e ${R.trocas[i][2]}.`).join('\n'));
  let papo=null;for(const a of ordem)for(const b of ordem)if(!papo&&a!==b&&(a.time!==b.time||m.chefe&&passado(a,b)?.tipo==='dupla'))papo=m.chefe?null:encontro(a,b);
  if(papo)chegada.push(...papo);
  else{const a=um(ordem,'q1'),b=ordem.find(x=>x.time!==a.time&&x!==a);chegada.push(fala(a,'abre'));if(b&&chance(.8))chegada.push(fala(b,'abre'))}
  caps.push({tipo:1,p:chegada,vida:cheio});
  if(m.energia){
    const p=['Foi antes do primeiro golpe. Uma energia sem nome atravessou a arena, vinda de lugar nenhum, e parou em cima de cada lutador como quem escolhe fruta. Ninguém tinha pedido nada. Ninguém pôde recusar.'];
    orig.forEach((f,i)=>{const d=window.SIM_DIVINDADES[R.deuses[i]],b=f.benc0,q=b.length;
      p.push(escreve(d[1],{A:f,q,nm:NUM[q],nf:NUF[q]||NUM[q]}),b.map(x=>`- **${x.n}** (${GRAU[x.g]}). ${x.d}${x.p?` *Preço: ${x.p}.*`:''}`).join('\n'))});
    if(orig.some(f=>f.benc0.some(b=>b.p)))p.push('Nenhuma divindade explicou os preços. Eles nunca explicam.');
    caps.push({tipo:'energia',p,vida:cheio});
  }
  if(R.chefe){R.chefe.naCena=1;caps.push({tipo:'chefe',p:[escreve(R.chefe.ent.chega,{}),R.chefe.ent.ap,escreve('{todos} olharam para cima ao mesmo tempo.',{})],vida:cheio})}

  /* ---------- Cada acontecimento vira um ou mais parágrafos ---------- */
  const denso=orig.length>5?.6:orig.length>2?.35:.1,suave=op.fim==='rendicao';
  let ultimaParte=null,seq=0;
  const parteDe=f=>{const l=partes(f).p;let p=l[Math.floor(r()*l.length)];if(p===ultimaParte)p=l[(l.indexOf(p)+1)%l.length];return ultimaParte=p};
  const cenaCaos={fogo:'uma bola de fogo',gelo:'uma rajada de gelo',raio:'um raio torto'};
  const quedaDe=(f,k)=>f.visita?(f.ent?f.ent.cai:cena(f.reflexo?'caiReflexo':'caiVisita',{D:f,A:f})):suave&&!f.ent?um(CO.rende,'rende'):f.chefe?f.ent.cai:um(CO.morte[f.an]&&!f.ent?CO.morte[f.an]:CO.morte.carne,'mo'+(CO.morte[f.an]?f.an:'carne'));
  function acao(e){
    const{a,d}=e,ax=e.artA||a.z.art,c={A:a,D:e.cobre||d,parte:parteDe(d),caos:cenaCaos[e.el]||'uma faísca',P:e.nome},po=e.po,s=[],out=[];
    const erro=e.falha==='erro',errou=!!e.falha;
    if(!errou&&!e.morte&&!e.cheio&&e.frac<.13&&!e.sub.length&&chance(denso))return[];
    if(erro&&e.como==='golpe'&&chance(denso))return[];
    if(seq&&chance(.16)&&ultimoFalou!==a)s.push(um(CO.liga,'liga'));seq++;
    let t='';const usaMorte=e.morte&&!e.cobre&&!d.visita,mata=usaMorte&&!(suave&&!d.ent);
    const dentro=e.nome==='Controle do Clima'&&L.tags.has('fechado');
    if(e.como==='div')t=erro?`{A} tentou usar **${e.ativo.n}**, mas a bênção não obedeceu, e {D} saiu ileso.`.replace('ileso','inteir{D.o}'):mata&&e.ativo.f?e.ativo.f:novo(e.ativo.h,'dv'+e.ativo.n+a.i)||`{A} usou **${e.ativo.n}** outra vez, e {D} descobriu que saber o que vinha não ajudava em nada.`;
    else if(e.como==='poder')t=erro?novo(po.m,'pm'+e.nome)||um(CO.denovo.poderErro,'dpe'):mata?(dentro?po.fd:po.f[0]):novo(dentro?po.hd:po.h,a.ent?'eh'+a.i:'ph'+e.nome)||um(a.ent?CE.entGolpe:CO.denovo.poder,a.ent?'entg':'dp');
    else if(e.como==='combo')t=novo([po.u],'u'+a.i+e.nome)||um(CO.denovo.combo,'dc');
    else if(e.como==='art')t=novo([ax.x.tx],'ax'+a.i+a.z.nomeArt)||um(CO.denovo.dano,'dd');
    else if(e.como==='raca')t=novo([a.raca.x.tx],'rx'+a.i)||um(CO.golpe,'golpe');
    else if(e.como==='amb'){const b=L.blocos[Math.floor(r()*L.blocos.length)];t=novo(b.u,'u'+b.d)||um(['{A} usou o lugar a seu favor mais uma vez, e {D} descobriu outro defeito do chão.','{A} atraiu {D} para o pior canto da arena e atacou ali.','{A} já conhecia cada armadilha daquele lugar. {D} estava conhecendo agora.'],'ug')}
    else if(a.ent)t=erro?um(a.raca.m,'em'+a.i):mata?a.raca.f:novo(a.raca.h,'eh'+a.i)||um(CE.entGolpe,'entg');
    else if(ax.arma&&chance(.75))t=erro?novo(ax.m,'am'+a.i)||um(CO.esquiva,'esq'):mata&&ax.f?ax.f:novo(ax.h,'ah'+a.i)||um(CO.golpe,'golpe');
    else t=erro?um(CO.esquiva,'esq'):usaMorte?(chance(.6)&&!ax.arma&&mata?a.raca.f:um(CO.fim,'fim')):!ax.arma&&chance(.6)&&novo(a.raca.h,'rh'+a.i)||um(CO.golpe,'golpe');
    if(e.como==='poder'&&!a.ent&&!/\{[ew]?A[.}|]/.test(t))t=um(CO.usa,'usa')+' '+t;
    const contra={A:a,D:d,parte:c.parte};
    if(errou&&!erro){                                                 // alguma defesa resolveu
      const inicio=e.falha==='nega'||e.falha==='armadilha'?'':a.ent?`{A} atacou.`:e.como==='div'?`{A} usou **${e.ativo.n}**.`:e.como==='poder'?`{A} usou ${e.nome}.`:e.como==='combo'?`{A} juntou ${e.nome} e {wA} no mesmo ataque.`:e.como==='art'?`{A} recorreu {wA.a}.`:e.como==='raca'?um(["{A} atacou com o que a própria raça ensina.","{A} deixou o instinto do próprio sangue escolher o ataque."],'ri'):e.como==='amb'?um(["{A} tentou usar o lugar contra {D}.","{A} procurou no cenário uma arma maior que a própria."],'ai'):um(["{A} avançou com {wA}.","{A} buscou a distância curta, com {wA}.","{A} atacou sem aviso."],'ii');
      if(inicio)s.push(e.como==='art'?escreve(inicio,{...contra,arma:ax.w}):escreve(inicio,contra));
      const k=e.falha==='salva'||e.falha==='imune'?e.por:'';
      if(k&&PS[k])s.push(novo(PS[k],'ps'+k+d.i)||um(CO.salva2,'s2').replace('{K}',M+k));
      else if(k==='bênção'||e.falha==='nega'||e.falha==='armadilha')s.push(um(CE[k||e.falha],'ce'+(k||e.falha)));
      else if(k==='corpo')s.push("Não havia mente nem carne em {D} para aquilo alcançar. {D} continuou andando.");
      else if(e.falha==='reflete')s.push(`O ataque bateu ${escreve('{wD.em}',{D:d})} e voltou pelo mesmo caminho. {A} provou do próprio golpe.`);
      else s.push(um(CO[e.falha],e.falha));
    }else{
      s.push(e.como==='art'?escreve(t,{...c,arma:ax.w}):t);
      if(e.cobre)s.push(escreve(um(CO.cobre,'cobre'),{A:d,D:e.cobre}));
      if(erro){if(d.z.V-a.z.V>=6&&chance(.3))s.push(um(CO.numE,'numE'))}
      else if(e.morte){
        if(e.sub.includes('exec'))s.push(um(CE.exec,'ceexec'));
        if(!usaMorte&&!d.visita)s.push(um(CO.fim,'fim'));
        else if(!d.visita&&(e.como!=='poder'&&e.como!=='golpe'&&e.como!=='div'||!mata&&chance(.5)))s.push("Foi o último golpe que {D} recebeu.");
        s.push(quedaDe(d));
      }else{
        const temParte=/\{pD/.test(t);
        if(e.sub.includes('auto'))s.push(escreve(e.artD.x.tx,{A:d,D:a,arma:e.artD.w}));
        else if(e.sub.includes('escudo'))s.push(um(CO.escudo,'esc'));
        else{
          if(e.sub.includes('quebra'))s.push(um(CO.quebra,'que'));
          if(e.sub.includes('Pele Grossa'))s.push(PS['Pele Grossa'][0]);
          const grav=e.frac>=.3?'grave':e.frac>=.14?'media':'leve',fis=e.como==='golpe'||e.como==='combo';
          if(d.ent){if(chance(.5))s.push(um(["{D} olhou para o ferimento como quem encontra uma palavra nova.","Doeu em alguém que não sabia que podia doer.","{D} recuou, e o céu inteiro recuou junto.","Uma estrela caiu do corpo {eD.de} e se apagou antes de tocar o chão.","{D} parou por um instante. Era a primeira vez que alguém devolvia um golpe.","O golpe fez {D} tremer, e a arena inteira tremeu com o susto.","Alguma coisa se soltou {eD.de}, pequena e brilhante, e rolou para longe."],'entd'))}
          else if(grav==='grave'){if(d.lesoes.includes(c.parte[2]))s.push(consequencia(CO.media,'media',d,temParte));else{s.push(consequencia(CO.grave,'grave',d,temParte));d.lesoes.push(c.parte[2])}}
          else if(grav==='media')s.push(consequencia(CO.media,'media',d,temParte));
          else if(e.como!=='poder'||chance(.75))s.push(consequencia(CO.leve,'leve',d,temParte));
          if(!a.ent&&!d.ent){
            if(fis&&!ax.longe&&a.z.F-d.z.R>=6&&grav!=='leve'&&chance(.4))s.push(um(CO.numF,'numF'));
            else if(fis&&d.z.R-a.z.F>=7&&grav==='leve'&&chance(.5))s.push(um(CO.numR,'numR'));
            else if(a.z.V-d.z.V>=6&&chance(.2))s.push(um(CO.numV,'numV'));
          }
        }
        if(e.sub.includes('Sangue Ácido'))s.push(PS['Sangue Ácido'][0]);
        if(e.sub.includes('espinho'))s.push(CE.espinho[0]);
      }
    }
    const cc=e.cobre?contra:c;
    out.push(s.map((x,i)=>/\{/.test(x)?escreve(x,i===s.length-1||!e.cobre?{...cc,caos:c.caos,P:c.P}:c):x).join(' '));
    if(!e.morte&&chance(.3)){
      const q=errou?d:chance(.6)?a:d,tipo=errou?'erra':q===a?'acerta':'apanha';
      if(q!==ultimoFalou&&!mudo(q)&&!(tipo==='acerta'&&e.contido))out.push(fala(q,tipo));
    }
    return out;
  }
  function escolha(e){
    const E=ES[e.tipo],o=E.op[e.op],c={A:e.a,D:e.d},l=o[e.res]||o.t||o.ok,t=um(l,'es'+e.tipo+e.op+(e.res||''));
    const p=[escreve(um(E.cena,'en'+e.tipo)+' '+t,c)];
    if(e.tipo==='limite'&&e.op!=='tregua'&&e.op!=='sacrificio'&&chance(.7))p.push(fala(e.a,'folego'));
    else if(e.tipo==='acordo'&&e.op==='trair')p.push(fala(e.a,'trai'));
    else if(e.tipo==='vantagem'&&e.op==='prolongar')p.push(fala(e.a,'acerta'));
    else if(e.tipo==='vantagem'&&e.res==='ok')p.push(fala(e.a,'vence'));
    return p;
  }
  function paragrafos(e){
    const c={A:e.a,D:e.d,B:e.b,C:e.c,V:e.v,X:e.X,Y:e.Y,Z:e.Z};
    switch(e.t){
      case'acao':return acao(e);
      case'escolha':return escolha(e);
      case'si':{const o=e.como==='poder'?e.po:e.como==='art'?e.artA.x:e.como==='div'?e.ativo:e.a.raca.x,h=e.como==='poder'||e.como==='div'?o.h:[o.tx],x=novo(h,(e.como==='poder'?'ph'+e.nome:e.como==='div'?'dv'+o.n+e.a.i:(e.como==='art'?'ax':'rx')+e.a.i+(e.como==='art'?e.a.z.nomeArt:'')))||um(CO.denovo[o.cura?'cura':o.escudo?'escudo':o.eu?'eu':'ef'],'de'+(o.cura?'c':o.escudo?'s':o.eu?'u':'f'));return[escreve(x,{...c,parte:parteDe(e.d),...(e.como==='art'?{arma:e.artA.w}:{})})]}
      case'aposta':return[escreve(e.ativo.h[0].split(' Cara,')[0]+' '+um(CE[e.ganha?'apostaSim':'apostaNao']),c)];
      case'troca':return[escreve(e.ativo.h[0],c)];
      case'sacrificio':return[cena(e.levou?'sacrificioLevou':'sacrificio',c)];
      case'dot':return e.morte?[escreve(CO.tomba[e.k]+' '+(e.a.visita||e.a.ent?quedaDe(e.a):suave?um(CO.rende,'rende').replaceAll('{A} parou.','A luta parou.'):quedaDe(e.a)),{A:e.a,D:e.a})]:e.a.ent?[]:chance(.4-denso*.3)?[escreve(um(CO[e.k],e.k),c)]:[];
      case'preso':return e.a.ent?[]:[escreve(um(CO.preso,'preso'),c)];
      case'renasce':return[escreve(PS['Alma Imortal'][0],{D:e.a,A:e.a})];
      case'renasce2':case'imortal':return[cena(e.t,{D:e.a,A:e.a})];
      case'prazo':case'aura':case'filhote':return usado['ja'+e.t+e.a.i]?[]:(usado['ja'+e.t+e.a.i]=[1],[cena(e.t,c)]);
      case'premio':return[cena('premio',c)+` **${e.b.n}**: ${e.b.d.charAt(0).toLowerCase()+e.b.d.slice(1)}`];
      case'vai':return[e.a.ent?e.a.ent.vai:cena(e.a.reflexo?'vaiReflexo':'vaiVisita',c)];
      case'lugar':{const b=L.blocos.find(b=>!usado['x'+b.d]),p=parteDe(e.d);if(!b)return[];usado['x'+b.d]=[1];return[escreve(b.x+(e.frac>.13?' '+consequencia(CO.media.slice(0,9),'media',e.d,true):''),{D:e.d,A:e.d,parte:p})]}
      case'adapta':return usado['ada'+e.d.i]?[]:(usado['ada'+e.d.i]=[1],[escreve(PS['Adaptação Ambiental'][0],{D:e.d,A:e.d})]);
      case'pacto':return[escreve(`{A} olhou para {C}, depois para {B}, e fez uma conta simples.`,c),fala(e.a,'pacto',{C:e.c}),fala(e.b,'aceita',{C:e.c})];
      case'fimPacto':return e.a.naCena<=0||e.b.naCena<=0||e.a===e.b?[]:[escreve(um(CO.fimPacto,'fp'),c)];
      case'curaDupla':return[escreve(um(CO.curaDupla,'cd'),c)];
      case'caos':return caos(e,c);
    }return[];
  }
  function caos(e,c){
    const p=[];
    if(e.id==='entidade'){p.push(escreve(e.ent.chega,c),e.ent.ap,um(["{todos} se olharam por um segundo. O segundo bastou. A briga entre eles podia esperar.","Ninguém precisou propor nada. {todos} se viraram para o mesmo lado."],'une'));p[2]=escreve(p[2],c)}
    else{
      if(e.novoArt)c.X=np(e.novoArt.w);if(e.id==='vendedor')c.R=CE[e.bom?'bom':'ruim'][0];if(e.id==='fantasma'||e.id==='trocaPoder')c.X=M+e.X;
      p.push(escreve(um(window.SIM_CAOS[e.id].t,'cx'+e.id),c));
      if(e.destino)p.push(e.destino.d);
      if(e.id==='visitaAjuda'||e.id==='visitaContra'){if(e.v.raca.x&&chance(.7))p.push(fala(e.v,'abre'))}
      else if(e.a&&chance(.45))p.push(fala(e.a,['meteoro','pato','abelhas','trocaVida','telefone'].includes(e.id)&&e.id!=='telefone'?'apanha':'erra'));
    }
    if(e.v)e.v.naCena=1;if(e.L)L=e.L;return p;
  }

  /* ---------- Divisão em capítulos ----------
     Um capítulo novo começa em cada encruzilhada ou grande acontecimento, desde que o anterior já tenha corpo. */
  const fatal=pend?-1:ev.findLastIndex(e=>e.morte||e.t==='escolha'&&(e.op==='tregua'&&e.res==='ok'||e.op==='poupar'&&e.res==='ok'));
  const peso=e=>e.t==='acao'?1:e.t==='caos'?1.5:e.t==='escolha'?1:.4,segs=[];let atual=[],pesoAt=0;
  const minimo=orig.length>4?7:4,maximo=orig.length>4?16:9;
  ev.forEach(e=>{
    const forte=e.t==='escolha'||e.t==='caos'||e.t==='pacto';
    if(atual.length&&(m.decide&&e.t==='escolha'||forte&&pesoAt>=(e.t==='caos'&&(e.id==='entidade'||e.L)?1.5:minimo)||pesoAt>=maximo&&e.n!==atual.at(-1).n)){segs.push(atual);atual=[];pesoAt=0}
    atual.push(e);pesoAt+=peso(e);
  });
  if(atual.length)segs.push(atual);
  if(fatal>=0&&segs.length){                                          // o último capítulo guarda só o desfecho
    const u=segs.at(-1);if(u.reduce((s,e)=>s+peso(e),0)>6.5){let k=u.length-1,w=0;while(k>1&&w<3.2)w+=peso(u[k--]);k++;while(k>1&&u[k-1].t==='si')k--;segs.splice(-1,1,u.slice(0,k),u.slice(k))}
  }
  const vivosN=()=>orig.filter(f=>f.naCena>0).length;
  segs.forEach((c,ix)=>{
    const p=[],ultimo=!pend&&ix===segs.length-1,deQuem=()=>orig.filter(f=>f.naCena>0),grande=c[0].t==='escolha'||c[0].t==='caos'||c[0].t==='pacto';
    if(!grande&&ix>0){
      if(ultimo&&!duplas&&!m.chefe&&deQuem().length===2){const[a,b]=deQuem();p.push(escreve(um(CO.vesp,'vesp'),{A:a,B:b}))}
      else if(chance(.8)){const v=deQuem(),fe=v.filter(f=>f.lesoes.length);p.push(chance(.5)?escreve(um(CO.respiro,'resp'),{vivos:v.length>3?'Os que restavam':junta(v.map(f=>M+f.nome))}):escreve(um(CO.cansaco,'cans'),{A:um(fe.length?fe:v,'cq'+ix)}))}
      const v=deQuem(),q=um(v,'pq'+v.length),o=v.find(x=>x.time!==q.time)||R.chefe;if(o&&o.naCena>0&&chance(ultimo?.45:.6))p.push(escreve(um(CO.pensa[faixa(q)],'pe'+faixa(q)),{A:q,D:o}));
    }
    let ante=null;
    for(const e of c){
      olha(e);
      const x=paragrafos(e);
      if(ante&&ante.a===e.a&&e.t==='acao'&&(ante.t==='si'||ante.t==='escolha')&&x.length&&p.length&&!p.at(-1).startsWith('—')&&!p.at(-1).startsWith('-'))p[p.length-1]+=' '+x.shift();
      p.push(...x);ante=e;
      const saiu=e.t==='escolha'&&e.op==='poupar'&&e.res==='ok'?e.d:e.t==='sacrificio'?e.a:e.morte?(e.t==='acao'?e.d:e.a):e.t==='vai'?e.a:null;
      if(saiu)saiu.naCena=0;if(e.t==='sacrificio'&&e.levou)e.d.naCena=0;
      if(saiu&&!saiu.visita&&!saiu.chefe){
        if(e.morte&&!suave&&chance(.7)&&e.t==='acao')p.push(fala(saiu,'cai').replace(/ — [^—]*$/,()=>` — foi a última coisa que ${saiu.nome} disse.`));
        const par=(duplas||m.chefe)&&orig.find(f=>f!==saiu&&f.time===saiu.time&&f.naCena>0);
        if(par)p.push(fala(par,'luto'));
        else if(vivosN()>2)p.push(um(CO.restam,'rest').replace('{n}',NUM[vivosN()]||vivosN()));
        else if(vivosN()===2&&orig.length>2&&!duplas&&!m.chefe)p.push('Restavam dois.');
      }
    }
    const pr=c[0],tipo=ultimo&&!grande?'fim':pr.t==='caos'?(pr.id==='entidade'?'entidade':'caos'):pr.t==='pacto'?'pacto':pr.t==='escolha'&&pr.tipo!=='abertura'?(ultimo?'fim':pr.tipo):ix===0?2:ix%2?3:4;
    caps.push({tipo,p:p.filter(Boolean),vida:c.at(-1).est.map(x=>x.hp),ev:c});
  });
  const rt=Simulador.dado(semente^0x1f83d9ab),jaT={};
  caps.forEach((c,i)=>{const l=CO.titulos[c.tipo],j=jaT[c.tipo]??=[];let v=l.filter(t=>!j.includes(t));if(!v.length){jaT[c.tipo]=[];v=l}const t=v[Math.floor(rt()*v.length)];jaT[c.tipo].push(t);c.titulo=`Capítulo ${ROM[i]||i+1}: ${t}`});
  const id=f=>f.id,vidas=fs.map((f,i)=>({id:f.id,nome:f.nome.charAt(0).toUpperCase()+f.nome.slice(1),visita:!!(f.visita||f.chefe),ent:!!f.ent,desde:i<orig.length?0:Math.max(0,caps.findIndex(c=>c.vida.length>i&&c.vida!==cheio||f.chefe&&c.tipo==='chefe')),rosto:f.reflexo?f.reflexo.id:f.id}));
  const base=[{titulo:'',texto:abre.join('\n\n'),vida:cheio},...caps.map(c=>({titulo:c.titulo,texto:c.p.join('\n\n'),vida:c.vida}))];
  /* o que cada um escolheu, para a tela de "e se" */
  const escolhas=R.escolhas.map(x=>{const E=ES[x.tipo],c={A:x.a,D:x.d};return{k:x.k,quem:x.a.nome,pergunta:escreve(E.q,c),feita:x.op,ops:x.ops.map(o=>({n:escreve(E.op[o].n,c),r:escreve(E.op[o].r,c)})),cap:1+caps.findIndex(z=>z.ev?.some(e=>e.t==='escolha'&&e.k===x.k))}});
  if(pend){fs.forEach((f,i)=>{if(R.final[i])f.z=R.final[i]});const E=ES[pend.tipo],c={A:pend.a,D:pend.d};
    return{capitulos:base,vidas,escolhas,pend:{k:pend.k,quem:pend.a.id,nome:pend.a.nome,pergunta:escreve(E.q,c),ops:pend.ops.map(o=>({n:escreve(E.op[o].n,c),r:escreve(E.op[o].r,c)}))},vidaAgora:R.final.map(x=>x.hp),titulo:curto(nomeArena)}}

  /* ---------- Epílogo, resultado e explicação ---------- */
  fs.forEach((f,i)=>f.z=R.final[i]);
  const V=R.vencedores,D=orig.filter(f=>!V.includes(f)),ult=ev[fatal],epi=[],lugarCurto=curto(nomeArena),vf=R.final.map(x=>x.hp),chefao=R.chefe;
  if(R.tregua){epi.push(escreve(um(CO.epi,'epi'),{lugar:M+lugarCurto}),cena('fimTregua',{A:R.tregua.a,B:R.tregua.b}),fala(R.tregua.b,'vence').replace(/\*[^*]*\*/,'*'+um(['E o que a gente conta para os outros?','Da próxima vez, eu escolho o lugar.','Isto não aconteceu.','Fome?'],'tr')+'*'))}
  else if(V.length){
    epi.push(escreve(um(CO.epi,'epi'),{lugar:M+lugarCurto}));
    for(const v of V)epi.push(escreve(um(CO.epiV,'epiV'),{A:v}));
    epi.push(fala(V.length>1?um(V,'fv'):V[0],'vence'));
    const resto=fs.find(f=>f.ent&&f.visita&&f.hp>0&&!f.fora);if(resto)epi.unshift('Não restava mais nada para fazer ali. '+resto.ent.vai);
  }else epi.push(cena(chefao&&chefao.hp>0||fs.some(f=>f.ent&&f.visita&&f.hp>0&&!f.fora)?'fimEntidade':'nada',{}));
  const mm=D.find(f=>f.id==='maismenos'&&f.hp<=0);if(mm&&!suave)epi.push(escreve(CO.maismenos,{A:mm}));else if(chance(.5))epi.push(um(CO.epiO,'epiO'));
  const estado=f=>{const h=f.z.hp,o=f.g==='f'?'a':'o',h2=h>.7?'quase inteir'+o:h>.35?'ferid'+o:'por um fio';return V.includes(f)||R.tregua&&f.hp>0?`viv${o}, ${h2}, com ${lista(f)}`:f.fora==='rendido'?`rendeu-se e saiu viv${o}, com ${lista(f)}`:suave?`derrotad${o}, mas viv${o}, com ${lista(f)}`:f.id==='maismenos'?`mort${o} na arena e trazid${o} de volta pela proteção d'O Cara`:f.sacrificio?`mort${o}, por escolha própria`:`mort${o}`};
  const res=[],pct=(x,t)=>Math.round(x/t*100);
  res.push(V.length?`**${V.length>1?'Venceram':'Venceu'} ${junta(V.map(f=>f.nome))}.**`:R.tregua?'**Trégua. Ninguém venceu, e os dois saíram vivos.**':chefao&&chefao.hp>0?`**Venceu ${np(chefao.np)}.**`:'**Ninguém venceu.**');
  res.push(orig.map(f=>`- **${f.nome}**: ${estado(f)}.`).join('\n'));
  let desfecho=R.tregua?'Trégua. Ninguém venceu e os dois sobreviveram.':chefao&&chefao.hp>0?`${np(chefao.np).replace(/^./,x=>x.toUpperCase())} derrotou todos.`:'Ninguém ficou de pé.';
  if(R.escolhas.length){const deci=R.escolhas.filter(x=>x.tipo!=='abertura').slice(-1)[0]||R.escolhas.at(-1);res.push(escreve(`A última grande escolha foi {eA.de}: ${ES[deci.tipo].op[deci.ops[deci.op]].n.toLowerCase()}, no Capítulo ${ROM[escolhas[deci.k].cap-1]||'I'}.`,{A:deci.a,D:deci.d}))}
  if(V.length){
    const v=[...V].sort((a,b)=>b.est.total-a.est.total)[0],l=chefao||D.reduce((a,b)=>b.est.total>=(a?.est.total??-1)?b:a,null)||orig[0],x=[],ln=l.np?np(l.np):l.nome;
    const fonte={golpe:v.z.art.arma?np(v.z.art.w,'c'):'o ataque corpo a corpo',poder:v.z.nomePoder,combo:`a união de ${v.z.nomePoder} com ${np(arma(v),'c')}`,art:np(v.z.art.w,'c'),raca:'o que a raça lhe deu',amb:'o uso do terreno',dot:'o dano que continuou depois dos golpes',div:'o presente das divindades'};
    const top=Object.entries(v.est.dano).sort((a,b)=>b[1]-a[1])[0];
    if(top&&v.est.total>0)x.push(`O que mais pesou foi ${fonte[top[0]]}: ${pct(top[1],v.est.total)}% de todo o estrago que ${v.nome} causou.`);
    const dif=[['V',v.z.V-l.z.V],['F',v.z.art.longe?-9:v.z.F-l.z.R],['R',l.z.art.longe?-9:v.z.R-l.z.F],['Q',v.z.Q-l.z.Q]].sort((a,b)=>b[1]-a[1])[0],tent=l.est.erros+l.est.acertos;
    if(dif[1]>=3&&tent>0)x.push({V:`Velocidade ${v.z.V} contra ${l.z.V} pesou: ${ln} errou ${l.est.erros} de ${tent} ataques.`,F:`Força ${v.z.F} contra Resistência ${l.z.R} fez cada acerto valer mais.`,R:`Resistência ${v.z.R} deu a ${v.nome} o direito de errar mais vezes do que ${ln}, que atacava com Força ${l.z.F}.`,Q:`QI ${v.z.Q} contra ${l.z.Q} apareceu nas escolhas: ${v.nome} acertou ${v.est.acertos} de ${v.est.acertos+v.est.erros} ataques.`}[dif[0]].replace(/ (o|a) (Juiz|Baleia|Colecionador|Criança|Eco)/g,' $1 $2'));
    else if(tent>0)x.push(`As fichas eram parecidas, e a luta foi decidida nos detalhes: ${v.nome} acertou ${v.est.acertos} de ${v.est.acertos+v.est.erros} ataques, e ${ln}, ${l.est.acertos} de ${tent}.`);
    const sv=Object.entries(v.est.salvo).filter(([k])=>PS[k]).sort((a,b)=>b[1]-a[1])[0];
    if(sv)x.push(`${sv[0]} salvou ${v.nome} ${sv[1]===1?'uma vez':sv[1]===2?'duas vezes':NUM[sv[1]]+' vezes'}, e sem isso a conta seria outra.`);
    else if(v.est.absorvido>12)x.push(`As defesas de ${v.nome} absorveram parte importante do que ${ln} lançou.`);
    else if(v.est.curado>18)x.push(`Curar-se no meio da luta comprou o tempo que faltava a ${v.nome}.`);
    if(l.est.total>v.est.total*.85&&orig.length===2&&!chefao)x.push(`${l.nome} chegou a causar quase o mesmo estrago. Com uma escolha diferente, o nome lá em cima poderia ser outro.`);
    res.push('### Por que terminou assim',x.map(y=>y.replace(/\bcontra (o|a) /g,'contra $1 ').replace(/que o /g,'que o ')).join(' '));
    const h=v.z.hp;desfecho=`${junta(V.map(f=>f.nome))} ${V.length>1?'venceram':'venceu'} ${h>.6?'com folga':h>.3?'com ferimentos sérios':'por um triz'}. ${ult&&ult.t==='acao'&&ult.a.p.id&&!ult.a.ent?`O golpe final veio de ${ult.a.nome}, com ${{golpe:np(ult.artA.arma?ult.artA.w:ult.a.raca.nat,'c'),poder:ult.nome,combo:ult.nome+' e '+np(ult.artA.arma?ult.artA.w:ult.a.raca.nat,'c'),art:np(ult.artA.w,'c'),raca:'o ataque da própria raça',amb:'a ajuda do cenário',div:ult.nome}[ult.como]}.`:ult&&ult.t==='acao'&&ult.a.ent?`O golpe final veio ${np(ult.a.np,'de')}.`:ult&&ult.t==='escolha'?`${ult.d.nome} aceitou a rendição e saiu com vida.`:ult&&ult.t==='sacrificio'?`${ult.a.nome} se sacrificou para isso.`:'O último a cair não resistiu aos ferimentos.'}`;
  }
  const capitulos=[...base,{titulo:'Epílogo: '+um(CO.titulos.epi,'tepi'),texto:epi.join('\n\n'),vida:vf,fim:1},{titulo:'Resultado final',texto:res.join('\n\n'),vida:vf,fim:1}];
  return{capitulos,texto:capitulos.map(c=>(c.titulo?`## ${c.titulo}\n\n`:'')+c.texto).join('\n\n---\n\n').replace(/\n\n---\n\n(?=## Resultado)/,'\n\n'),titulo:lugarCurto,desfecho,vidas,escolhas,tregua:!!R.tregua,
    vencedores:V.map(id),quedas:D.map(f=>[f.id,(f.algoz||f.bateu)?.id]).filter(q=>q[1]&&q[0]!==q[1]&&orig.some(f=>f.id===q[1])&&!orig.find(f=>f.id===q[0]&&(f.hp>0&&f.fora!=='rendido'||m.chefe))),
    destinos:Object.fromEntries(orig.map(f=>[f.id,V.includes(f)||f.hp>0||suave||f.id==='maismenos'?'vivo':'morto'])),rodadas:R.rodadas};
}
const curto=n=>n.split(/,| com | onde | sob | sobre | no escuro| alagando| tomad| cercad| cobert/)[0].replace(/^Uma? /,x=>x==='Uma '?'A ':'O ').replace(/^./,x=>x.toUpperCase());
window.Simulador.conta=conta;window.Simulador.MODOS=MODOS;
})();
