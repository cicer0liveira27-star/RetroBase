import { useEffect, useRef, useState, type RefObject } from "react";
import { LAMINAS } from "@/lib/laminas";
import { Marca } from "./Marca";

/** solta: flutua. entrando: gira enquanto o login carrega. feito: abre as lâminas. */
export type FaseAsa = "solta" | "entrando" | "feito";

/* Cada lâmina é um volume macio esticado entre as duas curvas do desenho da marca. */
const VERT = `
attribute vec2 a;
uniform vec2 c[6];uniform vec4 lugar;uniform vec2 giro;uniform float i,t,onda,abre,nasce,calma;
varying vec3 vN;varying float vT;varying float vL;
vec2 bez(vec2 p,vec2 q,vec2 r,vec2 s,float k){float j=1.-k;return j*j*j*p+3.*j*j*k*q+3.*j*k*k*r+k*k*k*s;}
vec2 eixo(float k){return .5*(bez(c[0],c[1],c[2],c[3],k)+bez(c[0],c[5],c[4],c[3],k));}
vec3 ponto(float k,float th){
  vec2 m=eixo(k),d=normalize(eixo(min(k+.02,1.))-eixo(max(k-.02,0.)));
  vec2 l=vec2(d.y,-d.x);
  float w=.5*length(bez(c[0],c[1],c[2],c[3],k)-bez(c[0],c[5],c[4],c[3],k));
  w=w*1.02+1.9*pow(max(4.*k*(1.-k),0.),.42);
  w*=1.+calma*.09*sin(t*1.7+i*1.1-k*4.)+.12*onda*sin(t*9.-i*1.2-k*5.);
  vec3 p=vec3(m+l*w*cos(th),w*.95*sin(th));
  p.z+=(i-2.)*1.2+9.*k*k*sin(t*.9+i*.8)*calma;
  vec3 b=vec3(c[0],(i-2.)*1.2);p-=b;p*=nasce;
  float r=(i-2.)*-.11*abre+calma*.035*sin(t*1.3+i*.75)+onda*.15*sin(t*7.5-i*.95)-(1.-nasce)*.9;
  p.xy=mat2(cos(r),sin(r),-sin(r),cos(r))*p.xy;
  float y=(i-2.)*(.1+.3*abre)+calma*.1*sin(t*1.1+i);
  p.xz=mat2(cos(y),sin(y),-sin(y),cos(y))*p.xz;
  return p+b;
}
vec3 vira(vec3 p){
  p.xz=mat2(cos(giro.x),sin(giro.x),-sin(giro.x),cos(giro.x))*p.xz;
  p.yz=mat2(cos(giro.y),sin(giro.y),-sin(giro.y),cos(giro.y))*p.yz;return p;
}
void main(){
  float k=clamp(a.x,.004,.996);
  vec3 p=ponto(a.x,a.y),q=ponto(k,a.y);
  vec3 n=cross(ponto(k+.004,a.y)-q,ponto(k,a.y+.06)-q);
  vec3 f=q-.5*(q+ponto(k,a.y+3.14159));
  n=normalize(n)*(dot(n,f)<0.?-1.:1.);
  p=vira(p);vN=vira(n);vT=a.x;vL=p.y/45.;
  float w=1.-p.z/330.;
  gl_Position=vec4(lugar.xy*w+p.xy*lugar.zw,-p.z/400.*w,w);
}`;
const FRAG = `
precision highp float;
uniform vec3 c1,c2,c3;uniform float t,i,nasce;
varying vec3 vN;varying float vT;varying float vL;
void main(){
  vec3 n=normalize(vN);if(!gl_FrontFacing)n=n.z<0.?-n:n;
  float d=dot(n,normalize(vec3(-.45,.75,.6)))*.5+.5;
  float borda=pow(1.-abs(n.z),2.2);
  float luz=pow(max(dot(n,normalize(vec3(-.3,.6,.9))),0.),26.);
  vec3 cor=mix(c3,c2,smoothstep(.12,.62,d));
  cor=mix(cor,c1,smoothstep(.5,1.,d*.8+vT*.22));
  cor+=borda*mix(c1,vec3(1.),.35)*.34*(.4+d)+luz*.34;
  cor+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.045;
  float al=min(nasce*3.,1.);
  gl_FragColor=vec4(cor*al,al);
}`;
/* alto, meio e sombra de cada lâmina */
const AZUL = [["#cfe0ff", "#4f8cf0", "#123f9c"], ["#dbe8ff", "#6b9ff5", "#194bac"], ["#e6efff", "#8bb3f8", "#2559bb"], ["#f5f9ff", "#b3cdfb", "#3a6dcb"], ["#ffe6ad", "#f5b12f", "#b4660a"]];
const rgb = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255);
const nums = (d: string) => d.match(/-?[\d.]+/g)!.map(Number);
/* origem, controle, controle, ponta (lado esquerdo) e os dois controles do lado direito */
const CURVAS = LAMINAS.map(([e, d]) => {
  const E = nums(e), D = nums(d), p = [E.slice(0, 2), E.slice(2, 4), E.slice(4, 6), E.slice(6, 8), D.slice(8, 10), D.slice(10, 12)];
  return new Float32Array(p.flatMap(([x, y]) => [x - 59.5, 52 - y]));
});
const NT = 56, NA = 30;

