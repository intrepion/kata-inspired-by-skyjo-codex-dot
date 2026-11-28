import { Game } from './game.js';
let game = new Game(), busy = false;
function $(id) { const element = document.getElementById(id); if (!element)
    throw new Error('Missing Skyjo element: ' + id); return element; }
const fmt = (v) => Number(v) > 0 ? '+' + v : String(v);
const hue = (v) => { const n = Number(v); return n < 0 ? 'mint' : n <= 3 ? 'blue' : n <= 7 ? 'sun' : 'coral'; };
function cardHTML(c) { return !c ? '' : c.up ? `<span class="corner">${fmt(c.v)}</span><strong>${fmt(c.v)}</strong><span class="wave">〰</span>` : '<span class="star">✳</span>'; }
function render() { let p = game.players[0]; $('round').innerHTML = `<span>ROUND</span><strong>${String(game.round).padStart(2, '0')}</strong>`; $('deckCount').textContent = `${game.deck.length} cards`; $('discard').innerHTML = `<strong>${game.discard.length ? fmt(game.discard.at(-1)) : '—'}</strong>`; $('discard').className = 'card pile ' + hue(game.discard.at(-1)); $('draw').disabled = game.phase !== 'choose' || game.turn !== 0 || busy; $('discard').disabled = $('draw').disabled; $('heldWrap').hidden = game.turn !== 0 || !['drawn', 'swap'].includes(game.phase); $('held').innerHTML = `<strong>${fmt(game.held)}</strong>`; $('held').className = 'card held ' + hue(game.held); $('reject').hidden = game.phase !== 'drawn'; $('opponents').innerHTML = game.players.slice(1).map((b, j) => `<div class="opponent"><div class="ophead"><b>${b.name}</b><span>${b.total} pts</span></div><div class="mini">${b.cards.map(c => `<div class="${!c ? 'empty' : c.up ? hue(c.v) : 'back'}">${c?.up ? fmt(c.v) : c ? '✳' : ''}</div>`).join('')}</div>${game.turn === j + 1 && game.phase === 'choose' ? '<small>Playing…</small>' : ''}</div>`).join(''); $('hand').innerHTML = p.cards.map((c, i) => `<button data-i="${i}" class="card ${!c ? 'empty' : c.up ? hue(c.v) : 'back'}" ${!c || busy || !(game.phase === 'setup' || game.turn === 0 && ['drawn', 'swap', 'reveal'].includes(game.phase)) ? 'disabled' : ''} aria-label="${!c ? 'Cleared' : c.up ? 'Card ' + fmt(c.v) : 'Hidden card'}">${cardHTML(c)}</button>`).join(''); $('scores').innerHTML = game.players.map((x, i) => `<div class="score"><span>${i ? '◌' : '●'} &nbsp; ${x.name}</span><b>${x.total}</b></div>`).join(''); $('yourScore').textContent = `${p.total} points total`; let hint = game.phase === 'setup' ? `Choose ${2 - game.setupCount} card${game.setupCount ? '' : 's'} to reveal.` : game.phase === 'roundover' ? `Round ${game.round} complete. ${game.players.map((p, i) => `${p.name}: ${game.last.result[i]}${game.last.raw[i] !== game.last.result[i] ? ' (doubled)' : ''}`).join(' · ')}` : game.phase === 'gameover' ? `Game over! ${game.players.filter(p => p.total === Math.min(...game.players.map(x => x.total))).map(p => p.name).join(' & ')} win${game.players.filter(p => p.total === Math.min(...game.players.map(x => x.total))).length === 1 ? 's' : ''}.` : game.turn !== 0 ? 'The table is taking its turn…' : game.phase === 'choose' ? 'Your turn. Choose a pile.' : game.phase === 'reveal' ? 'Choose a hidden card to reveal.' : 'Choose one of your cards to swap.'; $('hint').textContent = hint; if (['roundover', 'gameover'].includes(game.phase)) {
    let b = document.createElement('button');
    b.className = 'next';
    b.textContent = game.phase === 'gameover' ? 'New game' : 'Next round';
    b.onclick = () => { if (game.phase === 'gameover')
        game = new Game();
    else
        game.startRound(); render(); };
    $('hint').append(' ', b);
} if (game.phase === 'choose' && game.turn !== 0 && !busy) {
    busy = true;
    setTimeout(() => { game.bot(); busy = false; render(); }, 450);
} }
$('hand').onclick = e => { const b = e.target instanceof Element ? e.target.closest('button[data-i]') : null; if (!b)
    return; const i = Number(b.dataset.i); if (game.phase === 'setup')
    game.revealSetup(i);
else if (game.turn === 0)
    game.select(i); render(); };
$('draw').onclick = () => { game.draw('deck'); render(); };
$('discard').onclick = () => { game.draw('discard'); render(); };
$('reject').onclick = () => { game.discardDrawn(); render(); };
$('rulesButton').onclick = () => $('rules').showModal();
render();
