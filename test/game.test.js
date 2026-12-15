import {test} from 'node:test';import assert from 'node:assert/strict';import {Game,makeDeck,shuffle,scores} from '../game.js';
test('deck has official distribution',()=>{let d=makeDeck();assert.equal(d.length,150);assert.equal(d.filter(x=>x===-2).length,5);assert.equal(d.filter(x=>x===0).length,15);for(let n=1;n<=12;n++)assert.equal(d.filter(x=>x===n).length,10)});
test('exchange is below the cleared column on discard',()=>{let g=new Game(2);g.phase='swap';g.turn=0;g.held=3;g.players[0].cards=Array.from({length:12},()=>({v:8,up:false}));g.players[0].cards[0]={v:9,up:true};g.players[0].cards[4]={v:3,up:true};g.players[0].cards[8]={v:3,up:true};g.select(0);assert.deepEqual(g.discard.slice(-4),[9,3,3,3]);assert.equal(g.players[0].cards[0],null)});
test('final reveal clears matching columns and positive tied finisher doubles',()=>{let g=new Game(2);g.players[0].cards=Array.from({length:12},(_,i)=>({v:i%4===0?2:0,up:false}));g.players[1].cards=Array.from({length:12},()=>({v:0,up:false}));g.finisher=0;g.finishRound();assert.equal(g.last.raw[0],0);assert.equal(g.last.result[0],0);let p=[{cards:[{v:10}]},{cards:[{v:10}]}];assert.deepEqual(scores(p,0).result,[20,10]);p[0].cards[0].v=-1;p[1].cards[0].v=-2;assert.deepEqual(scores(p,0).result,[-1,-2])});
test('complete games reach endgame and scores accumulate',()=>{for(let run=0;run<20;run++){let seed=run+1;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);let g=new Game(3,random);let turns=0;while(g.phase!=='gameover'&&turns++<10000){if(g.phase==='setup'){g.revealSetup(0);g.revealSetup(1)}else if(g.phase==='roundover')g.startRound();else if(g.phase==='choose')g.bot()}assert.equal(g.phase,'gameover');assert.ok(g.players.some(p=>p.total>=100))}});
test('discarding a blind draw requires a hidden reveal',()=>{let g=new Game(2);g.phase='choose';g.turn=0;g.players[0].cards[0].up=true;assert.ok(g.draw('deck'));assert.ok(g.discardDrawn());assert.equal(g.select(0),false);assert.equal(g.phase,'reveal');assert.equal(g.select(1),true)});
test('finisher gets no extra turn; every other player gets exactly one',()=>{let g=new Game(3);g.phase='choose';g.turn=0;g.players.forEach(p=>p.cards=Array.from({length:12},(_,i)=>({v:Math.floor(i/2),up:true})));g.players[0].cards[0].up=false;g.held=1;g.phase='drawn';g.select(0);assert.equal(g.finisher,0);assert.equal(g.turn,1);g.draw('discard');g.select(0);assert.equal(g.turn,2);g.draw('discard');g.select(0);assert.equal(g.phase,'roundover')});
test('final hidden triple is cleared before scoring',()=>{let g=new Game(2);g.players[0].cards=Array.from({length:12},(_,i)=>({v:i%4===0?7:i,up:i!==8}));g.players[1].cards=Array.from({length:12},(_,i)=>({v:i,up:true}));g.finisher=1;g.finishRound();assert.equal(g.players[0].cards[0],null);assert.equal(g.players[0].cards[4],null);assert.equal(g.players[0].cards[8],null)});


test('shuffle preserves the source deck and handles singleton input with default randomness', () => {
  const deck = makeDeck();
  const snapshot = [...deck];
  assert.deepEqual(shuffle([7]), [7]);
  const shuffled = shuffle(deck);
  assert.notEqual(shuffled, deck);
  assert.deepEqual(deck, snapshot);
  assert.deepEqual(shuffled.sort((a, b) => a-b), snapshot.sort((a, b) => a-b));
});

test('piles recycle under the top discard, or cannot draw when exhausted', () => {
  const g = new Game(2, () => 0);
  assert.equal(g.draw('deck'), false, 'setup is not a turn');
  assert.equal(g.discardDrawn(), false, 'nothing has been drawn');
  g.phase = 'choose';
  g.deck = [];
  g.discard = [8];
  assert.equal(g.draw('deck'), false);
  assert.deepEqual(g.discard, [8], 'last discard stays visible');
  g.discard = [];
  assert.equal(g.draw('discard'), false);
  g.discard = [1, 4, 8];
  assert.equal(g.draw('deck'), true);
  assert.equal(g.held, 1);
  assert.deepEqual(g.deck, [4]);
  assert.deepEqual(g.discard, [8]);
});

test('a cleared slot cannot accept a card, and choose cannot bypass drawing', () => {
  const g = new Game(2, () => 0);
  g.phase = 'choose';
  g.players[0].cards[0] = null;
  const before = structuredClone(g.players[0].cards);
  assert.equal(g.select(1), false);
  assert.equal(g.draw('deck'), true);
  const held = g.held;
  assert.equal(g.select(0), false);
  assert.equal(g.held, held);
  assert.equal(g.phase, 'drawn');
  assert.deepEqual(g.players[0].cards, before);
});

test('bot does not act outside choose or consume the last discard as a blind draw', () => {
  const g = new Game(2, () => 0);
  const deck = [...g.deck];
  g.bot();
  assert.equal(g.phase, 'setup');
  assert.deepEqual(g.deck, deck);
  g.phase = 'choose';
  g.turn = 1;
  g.deck = [];
  g.discard = [12];
  const cards = structuredClone(g.players[1].cards);
  g.bot();
  assert.deepEqual(g.players[1].cards, cards);
  assert.deepEqual(g.discard, [12]);
  assert.equal(g.phase, 'choose');
  assert.equal(g.turn, 1);
});

test('bot defensively handles an already face-up hand on its last turn', () => {
  // Normal play ends the turn that last revealed a hand; this fixture exercises the fallback.
  for (const [best, drawn] of [[9, 5], [4, 4], [9, 12]]) {
    const g = new Game(3, () => 0);
    g.phase = 'choose';
    g.turn = 2;
    g.finisher = 0;
    g.remaining = 1;
    g.deck = [drawn];
    g.discard = [12];
    for (const player of g.players.slice(0, 2)) {
      player.cards = Array.from({length: 12}, (_, i) => ({v: i % 3, up: true}));
    }
    g.players[2].cards = Array.from({length: 12}, (_, i) => ({v: i === 0 ? best : i % 3, up: true}));
    g.bot();
    assert.equal(g.phase, 'roundover');
    assert.deepEqual(g.players[2].cards[0], {v: drawn, up: true});
    assert.ok(g.discard.includes(best));
  }
});
