import a from 'node:assert/strict';import fs from 'node:fs';
const nodes=new Map(),timers=[];
class N{
 dataset={};hidden=false;disabled=false;children=[];_text='';_html='';
 set textContent(v){this._text=v;this.children=[]}get textContent(){return this._text}
 set innerHTML(v){this._html=v;this.children=[]}get innerHTML(){return this._html}
 append(...n){this.children.push(...n)}
 click(){if(!this.disabled)this.onclick?.({target:this})}
 showModal(){this.open=true}closest(s){return s==='button[data-i]'&&'i'in this.dataset?this:null}
}
const get=id=>{if(!nodes.has(id))nodes.set(id,new N);return nodes.get(id)};
Object.assign(globalThis,{Element:N,document:{getElementById:get,createElement:()=>new N},setTimeout:(f,t)=>{timers.push([f,t]);return timers.length}});
let seed=2719;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const {observe,refresh}=await import('./app.js');
const act=i=>{const button=new N;button.dataset.i=String(i);get('hand').onclick({target:button});};
const reset=(props)=>Object.assign(observe(),props);
const next=()=>{const [fn,ms]=timers.shift();a.equal(ms,450);fn();};
const card=(v,up=false)=>({v,up});
let g=observe();
a.equal(get('draw').disabled,true);a.match(get('hint').textContent,/Choose 2 cards/);
get('rulesButton').click();a.equal(get('rules').open,true);
get('hand').onclick({target:{}});a.equal(g.setupCount,0);
g.players[0].cards[0]=card(12);g.players[0].cards[1]=card(12);
act(0);act(0);a.equal(g.setupCount,1);act(1);a.equal(g.phase,'choose');a.equal(g.turn,0);a.equal(get('draw').disabled,false);
g.deck.push(-1);get('draw').click();a.equal(g.phase,'drawn');a.equal(get('heldWrap').hidden,false);a.match(get('held').innerHTML,/-1/);
get('reject').click();a.equal(g.phase,'reveal');act(0);a.equal(g.phase,'reveal');act(2);a.equal(g.phase,'choose');a.equal(g.turn,1);a.equal(get('draw').disabled,true);a.match(get('hint').textContent,/table/);a.equal(timers.length,1);
const beforeBot=structuredClone(g.players[1].cards);
act(3);a.deepEqual(g.players[1].cards,beforeBot,'ignores a hand event during a bot turn');
next();a.equal(g.turn,2);next();a.equal(g.turn,0);a.equal(get('draw').disabled,false);
g.discard.push(0);get('discard').click();a.equal(g.phase,'swap');act(3);a.equal(g.players[0].cards[3].v,0);a.equal(g.players[0].cards[3].up,true);next();next();
g.players[0].cards[0]=card(1,true);g.players[0].cards[4]=card(1,true);g.discard.push(1);get('discard').click();act(8);a.equal(g.players[0].cards[0],null);a.match(get('hand').innerHTML,/Cleared/);
next();next();

reset({phase:'choose',turn:0,finisher:1,remaining:1,discard:[2]});
g.players.forEach((p,i)=>{p.total=0;p.cards=Array.from({length:12},(_,j)=>card((j+i)%8,true));});
refresh();get('discard').click();act(2);
a.equal(g.phase,'roundover');a.match(get('hint').textContent,/Round 1 complete/);a.match(get('hint').textContent,/doubled/);
get('hint').children.at(-1).click();a.equal(g.round,2);a.equal(g.phase,'setup');act(0);act(1);a.equal(g.turn,1);next();next();
reset({phase:'choose',turn:0,finisher:0,remaining:1,discard:[0]});
g.players[0].total=99;g.players[0].cards=Array.from({length:12},(_,i)=>card(i%4+1,true));
g.players[1].total=1;g.players[2].total=2;
g.players[1].cards[0]=null;
refresh();a.match(get('opponents').innerHTML,/<div class="empty"><\/div>/);
refresh();get('discard').click();act(0);a.equal(g.phase,'gameover');a.match(get('hint').textContent,/Game over/);
g.players[1].total=1;g.players[2].total=1;
refresh();a.equal(get('hint').textContent,'Game over! Bot 1 & Bot 2 win.');
get('hint').children.at(-1).click();a.notEqual(observe(),g);a.equal(observe().round,1);
// A broken fixture should name the missing element, rather than fail later during rendering.
document.getElementById=id=>id==='rulesButton'?null:get(id);
await a.rejects(import('./app.js?missing-rules-button'),/Missing Skyjo element: rulesButton/);
fs.writeFileSync('app.json',JSON.stringify(globalThis.__coverage__));
console.log('Low Tide actual setup, draw/discard, reveal/swap, CPU scheduling and round/game completion verified');
