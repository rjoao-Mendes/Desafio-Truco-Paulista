(()=>{
const root=document.getElementById('app');
let g=null,ready=null,msg='',cover=false,note='';
const SUIT='♦♠♥♣';
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const card=(c,man,attrs='',cls='')=>{
 if(!c)return`<div class="card empty"></div>`;
 if(c==='?')return`<div class="card back ${cls}" ${attrs}></div>`;
 return`<div class="card ${c.s===0||c.s===2?'red':''} ${man&&c.r===man?'man':''} ${cls}" ${attrs}>${c.r}<small>${SUIT[c.s]}</small></div>`;
};
const teamName=(t)=>`Dupla ${t?'B':'A'}`;
function start(){
 root.innerHTML=`<div class="center"><h1>Truco Paulista</h1>
 <p class="mut">Quatro jogadores no mesmo dispositivo. Dupla A: P1 e P3 · Dupla B: P2 e P4.</p>
 ${note?`<div class="alert">${esc(note)}</div>`:''}
 ${[0,1,2,3].map(i=>`<input class="nm" maxlength="14" placeholder="Jogador ${i+1} (apelido opcional)">`).join('')}
 <button class="b" data-a="start">Iniciar partida</button></div>`;
}
function curtain(){
 const a=g.actor();
 root.innerHTML=`<div class="center"><h2>Passe o dispositivo</h2>
 <p>Quem deve ver a tela agora: <b>${esc(g.names[a])}</b></p>
 <p class="mut">Placar ${g.score[0]} × ${g.score[1]}</p>
 <button class="b" data-a="ready">Sou ${esc(g.names[a])}, estou pronto</button></div>`;
}
function endScreen(){
 const ab=g.status==='abandoned';
 root.innerHTML=`<div class="center"><h2>${ab?'Partida abandonada':`${teamName(g.winner)} venceu!`}</h2>
 <p>Placar final: ${g.score[0]} × ${g.score[1]}</p>
 <div class="log" style="width:100%">${g.log.slice(-6).map(esc).join('<br>')}</div>
 <div class="row"><button class="b" data-a="new">Nova partida</button><button class="b alt" data-a="exit">Sair</button></div></div>`;
}
function board(){
 const v=g.view(ready),nm=i=>esc(v.names[i]);
 const slot=p=>{
  const t=v.table.find(x=>x.p===p);
  return`<div class="slot ${v.turn===p&&!v.pending&&v.status==='playing'?'turn':''}"><span>${nm(p)}${p===v.dealer?' (D)':''}${p===v.mao?' (M)':''}</span>${t?(t.cov?card('?'):card(t.card,v.manilha)):card(null)}</div>`;
 };
 const rs=v.rounds.map((r,i)=>`<span class="pill">R${i+1}: ${r==='T'?'empate':'Dupla '+(r?'B':'A')}</span>`).join(' ');
 let hand='',ctl='';
 if(v.special==='ferro'){
  hand=v.hand.map((c,i)=>c?`<div class="card back" data-a="play" data-i="${i}" style="color:#fff">${i+1}ª</div>`:`<div class="card empty"></div>`).join('');
  ctl=`<div class="alert">Mão de Ferro: escolha a posição da carta (você não vê o valor).</div>`;
 }else if(v.status==='onze'){
  hand=v.hand.map(c=>card(c,v.manilha)).join('');
  ctl=`<div class="alert"><b>Mão de Onze</b> — cartas do parceiro (${nm((ready+2)%4)}):<div class="hand" style="padding:2px">${v.partner.map(c=>card(c,v.manilha)).join('')}</div>
  <div class="row"><button class="b" data-a="onze-play">Jogar (vale 3)</button><button class="b red" data-a="onze-fold">Fugir (+1 adversário)</button></div></div>`;
 }else{
  const mine=ready===v.turn&&!v.pending;
  hand=v.hand.map((c,i)=>c?card(c,v.manilha,`data-a="play" data-i="${i}"`,(mine?'':'off')+(cover&&mine?' sel':'')):`<div class="card empty"></div>`).join('');
  if(v.pending){
   const q=v.pending;
   ctl=`<div class="alert"><b>${nm(q.by)} pediu ${q.label}!</b> (a mão passa a valer ${q.to})
   <div class="row" style="margin-top:6px"><button class="b" data-a="accept">Aceitar</button>${q.next?`<button class="b alt" data-a="raise">Aumentar: ${q.next}</button>`:''}<button class="b red" data-a="fold">Fugir</button></div></div>`;
  }else{
   ctl=`<div class="row">${v.canAsk?`<button class="b" data-a="ask">${v.nextLabel}!</button>`:''}${v.canCover?`<button class="b alt ${cover?'on':''}" data-a="cover">Jogar coberta: ${cover?'SIM':'não'}</button>`:''}</div>`;
  }
 }
 root.innerHTML=`
 <div class="bar"><span><b>A ${v.score[0]} × ${v.score[1]} B</b></span>
  <span>Mão vale <b>${v.value}</b></span>
  <span>Vira ${card(v.vira,null,'style="width:30px;height:40px;font-size:.85em"','')}</span>
  <span>Manilha: <b>${v.manilha}</b></span></div>
 ${msg?`<div class="msg">${esc(msg)}</div>`:''}
 <div class="felt">${[0,1,2,3].map(slot).join('')}</div>
 <div class="row">${rs||'<span class="mut">Rodada 1</span>'}<span class="pill">Rodada ${Math.min(3,v.rounds.length+1)}</span></div>
 <div class="mut" style="text-align:center">Você: <b>${nm(ready)}</b> (Dupla ${ready%2?'B':'A'}) · Vez de ${v.status==='onze'?'decisão':nm(v.turn)}</div>
 <div class="hand">${hand}</div>
 ${ctl}
 <div class="log">${v.log.slice().reverse().map(esc).join('<br>')}</div>
 ${v.special==='ferro'?'':'<div class="row"><button class="b alt" data-a="quit">Desistir da partida</button></div>'}`;
 msg='';
}
function render(){
 if(!g)return start();
 if(g.status==='ended'||g.status==='abandoned')return endScreen();
 if(g.actor()!==ready)return curtain();
 board();
}
function run(a,i){
 let r=null;const p=g?g.actor():null;
 switch(a){
  case'start':{
   const n=[...document.querySelectorAll('.nm')].map((e,k)=>e.value.trim()||`Jogador ${k+1}`);
   g=TrucoEngine.create(n);ready=null;cover=false;note='';break;
  }
  case'ready':ready=p;break;
  case'cover':cover=!cover;break;
  case'play':r=g.play(p,+i,cover&&g.view(p).canCover);if(r.ok)cover=false;break;
  case'ask':r=g.ask(p);break;
  case'accept':case'raise':case'fold':r=g.respond(p,a);break;
  case'onze-play':r=g.onzeDecide(p,'play');break;
  case'onze-fold':r=g.onzeDecide(p,'fold');break;
  case'quit':if(confirm('A partida será encerrada para todos. Deseja desistir?'))g.forfeit();break;
  case'new':g=null;note='';break;
  case'exit':g=null;ready=null;note='Sessão encerrada. Até a próxima!';break;
 }
 if(r&&!r.ok)msg=r.error;
 render();
}
root.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)run(b.dataset.a,b.dataset.i)});
render();
})();
