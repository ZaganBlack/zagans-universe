/** Reusable controller text editor; edits a draft until confirmed. */
export class VirtualKeyboard {
    readonly root = document.createElement('div');
    private preview = document.createElement('div');
    private keys = document.createElement('div');
    private rows: HTMLButtonElement[][] = [];
    private row = 0;
    private col = 0; // Logical column, including when an action spans two columns.
    private upper = false;
    private symbols = false;
    private draft = '';
    private target?: HTMLInputElement | HTMLTextAreaElement;
    constructor() {
        this.root.hidden = true;
        this.root.className = 'contact-keyboard';
        const heading = document.createElement('h2'); heading.textContent = 'TEXT ENTRY';
        const hint = document.createElement('div'); hint.textContent = 'Left stick: Navigate | A/Cross: Select | B/Circle: Back | X/Square: Delete | Y/Triangle: Done | LB/L1: Case | RB/R1: Symbols';
        this.root.append(heading, this.preview, this.keys, hint);
    }
    get isOpen(): boolean { return !this.root.hidden; }
    open(target: HTMLInputElement | HTMLTextAreaElement): void {
        this.target = target; this.draft = target.value; this.row = 0; this.col = 0; this.upper = false; this.symbols = false; this.root.hidden = false; this.render();
    }
    close(commit = false): void {
        if (commit && this.target) { this.target.value = this.draft; this.target.dispatchEvent(new Event('input', { bubbles: true })); }
        this.target = undefined; this.root.hidden = true;
    }
    private render(): void {
        this.preview.textContent = this.draft + '▏'; this.preview.scrollTop = this.preview.scrollHeight;
        this.keys.replaceChildren(); this.rows = [];
        const layout = this.symbols ? ['1234567890', '@#$%&*()-_', '!?.,:;/+="', "[]{}<>\\'`~"] : ['1234567890', 'qwertyuiop', 'asdfghjkl@', 'zxcvbnm.,?'];
        const add = (labels: string[]) => {
            const line = document.createElement('div'); line.className = 'contact-key-row'; line.style.gridTemplateColumns = `repeat(${labels.length}, minmax(0, 1fr))`;
            const buttons = labels.map(label => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (label === 'ENTER' && !(this.target instanceof HTMLTextAreaElement)) { b.setAttribute('aria-disabled', 'true'); b.title = 'Line breaks are available in messages only'; } b.onclick = () => this.enter(label); line.append(b); return b; });
            this.rows.push(buttons); this.keys.append(line);
        };
        for (const line of layout) add(Array.from(this.upper ? line.toUpperCase() : line));
        add(['SPACE', 'ENTER', 'DELETE', 'DONE', 'CANCEL']);
        this.highlight();
    }
    private highlight(): void {
        const selected = this.row === 4 ? Math.floor(this.col / 2) : this.col;
        this.rows.forEach((line, r) => line.forEach((b, c) => b.classList.toggle('controller-selected', r === this.row && c === selected)));
    }
    move(x: number, y: number): void {
        if (y) this.row = Math.max(0, Math.min(this.rows.length - 1, this.row + y));
        if (x) this.col = Math.max(0, Math.min(9, this.col + x * (this.row === 4 ? 2 : 1)));
        this.highlight();
        this.rows[this.row]?.[this.row === 4 ? Math.floor(this.col / 2) : this.col]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    select(): void { this.rows[this.row]?.[this.row === 4 ? Math.floor(this.col / 2) : this.col]?.click(); }
    toggleCase(): void { this.upper = !this.upper; this.render(); }
    toggleSymbols(): void { this.symbols = !this.symbols; this.render(); }
    erase(): void { this.draft = Array.from(this.draft).slice(0, -1).join(''); this.render(); }
    private enter(key: string): void {
        if (key === 'DONE') { this.close(true); return; } if (key === 'CANCEL') { this.close(); return; } if (key === 'DELETE') { this.erase(); return; }
        if (key === 'ENTER' && !(this.target instanceof HTMLTextAreaElement)) return;
        const char = key === 'SPACE' ? ' ' : key === 'ENTER' ? '\n' : key;
        if (this.target && this.draft.length + char.length <= this.target.maxLength) this.draft += char;
        this.render();
    }
}
