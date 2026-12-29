'use strict';
/* Desenha um retrato a partir da ficha: raça define o corpo, poder define o fundo, artefato vai ao lado.
   Uso: Retrato.desenha({id,raca,poder,artefato,visual}) devolve o texto de um SVG. */
const Retrato=(()=>{
  let serie=0;
  const TINTA='#120c24';
  const mix=(a,b,t)=>{const h=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),[p,q]=[h(a),h(b)];return'#'+p.map((v,i)=>Math.round(v+(q[i]-v)*t).toString(16).padStart(2,'0')).join('')};
  const claro=(c,t=.35)=>mix(c,'#ffffff',t),escuro=(c,t=.35)=>mix(c,'#120c24',t);

  /* Fundo de cada poder: [cor escura, cor viva, motivo] */
  const F={fogo:['#3a1020','#ff7a2f','chama'],gelo:['#10264a','#8fe3ff','cristal'],raio:['#14204e','#6fd0ff','raio'],vento:['#173a45','#a8f0e0','vento'],pedra:['#33261f','#d9a066','rocha'],agua:['#0d2c55','#4fb4ff','gota'],luz:['#4a3410','#ffe27a','facho'],sombra:['#1a1030','#8d6bd6','fumo'],tempo:['#2a2348','#f0c66a','relogio'],espaco:['#1c1450','#a78bff','orbita'],mente:['#3a1446','#ff8ad8','onda'],planta:['#12341f','#7fdc6a','folha'],bicho:['#3a2a14','#f0b860','pata'],sangue:['#3a0a18','#ff4a5e','gota'],escudo:['#102a52','#6fc4ff','hexagono'],energia:['#2c1450','#ff9df0','estrela'],forca:['#3c1a12','#ffb27a','facho'],metal:['#232a3a','#b9c8de','engrenagem'],sorte:['#123a2c','#9df0a8','dado']};
  const PODER=[[/^(piro)/,'fogo'],[/^crio/,'gelo'],[/^(eletro)/,'raio'],[/^(aero|controle do clima)/,'vento'],[/^(geo)/,'pedra'],[/^hidro/,'agua'],[/^foto/,'luz'],[/^(umbra|necro|invis)/,'sombra'],[/^(crono|paralisia|precog|clariv)/,'tempo'],[/espacial|gravita|portais|teletrans|intang|distor/,'espaco'],[/mental|telepat|onír|ilus|sôn/,'mente'],[/vegetal|bio|cura|regener/,'planta'],[/animal|animais|bestial|metamorf|mimet/,'bicho'],[/hemo/,'sangue'],[/campos|constru/,'escudo'],[/ferro|telecin/,'metal'],[/probab/,'sorte'],[/energia|atôm|absor|matéria|dupli/,'energia']];
  const fundoDe=p=>F[(PODER.find(([r])=>r.test(p.toLowerCase()))||[0,'forca'])[1]];

  const MOTIVO={
    chama:'M0 26C-16 14-12-4-2-24 0-10 8-8 9-18 20-2 16 18 0 26Z',cristal:'M0-28L11-6 6 24-7 24-12-4Z',raio:'M6-30L-12 4-1 4-7 30 13-6 2-6Z',vento:'M-28 6C-10-14 14-14 14 0 14 9 2 9 3 1M-22 16C0 6 26 8 30-6',rocha:'M-20 8L-12-14 8-18 22 0 12 16-10 18Z',gota:'M0-26C10-8 15 2 15 10A15 15 0 0 1-15 10C-15 2-10-8 0-26Z',facho:'M0-30L6-6 30 0 6 6 0 30-6 6-30 0-6-6Z',fumo:'M-24 10C-30-6-12-14-6-8-4-24 18-22 17-6 32-8 30 14 14 13Z',relogio:'M0-22A22 22 0 1 0 .1-22ZM0-13V0L9 7',orbita:'M-28 0A28 10 0 1 0 28 0 28 10 0 1 0-28 0ZM-6 0A6 6 0 1 0 6 0 6 6 0 1 0-6 0Z',onda:'M-28 0C-20-18-12-18-6 0S8 18 14 0 24-14 30 0',folha:'M-20 18C-24-10 0-26 22-22 24 4 6 22-20 18ZM-20 18L8-10',pata:'M0 4C12 4 16 20 0 20S-12 4 0 4ZM-15-2A5 7 0 1 0-14-2ZM-5-13A5 7 0 1 0-4-13ZM8-13A5 7 0 1 0 9-13ZM17-2A5 7 0 1 0 18-2Z',hexagono:'M0-26L23-13V13L0 26-23 13V-13Z',estrela:'M0-20L5-5 20 0 5 5 0 20-5 5-20 0-5-5Z',engrenagem:'M-5-24H5L7-16 15-13 21-18 26-10 19-4V4L26 10 21 18 15 13 7 16 5 24H-5L-7 16-15 13-21 18-26 10-19 4V-4L-26-10-21-18-15-13-7-16ZM0-7A7 7 0 1 0 .1-7Z',dado:'M-16-16H16V16H-16ZM-8-8H-7M8 8H9M0 0H1'};
  const LINHA=['vento','onda','relogio','orbita','dado'];

  /* Corpo de cada raça */
  const R={
    'Humano':{t:'gente',pele:['#e2ab84','#a86a46','#c98a62','#7a4a34'],cab:['#3a2418','#1d1a22','#8a4a24'],est:'curto'},
    'Elfo das Sombras':{t:'gente',pele:['#8f7fc0','#c9c4dc','#6f8a86'],cab:['#e9e4f5','#1c1830','#3c6b45'],est:'longo',orelha:'elfo'},
    'Anão Ferreiro':{t:'gente',pele:['#d99a74','#b87350'],cab:['#b2512a','#5a3a26','#cfc3b2'],est:'curto',barba:1,largo:1,ombro:'metal'},
    'Orc Berserker':{t:'orc',pele:['#4f8a45','#3d7050','#6d8a3c'],cab:['#1b1a20'],est:'moicano',grande:1},
    'Celestial (Anjo)':{t:'gente',pele:['#f0c6a4','#8a5a3e','#c08a64'],cab:['#f3e6b4','#efeef7','#2a2028'],est:'medio',asa:'anjo',aureola:1,roupa:'#f1ecdf'},
    'Demônio Infernal':{t:'gente',pele:['#c93f3a','#a52c44'],cab:['#1b1220'],est:'curto',chifre:'curvo',presa:1,orelha:'elfo',roupa:'#2c1522'},
    'Ciborgue Avançado':{t:'gente',pele:['#d9a583','#9a6a4c'],cab:['#d5d9e4','#2a2a36'],est:'curto',ciborgue:1,roupa:'#39465f'},
    'Alienígena Etéreo':{t:'alien',pele:['#9fd8c8','#b7a8f0']},
    'Homem-Fera':{t:'fera',pele:['#c28a4e','#8d8f9c','#6a4a36'],sub:'gato'},
    'Vampiro Ancestral':{t:'gente',pele:['#e6dce6'],cab:['#17131f','#8a1f34'],est:'medio',presa:1,orelha:'elfo',gola:1,roupa:'#4a1024'},
    'Lobisomem Primitivo':{t:'fera',pele:['#7b7f92','#5a4a44'],sub:'lobo'},
    'Fada da Luz':{t:'gente',pele:['#f2c8a8','#a8734f'],cab:['#ff9dc4','#9ae0ff','#ffd670'],est:'medio',orelha:'elfo',asa:'fada'},
    'Gigante de Pedra':{t:'pedra',pele:['#8d8a90','#a58a6c'],grande:1},
    'Goblin Engenheiro':{t:'goblin',pele:['#7fae4a','#94b455'],cab:['#2a2622','#e6e0d2'],est:'curto',lente:1},
    'Dragonoide':{t:'dragao',pele:['#b8433a','#2f7f6a','#4a56a8']},
    'Meio-Dragão':{t:'gente',pele:['#d8a48a','#9a6b58'],cab:['#6a2a2a','#20304a'],est:'medio',chifre:'curto',escama:1,asa:'couro',orelha:'elfo'},
    'Sereia/Tritão':{t:'gente',pele:['#7fc9c4','#6aa6d6'],cab:['#1f5f78','#e0607a'],est:'longo',barbatana:1,escama:1},
    'Centauro':{t:'gente',pele:['#c98d63','#8c5a3c'],cab:['#5a3520','#2b1d18'],est:'longo',orelha:'cavalo',cavalo:1},
    'Minotauro':{t:'fera',pele:['#6d4630','#4a3a3a'],sub:'touro',grande:1},
    'Slime Adaptativo':{t:'slime',pele:['#8f6bff','#4fd6a0','#ff9d5c']},
    'Autômato Arcano':{t:'automato',pele:['#b98545','#7c8796','#5f7a78']},
    'Espírito Elemental':{t:'espirito',pele:['#6fc6ff','#ff9a4a','#8fe08a']},
    'Nefilim':{t:'gente',pele:['#e2b48e','#8a5a40'],cab:['#d6b25a','#2a2230'],est:'medio',asa:'anjo',roupa:'#3a4a7a'},
    'Quimera':{t:'fera',pele:['#b98a42','#7d6a4a'],sub:'leao',chifre:'curvo'},
    'Troll das Cavernas':{t:'orc',pele:['#6f8794','#7a7a5c'],cab:['#3a4a40'],est:'moicano',grande:1},
    'Harpia':{t:'gente',pele:['#d9a583','#8f5f48'],cab:['#8a2f2a','#2a2436','#d8c7a0'],est:'penas',asa:'pena'},
    'Golem Rúnico':{t:'pedra',pele:['#7f8794','#9a917e'],runa:1,grande:1},
    'Serafim Caído':{t:'gente',pele:['#c9b8c8','#7a5a60'],cab:['#f0edf6','#1c1626'],est:'longo',asa:'corvo',aureola:2,roupa:'#241a34'},
    'Insectoide':{t:'inseto',pele:['#5f8a3a','#8a4a7a']},
    'Aberração do Vazio':{t:'vazio',pele:['#1b1238']}
  };

  function desenha(p){
    const u='rt'+(++serie);let h=7;for(const c of String(p.semente||p.id||p.nome))h=(h*31+c.charCodeAt(0))>>>0;
    const sorte=n=>{h=(Math.imul(h,1103515245)+12345)>>>0;return(h>>>8)%n};
    const b=R[p.raca]||R.Humano,v={...b,...(p.visual||{})},um=l=>Array.isArray(l)?l[sorte(l.length)]:l;
    const pele=um(v.pele),cab=um(v.cab||'#222222'),[f1,f2,mot]=fundoDe(p.poder||''),olho=v.olho||f2,roupa=v.roupa||escuro(mix(f2,f1,.5),.25);
    const ink='stroke="'+TINTA+'" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"';
    const S=(d,c,o='')=>`<path d="${d}" fill="${c}" ${ink} ${o}/><path d="${d}" fill="${TINTA}" opacity=".62" clip-path="url(#${u}m)" ${o}/>`;
    const L=(d,w=5,c=TINTA)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const P=(d,c,o='')=>`<path d="${d}" fill="${c}" ${o}/>`;
    const par=s=>s+`<g transform="translate(400 0) scale(-1 1)">${s}</g>`;
    const C=(x,y,r,c,o='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${o}/>`;

    /* fundo */
    let g='';for(let i=0;i<18;i++){const a=i*20+sorte(9),q=x=>`${200+420*Math.cos(x*Math.PI/180)} ${180+420*Math.sin(x*Math.PI/180)}`;g+=P(`M200 180L${q(a)}L${q(a+6+sorte(6))}Z`,f2,`opacity="${.07+.05*sorte(3)}"`)}
    g+=`<circle cx="200" cy="176" r="150" fill="url(#${u}g)"/>`;
    const linha=LINHA.includes(mot);
    for(const[x,y]of[[48,60],[342,46],[30,190],[368,176],[110,26],[286,22],[44,304],[362,300]]){const e=(.75+sorte(7)/10).toFixed(2);g+=`<path transform="translate(${x+sorte(18)-9} ${y+sorte(18)-9}) rotate(${sorte(50)-25}) scale(${e})" d="${MOTIVO[mot]}" fill="${linha?'none':f2}" stroke="${linha?f2:TINTA}" stroke-width="${linha?5:3.5}" stroke-linecap="round" stroke-linejoin="round" fill-rule="evenodd" opacity=".3"/>`}

    /* atrás da cabeça */
    let t='';
    const asa={anjo:['#f4f1ea',0],pena:[cab,0],corvo:['#2a2238',0],preta:['#2a2238',0],couro:[escuro(pele,.2),1],fada:[claro(f2,.25),2]}[v.asa];
    if(asa){const[c,k]=asa;t+=par(k===1?S('M120 330C70 250 40 200 14 92 52 112 74 134 84 156 92 136 104 124 122 118 132 190 146 260 150 320Z',c)+L('M84 156C92 210 112 270 134 316M14 92C40 180 84 270 126 326',4)
      :k===2?S('M150 300C60 290 6 200 24 90 80 84 140 160 158 270Z',c,'fill-opacity=".72"')+S('M150 318C90 330 40 350 30 392 80 400 130 370 156 330Z',c,'fill-opacity=".72"')+L('M150 292C110 220 70 160 44 112M148 296C90 260 56 220 36 178',3.5,claro(c,.6))
      :S('M140 340C60 340 2 260 8 70 34 96 44 116 50 140 50 112 58 92 72 76 82 112 88 140 90 166 98 146 108 134 122 128 140 200 150 270 156 320Z',c)+L('M50 140C54 200 80 260 120 300M90 166C96 220 116 262 138 296',4))}
    if(v.cavalo)t+=S('M250 330C300 250 380 262 396 300V400H240Z',escuro(pele,.12))+L('M372 270C392 300 390 350 380 396',5);
    if(v.aureola)t+=`<ellipse cx="200" cy="58" rx="66" ry="17" fill="none" stroke="${TINTA}" stroke-width="17"/><ellipse cx="200" cy="58" rx="66" ry="17" fill="none" stroke="${v.aureola===2?'#a06be0':'#ffd75e'}" stroke-width="9" ${v.aureola===2?'stroke-dasharray="60 14"':''}/>`;
    if(v.gola)t+=S('M90 400C70 330 74 270 98 222 130 262 160 290 200 306 240 290 270 262 302 222 326 270 330 330 310 400Z',escuro(roupa,.2));

    /* corpo */
    const G=v.grande;
    const tronco=G?'M6 400C10 316 60 276 150 268L200 300 250 268C340 276 390 316 394 400Z':'M52 400C56 334 104 306 160 292L200 318 240 292C296 306 344 334 348 400Z';
    let c='';const nu=['fera','orc','pedra','dragao'].includes(v.t);
    if(!['slime','espirito','vazio'].includes(v.t)){
      c+=S(tronco,v.t==='automato'?escuro(pele,.18):nu&&!p.visual?.roupa?pele:roupa);
      if(!nu)c+=L('M200 318L186 400M160 292L200 340 240 292',5);
      if(v.ombro==='metal'||/Armadura/.test(p.artefato||''))c+=par(S('M44 400C40 340 76 306 132 304 146 330 140 372 118 400Z','#aab4c8')+L('M70 372C84 342 106 326 132 322',4));
      if(v.t==='pedra')c+=L('M84 330L112 350 104 382M300 318L282 350 306 378',5,v.runa?olho:v.veia||TINTA);
      if(v.t==='orc'||v.t==='fera')c+=L('M120 330C140 350 170 352 196 338M280 330C260 350 230 352 204 338',4);
      if(!['pedra','automato'].includes(v.t))c+=S('M166 246L162 304Q200 336 238 304L234 246Z',nu?pele:pele);
    }

    /* cabeça */
    let k='';
    const face={gente:'M200 86C148 86 126 122 128 172 129 212 142 242 166 266 180 280 190 288 200 288S220 280 234 266C258 242 271 212 272 172 274 122 252 86 200 86Z',
      largo:'M200 96C140 96 118 126 120 172 121 214 134 246 160 266 176 278 188 284 200 284S224 278 240 266C266 246 279 214 280 172 282 126 260 96 200 96Z',
      orc:'M200 74C146 74 124 108 126 156 118 196 116 232 134 262 154 288 178 296 200 296S246 288 266 262C284 232 282 196 274 156 276 108 254 74 200 74Z',
      goblin:'M200 92C140 92 116 128 126 174 134 216 166 262 200 290 234 262 266 216 274 174 284 128 260 92 200 92Z'}[v.largo?'largo':v.t]||'';
    const olhos=(cor,y=0,brilho)=>par(brilho?P(`M144 ${174+y}L188 ${190+y} 180 ${204+y}Q160 ${206+y} 148 ${192+y}Z`,cor,ink)+P(`M154 ${184+y}L178 ${193+y} 172 ${199+y}Q162 ${199+y} 156 ${193+y}Z`,'#ffffff','opacity=".85"')
      :P(`M144 ${174+y}L188 ${188+y} 182 ${204+y}Q160 ${209+y} 148 ${193+y}Z`,'#fffaf0',ink)+C(168,193+y,8.5,cor)+C(168,193+y,3.8,TINTA)+C(165,189+y,2.4,'#fff'));
    const sobr=(cor,y=0)=>par(P(`M136 ${160+y}L190 ${178+y} 189 ${187+y} 138 ${174+y}Z`,cor,ink.replace('"6"','"3"')));
    const boca=v.boca||['serio','sorriso','dentes'][sorte(3)];
    const labio=(y=0)=>boca==='dentes'||v.presa?P(`M166 ${242+y}Q200 ${254+y} 236 ${238+y} 228 ${268+y} 200 ${268+y} 174 ${266+y} 166 ${242+y}Z`,'#4a1020',ink.replace('"6"','"5"'))+P(`M174 ${247+y}L182 ${262+y} 189 ${250+y}ZM228 ${244+y}L220 ${260+y} 213 ${249+y}Z`,'#fff')
      :L(boca==='sorriso'?`M168 ${242+y}Q206 ${264+y} 236 ${236+y}`:boca==='medo'?`M178 ${254+y}Q200 ${240+y} 222 ${254+y}`:`M174 ${250+y}Q200 ${244+y} 228 ${251+y}`,6);
    const nariz=L('M202 186L192 222Q200 229 210 224',4.5);
    const cabelo={curto:'M124 176C106 110 146 62 204 64 262 60 296 110 276 176 270 154 262 140 250 128 238 140 222 144 210 126 196 146 172 146 158 132 142 142 130 158 124 176Z',
      medio:'M118 222C92 150 110 66 192 58 206 50 292 54 292 142 296 180 288 206 280 224 280 184 270 152 246 122 226 150 196 150 178 124 156 146 132 164 130 196 128 208 124 216 118 222Z',
      moicano:'M172 104C160 60 176 24 212 10 206 26 226 24 236 14 232 40 244 70 226 104 212 94 188 94 172 104Z',
      penas:'M116 214C84 170 92 130 84 96 104 108 112 108 116 104 112 80 122 58 134 40 142 60 150 66 158 64 164 40 184 24 206 14 204 36 214 48 224 50 240 34 262 32 278 36 266 52 270 68 278 74 296 72 312 80 320 92 302 98 296 110 298 122 312 134 314 170 286 214 286 170 268 140 236 124 214 146 186 146 166 124 138 144 122 170 116 214Z'}[v.est==='longo'?'medio':v.est];
    const tras=v.est==='longo'?S('M118 150C76 200 84 290 66 344 110 350 140 330 150 300L250 300C262 332 290 350 334 342 316 288 324 200 282 150Z',escuro(cab,.12)):'';
    const orelha={elfo:'M136 172C104 150 72 128 44 122 58 164 92 206 138 212Z',cavalo:'M146 108C122 88 112 56 118 26 146 40 166 66 172 94Z',goblin:'M132 164C92 130 48 116 8 120 34 168 84 208 138 214Z'}[v.t==='goblin'?'goblin':v.orelha];
    const chifre={curvo:'M150 104C104 96 74 60 86 12 104 48 130 62 172 76Z',curto:'M150 100C128 82 122 56 128 34 146 50 164 66 176 82Z'}[v.chifre];
    const barba=v.barba?S('M126 206C132 250 120 300 142 340 160 372 184 388 200 398 216 388 240 372 258 340 280 300 268 250 274 206 256 236 232 236 200 234 168 236 144 236 126 206Z',cab)+L('M164 262C166 306 180 346 194 372M236 262C234 306 220 346 206 372M200 262V350',4)+S('M150 240C168 222 188 222 200 232 212 222 232 222 250 240 232 256 212 252 200 246 188 252 168 256 150 240Z',claro(cab,.12)):'';

    if(['gente','orc','goblin'].includes(v.t)){
      k+=tras;if(orelha&&v.orelha!=='cavalo'||v.t==='goblin')k+=par(S(orelha,pele)+L(v.t==='goblin'?'M40 134C74 148 106 170 128 192':'M66 138C88 152 112 172 132 192',4));
      if(v.barbatana)k+=par(S('M134 160L78 124 96 168 62 190 96 206 84 244 138 214Z',f2));
      k+=S(face,pele);
      if(v.t==='orc')k+=par(P('M160 262L152 224 176 254Z','#fff6dc',ink.replace('"6"','"5"')))+(v.tatuagem?par(L('M140 214L164 222M136 232L158 236M184 100L188 132',6,v.tatuagem)):'');
      if(v.escama)k+=par(L('M136 210q8 8 16 0q8 8 16 0M142 224q8 8 16 0M168 104q8 8 16 0q8 8 16 0M160 118q8 8 16 0',4,v.escamaCor||f2));
      if(v.ciborgue){k+=P('M200 86C252 86 274 122 272 172 271 212 258 242 234 266L222 232 236 210 214 180 226 140Z',v.metal||'#8c97ad',ink.replace('"6"','"5"'))+L('M246 116L262 150M232 232L250 214M214 180L270 178',4)}
      k+=L('M152 222L162 226',3)+nariz+olhos(olho,0,v.brilho)+(v.ciborgue?C(232,193,17,TINTA)+C(232,193,11,olho)+C(228,189,4,'#fff'):'')+sobr(v.est==='careca'?escuro(pele,.5):cab)+(v.t==='orc'?L('M178 250Q200 242 222 250',6):labio());
      if(chifre)k+=par(S(chifre,v.chifreCor||'#2c2433')+L('M100 58L118 44M118 78L134 62',4,'#6a5a72'));
      if(cabelo&&v.est!=='careca')k+=S(cabelo,cab)+L(v.est==='moicano'?'M200 30L198 92':'M158 132C166 104 184 88 200 82M250 128C246 108 236 96 224 88',4);
      if(v.orelha==='cavalo')k+=par(S(orelha,pele));
      k+=barba;if(v.bigode)k+=S('M148 244C168 222 188 224 200 234 212 224 232 222 252 244 230 254 212 250 200 244 188 250 170 254 148 244Z',cab);
      if(v.pontas)k+=S('M124 104C150 50 176 86 200 34 224 86 250 50 276 104 250 92 150 92 124 104Z',v.pontas);
      if(v.chapeu)k+=S('M130 116C96 100 104 46 150 52 162 16 236 14 250 50 298 44 306 102 270 116Z','#fbf6ea')+S('M130 112H270V138H130Z','#efe6d2');
      if(v.elmo)k+=S('M118 180C104 98 150 60 200 60S296 98 282 180L262 150 236 146 200 160 164 146 138 150Z',v.elmo)+S('M184 62C170 16 214-4 262 10 240 24 226 40 222 62Z','#d8364a');
    }
    if(v.t==='alien')k+=S('M200 60C128 60 100 120 122 182 136 226 170 276 200 292 230 276 264 226 278 182 300 120 272 60 200 60Z',pele)+par(P('M128 166C150 156 184 178 188 212 160 220 132 200 128 166Z','#160f2c',ink)+C(150,182,6,'#fff'))+L('M186 254Q200 260 214 254',5);
    if(v.t==='fera'){
      const s=v.sub;if(s==='leao')k+=S('M200 36C140 24 84 58 78 118 40 160 56 230 84 256 92 318 150 350 200 352S308 318 316 256C344 230 360 160 322 118 316 58 260 24 200 36Z',v.juba||mix(pele,'#6a3010',.4))+L('M96 130C80 170 86 220 104 250M304 130C320 170 314 220 296 250M130 80C116 92 108 104 104 118',5);
      if(s!=='touro')k+=par(S({gato:'M134 128C116 90 112 56 120 26 150 42 174 66 186 92Z',lince:'M136 130C112 92 100 50 98 4 134 34 170 62 184 92Z',lobo:'M136 134C112 96 104 50 116 14 150 38 178 66 188 94Z',hiena:'M138 128C96 118 78 84 84 44 122 46 160 66 178 96Z',leao:'M136 124C106 110 100 80 110 62 138 62 162 78 174 98Z'}[s],pele)+P('M140 108C130 88 126 68 128 52 146 64 160 78 168 92Z',mix(pele,'#ff9aa0',.45)));
      else k+=par(S('M146 120C92 122 44 92 34 34 74 72 118 78 168 84Z','#e6dcc4')+S('M134 150C100 140 74 146 58 160 84 186 114 186 138 178Z',pele));
      k+=S('M200 82C146 82 120 118 122 164L96 192 122 200 108 228 138 230C148 264 172 290 200 294 228 290 252 264 262 230L292 228 278 200 304 192 278 164C280 118 254 82 200 82Z',pele);
      if(v.pinta)k+=par(P('M150 116a8 6 0 1 0 .1 0ZM172 102a7 5 0 1 0 .1 0ZM134 214a7 5 0 1 0 .1 0ZM128 148a6 5 0 1 0 .1 0Z',escuro(pele,.6)));
      if(s==='lince'||s==='gato')k+=L('M186 96L192 126M200 92V128M214 96L208 126',5,escuro(pele,.55));
      if(chifre)k+=par(S(chifre,'#3a3040'));
      k+=S('M200 206C166 204 150 226 156 250 162 274 184 282 200 282S238 274 244 250C250 226 234 204 200 206Z',claro(pele,.55))+P('M178 206Q200 196 222 206 216 226 200 230 184 226 178 206Z',TINTA)+L('M200 230V246',5)
        +(boca==='serio'?L('M170 256Q186 260 200 246 214 260 230 256',5):P('M166 250Q200 246 234 250 226 276 200 278 174 276 166 250Z','#4a1020',ink.replace('"6"','"5"'))+P('M174 251L182 268 189 250ZM226 251L218 268 211 250Z','#fff'))+L('M160 238L118 230M160 246L122 250M240 238L282 230M240 246L278 250',2.5)+olhos(olho,-14)+sobr(escuro(pele,.6),-14);
    }
    if(v.t==='pedra'){const z=v.cabecinha?'translate(74 74) scale(.63)':'';
      k+=`<g transform="${z}">`+S('M156 78L244 72 280 116 288 186 266 248 232 292 170 294 134 252 112 188 122 118Z',pele)+S('M118 150L198 172 284 146 280 176 200 196 120 180Z',escuro(pele,.18))
      +L('M156 78L170 112 150 136M244 72L236 110M288 186L262 206 270 236M134 252L160 240M200 90L206 120',4.5,v.runa?olho:v.veia||TINTA)+par(P('M142 182L190 196 184 210 150 204Z',olho,ink)+P('M154 190L180 199 176 204 158 200Z','#fff','opacity=".8"'))+S('M188 200L214 200 222 236 180 238Z',claro(pele,.1))+(v.boca==='bobo'?P('M156 248H246L238 280H166Z','#3a1420',ink)+P('M172 251H188V262H172ZM206 251H222V264H206Z','#fff'):L('M160 262L186 256 214 260 242 252',7))
      +(v.runa?L('M188 118L200 100 212 118 200 138ZM200 138V150',5,olho):'')+'</g>';if(v.runa)c+=L('M176 346L200 322 224 346 200 372ZM200 372V396M150 352H128M250 352H272',7,olho)}
    if(v.t==='dragao')k+=par(S('M158 110C120 86 92 50 92 6 124 40 156 58 188 72Z','#e6d7b8')+S('M128 150L84 128 104 164 74 184 112 196Z',pele))+S('M200 70C156 70 126 104 124 150 122 190 146 216 150 246 156 280 180 296 200 296S244 280 250 246C254 216 278 190 276 150 274 104 244 70 200 70Z',pele)+S('M176 180L224 180 236 262 200 282 164 262Z',claro(pele,.18))+C(186,248,4.5,TINTA)+C(214,248,4.5,TINTA)+L('M156 262Q200 292 244 262',5)+P('M168 268L174 284 182 273ZM232 268L226 284 218 273Z','#fff')+olhos(olho,-14,1)+L('M184 96q8 8 16 0q8 8 16 0M176 114q8 8 16 0q8 8 16 0',4,escuro(pele,.4));
    if(v.t==='automato'){k+=S('M168 250H232V320H168Z',escuro(pele,.4))+L('M168 272H232M168 292H232',5)+par(S('M126 158H104V214H126Z',escuro(pele,.2)))+S(v.redondo?'M200 74C134 74 112 122 114 178 116 236 150 280 200 280S284 236 286 178C288 122 266 74 200 74Z':'M146 80H254L280 120V214L246 276H154L120 214V120Z',pele)+S('M138 150H262V214L236 226H164L138 214Z',escuro(pele,.55))
      +par(C(170,184,20,TINTA)+C(170,184,15,olho)+C(165,179,5,'#fff'))+L('M170 246H230M180 236V256M200 236V256M220 236V256',5)+(v.bigode?S('M150 236C170 216 190 222 200 230 210 222 230 216 250 236 230 246 212 244 200 240 188 244 170 246 150 236Z',claro(pele,.3)):'')+C(200,112,13,TINTA)+C(200,112,8,olho)+par(C(146,104,4,TINTA)+C(148,246,4,TINTA));
      c+=C(200,356,30,TINTA)+C(200,356,24,escuro(pele,.5))+`<path transform="translate(200 356) scale(.72)" d="${MOTIVO.engrenagem}" fill="${olho}" fill-rule="evenodd"/>`;if(v.vinha)c+=L('M70 400C90 350 60 330 96 306 118 292 108 270 128 256M320 400C300 366 336 344 300 318',7,'#4fa04a')}
    if(v.t==='slime')k+=`<g>${S('M200 62C130 62 92 122 96 196 98 250 66 276 40 310 20 342 30 400 30 400H370C370 400 380 342 360 310 334 276 302 250 304 196 308 122 270 62 200 62Z',pele,'fill-opacity=".86"')}${P('M136 112C150 90 172 82 190 82 166 100 150 124 146 156 134 146 130 128 136 112Z','#fff','opacity=".55"')}${C(200,254,30,claro(olho,.2),'opacity=".55"')}${C(200,254,17,olho)}${C(194,248,6,'#fff')}${[[116,300,13],[290,318,17],[254,110,9],[160,356,11],[230,372,8]].map(([x,y,r])=>C(x,y,r,'#fff',`opacity=".28" ${ink.replace('"6"','"3"')}`)).join('')}</g>`+olhos('#ffffff',-12,1)+L('M180 220Q200 230 220 220',6);
    if(v.t==='espirito')k+=S('M200 20C214 66 262 74 270 128 306 116 298 80 298 80 330 140 322 214 292 262 318 262 330 246 330 246 324 320 270 372 200 392 130 372 76 320 70 246 70 246 82 262 108 262 78 214 70 140 102 80 102 80 94 116 130 128 138 74 186 66 200 20Z',pele,'fill-opacity=".9"')+P('M200 110C246 150 262 200 246 254 236 290 218 304 200 312 182 304 164 290 154 254 138 200 154 150 200 110Z',claro(pele,.6))+olhos(TINTA,0,1)+L('M180 250Q200 262 220 250',6);
    if(v.t==='inseto')k+=par(L('M176 84C160 40 130 20 96 22',8)+C(96,22,9,f2,ink)+S('M172 262C150 282 150 312 176 324 172 304 180 290 194 280Z',escuro(pele,.3)))+S('M200 76C150 76 126 116 130 166 134 222 166 278 200 288 234 278 266 222 270 166 274 116 250 76 200 76Z',pele)+par(P('M130 150C120 194 150 226 184 212 190 176 164 142 130 150Z',olho,ink)+L('M138 170L176 200M150 156L184 188M134 190L160 212',2.5))+L('M200 92V146M182 244H218',5)+par(L('M70 340C40 320 26 280 34 244L54 262',12,escuro(pele,.2)));
    if(v.t==='vazio')k+=S('M200 44C124 50 104 130 112 200 84 250 44 280 24 400H376C356 280 316 250 288 200 296 130 276 50 200 44Z',pele)+[[170,176,17],[230,176,17],[200,130,11],[156,226,9],[244,226,9],[200,226,13],[120,330,8],[284,316,11]].map(([x,y,r])=>`<ellipse cx="${x}" cy="${y}" rx="${r*1.35}" ry="${r}" fill="${f2}" ${ink.replace('"6"','"4"')}/>`+`<ellipse cx="${x}" cy="${y}" rx="${r*.3}" ry="${r*.85}" fill="${TINTA}"/>`).join('')+[[80,370],[200,350],[320,360],[230,290],[150,300]].map(([x,y])=>C(x,y,2.6,'#fff')).join('');

    if(v.t==='slime'&&/Armadura/.test(p.artefato||''))k+=par(S('M40 400C30 334 70 292 132 296 148 326 142 372 116 400Z','#aab4c8')+L('M66 372C80 336 104 318 134 314',4));
    if(v.cilios)k+=par(L('M144 175L132 166M148 172L140 160',4.5));

    /* artefato */
    const A=artefato(p.artefato||'',{S,L,P,C,par,f2,ink,pele,olho,u});
    return`<rect width="400" height="400" fill="${escuro(f1,.55)}"/>${g}<g style="filter:saturate(.72) contrast(1.08)">${A.atras||''}${t}${c}${k}${A.frente||''}</g><rect width="400" height="400" fill="url(#${u}v)"/><rect width="400" height="400" fill="url(#${u}b)"/>`.replace(/^/,`<defs><clipPath id="${u}m"><path d="M214 0L234 130 212 226 236 320 222 400H400V0Z"/></clipPath><radialGradient id="${u}g"><stop offset="0" stop-color="${f2}" stop-opacity=".6"/><stop offset="1" stop-color="${f2}" stop-opacity="0"/></radialGradient><radialGradient id="${u}v" cx=".42" cy=".42" r=".72"><stop offset=".35" stop-color="#0b0718" stop-opacity="0"/><stop offset="1" stop-color="#0b0718" stop-opacity=".88"/></radialGradient><linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset=".62" stop-color="#0b0718" stop-opacity="0"/><stop offset="1" stop-color="#0b0718" stop-opacity=".85"/></linearGradient></defs>`);
  }

  /* Desenhos dos artefatos. Os de segurar ficam à esquerda; os de vestir, no corpo. */
  function artefato(n,{S,L,P,C,par,f2,ink,olho}){
    const m=(s,r=-10)=>`<g transform="translate(74 266) scale(.94) rotate(${r})">${s}</g>`,a='#d5dcea',o='#e8b64c',md='#7a4a2c';
    const cabo=(y1,y2,c=md)=>S(`M-7 ${y1}H7V${y2}H-7Z`,c);
    const t=n.toLowerCase();
    if(/espada de chamas/.test(t))return{frente:m(S('M0-206C-34-150-6-128-28-90-34-50-12-30-12-10H12C12-30 36-52 26-92 44-120 8-150 0-206Z','#ff7a2f')+P('M0-160C-16-120 0-104-10-74-12-46-4-30-4-14H5C5-34 16-50 10-78 18-104 2-124 0-160Z','#ffe27a')+S('M-34-12H34V6H-34Z',o)+cabo(6,64)+C(0,72,11,o,ink))};
    if(/fúria do vento|espada/.test(t))return{frente:m(S('M0-206L16-176V-12H-16V-176Z',a)+L('M0-176V-24',4)+S('M-34-12H34V6H-34Z',o)+cabo(6,64)+C(0,72,11,o,ink))};
    if(/arco/.test(t)){const c=/luz|solar/.test(t)?'#ffe27a':md;return{frente:m(L('M36-150L36 96',3,'#fff')+L('M36-150C-46-110-46 56 36 96',18)+L('M36-150C-46-110-46 56 36 96',9,c)+L('M-40-27H96',9)+L('M-40-27H96',4,/luz|solar/.test(t)?'#fff':'#e9d9b0')+P('M-62-27L-34-40V-14Z',a,ink),-8)}}
    if(/escudo de ferro/.test(t))return{frente:m(C(20,20,78,'#7d8798',ink)+C(20,20,54,'#a9b3c4',ink)+C(20,20,18,'#7d8798',ink),0)};
    if(/égide|escudo/.test(t))return{frente:m(S('M-54-62C-20-54 0-66 18-82 36-66 58-54 92-62 96 20 70 84 18 116-32 84-58 20-54-62Z',o)+S('M-30-34C-8-30 6-38 18-48 30-38 46-30 68-34 70 18 52 60 18 84-14 60-32 18-30-34Z','#dfe6f2')+`<path transform="translate(19 14) scale(1.1)" d="${MOTIVO.facho}" fill="${o}" stroke="${TINTA}" stroke-width="4"/>`,0)};
    if(/amuleto/.test(t))return{frente:L('M150 300Q200 372 250 300',9)+L('M150 300Q200 372 250 300',4,o)+S('M200 334L224 358 200 390 176 358Z',f2)+P('M200 344L212 358 200 366 190 356Z','#fff','opacity=".7"')};
    if(/anel/.test(t))return{frente:m(C(0,0,40,'none','stroke="'+TINTA+'" stroke-width="22"')+C(0,0,40,'none',`stroke="${o}" stroke-width="12"`)+S('M-18-44L0-70 18-44 0-24Z',f2)+C(0,0,62,'none',`stroke="${f2}" stroke-width="4" stroke-dasharray="10 12"`),0)};
    if(/bota/.test(t))return{frente:m(S('M-26-60H14V10L56 34V56H-26Z',md)+L('M-26-40H14M-26 38H56',5)+P('M-26-20L-70-34-52-14-74-4-50 6-60 22-26 14Z','#fff',ink),0)};
    if(/capa/.test(t))return{atras:S('M200 250C110 250 30 300 0 400H400C370 300 290 250 200 250Z','#241a3c'),frente:S('M150 288C110 296 60 322 28 400H128C124 356 136 320 170 306Z','#2e2350')+S('M250 288C290 296 340 322 372 400H272C276 356 264 320 230 306Z','#2e2350')+C(200,318,12,o,ink)};
    if(/manopla|luva/.test(t)){const c=/paralis/.test(t)?'#6b5bd0':'#8fa0ba';return{frente:m(S('M-38 100L-32 20C-52 10-54-18-38-26-36-44-14-46-8-34 2-48 22-44 24-30 40-36 52-24 48-8 60 12 48 34 34 40L36 100Z',c)+L('M-10-34V0M22-30V2M-38 62H36',5)+`<path transform="translate(0 -74) scale(.9)" d="${MOTIVO.raio}" fill="#ffe27a" stroke="${TINTA}" stroke-width="4"/>`,-6)}}
    if(/cajado/.test(t))return{frente:m(cabo(-110,140)+S('M-34-112C-44-160 44-160 34-112 22-100-22-100-34-112Z',o)+C(0,-148,30,f2,ink)+C(-9,-157,9,'#fff','opacity=".8"'))};
    if(/oráculo/.test(t))return{frente:`<g transform="translate(62 128)">${C(0,0,58,f2,'opacity=".3"')}${S('M0-42C-38-42-46-10-36 8L-24 16V34H24V16L36 8C46-10 38-42 0-42Z','#efe8d6')}${C(-15,-4,10,TINTA)}${C(15,-4,10,TINTA)}${C(-15,-4,5,olho)}${C(15,-4,5,olho)}${L('M-8 34V24M8 34V24M0 34V22',4)}</g>`};
    if(/martelo/.test(t))return{frente:m(cabo(-90,130)+S('M-56-150H56V-84H-56Z','#8b95aa')+L('M-30-150V-84M30-150V-84',5)+`<path transform="translate(0 -117) scale(.7)" d="${MOTIVO.raio}" fill="${f2}"/>`)};
    if(/adaga/.test(t))return{frente:m(S('M0-120L18-88 12 0H-12L-18-88Z',a)+P('M0-120L18-88 14-40Q0-56-8-34L-18-88Z','#7be05a')+S('M-28 0H28V14H-28Z',o)+cabo(14,58)+P('M22-20C28-10 30-4 30 2a8 8 0 0 1-16 0C14-4 18-12 22-20Z','#7be05a',ink.replace('"6"','"4"')))};
    if(/lança/.test(t))return{frente:m(cabo(-150,170,/destino/.test(t)?'#e9e4f5':md)+S('M0-236L26-186 10-146H-10L-26-186Z',/destino/.test(t)?'#fff0b8':a)+L('M0-222V-160',4)+S('M-16-150H16V-136H-16Z',o),-8)};
    if(/chicote/.test(t))return{frente:m(L('M-4 60C-50 10 50-20 10-70S-40-130 30-160',16)+L('M-4 60C-50 10 50-20 10-70S-40-130 30-160',8,'#a8592c')+cabo(50,110,'#3a2a24'),0)};
    if(/coroa/.test(t))return{frente:S('M134 104L122 40 160 72 200 22 240 72 278 40 266 104Z',o)+C(200,78,9,f2,ink)};
    if(/óculos/.test(t))return{frente:par(`<circle cx="166" cy="190" r="29" fill="#bfeaff" fill-opacity=".28" stroke="${TINTA}" stroke-width="11"/><circle cx="166" cy="190" r="29" fill="none" stroke="${o}" stroke-width="5"/>`)+L('M194 188Q200 182 206 188',6)+L('M138 184L122 176M262 184L278 176',6)};
    if(/cinturão/.test(t))return{frente:S('M60 366H340V400H60Z','#4a3a5c')+S('M166 352H234V400H166Z',o)+C(200,378,15,f2,ink)};
    if(/bracelete/.test(t))return{frente:m(S('M-36 110L-30-20C-46-34-42-66-26-70-22-86 0-86 4-72 18-82 34-72 32-56 46-46 44-22 30-16L36 110Z',claro(md,.45))+S('M-40 20H40L42 76H-42Z',o)+L('M-40 48H42',5)+C(0,48,11,f2,ink),-6)};
    if(/varinha/.test(t))return{frente:m(S('M-6 90L-10-30C-20-60 14-70 4-100 24-84 20-54 10-34L8 90Z',md)+C(2,-118,24,/fogo/.test(t)?'#ff7a2f':f2,ink)+`<path transform="translate(2 -118) scale(.55)" d="${MOTIVO.facho}" fill="#fff"/>`+(/caos/.test(t)?C(-34,-146,9,'#ff7a2f',ink)+C(38,-150,9,'#8fe3ff',ink)+C(30,-84,7,'#ffe27a',ink):''))};
    if(/revólver/.test(t))return{frente:m(S('M-30-60H84V-32H20L6 0-8 60H-44L-30-10Z','#8b95aa')+C(-4,-40,16,'#5f6a80',ink)+S('M-34 0H-2L-10 60H-44Z',md),-12)};
    if(/foice/.test(t))return{frente:m(cabo(-160,150)+S('M-8-168C60-190 120-150 128-84 98-124 50-140-6-136Z',a),-6)};
    if(/machado/.test(t))return{frente:m('<g transform="scale(.8)">'+cabo(-150,130)+S('M6-150C50-176 84-150 86-104 84-62 50-40 6-62 20-90 20-122 6-150Z',a)+S('M-6-140C-40-156-62-130-62-104S-40-56-6-70Z',a)+'</g>')};
    if(/cálice/.test(t))return{frente:m(S('M-44-80H44C44-20 20 0 8 6V44H30V60H-30V44H-8V6C-20 0-44-20-44-80Z',o)+P('M-34-68H34C32-44 20-30 0-30S-32-44-34-68Z','#c81e3c'),0)};
    if(/máscara/.test(t))return{frente:`<g transform="translate(62 130)">${S('M-44-40C-20-54 20-54 44-40 48 6 26 48 0 60-26 48-48 6-44-40Z','#efe8d6')}${P('M-32-14L-8-4-12 8-30 4ZM32-14L8-4 12 8 30 4Z','#c81e3c',ink)}${L('M-20 30Q0 16 20 30',5)}</g>`};
    if(/fragmento/.test(t))return{frente:m(C(0,0,46,o,ink)+C(0,0,34,'#fbf6ea',ink)+L('M0-20V0L14 10',6)+S('M-10-62H10V-46H-10Z',o),0)};
    return{};
  }
  return{desenha};
})();
