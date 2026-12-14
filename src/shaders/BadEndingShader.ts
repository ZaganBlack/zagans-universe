import { GameConfig } from '../config/GameConfig';
import { fragmentSource } from './bktGlitch';

const names = ['intensity', 'lineShift', 'lineSpeed', 'lineResolution', 'lineDrift', 'lineVertShift', 'noiseLevel', 'jumbleness', 'jumbleSpeed', 'jumbleResolution', 'jumbleShift', 'channelShift', 'dispersion', 'shakiness', 'rngSeed'];
export const presets = [
    [1, .004, .01, 1, .1, 0, .5, .226667, 5.833333, .2, .006667, .004, .0025, .5, 0],
    [.9, .010667, .066667, 1, .1, 0, .5, .14, 10.833333, .166667, .186667, .007, 0, 1.4, .18],
    [1, .002, .001, 1, .1, 0, .5, .126667, 5.833333, .2, .006667, .002, .0015, .5, 0],
];
export class BadEndingShader {
    readonly canvas = document.createElement('canvas');
    private source = document.createElement('canvas');
    private ctx: CanvasRenderingContext2D;
    private gl: WebGLRenderingContext;
    private program: WebGLProgram;
    private texture: WebGLTexture;
    private noise: WebGLTexture;
    private textureWidth = 0;
    private textureHeight = 0;
    private buffer: WebGLBuffer;
    private uniforms = new Map<string, WebGLUniformLocation | null>();
    private image = new Image();
    constructor(url: string) {
        this.canvas.width = this.source.width = GameConfig.display.width;
        this.canvas.height = this.source.height = GameConfig.display.height;
        this.canvas.className = 'bad-ending-shader';
        this.canvas.setAttribute('aria-hidden', 'true');
        const ctx = this.source.getContext('2d');
        const gl = this.canvas.getContext('webgl', { alpha: false, antialias: false });
        if (!ctx || !gl) throw new Error('WebGL unavailable');
        this.ctx = ctx; this.gl = gl;
        const compile = (type: number, code: string) => {
            const shader = gl.createShader(type)!;
            gl.shaderSource(shader, code); gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader compile failed');
            return shader;
        };
        const vs = compile(gl.VERTEX_SHADER, 'attribute vec2 position; varying vec2 v_vTexcoord; void main(){gl_Position=vec4(position,0.,1.);v_vTexcoord=vec2((position.x+1.)*.5,(1.-position.y)*.5);}');
        const fs = compile(gl.FRAGMENT_SHADER, fragmentSource);
        const program = gl.createProgram()!; this.program = program;
        gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
        gl.deleteShader(vs); gl.deleteShader(fs);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'Shader link failed');
        gl.useProgram(program);
        this.buffer = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const pos = gl.getAttribLocation(program, 'position'); gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
        const texture = (unit: number, wrap: number) => {
            const t = gl.createTexture()!; gl.activeTexture(unit); gl.bindTexture(gl.TEXTURE_2D, t);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t;
        };
        this.texture = texture(gl.TEXTURE0, gl.CLAMP_TO_EDGE);
        this.noise = texture(gl.TEXTURE1, gl.REPEAT);
        const data = new Uint8Array(256 * 256 * 4); let seed = 123456789;
        for (let i = 0; i < data.length; i++) { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; data[i] = seed & 255; }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
        for (const name of [...names, 'time', 'resolution', 'randomValues', 'gm_BaseTexture', 'noiseTexture']) this.uniforms.set(name, gl.getUniformLocation(program, name));
        gl.uniform1i(this.u('gm_BaseTexture'), 0); gl.uniform1i(this.u('noiseTexture'), 1); gl.uniform2f(this.u('resolution'), GameConfig.display.width, GameConfig.display.height);
        if (url) this.image.src = url;
    }
    private u(name: string) { return this.uniforms.get(name) ?? null; }
    render(t: number, strong: boolean, first: number, second: number, yes: number, arrow: number): void {
        const c = this.ctx;
        c.globalAlpha = 1; c.fillStyle = 'black'; c.fillRect(0, 0, GameConfig.display.width, GameConfig.display.height); c.fillStyle = 'white'; c.textAlign = 'center'; c.textBaseline = 'middle';
        if (t < 5) { c.font = '700 152px "Chakra Petch", sans-serif'; c.fillText('SYSTEM ERROR', 960, 540); }
        c.font = '400 77px "Chakra Petch", sans-serif'; c.globalAlpha = first; c.fillText('one more time...', 960, 514); c.globalAlpha = second; c.fillText('are you ready...?', 960, 419);
        c.globalAlpha = yes; c.imageSmoothingEnabled = false;
        if (this.image.complete && this.image.naturalWidth) c.drawImage(this.image, 835, 544, 250, 149);
        c.globalAlpha = arrow; c.font = '80px Arial'; c.fillText('^', 960, 733); c.globalAlpha = 1;
        this.renderSurface(this.source, t, presets[t >= 5 ? 2 : strong ? 1 : 0]);
    }
    renderSurface(source: HTMLCanvasElement, t: number, p: number[]): void {
        const gl = this.gl;
        if (this.canvas.width !== source.width || this.canvas.height !== source.height) { this.canvas.width = source.width; this.canvas.height = source.height; }
        gl.useProgram(this.program); gl.viewport(0, 0, source.width, source.height); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.texture);
        // Allocate on the first frame or when the source dimensions change.
        // Otherwise update the existing texture without redefining its storage.
        if (this.textureWidth !== source.width || this.textureHeight !== source.height) {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
            this.textureWidth = source.width;
            this.textureHeight = source.height;
        } else {
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
        }
        gl.uniform2f(this.u('resolution'), source.width, source.height);
        names.forEach((name, i) => gl.uniform1f(this.u(name), p[i]));
        gl.uniform1f(this.u('time'), t * 60); gl.uniform3f(this.u('randomValues'), Math.random(), Math.random(), Math.random()); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    destroy(): void { const gl = this.gl; gl.deleteTexture(this.texture); gl.deleteTexture(this.noise); gl.deleteBuffer(this.buffer); gl.deleteProgram(this.program); this.canvas.remove(); }
}
