export const makeDeck = () => [-2, ...Array(10).fill(-1), ...Array(15).fill(0), ...Array.from({ length: 12 }, (_, i) => Array(10).fill(i + 1)).flat(), ...Array(4).fill(-2)];
export function shuffle(a, random = Math.random) { a = [...a]; for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
} return a; }
export function clearColumns(p, discard) { for (let c = 0; c < 4; c++) {
    let ids = [c, c + 4, c + 8], cards = ids.map(i => p.cards[i]);
    if (cards.every(x => x && x.up && x.v === cards[0]?.v)) {
        for (let i of ids)
            discard.push(p.cards[i].v), p.cards[i] = null;
    }
} }
export function scores(players, finisher) { let raw = players.map(p => p.cards.reduce((s, c) => s + (c ? c.v : 0), 0)); let result = [...raw]; if (finisher !== null && raw[finisher] > 0 && raw.some((v, i) => i !== finisher && v <= raw[finisher]))
    result[finisher] *= 2; return { raw, result }; }
export class Game {
    constructor(count = 3, random = Math.random) { this.random = random; this.players = Array.from({ length: count }, (_, i) => ({ name: i ? 'Bot ' + i : 'You', total: 0, cards: [] })); this.round = 0; this.finisher = null; this.startRound(); }
    startRound() { this.round++; this.deck = shuffle(makeDeck(), this.random); this.discard = []; for (const p of this.players)
        p.cards = Array.from({ length: 12 }, () => ({ v: this.deck.pop(), up: false })); this.discard.push(this.deck.pop()); this.phase = 'setup'; this.turn = 0; this.setupCount = 0; this.held = null; this.remaining = null; }
    revealSetup(i) { const card = this.players[0].cards[i]; if (this.phase !== 'setup' || !card || card.up)
        return; card.up = true; if (++this.setupCount === 2) {
        for (let p = 1; p < this.players.length; p++) {
            let ids = shuffle([...Array(12).keys()], this.random).slice(0, 2);
            ids.forEach(i => this.players[p].cards[i].up = true);
        }
        if (this.round === 1) {
            let sums = this.players.map(p => p.cards.filter((c) => Boolean(c?.up)).reduce((s, c) => s + c.v, 0));
            this.turn = sums.indexOf(Math.max(...sums));
        }
        else
            this.turn = this.finisher;
        this.finisher = null;
        this.phase = 'choose';
    } }
    draw(source) { if (this.phase !== 'choose')
        return false; if (source === 'deck') {
        if (!this.deck.length) {
            if (this.discard.length <= 1)
                return false;
            let top = this.discard.pop();
            this.deck = shuffle(this.discard, this.random);
            this.discard = [top];
        }
        this.held = this.deck.pop();
        this.phase = 'drawn';
    }
    else if (source === 'discard' && this.discard.length) {
        this.held = this.discard.pop();
        this.phase = 'swap';
    }
    else
        return false; return true; }
    discardDrawn() { if (this.phase !== 'drawn')
        return false; this.discard.push(this.held); this.held = null; this.phase = 'reveal'; return true; }
    select(i) { let p = this.players[this.turn], card = p.cards[i]; if (!card)
        return false; if (this.phase === 'reveal') {
        if (card.up)
            return false;
        card.up = true;
    }
    else if (this.phase === 'drawn' || this.phase === 'swap') {
        this.discard.push(card.v);
        p.cards[i] = { v: this.held, up: true };
        this.held = null;
    }
    else
        return false; clearColumns(p, this.discard); this.endTurn(); return true; }
    endTurn() { let p = this.players[this.turn]; if (this.finisher === null && p.cards.every(c => !c || c.up)) {
        this.finisher = this.turn;
        this.remaining = this.players.length - 1;
    }
    else if (this.finisher !== null) {
        this.remaining = this.remaining - 1;
        if (this.remaining === 0) {
            this.finishRound();
            return;
        }
    } this.turn = (this.turn + 1) % this.players.length; this.phase = 'choose'; }
    finishRound() { for (const p of this.players) {
        p.cards.forEach(c => { if (c)
            c.up = true; });
        clearColumns(p, this.discard);
    } this.last = scores(this.players, this.finisher); this.players.forEach((p, i) => p.total += this.last.result[i]); this.phase = this.players.some(p => p.total >= 100) ? 'gameover' : 'roundover'; }
    bot() { let p = this.players[this.turn]; if (this.phase !== 'choose')
        return; let open = p.cards.map((c, i) => ({ c, i })).filter((x) => Boolean(x.c?.up)).sort((a, b) => b.c.v - a.c.v), hidden = p.cards.map((c, i) => ({ c, i })).filter(x => x.c && !x.c.up); let top = this.discard.at(-1); if (open.length && top !== undefined && top < open[0].c.v) {
        this.draw('discard');
        this.select(open[0].i);
    }
    else {
        if (!this.draw('deck'))
            return;
        const held = this.held;
        if (held <= 4 || (!hidden.length && open.length && held < open[0].c.v)) {
            this.select(open.length && open[0].c.v > held ? open[0].i : hidden[0]?.i ?? open[0].i);
        }
        else if (hidden.length) {
            this.discardDrawn();
            this.select(hidden[0].i);
        }
        else
            this.select(open[0].i);
    } }
}
