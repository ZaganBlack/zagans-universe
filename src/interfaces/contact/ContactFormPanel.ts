import { VirtualKeyboard } from './VirtualKeyboard';
import type { InputManager } from '../../managers/InputManager';
import { ProjectPanelConfig } from '../../config/ProjectPanelConfig';
import { sendContactMessage, validateContactMessage, contactCooldownSeconds } from '../../services/ContactEmailService';

/** Native form above the shader: preserves caret, selection and mobile IME. */
export class ContactFormPanel {
    private root = document.createElement('div');
    private frame = document.createElement('div');
    private form = document.createElement('form');
    private status = document.createElement('div');
    private send = document.createElement('button');
    private closeButton = document.createElement('button');
    private style = document.createElement('style');
    private fields: Record<'name' | 'email' | 'subject' | 'message', HTMLInputElement | HTMLTextAreaElement>;
    private keyboard = new VirtualKeyboard();
    private selected = 0;
    private direction = '';
    private repeat = 0;
    private controllerActive = false;
    private opening = false;
    private alpha = 0;
    private sending = false;
    private statusKind: 'idle' | 'sending' | 'success' | 'error' = 'idle';
    private lastWait = -1;
    private destroyed = false;
    private honeypot = document.createElement('input');
    private previousFocus: HTMLElement | null = null;
    constructor() {
        this.root.className = 'contact-form-native';
        this.root.hidden = true;
        this.root.setAttribute('role', 'dialog');
        this.root.setAttribute('aria-modal', 'true');
        this.root.setAttribute('aria-label', 'Communications');
        this.style.textContent = `
        .contact-form-native {position:fixed;inset:0;z-index:1600;display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;background:rgba(0,0,0,.65);font-family:'Chakra Petch',sans-serif;color:white;user-select:auto;}
        .contact-form-native[hidden]{display:none}
        .contact-form-native .contact-frame {box-sizing:border-box;position:relative;width:min(83.333vw, calc(92dvh * 1600 / 920));aspect-ratio:1600/920;display:flex;align-items:center;justify-content:center;padding:clamp(20px,5dvh,64px) clamp(24px,9vw,160px);background-image:url("${import.meta.env.BASE_URL}assets/${ProjectPanelConfig.assetPath}${ProjectPanelConfig.background.artwork}");background-size:100% 100%;background-repeat:no-repeat;image-rendering:pixelated;}
        .contact-form-native form {box-sizing:border-box;width:100%;max-height:100%;overflow:auto;display:grid;gap:clamp(4px, .7vw, 12px);padding:4px;touch-action:pan-y;}
        .contact-form-native h2 {margin:0;text-align:center;color:white;font-weight:400;font-size:clamp(20px,2.5vw,48px)}
        .contact-form-native label {display:grid;gap:3px;font-size:clamp(14px,1.35vw,26px);color:white}
        .contact-form-native input,.contact-form-native textarea,.contact-form-native button {box-sizing:border-box;width:100%;min-height:32px;border:1px solid #9baac0;background:transparent;color:white;font:inherit;padding:5px 8px;user-select:text;}
        .contact-form-native textarea {min-height:64px;resize:vertical}
        .contact-form-native button {cursor:pointer;user-select:none;font-size:clamp(14px,1.35vw,26px)}
        .contact-form-native button[type=button] {border:0;color:#ffa500}
        .contact-form-native button:hover:not(:disabled) {color:#ff40d4}
        @media (any-pointer:coarse), (max-width:700px), (max-height:550px) {
          .contact-form-native .contact-frame {width:100%;height:100%;max-width:900px;aspect-ratio:auto;padding:clamp(22px,9dvh,70px) clamp(24px,8vw,80px);}
          .contact-form-native input,.contact-form-native textarea,.contact-form-native button {min-height:44px;font-size:16px;}
        }
        .contact-form-native .controller-selected {outline:2px solid #ff40d4;outline-offset:2px;color:#ff40d4}
        .contact-form-native .contact-keyboard {width:100%;max-height:100%;overflow:auto;display:grid;gap:8px;font-size:clamp(12px,1.2vw,20px)}
        .contact-form-native .contact-keyboard[hidden],.contact-form-native form[hidden]{display:none}
        .contact-form-native .contact-keyboard > div:nth-child(2){white-space:pre-wrap;overflow-wrap:anywhere;max-height:100px;overflow:auto;border:1px solid #9baac0;padding:8px;min-height:40px}
        .contact-form-native .contact-key-row{display:grid;gap:5px;margin:5px 0}
        .contact-form-native .contact-key-row button{width:100%;min-width:0;height:clamp(30px,5dvh,48px);min-height:0;border:1px solid #9baac0;color:white;padding:2px;font-size:inherit;overflow:hidden}
        .contact-form-native .contact-key-row button.controller-selected {border-color:#ff40d4;color:#ff40d4;background:rgba(255,64,212,.15);outline:1px solid #ff40d4;outline-offset:0}
        .contact-form-native .contact-key-row button[aria-disabled=true] {opacity:.45}
        .contact-form-native .contact-key-row:last-child button {font-size:clamp(10px,1vw,16px)}
        .contact-form-native button:disabled {opacity:.5;cursor:default}
        .contact-form-native :focus-visible {outline:2px solid #ff40d4;outline-offset:2px}
        .contact-form-native .contact-actions {display:flex;gap:10px}
        .contact-form-native .contact-status {min-height:20px;font-size:15px;color:#d7d1ff}
        .contact-form-native .contact-status[data-state="sending"] {color:#a99aff}
        .contact-form-native .contact-status[data-state="success"] {color:#64e5b0}
        .contact-form-native .contact-status[data-state="error"] {color:#ff7777}
        .contact-form-native .contact-status[data-state="cooldown"] {color:#ffb366}
        `;
        document.head.append(this.style);
        const title = document.createElement('h2'); title.textContent = 'COMMUNICATIONS';
        this.form.append(title);
        const field = (name: string, type: string, max: number) => {
            const label = document.createElement('label'); label.textContent = name;
            const input = type === 'textarea' ? document.createElement('textarea') : document.createElement('input');
            if (input instanceof HTMLInputElement) input.type = type;
            input.required = true; input.maxLength = max; label.append(input); this.form.append(label); return input;
        };
        this.fields = { name: field('Name', 'text', 100), email: field('Email', 'email', 254), subject: field('Subject', 'text', 150), message: field('Message', 'textarea', 5000) };
        this.fields.name.autocomplete = 'name'; this.fields.email.autocomplete = 'email';
        this.honeypot.type = 'text'; this.honeypot.name = 'website_url';
        this.honeypot.tabIndex = -1; this.honeypot.autocomplete = 'off';
        this.honeypot.setAttribute('aria-hidden', 'true');
        this.honeypot.style.cssText = 'position:absolute;left:-10000px;width:1px;height:1px;opacity:0;pointer-events:none';
        this.form.append(this.honeypot);
        this.status.className = 'contact-status'; this.status.setAttribute('role', 'status'); this.status.setAttribute('aria-atomic', 'true');
        this.send.type = 'submit'; this.send.textContent = 'SEND MESSAGE';
        this.closeButton.type = 'button'; this.closeButton.textContent = 'CLOSE'; this.closeButton.onclick = () => this.close();
        const actions = document.createElement('div'); actions.className = 'contact-actions'; actions.append(this.send, this.closeButton);
        this.form.append(this.status, actions); this.frame.className = 'contact-frame'; this.frame.append(this.form, this.keyboard.root); this.root.append(this.frame); document.body.append(this.root);
        this.form.addEventListener('submit', e => { e.preventDefault(); void this.submit(); });
        this.root.addEventListener('keydown', e => {
            e.stopPropagation();
            if (e.key === 'Escape') { e.preventDefault(); if (this.keyboard.isOpen) this.keyboard.close(); else this.close(); }
            if (e.key === 'Tab') {
                const controls = Array.from(this.form.querySelectorAll<HTMLElement>('input:not([tabindex="-1"]),textarea,button:not(:disabled)'));
                const first = controls[0], last = controls[controls.length - 1];
                if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
                else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
            }
        });
        this.root.addEventListener('keyup', e => e.stopPropagation());
    }
    get isOpen(): boolean { return !this.root.hidden; }
    show(): void { if (this.isOpen) return; this.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null; this.root.hidden = false; this.form.inert = false; this.root.style.opacity = '0'; this.opening = true; this.selected = 0; this.direction = ''; this.refreshFeedback(); this.closeButton.focus({ preventScroll: true }); }
    close(): void { this.keyboard.close(); this.form.hidden = false; this.opening = false; }
    update(dt: number): void {
        if (!this.isOpen) return;
        this.refreshFeedback();
        this.alpha = Math.max(0, Math.min(1, this.alpha + (this.opening ? 1 : -1) * dt * 4));
        this.root.style.opacity = String(this.alpha);
        this.form.inert = !this.opening;
        if (!this.opening && this.alpha === 0) { this.root.hidden = true; this.previousFocus?.focus({ preventScroll: true }); }
    }
    handleController(input: InputManager, dt: number): void {
        if (!this.opening) return;
        const controls = [...Object.values(this.fields), this.send, this.closeButton];
        const active = input.activeDevice === 'controller';
        if (!active) { if (this.controllerActive) controls.forEach(c => c.classList.remove('controller-selected')); this.controllerActive = false; this.form.hidden = this.keyboard.isOpen; return; }
        if (!this.controllerActive) { this.controllerActive = true; if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); }
        const { x, y } = input.movement;
        const dx = Math.abs(x) > Math.abs(y) && Math.abs(x) > .5 ? Math.sign(x) : 0;
        const dy = Math.abs(y) >= Math.abs(x) && Math.abs(y) > .5 ? Math.sign(y) : 0;
        const direction = dx || dy ? `${dx},${dy}` : '';
        this.repeat -= dt;
        const move = !!direction && (direction !== this.direction || this.repeat <= 0);
        if (move) this.repeat = direction !== this.direction ? .32 : .12;
        this.direction = direction;
        if (this.keyboard.isOpen) {
            if (move) this.keyboard.move(dx, dy);
            if (input.justPressed('back')) this.keyboard.close();
            else if (input.justPressed('radioShuffle')) this.keyboard.close(true);
            else if (input.justPressed('radioPause')) this.keyboard.erase();
            else if (input.justPressed('radioPrevious')) this.keyboard.toggleCase();
            else if (input.justPressed('radioNext')) this.keyboard.toggleSymbols();
            else if (input.justPressed('interact')) this.keyboard.select();
        } else {
            if (move) { if (dy) this.selected = Math.max(0, Math.min(5, this.selected + dy)); else if (dx && this.selected >= 4) this.selected = dx > 0 ? 5 : 4; }
            if (input.justPressed('back')) this.close();
            else if (input.justPressed('interact')) {
                const control = controls[this.selected];
                if (control instanceof HTMLButtonElement) { if (!control.disabled) control.click(); }
                else if (!control.readOnly) this.keyboard.open(control);
            }
        }
        this.form.hidden = this.keyboard.isOpen;
        controls.forEach((c, i) => c.classList.toggle('controller-selected', i === this.selected));
        if (move && !this.keyboard.isOpen) controls[this.selected].scrollIntoView({ block: 'nearest' });
    }
    private setStatus(kind: 'idle' | 'sending' | 'success' | 'error', message: string): void {
        this.statusKind = kind;
        this.status.dataset.state = kind;
        this.status.textContent = message;
        this.lastWait = -1;
    }
    private refreshFeedback(): void {
        const wait = contactCooldownSeconds();
        this.send.disabled = this.sending || wait > 0;
        const label = this.sending ? 'TRANSMITTING…' : wait > 0 ? `AVAILABLE IN ${wait}s` : 'SEND MESSAGE';
        if (this.send.textContent !== label) this.send.textContent = label;
        if (!this.sending && wait !== this.lastWait) {
            if (wait > 0 && this.statusKind !== 'success' && this.statusKind !== 'error') {
                this.status.dataset.state = 'cooldown';
                this.status.textContent = 'Please wait before sending another message.';
            } else if (wait === 0 && this.status.dataset.state === 'cooldown') {
                this.setStatus('idle', 'Ready to transmit.');
            }
            this.lastWait = wait;
        }
    }
    private async submit(): Promise<void> {
        if (this.sending || !this.opening) return;
        if (this.honeypot.value.trim()) { this.setStatus('error', 'Unable to submit message.'); return; }
        const input = { name: this.fields.name.value, email: this.fields.email.value, subject: this.fields.subject.value, message: this.fields.message.value };
        const error = validateContactMessage(input);
        if (error) { this.setStatus('error', error); return; }
        if (contactCooldownSeconds()) { this.refreshFeedback(); return; }
        this.sending = true;
        for (const field of Object.values(this.fields)) field.readOnly = true;
        this.setStatus('sending', 'TRANSMITTING MESSAGE…');
        this.refreshFeedback();
        try {
            await sendContactMessage(input);
            if (!this.destroyed) { this.form.reset(); this.setStatus('success', 'TRANSMISSION SUCCESSFUL — Message sent.'); }
        } catch {
            if (!this.destroyed) this.setStatus('error', 'TRANSMISSION FAILED — Please retry or email music@zaganblack.com.');
        } finally {
            this.sending = false;
            if (!this.destroyed) {
                for (const field of Object.values(this.fields)) field.readOnly = false;
                this.refreshFeedback();
            }
        }
    }
    destroy(): void { this.destroyed = true; this.root.remove(); this.style.remove(); }
}