/** A marca em 3D. Ela persegue o elemento `alvo` com uma mola, então basta o alvo mudar de lugar ou de tamanho. */
export function Asa3D({ alvo, fase }: { alvo: RefObject<HTMLElement | null>; fase: FaseAsa }) {
  const tela = useRef<HTMLCanvasElement>(null), f = useRef(fase), [plana, setPlana] = useState(false);
  f.current = fase;
  useEffect(() => {
    const cv = tela.current!, gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) return setPlana(true);
    const pr = gl.createProgram()!;
    for (const [tipo, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const s = gl.createShader(tipo)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
    gl.bindAttribLocation(pr, 0, "a"); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return setPlana(true);
    gl.useProgram(pr);
    const V: number[] = [], I: number[] = [];
    for (let k = 0; k <= NT; k++) for (let j = 0; j <= NA; j++) V.push(0.5 - 0.5 * Math.cos((Math.PI * k) / NT), (2 * Math.PI * j) / NA);
    for (let k = 0; k < NT; k++) for (let j = 0; j < NA; j++) { const o = k * (NA + 1) + j, p = o + NA + 1; I.push(o, p, o + 1, o + 1, p, p + 1); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const un = new Map<string, WebGLUniformLocation | null>(), u = (n: string) => { if (!un.has(n)) un.set(n, gl.getUniformLocation(pr, n)); return un.get(n)!; };
    const cores = AZUL.map((l) => l.map(rgb));

    const parado = matchMedia("(prefers-reduced-motion:reduce)").matches;
    const mola = (v: number, rig: number, atr: number) => ({ v, d: 0, alvo: v, passo(dt: number) { if (parado) { this.v = this.alvo; return; } this.d += ((this.alvo - this.v) * rig - this.d * atr) * dt; this.v += this.d * dt; } });
    const x = mola(0, 130, 17), y = mola(0, 130, 17), s = mola(0, 130, 15), volta = mola(0, 26, 7.5), onda = mola(0, 60, 14), abre = mola(0, 90, 11), px = mola(0, 50, 11), py = mola(0, 50, 11), aperto = mola(0, 260, 11);
    const todas = [x, y, s, volta, onda, abre, px, py, aperto];
    let antes = performance.now(), t = 0, pronto = false, era: FaseAsa = "solta", id = 0, lw = 0, lh = 0;
    const move = (e: PointerEvent) => { px.alvo = (e.clientX / innerWidth - 0.5) * 2; py.alvo = (e.clientY / innerHeight - 0.5) * 2; };
    const toca = (e: PointerEvent) => {
      const r = alvo.current?.getBoundingClientRect();
      if (r && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { aperto.d -= 3.2; volta.alvo += Math.PI * 2; }
    };
    addEventListener("pointermove", move, { passive: true }); addEventListener("pointerdown", toca, { passive: true });
    const quadro = (agora: number) => {
      id = requestAnimationFrame(quadro);
      const dt = Math.min((agora - antes) / 1000, 0.05); antes = agora; t += dt;
      const r = alvo.current?.getBoundingClientRect(); if (!r || !r.width) return;
      const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
      if (lw !== W * dpr || lh !== H * dpr) { lw = W * dpr; lh = H * dpr; cv.width = lw; cv.height = lh; }
      x.alvo = r.left + r.width / 2; y.alvo = r.top + r.height / 2; s.alvo = Math.min(r.width / 111, r.height / 84);
      if (!pronto) { pronto = true; for (const m of [x, y, s]) m.v = m.alvo; }
      const g = f.current;
      if (g !== era) {
        if (g === "entrando") volta.alvo += Math.PI * 2;
        if (era === "entrando") volta.alvo = Math.ceil(volta.v / (Math.PI * 2)) * Math.PI * 2;
        era = g;
      }
      if (g === "entrando" && !parado) volta.alvo += dt * 3.4;
      onda.alvo = g === "entrando" ? 1 : 0; abre.alvo = g === "feito" ? 1 : 0;
      for (let k = 0; k < 2; k++) for (const m of todas) m.passo(dt / 2);
      const esc = s.v * (1 + aperto.v * 0.6 + abre.v * 0.12), calma = parado ? 0 : 1;
      gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(u("lugar"), (x.v / W) * 2 - 1, 1 - (y.v / H) * 2, (esc * 2) / W, (esc * 2) / H);
      gl.uniform2f(u("giro"), volta.v - 0.18 + calma * Math.sin(t * 0.8) * 0.34 + px.v * 0.4, calma * Math.sin(t * 0.63) * 0.12 + py.v * 0.22);
      gl.uniform1f(u("t"), parado ? 0 : t); gl.uniform1f(u("onda"), onda.v); gl.uniform1f(u("abre"), abre.v); gl.uniform1f(u("calma"), calma);
      for (let i = 0; i < 5; i++) {
        const k = parado ? 1 : Math.min(Math.max((t - 0.12 - i * 0.11) / 0.85, 0), 1), j = k - 1;
        gl.uniform1f(u("nasce"), k <= 0 ? 0 : 1 + 2.4 * j * j * j + 1.4 * j * j);
        gl.uniform1f(u("i"), i); gl.uniform2fv(u("c"), CURVAS[i]);
        gl.uniform3fv(u("c1"), cores[i][0]); gl.uniform3fv(u("c2"), cores[i][1]); gl.uniform3fv(u("c3"), cores[i][2]);
        gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_SHORT, 0);
      }
    };
    id = requestAnimationFrame(quadro);
    const perdeu = (e: Event) => { e.preventDefault(); cancelAnimationFrame(id); setPlana(true); };
    cv.addEventListener("webglcontextlost", perdeu);
    return () => { cancelAnimationFrame(id); cv.removeEventListener("webglcontextlost", perdeu); removeEventListener("pointermove", move); removeEventListener("pointerdown", toca); };
  }, [alvo]);
  return <><canvas ref={tela} aria-hidden="true" className={"pointer-events-none fixed inset-0 h-full w-full " + (plana ? "hidden" : "")} />{plana && <AsaPlana alvo={alvo} />}</>;
}

/** Sem WebGL, a marca comum ocupa o mesmo lugar. */
function AsaPlana({ alvo }: { alvo: RefObject<HTMLElement | null> }) {
  const [r, setR] = useState<DOMRect>();
  useEffect(() => { const m = () => setR(alvo.current?.getBoundingClientRect()); m(); const o = new ResizeObserver(m); if (alvo.current) o.observe(alvo.current); addEventListener("scroll", m, { passive: true }); return () => { o.disconnect(); removeEventListener("scroll", m); }; }, [alvo]);
  return r ? <div className="pointer-events-none fixed text-white transition-all duration-500" style={{ left: r.left, top: r.top, width: r.width, height: r.height }}><Marca className="h-full w-full" /></div> : null;
}
