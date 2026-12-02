const TrucoEngine=(()=>{
const ORDER=['4','5','6','7','Q','J','K','A','2','3'],LADDER=[1,3,6,9,12],LBL={3:'TRUCO',6:'SEIS',9:'NOVE',12:'DOZE'};
const team=p=>p%2;
const rnd=n=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const decide=r=>{
 const[a,b,c]=r;
 if(r.length<2)return'more';
 if(a!=='T'){
  if(b===a||b==='T')return a;
  if(r.length===2)return'more';
  return c==='T'?a:c;
 }
 if(b!=='T')return b;
 if(r.length===2)return'more';
 return c;
};
class Game{
 constructor(names){
  this.names=names;this.score=[0,0];this.dealer=rnd(4);this.first=true;this.log=[];this.status='playing';this.winner=null;
  this.prepare();
 }
 emit(m){this.log.push(m)}
 err(m){return{ok:false,error:m}}
 ok(){return{ok:true}}
 power(c){return c.r===this.manilha?100+c.s:ORDER.indexOf(c.r)}
 prepare(){
  if(!this.first)this.dealer=(this.dealer+1)%4;
  this.first=false;
  const deck=[];
  for(const r of ORDER)for(let s=0;s<4;s++)deck.push({r,s});
  shuffle(deck);
  this.hands=[0,1,2,3].map(i=>deck.slice(i*3,i*3+3));
  this.vira=deck[12];
  this.manilha=ORDER[(ORDER.indexOf(this.vira.r)+1)%10];
  this.value=1;this.rounds=[];this.table=[];this.covered=[];this.pending=null;this.right=null;
  this.mao=(this.dealer+1)%4;this.turn=this.mao;this.opener=this.mao;
  this.special=null;this.onzeTeam=null;this.status='playing';
  const e=this.score.map(s=>s===11);
  if(e[0]&&e[1]){this.special='ferro';this.emit('MÃO DE FERRO: vale a partida! Cartas às cegas.')}
  else if(e[0]||e[1]){this.special='onze';this.onzeTeam=e[0]?0:1;this.status='onze';this.emit(`MÃO DE ONZE para a Dupla ${this.onzeTeam?'B':'A'}.`)}
  else this.emit(`Nova mão. Dador: ${this.names[this.dealer]}. Manilha: ${this.manilha}.`);
 }
 actor(){
  if(this.status==='playing')return this.pending?(this.pending.by+1)%4:this.turn;
  if(this.status==='onze')return this.onzeTeam;
  return null;
 }
 play(p,i,cov){
  if(this.status!=='playing')return this.err('Ação indisponível agora.');
  if(this.pending)return this.err('Há um pedido de aposta pendente.');
  if(p!==this.turn)return this.err(`É a vez de ${this.names[this.turn]}.`);
  const c=this.hands[p][i];
  if(!c)return this.err('Carta já jogada ou inválida.');
  if(cov&&this.rounds.length===0)return this.err('Carta coberta só vale a partir da 2ª rodada.');
  if(cov&&this.special==='ferro')return this.err('Carta coberta não é permitida na Mão de Ferro.');
  this.hands[p][i]=null;
  this.table.push({p,card:c,cov:!!cov});
  if(cov)this.covered.push({p,card:c});
  this.emit(`${this.names[p]} jogou ${cov?'carta coberta':this.fmt(c)}.`);
  if(this.table.length===4)this.resolveRound();else this.turn=(p+1)%4;
  return this.ok();
 }
 fmt(c){return c.r+'♦♠♥♣'[c.s]}
 resolveRound(){
  const best=[-1,-1],who=[null,null];
  for(const t of this.table)if(!t.cov){const pw=this.power(t.card),k=team(t.p);if(pw>best[k]){best[k]=pw;who[k]=t.p}}
  const w=best[0]===best[1]?'T':best[0]>best[1]?0:1;
  if(w!=='T')this.opener=who[w];
  this.rounds.push(w);
  this.emit(`Rodada ${this.rounds.length}: ${w==='T'?'empate':'Dupla '+(w?'B':'A')}.`);
  this.table=[];
  const d=decide(this.rounds);
  if(d==='more')this.turn=this.opener;
  else if(d==='T')this.endHand('T',0);
  else this.endHand(d,this.value);
 }
 endHand(w,pts){
  this.pending=null;
  if(this.covered.length)this.emit('Cobertas reveladas: '+this.covered.map(x=>`${this.names[x.p]} ${this.fmt(x.card)}`).join(', ')+'.');
  if(w==='T'){this.emit('Mão anulada (três empates). Ninguém pontua.');this.prepare();return}
  this.score[w]=Math.min(12,this.score[w]+pts);
  this.emit(`Dupla ${w?'B':'A'} vence a mão e ganha ${pts} ponto(s). Placar ${this.score[0]} × ${this.score[1]}.`);
  if(this.score[w]>=12){this.status='ended';this.winner=w;this.emit(`Dupla ${w?'B':'A'} vence a partida!`)}
  else this.prepare();
 }
 canAsk(p){
  return this.status==='playing'&&!this.pending&&p===this.turn&&!this.special&&this.value<12&&(this.right===null||this.right===team(p));
 }
 ask(p){
  if(this.status!=='playing')return this.err('Ação indisponível agora.');
  if(this.pending)return this.err('Já existe um pedido pendente.');
  if(p!==this.turn)return this.err('Só o jogador da vez pode pedir aposta.');
  if(this.special)return this.err('Não há aumentos na Mão de Onze nem na Mão de Ferro.');
  if(this.value>=12)return this.err('A mão já vale o máximo (12).');
  if(this.right!==null&&this.right!==team(p))return this.err('Sua dupla não tem o direito de aumentar agora.');
  const to=LADDER[LADDER.indexOf(this.value)+1];
  this.pending={by:p,to};
  this.emit(`${this.names[p]} pede ${LBL[to]}!`);
  return this.ok();
 }
 respond(p,a){
  const q=this.pending;
  if(!q)return this.err('Não há pedido pendente.');
  if(team(p)===team(q.by))return this.err('Só a dupla desafiada pode responder.');
  if(a==='accept'){
   this.value=q.to;this.right=team(p);this.pending=null;
   this.emit(`${this.names[p]} aceitou. A mão vale ${this.value}.`);
  }else if(a==='raise'){
   if(q.to>=12)return this.err('Diante de DOZE só é possível aceitar ou fugir.');
   this.value=q.to;
   const to=LADDER[LADDER.indexOf(q.to)+1];
   this.pending={by:p,to};
   this.emit(`${this.names[p]} aceita e pede ${LBL[to]}!`);
  }else if(a==='fold'){
   this.emit(`${this.names[p]} fugiu.`);
   this.endHand(team(q.by),this.value);
  }else return this.err('Resposta inválida.');
  return this.ok();
 }
 onzeDecide(p,a){
  if(this.status!=='onze')return this.err('Não é a Mão de Onze.');
  if(team(p)!==this.onzeTeam)return this.err('Só a dupla com 11 pontos decide.');
  if(a==='play'){this.value=3;this.status='playing';this.emit('A dupla de 11 decidiu jogar. A mão vale 3.')}
  else if(a==='fold'){this.emit('A dupla de 11 fugiu.');this.endHand(1-this.onzeTeam,1)}
  else return this.err('Opção inválida.');
  return this.ok();
 }
 forfeit(){this.pending=null;this.status='abandoned';this.emit('Partida abandonada.')}
 view(v){
  const nextTo=this.pending?this.pending.to:null;
  return{
   names:this.names,score:[...this.score],dealer:this.dealer,mao:this.mao,turn:this.turn,value:this.value,
   vira:this.vira,manilha:this.manilha,rounds:[...this.rounds],
   table:this.table.map(t=>({p:t.p,cov:t.cov,card:t.cov?null:t.card})),
   pending:this.pending?{...this.pending,label:LBL[nextTo],next:nextTo<12?LBL[LADDER[LADDER.indexOf(nextTo)+1]]:null}:null,
   special:this.special,onzeTeam:this.onzeTeam,status:this.status,winner:this.winner,
   canAsk:this.canAsk(v),nextLabel:LBL[LADDER[LADDER.indexOf(this.value)+1]]||null,
   canCover:this.status==='playing'&&this.rounds.length>0&&this.special!=='ferro'&&!this.pending,
   hand:this.special==='ferro'?this.hands[v].map(c=>c?'?':null):this.hands[v].map(c=>c&&{...c}),
   partner:this.status==='onze'&&team(v)===this.onzeTeam?this.hands[(v+2)%4].map(c=>c&&{...c}):null,
   log:this.log.slice(-6)
  };
 }
}
return{create:names=>new Game(names)};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=TrucoEngine;
