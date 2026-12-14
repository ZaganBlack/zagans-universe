import { Container, Text } from 'pixi.js';

export interface TextBoxOptions {
    width: number;
    height: number;
    fontSize?: number;
    minFontSize?: number;
    fontFamily?: string;
    align?: 'left' | 'center' | 'right';
    color?: number;
    paragraphSpacing?: number;
    highlights?: Record<string, number>;
}

// Layout in game coordinates, so text is included in the global shader.
export class TextBox extends Container {
    /** DOM counterpart for interactive panels: native wrapping keeps links and scrolling accessible. */
    public static configureHTML(element: HTMLElement, options: Pick<TextBoxOptions, 'fontSize' | 'fontFamily' | 'align'>, lineHeight: number): void {
        Object.assign(element.style, {
            fontFamily: options.fontFamily ?? 'Chakra Petch',
            fontSize: `${options.fontSize ?? 30}px`,
            textAlign: options.align ?? 'left',
            lineHeight: `${lineHeight}px`,
            whiteSpace: 'pre-wrap', overflowWrap: 'anywhere',
            position: 'static', width: '100%', flexShrink: '0',
        });
    }
    public constructor(content: string, options: TextBoxOptions) {
        super();
        const start = options.fontSize ?? 30;
        const min = Math.min(start, options.minFontSize ?? 18);
        const family = options.fontFamily ?? 'Chakra Petch';
        const ctx = document.createElement('canvas').getContext('2d')!;
        const paragraphs = content.trim().split(/\n\s*\n/);
        let size = start;
        let rows: { text: string; y: number }[] = [];
        let height = 0;
        for (; ;) {
            ctx.font = `400 ${size}px "${family}"`;
            rows = []; height = 0;
            for (const paragraph of paragraphs) {
                let line = '';
                for (const word of paragraph.trim().split(/\s+/)) {
                    const candidate = line ? `${line} ${word}` : word;
                    if (line && ctx.measureText(candidate).width > options.width) {
                        rows.push({ text: line, y: height }); height += size * 1.25; line = word;
                    } else line = candidate;
                }
                if (line) { rows.push({ text: line, y: height }); height += size * 1.25; }
                height += options.paragraphSpacing ?? size * 0.45;
            }
            height -= options.paragraphSpacing ?? size * 0.45;
            if (height <= options.height || size <= min) break;
            size = Math.max(min, size - 1);
        }
        if (height > options.height || rows.some(row => ctx.measureText(row.text).width > options.width)) {
            console.warn('TextBox content exceeds its configured bounds.');
        }
        for (const row of rows) {
            const width = ctx.measureText(row.text).width;
            const left = options.align === 'left' ? 0 : options.align === 'right' ? options.width - width : (options.width - width) / 2;
            const tokens = row.text.match(/\s+|[^\s]+/g) ?? [];
            let prefix = '';
            for (const token of tokens) {
                if (token.trim()) {
                    const key = token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
                    const fill = options.highlights?.[key] ?? options.color ?? 0xffffff;
                    const item = new Text({ text: token, style: { fontFamily: family, fontSize: size, fontWeight: '400', fill } });
                    item.anchor.set(0, 0.5);
                    item.position.set(left + ctx.measureText(prefix).width, row.y + size * 0.625);
                    this.addChild(item);
                }
                prefix += token;
            }
        }
    }
}
