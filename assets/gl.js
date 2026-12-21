/* Dukky Gannbas · cenas WebGL
   Agua: espelho d'agua de estudio com reflexo, refracao e ondulacoes em perspectiva.
   Fundo: cena submersa com causticas, raios de luz e bolhas que refratam a imagem.
   As garrafas sao fotos reais recortadas; o shader so cuida da luz e da agua. */
(function () {
  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

  const COMMON = `
precision highp float;
uniform vec2 uRes;uniform float uTime;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`;

  /* ---------------- ESPELHO D'AGUA (hero) ---------------- */
  const WATER = COMMON + `
uniform sampler2D uTex;uniform float uAsp;uniform float uRise;uniform float uVis;
uniform float uH;uniform float uBx;uniform float uYb;uniform float uYh;
uniform vec4 uImp[8];uniform float uNight;
const float CAM=1.0;
vec3 sky(vec2 p){
  float t=clamp((p.y-uYh)*1.6,0.,1.);
  vec3 lo=mix(vec3(.80,.86,.89),vec3(.13,.19,.24),uNight);
  vec3 hi=mix(vec3(.93,.95,.965),vec3(.05,.08,.11),uNight);
  vec3 c=mix(lo,hi,pow(t,.7));
  // halo de luz atras do produto
  float g=exp(-pow(length((p-vec2(uBx,uYb+uH*.55))*vec2(.75,1.)),2.)*5.);
  c+=g*mix(vec3(.07,.065,.06),vec3(.05,.09,.12),uNight);
  // softbox comprido no alto (aparece refletido na agua)
  float sb=smoothstep(.36,.39,p.y)*smoothstep(.5,.47,p.y)*smoothstep(1.1,.8,abs(p.x+.1));
  c+=sb*mix(.13,.06,uNight);
  return c;
}
vec4 prod(vec2 p,float yo){
  float w=uH*uAsp;vec2 uv=vec2((p.x-uBx)/w+.5,(p.y-yo)/uH);
  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)return vec4(0.);
  vec4 c=texture2D(uTex,vec2(uv.x,1.-uv.y));
  return c*uVis;
}
float hgt(vec2 w){
  float h=.0016*sin(w.x*3.1+uTime*.9)+.0012*sin(w.y*4.3-uTime*1.3+w.x*1.7)+.0007*sin((w.x-w.y)*9.+uTime*2.1)
    +.00035*sin(w.x*23.+w.y*7.+uTime*3.1)+.00025*sin(w.y*31.-w.x*11.-uTime*3.7)+.00018*sin((w.x+w.y)*47.+uTime*4.3);
  // respiro constante em volta da garrafa
  vec2 bc=vec2(uBx*(CAM/(uYh-uYb)),CAM/(uYh-uYb));
  float rb=length((w-bc)*vec2(1.,1.));
  h+=.0011*sin(rb*16.-uTime*2.6)*exp(-rb*1.1)*uRise*uVis;
  for(int i=0;i<8;i++){
    vec4 im=uImp[i];float age=uTime-im.z;
    if(age<0.||age>7.||im.w<=0.)continue;
    float r=length(w-im.xy);float f=age*.9;
    float env=exp(-age*.55)*exp(-pow((r-f)*2.2,2.));
    h+=im.w*env*sin((r-f)*22.)/(1.+r*1.5);
  }
  return h;
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  vec3 col=sky(p);
  float rise=uRise;
  float yo=uYb-(1.-rise)*uH*1.08;      // base do objeto (afunda quando rise=0)
  if(p.y<uYh){
    float dv=uYh-p.y;float z=CAM/dv;vec2 w=vec2(p.x*z,z);
    float e=.004*z;
    float h0=hgt(w),hx=hgt(w+vec2(e,0.)),hz=hgt(w+vec2(0.,e));
    vec3 n=normalize(vec3(-(hx-h0)/e,1.,-(hz-h0)/e));
    vec2 dp=n.xz*vec2(.55,.9)*dv*1.1;
    vec3 dir=normalize(vec3(p.x,p.y-uYh,1.));
    float cosi=max(dot(-dir,n),0.);
    float F=.02+.98*pow(1.-cosi,5.);
    // reflexo: fundo espelhado no horizonte + produto espelhado na linha d'agua
    vec3 refl=sky(vec2(p.x+dp.x,2.*uYh-p.y+dp.y));
    if(p.y<uYb){
      vec4 pr=prod(vec2(p.x+dp.x*.8,2.*uYb-p.y+dp.y*.8),yo);
      float keep=step(uYb,2.*uYb-p.y);
      refl=mix(refl,pr.rgb/max(pr.a,.001)*.8,pr.a*keep*exp(-(uYb-p.y)/(uH*.75)));
    }
    // corpo d'agua: raso e limpo perto da camera
    vec3 deep=mix(vec3(.55,.69,.74),vec3(.04,.09,.12),uNight);
    vec3 shallow=mix(vec3(.78,.86,.88),vec3(.10,.17,.21),uNight);
    vec3 trans=mix(deep,shallow,smoothstep(.0,.45,dv));
    // parte submersa vista atraves da agua (comprimida pela refracao)
    if(p.y<uYb){
      float yObj=uYb-(uYb-p.y)/.75;
      vec4 sub=prod(vec2(p.x-dp.x*.6,yObj-dp.y*.3),yo);
      float depth=(uYb-yObj)/uH;
      float att=exp(-depth*3.2);
      vec3 subc=sub.rgb/max(sub.a,.001)*mix(vec3(.75,.9,.95),vec3(.35,.55,.6),uNight);
      trans=mix(trans,mix(deep,subc,att),sub.a*step(yo,yObj));
    }
    vec3 wc=mix(trans,refl,clamp(F*1.15+.1,0.,1.));
    // brilho especular do softbox
    vec3 R=reflect(dir,n);
    float spec=pow(max(dot(R,normalize(vec3(-.2,.55,1.))),0.),220.);
    wc+=spec*.35*(1.-uNight*.4);
    // linha de contato / menisco
    if(rise>.02&&p.y<uYb&&p.y>uYb-.03){
      vec4 base=prod(vec2(p.x,uYb+.004),yo);
      float k=smoothstep(.03,.0,uYb-p.y);
      wc*=1.-.28*base.a*k*rise;
      wc+=.10*base.a*smoothstep(.004,.0,abs(uYb-.0025-p.y))*rise;
    }
    // nevoa no horizonte: agua vira fundo infinito
    float fog=exp(-dv*9.);
    col=mix(wc,sky(vec2(p.x,uYh+.0)),fog);
  }
  // produto acima da linha d'agua
  if(p.y>=uYb-.0005){
    vec4 pr=prod(p,yo);
    col=mix(col,pr.rgb/max(pr.a,.001),pr.a);
  }
  // vinheta suave e grao fotografico
  vec2 q=gl_FragCoord.xy/uRes;
  col*=.92+.08*pow(16.*q.x*q.y*(1.-q.x)*(1.-q.y),.25);
  col+=(hash(gl_FragCoord.xy+fract(uTime)*7.)-.5)*.018;
  gl_FragColor=vec4(col,1.);
}`;

  /* ---------------- CENA SUBMERSA ---------------- */
  const DEEP = COMMON + `
uniform sampler2D uTex;uniform float uAsp;uniform float uH;uniform vec2 uPos;uniform float uScroll;uniform float uRot;
float caust(vec2 uv,float t){
  vec2 p=mod(uv*6.2832,6.2832)-250.;vec2 i=p;float c=1.;float inten=.005;
  for(int n=0;n<4;n++){
    float tt=t*(1.-(3.5/float(n+1)));
    i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));
    c+=1./length(vec2(p.x/(sin(i.x+tt)/inten),p.y/(cos(i.y+tt)/inten)));
  }
  c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);
}
vec3 water(vec2 p){
  float y=p.y;
  vec3 c=mix(vec3(.012,.05,.07),vec3(.05,.24,.30),smoothstep(-.6,.6,y));
  // raios de luz vindos da superficie
  float a=atan(p.x+.25,.9-y);
  float rays=.5+.5*sin(a*23.+uTime*.25)*sin(a*37.-uTime*.18);
  c+=vec3(.08,.2,.22)*rays*smoothstep(-.4,.6,y)*.55;
  c+=vec3(.06,.14,.15)*caust(p*.6+vec2(0.,uScroll*.2),uTime*.35)*smoothstep(-.5,.5,y)*.6;
  return c;
}
vec4 prod(vec2 p){
  vec2 d=p-uPos;float cs=cos(uRot),sn=sin(uRot);d=vec2(cs*d.x-sn*d.y,sn*d.x+cs*d.y);
  float w=uH*uAsp;vec2 uv=vec2(d.x/w+.5,d.y/uH+.5);
  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.)return vec4(0.);
  return texture2D(uTex,vec2(uv.x,1.-uv.y));
}
vec3 scene(vec2 p){
  vec3 c=water(p);
  vec4 pr=prod(p);
  if(pr.a>0.){
    vec3 pc=pr.rgb/max(pr.a,.001);
    float lum=dot(pc,vec3(.3,.59,.11));
    pc=mix(pc*vec3(.55,.82,.88),vec3(lum)*vec3(.4,.75,.8),.25);
    pc+=vec3(.55,.8,.78)*caust(p*.9+vec2(.1,uScroll*.15),uTime*.4)*.55;
    pc*=.75+.35*smoothstep(-.5,.5,p.y);
    c=mix(c,pc,pr.a);
  }
  return c;
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uRes)/uRes.y;
  float asp=uRes.x/uRes.y;
  vec3 col=scene(p);
  // bolhas: esferas que refratam a cena
  for(int i=0;i<26;i++){
    float fi=float(i);
    float s=hash(vec2(fi,3.1));
    float r=mix(.006,.03,pow(hash(vec2(fi,7.7)),2.2));
    float sp=mix(.05,.16,hash(vec2(fi,1.3)))*(1.+r*8.);
    float x=(hash(vec2(fi,9.2))-.5)*asp*1.05+sin(uTime*1.7+fi)*.012;
    float y=mod(s*1.6+uTime*sp+uScroll*.6,1.6)-.8;
    vec2 d=p-vec2(x,y);d.x*=1.+.08*sin(uTime*6.+fi);
    float l=length(d);
    if(l<r){
      float k=l/r;float zz=sqrt(1.-k*k);
      vec3 nn=vec3(d/r,zz);
      vec3 rc=scene(p-nn.xy*r*1.6+vec2(0.,r*.4));
      float fres=pow(1.-zz,2.5);
      vec3 b=mix(rc*1.08,vec3(.75,.95,1.),fres*.75);
      b+=pow(max(dot(nn,normalize(vec3(-.4,.6,.7))),0.),60.)*1.3;
      b+=smoothstep(.97,.9,k)*0.;
      col=mix(col,b,smoothstep(1.,.93,k));
    }
  }
  // particulas em suspensao (pontos suaves)
  vec2 gp=p*40.+vec2(0.,uTime*.6+uScroll*3.);vec2 gi=floor(gp);vec2 gf=fract(gp)-.5;
  vec2 off=vec2(hash(gi),hash(gi+3.7))-.5;float pd=length(gf-off*.7);
  col+=smoothstep(.06,.0,pd)*step(.8,hash(gi+9.1))*.16*vec3(.7,.9,.9)*smoothstep(-.8,.4,p.y);
  vec2 q=gl_FragCoord.xy/uRes;
  col*=.75+.25*pow(16.*q.x*q.y*(1.-q.x)*(1.-q.y),.3);
  col+=(hash(gl_FragCoord.xy+fract(uTime)*7.)-.5)*.02;
  gl_FragColor=vec4(col,1.);
}`;

  function makeGL(canvas, fs) {
    const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; } return o; };
    const pr = gl.createProgram();
    const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, fs);
    if (!v || !f) return null;
    gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(pr)); return null; }
    gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(pr, i); U[u.name.replace('[0]', '')] = gl.getUniformLocation(pr, u.name); }
    return { gl, U };
  }

  function texFrom(gl, img) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  function sizer(canvas, gl, maxDpr) {
    return () => {
      const d = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      return [w, h];
    };
  }

  /* Agua do hero. imgs: elementos <img> carregados. Retorna controlador. */
  window.WaterScene = function (canvas, imgs) {
    const o = makeGL(canvas, WATER); if (!o) return null;
    const { gl, U } = o;
    const small = Math.min(innerWidth, innerHeight) < 700;
    const fit = sizer(canvas, gl, small ? 1.5 : 1.75);
    const texs = imgs.map(i => texFrom(gl, i));
    const imps = new Float32Array(32); let ii = 0;
    const st = { idx: 0, rise: 1, vis: 1, h: .62, bx: .28, yb: -.3, yh: -.04, night: 0 };
    const t0 = performance.now();
    const now = () => (performance.now() - t0) / 1000;
    const worldOf = (x, y) => { const dv = st.yh - y; if (dv <= .002) return null; const z = 1 / dv; return [x * z, z]; };
    const api = {
      st,
      impact(x, y, amp) { const w = worldOf(x, y); if (!w) return; imps.set([w[0], w[1], now(), amp], (ii++ % 8) * 4); },
      impactBase(amp) { api.impact(st.bx, st.yb - .004, amp); },
      toScene(cx, cy) { const r = canvas.getBoundingClientRect(); return [(cx - r.left - r.width / 2) / r.height, -(cy - r.top - r.height / 2) / r.height]; },
      draw() {
        const [w, h] = fit();
        const img = imgs[st.idx];
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texs[st.idx]);
        gl.uniform1i(U.uTex, 0);
        gl.uniform2f(U.uRes, w, h); gl.uniform1f(U.uTime, now());
        gl.uniform1f(U.uAsp, img.naturalWidth / img.naturalHeight);
        gl.uniform1f(U.uRise, st.rise); gl.uniform1f(U.uVis, st.vis);
        gl.uniform1f(U.uH, st.h); gl.uniform1f(U.uBx, st.bx); gl.uniform1f(U.uYb, st.yb); gl.uniform1f(U.uYh, st.yh);
        gl.uniform1f(U.uNight, st.night);
        gl.uniform4fv(U.uImp, imps);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
    return api;
  };

  window.DeepScene = function (canvas, img) {
    const o = makeGL(canvas, DEEP); if (!o) return null;
    const { gl, U } = o;
    const fit = sizer(canvas, gl, Math.min(innerWidth, innerHeight) < 700 ? 1.25 : 1.5);
    const tex = texFrom(gl, img);
    const t0 = performance.now();
    const st = { x: .3, y: 0, h: .78, scroll: 0, rot: 0 };
    return {
      st,
      draw() {
        const [w, h] = fit();
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.uTex, 0);
        gl.uniform2f(U.uRes, w, h); gl.uniform1f(U.uTime, (performance.now() - t0) / 1000);
        gl.uniform1f(U.uAsp, img.naturalWidth / img.naturalHeight); gl.uniform1f(U.uH, st.h);
        gl.uniform2f(U.uPos, st.x, st.y); gl.uniform1f(U.uScroll, st.scroll); gl.uniform1f(U.uRot, st.rot);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  };
})();
