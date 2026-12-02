const test=require('node:test');
const assert=require('node:assert');
const E=require('../src/engine/engine.js');

const names=['P1','P2','P3','P4'];

test('manilha segue a sequência circular (RN03)',()=>{
  const g=E.create(names);
  const order=['4','5','6','7','Q','J','K','A','2','3'];
  assert.strictEqual(g.manilha,order[(order.indexOf(g.vira.r)+1)%10]);
});

test('cada jogador recebe 3 cartas distintas (RN08)',()=>{
  const g=E.create(names);
  const all=g.hands.flat().concat(g.vira).map(c=>c.r+c.s);
  assert.strictEqual(new Set(all).size,13);
});

test('jogada fora da vez é recusada (RNF04)',()=>{
  const g=E.create(names);
  const r=g.play((g.turn+1)%4,0,false);
  assert.strictEqual(r.ok,false);
});

test('carta coberta na 1ª rodada é recusada (DEC03)',()=>{
  const g=E.create(names);
  assert.strictEqual(g.play(g.turn,0,true).ok,false);
});

test('fuga de Truco dá 1 ponto ao desafiante (RN24)',()=>{
  const g=E.create(names);
  const p=g.turn;
  assert.ok(g.ask(p).ok);
  assert.ok(g.respond((p+1)%4,'fold').ok);
  assert.strictEqual(g.score[p%2],1);
});

test('escada: aumentar aceita o valor atual e inverte o desafio (RN20)',()=>{
  const g=E.create(names);
  const p=g.turn;
  g.ask(p);
  g.respond((p+1)%4,'raise');
  assert.strictEqual(g.value,3);
  assert.strictEqual(g.pending.to,6);
  g.respond(p,'fold');
  assert.strictEqual(g.score[1-p%2],3);
});

test('após aceitar, só a dupla que aceitou pode aumentar (DEC08)',()=>{
  const g=E.create(names);
  const p=g.turn;
  g.ask(p);g.respond((p+1)%4,'accept');
  assert.strictEqual(g.canAsk(p),false);
  assert.match(g.ask(p).error,/direito/);
});

test('Mão de Onze: bloqueia aumentos e fuga dá 1 ponto (RN27/RN28)',()=>{
  const g=E.create(names);
  g.score=[11,3];g.prepare();
  assert.strictEqual(g.status,'onze');
  assert.ok(g.view(0).partner);
  assert.strictEqual(g.view(1).partner,null);
  assert.strictEqual(g.onzeDecide(1,'play').ok,false);
  g.onzeDecide(0,'play');
  assert.strictEqual(g.value,3);
  assert.strictEqual(g.ask(g.turn).ok,false);
});

test('Mão de Onze: fuga concede 1 ponto à adversária',()=>{
  const g=E.create(names);
  g.score=[11,3];g.prepare();
  g.onzeDecide(0,'fold');
  assert.strictEqual(g.score[1],4);
});

test('Mão de Ferro: cartas ocultas e sem apostas (RN29)',()=>{
  const g=E.create(names);
  g.score=[11,11];g.prepare();
  assert.strictEqual(g.special,'ferro');
  assert.deepStrictEqual(g.view(0).hand,['?','?','?']);
  assert.strictEqual(g.ask(g.turn).ok,false);
});

test('simulação de partidas completas termina com placar ≤ 12',()=>{
  for(let n=0;n<200;n++){
    const g=E.create(names);
    let guard=0;
    while(g.status!=='ended'&&guard++<5000){
      const a=g.actor();
      if(g.status==='onze'){g.onzeDecide(a,Math.random()<.5?'play':'fold');continue}
      if(g.pending){g.respond(a,['accept','raise','fold'][Math.floor(Math.random()*3)]);continue}
      if(Math.random()<.1&&g.canAsk(a)){g.ask(a);continue}
      const i=g.hands[a].findIndex(c=>c);
      const r=g.play(a,i,g.rounds.length>0&&g.special!=='ferro'&&Math.random()<.2);
      assert.ok(r.ok,r.error);
    }
    assert.strictEqual(g.status,'ended');
    assert.ok(g.score.every(s=>s<=12)&&g.score.some(s=>s===12));
  }
});
