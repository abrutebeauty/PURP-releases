/* COREKULT sound cards for OPIUM 2 (Eman 26 Nov). Loaded from top.js. Needs /cs/cards.css */
(function(){
if(window.__ckCards)return;window.__ckCards=1;
var l=document.createElement("link");l.rel="stylesheet";l.href="/cs/cards.css?v=2";document.head.appendChild(l);
/*HELPERS*/
const star=(cx,cy,ax,ay,k=.1)=>{const bx=ax*k,by=ay*k;return `M${cx} ${cy-ay}C${cx+bx} ${cy-by*2} ${cx+bx*2} ${cy-by} ${cx+ax} ${cy}C${cx+bx*2} ${cy+by} ${cx+bx} ${cy+by*2} ${cx} ${cy+ay}C${cx-bx} ${cy+by*2} ${cx-bx*2} ${cy+by} ${cx-ax} ${cy}C${cx-bx*2} ${cy-by} ${cx-bx} ${cy-by*2} ${cx} ${cy-ay}Z`};
const burst=(n,r1,r2,c=16)=>{let p=[];for(let i=0;i<n*2;i++){const a=i/(n*2)*Math.PI*2-Math.PI/2,r=i%2?r2:r1;p.push((c+r*Math.cos(a)).toFixed(1)+" "+(c+r*Math.sin(a)).toFixed(1))}return "M"+p.join("L")+"Z"};
const scallop=(n,r,d,c=16)=>{let s="";for(let i=0;i<=n*8;i++){const a=i/(n*8)*Math.PI*2,rr=r+d*Math.cos(a*n);s+=(i?"L":"M")+(c+rr*Math.cos(a)).toFixed(1)+" "+(c+rr*Math.sin(a)).toFixed(1)}return s+"Z"};
const dots=()=>{let o="";for(let k=1;k<=46;k++){const r=Math.sqrt(k/46)*14.2,a=k*2.39996;o+=`<circle cx="${(16+r*Math.cos(a)).toFixed(2)}" cy="${(16+r*Math.sin(a)).toFixed(2)}" r="${(.45+r*.07).toFixed(2)}"/>`}return o};
const rings=()=>[15,12.6,10.4,8.4,6.6,5,3.6,2.4].map(r=>`<circle cx="16" cy="16" r="${r}"/>`).join("");
/*ICONS*/
const ICONS=[
 /* long sparkle + little one */ `<path d="${star(14,17,12,14.5,.07)}"/><path d="${star(26,6,4,4,.14)}"/>`,
 /* thin sparkle with halo ring */ `<path d="${star(16,16,4.2,15.5,.07)}"/><ellipse cx="16" cy="19" rx="14" ry="3.6"/>`,
 /* circle arrow */ `<path d="M16 3.5A12.5 12.5 0 1 0 28.5 16"/><path d="M12 1.5l5 2-2 5z" transform="translate(5.5 .5)"/>`,
 /* globe in lens */ `<path d="M1 16C6 8.5 11 7 16 7s10 1.5 15 9c-5 7.5-10 9-15 9S6 23.5 1 16z"/><circle cx="16" cy="16" r="6.5"/><ellipse cx="16" cy="16" rx="2.8" ry="6.5"/><path d="M9.5 16h13"/>`,
 /* halftone spiral dots */ `<g stroke-width=".8">${dots()}</g>`,
 /* interlocked quatrefoil */ `<circle cx="11" cy="11" r="8"/><circle cx="21" cy="11" r="8"/><circle cx="11" cy="21" r="8"/><circle cx="21" cy="21" r="8"/>`,
 /* stacked slabs */ `<path d="M3 9l13-6 13 6-13 6z"/><path d="M3 15l13 6 13-6"/><path d="M3 21l13 6 13-6"/>`,
 /* circle with star */ `<circle cx="16" cy="16" r="14.5"/><path d="${star(16,16,11,11,.14)}"/>`,
 /* spiky burst */ `<path d="${burst(14,15.5,8)}"/><circle cx="16" cy="16" r="3"/>`,
 /* grid of small stars */ [4,16,28].flatMap(y=>[4,16,28].map(x=>`<path d="${star(x,y,3.4,3.4,.14)}"/>`)).join(""),
 /* scalloped badge */ `<path d="${scallop(12,12.6,1.9)}"/><circle cx="16" cy="16" r="7.5"/>`,
 /* rosette (two squares + ring) */ `<rect x="6" y="6" width="20" height="20"/><rect x="6" y="6" width="20" height="20" transform="rotate(45 16 16)"/><circle cx="16" cy="16" r="5"/>`,
 /* moire rings */ rings(),
 /* cross sparkle with long tails */ `<path d="${star(16,16,15.5,5,.08)}"/><path d="${star(16,16,5,15.5,.08)}"/><path d="M5 5l4 4M27 5l-4 4M5 27l4-4M27 27l-4-4"/>`
];
/*SHAPES*/
let fs=7;const rnd=()=>{fs=(fs*16807)%2147483647;return fs/2147483647};
const Jt=(a=1.5)=>(rnd()-.5)*a;
const dens=(p,st=60)=>{const o=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/st));for(let k=0;k<n;k++)o.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}return o};
const PL=(p,d=true)=>{const q=(d?dens(p):p).map(a=>[a[0]+Jt(),a[1]+Jt()]);return "M"+q.map(a=>a[0].toFixed(1)+" "+a[1].toFixed(1)).join("L")+"Z"};
const OPEN=p=>"M"+p.map(a=>(a[0]+Jt()).toFixed(1)+" "+(a[1]+Jt()).toFixed(1)).join("L");
const wavy=(x,y,w,h,amp,per,bump)=>{const o=[],f=d=>{const t=Math.sin(d/per*Math.PI*2);return amp*(bump?Math.abs(t):t)};
  for(let d=0;d<=w;d+=4)o.push([x+d,y-f(d)]);for(let d=0;d<=h;d+=4)o.push([x+w+f(d),y+d]);for(let d=0;d<=w;d+=4)o.push([x+w-d,y+h+f(d)]);for(let d=0;d<=h;d+=4)o.push([x-f(d),y+h-d]);return PL(o,false)};
const SHAPES={
 1:{ /* block / cut / wave / arch */
  bass:(x,y,w,h)=>{const s=18;return PL([[x+s,y],[x+w,y],[x+w,y+h-s],[x+w-s,y+h-s],[x+w-s,y+h],[x,y+h],[x,y+s],[x+s,y+s]])},
  synth:(x,y,w,h)=>PL([[x,y],[x+w-34,y],[x+w,y+34],[x+w,y+h],[x+34,y+h],[x,y+h-34]]),
  pad:(x,y,w,h)=>wavy(x,y,w,h,4,38,false),
  keys:(x,y,w,h)=>{const o=[];for(let t=0;t<=1.001;t+=.02){const u=2*t-1;o.push([x+t*w,y+26*(1-Math.sqrt(Math.max(0,1-u*u)))])}
    o.push([x+w,y+h]);[.66,.34].forEach(q=>{const cx=x+w*q;o.push([cx+14,y+h],[cx+14,y+h-12],[cx-14,y+h-12],[cx-14,y+h])});o.push([x,y+h]);return PL(o,false)}},
 2:{ /* chamfer / sawtooth / scallop / ticket */
  bass:(x,y,w,h)=>{const c=24;return PL([[x+c,y],[x+w-c,y],[x+w,y+c],[x+w,y+h-c],[x+w-c,y+h],[x+c,y+h],[x,y+h-c],[x,y+c]])},
  synth:(x,y,w,h)=>{const n=Math.round(w/22),o=[];for(let k=0;k<=n;k++)o.push([x+k*w/n,y+(k%2?-8:0)]);for(let k=n;k>=0;k--)o.push([x+k*w/n,y+h+(k%2?8:0)]);return PL(o,false)},
  pad:(x,y,w,h)=>wavy(x,y,w,h,8,56,true),
  keys:(x,y,w,h)=>{const o=[[x,y],[x+w,y]];for(let a=-90;a<=90;a+=10){const r=a*Math.PI/180;o.push([x+w-Math.cos(r)*0-(-0),y])}o.length=2;
    o.push([x+w,y+h/2-18]);for(let a=-90;a<=90;a+=12){const r=a*Math.PI/180;o.push([x+w-Math.cos(r)*18,y+h/2+Math.sin(r)*18])}o.push([x+w,y+h],[x,y+h],[x,y+h/2+18]);for(let a=90;a>=-90;a-=12){const r=a*Math.PI/180;o.push([x+Math.cos(r)*18,y+h/2+Math.sin(r)*18])}return PL(o,false)}},
 3:{ /* open brackets */
  bass:(x,y,w,h)=>[0,6].map(i=>{const L=36,a=x+i,b=y+i,c=x+w-i,d=y+h-i;return OPEN([[a,b+L],[a,b],[a+L,b]])+OPEN([[c-L,b],[c,b],[c,b+L]])+OPEN([[a,d-L],[a,d],[a+L,d]])+OPEN([[c-L,d],[c,d],[c,d-L]])}).join(""),
  synth:(x,y,w,h)=>OPEN([[x,y],[x+w,y]])+OPEN([[x,y+h],[x+w,y+h]])+[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([a,b])=>PL([[a-8,b],[a,b-8],[a+8,b],[a,b+8]],false)).join(""),
  pad:(x,y,w,h)=>"M"+(x+22)+" "+y+"Q"+(x-14)+" "+(y+h/2)+" "+(x+22)+" "+(y+h)+"M"+(x+w-22)+" "+y+"Q"+(x+w+14)+" "+(y+h/2)+" "+(x+w-22)+" "+(y+h),
  keys:(x,y,w,h)=>{let d=OPEN([[x,y],[x+w,y]])+OPEN([[x,y+h],[x+w,y+h]]);for(let k=0;k<=w;k+=26){d+="M"+(x+k)+" "+(y+h)+"v-16"}for(let k=0;k<=w;k+=26){d+="M"+(x+k)+" "+y+"v10"}return d}}
};


/* ---- shape library for the picker (V) ---- */
const PLJ=(p,a)=>"M"+p.map(q=>(q[0]+Jt(a)).toFixed(1)+" "+(q[1]+Jt(a)).toFixed(1)).join("L")+"Z";
const D=fn=>(w,h,o=0)=>PL(fn(w-2*o,h-2*o).map(p=>[p[0]+o,p[1]+o]),false);
const perim=(w,h,fw,fh)=>{const o=[],st=3;
  for(let x=0;x<=w;x+=st)o.push([x,fw(x,w)]);for(let x=0;x<=h;x+=st)o.push([w-fh(x,h),x]);
  for(let x=0;x<=w;x+=st)o.push([w-x,h-fw(x,w)]);for(let x=0;x<=h;x+=st)o.push([fh(x,h),h-x]);return o};
const tri=(x,p,a)=>a*(1-Math.abs(((x%p)/p)*2-1));
const per=(x,L,p)=>L/Math.max(1,Math.round(L/p));
const spikes=(p,a)=>(x,L)=>-tri(x,per(x,L,p),a);
const stampF=(p,r)=>(x,L)=>{const q=per(x,L,p),u=(x%q)/q;return r*Math.abs(Math.sin(u*Math.PI))};
const cloudF=(p,a)=>(x,L)=>{const q=per(x,L,p),u=(x%q)/q;return -a*Math.abs(Math.sin(u*Math.PI))};
const rrP=(w,h,r)=>{r=Math.max(2,Math.min(r,w/2,h/2));const o=[],n=8,c=[[w-r,r,-90],[w-r,h-r,0],[r,h-r,90],[r,r,180]];
  c.forEach(([cx,cy,a0])=>{for(let k=0;k<=n;k++){const a=(a0+90*k/n)*Math.PI/180;o.push([cx+r*Math.cos(a),cy+r*Math.sin(a)])}});return dens(o,40)};
const sup=(w,h,n)=>{const o=[];for(let i=0;i<110;i++){const t=i/110*Math.PI*2,c=Math.cos(t),s2=Math.sin(t);o.push([w/2+w/2*Math.sign(c)*Math.pow(Math.abs(c),2/n),h/2+h/2*Math.sign(s2)*Math.pow(Math.abs(s2),2/n)])}return o};
const blobP=(w,h)=>sup(w,h,3.1).map((p,i)=>{const t=i/110*Math.PI*2,k=1+.025*Math.sin(3*t+.8)+.02*Math.sin(5*t+2);return [w/2+(p[0]-w/2)*k,h/2+(p[1]-h/2)*k]});
const tornF=()=>{const ph=rnd()*9;return x=>(Math.sin(x*.9+ph)+Math.sin(x*2.3+1)+Math.sin(x*.37))*2.4+(rnd()-.5)*3.5+4};
const stairs=(w,h)=>{const tl=[[0,30],[10,30],[10,20],[20,20],[20,10],[30,10],[30,0]],r=tl.slice().reverse();
  return dens([...tl,...r.map(p=>[w-p[0],p[1]]).slice(0),...tl.map(p=>[w-p[0],h-p[1]]).reverse().reverse(),...r.map(p=>[p[0],h-p[1]])].filter(Boolean),20)};
const cornerArc=(cx,cy,a0,a1)=>{const o=[];for(let k=0;k<=8;k++){const a=(a0+(a1-a0)*k/8)*Math.PI/180;o.push([cx+14*Math.cos(a),cy+14*Math.sin(a)])}return o};
const coupon=(w,h)=>[[14,0],[w-14,0],...cornerArc(w,0,180,90),[w,h-14],...cornerArc(w,h,270,180),[14,h],...cornerArc(0,h,0,-90),[0,14],...cornerArc(0,0,90,0)];
const ln=(a,b)=>"M"+(a[0]+Jt(2)).toFixed(1)+" "+(a[1]+Jt(2)).toFixed(1)+"L"+(b[0]+Jt(2)).toFixed(1)+" "+(b[1]+Jt(2)).toFixed(1);
const rect=(w,h)=>dens([[0,0],[w,0],[w,h],[0,h]],50);
const SHP=[
 {n:"wavy double",sel:1,f:(w,h)=>SHAPES[1].pad(0,0,w,h)+SHAPES[1].pad(7,7,w-14,h-14)},
 {n:"thorn pillow",sel:1,f:(w,h)=>{const sp=8,c=16,j=()=>(rnd()-.5)*2.6;const P=[[c,0],[w*.35,j()],[w*.7,j()],[w-c,0],[w+sp,-sp],[w,c],[w+j(),h*.35],[w+j(),h*.7],[w,h-c],[w+sp,h+sp],[w-c,h],[w*.65,h+j()],[w*.3,h+j()],[c,h],[-sp,h+sp],[0,h-c],[j(),h*.65],[j(),h*.3],[0,c],[-sp,-sp]];return "M"+P.map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join("L")+"Z"}},
 {n:"ticket notches",sel:1,f:(w,h)=>SHAPES[2].keys(0,0,w,h)},
 {n:"zigzag receipt",sel:1,f:(w,h)=>SHAPES[2].synth(0,0,w,h)},
 {n:"cut corners",sel:1,f:(w,h)=>SHAPES[1].synth(0,0,w,h)},
 {n:"notched block",sel:1,f:(w,h)=>SHAPES[1].bass(0,0,w,h)},
 {n:"chamfer octagon",f:(w,h)=>SHAPES[2].bass(0,0,w,h)},
 {n:"spike teeth all round",f:D((w,h)=>perim(w,h,spikes(16,9),spikes(16,9)))},
 {n:"sketch double pass",f:(w,h)=>PLJ(dens([[0,0],[w,0],[w,h],[0,h]],40),3.4)+PLJ(dens([[3,4],[w+2,-1],[w-2,h+3],[-2,h-2]],40),3.4)},
 {n:"rounded",f:D((w,h)=>rrP(w,h,30))},
 {n:"rounded double",f:(w,h)=>D((a,b)=>rrP(a,b,32))(w,h,0)+D((a,b)=>rrP(a,b,22))(w,h,8)},
 {n:"pill",f:D((w,h)=>rrP(w,h,90))},
 {n:"squircle",f:D((w,h)=>sup(w,h,4))},
 {n:"organic blob",f:D(blobP)},
 {n:"torn paper",f:D((w,h)=>{const t=tornF(),u=tornF();return perim(w,h,t,()=>0).map((p,i,a)=>p)})},
 {n:"stamp edge",f:D((w,h)=>perim(w,h,stampF(24,7),stampF(24,7)))},
 {n:"double chamfer",f:(w,h)=>SHAPES[2].bass(0,0,w,h)+SHAPES[2].bass(8,8,w-16,h-16)},
 {n:"pixel stairs",f:D(stairs)},
 {n:"long spike corners",f:D((w,h)=>dens([[14,0],[w-14,0],[w+18,-18],[w,14],[w,h-14],[w+18,h+18],[w-14,h],[14,h],[-18,h+18],[0,h-14],[0,14],[-18,-18]],40))},
 {n:"taped corners",f:(w,h)=>PL(rect(w,h),false)+[[[-6,26],[26,-6],[40,8],[8,40]],[[w+6,h-26],[w-26,h+6],[w-40,h-8],[w-8,h-40]]].map(t=>PL(t,false)).join("")},
 {n:"overshoot lines",f:(w,h)=>ln([-16,2],[w+10,-1])+ln([w-1,-14],[w+3,h+12])+ln([w+14,h-2],[-10,h+2])+ln([2,h+16],[-2,-10])},
 {n:"offset shadow box",f:(w,h)=>PL(rect(w-12,h-12),false)+"M"+[[12,12],[w,12],[w,h],[12,h]].map(p=>p.join(" ")).join("L")+"Z"},
 {n:"speech bubble",f:(w,h)=>PL(rrP(w,h-18,24),false)+ln([34,h-18],[22,h+2])+ln([22,h+2],[64,h-18])},
 {n:"long hexagon",f:D((w,h)=>dens([[34,0],[w-34,0],[w,h/2],[w-34,h],[34,h],[0,h/2]],40))},
 {n:"gravestone double",f:(w,h)=>{const g=(a,b)=>{const o=[];for(let t=0;t<=1.001;t+=.04)o.push([a*t,46*(1-Math.sin(Math.PI*Math.min(1,t)))*(1)+0]);const m=[];for(let t=0;t<=1.001;t+=.04){const u=Math.min(1,t);m.push([a*u,46-46*Math.sin(Math.PI*u)])}return dens([...m,[a,b],[0,b]],40)};return D(g)(w,h,0)+D(g)(w,h,7)}},
 {n:"big cloud bumps",f:(w,h)=>D((a,b)=>perim(a,b,cloudF(80,15),cloudF(80,15)))(w,h,17)},
 {n:"explosion edge",f:D((w,h)=>{const e=(x,L)=>{const q=per(x,L,17),k=Math.floor(x/q+.001);return -tri(x,q,5+(k*37)%11)};return perim(w,h,e,e)})},
 {n:"dashed rounded",dash:1,f:D((w,h)=>rrP(w,h,26))},
 {n:"triple line",f:(w,h)=>[0,6,12].map(o=>D((a,b)=>rrP(a,b,28-o))(w,h,o)).join("")},
 {n:"coupon corners",f:D(coupon)},
 {n:"price tag",f:D((w,h)=>dens([[0,0],[w-40,0],[w,h/2],[w-40,h],[0,h]],40))},
 {n:"zigzag all round",f:(w,h)=>{const zz=(x,L)=>{const q=per(x,L,18);return (tri(x,q,1)*2-1)*7};return D((a,b)=>perim(a,b,zz,zz))(w,h,9)}},
 {n:"zigzag double",f:(w,h)=>{const zz=(x,L)=>{const q=per(x,L,14);return (tri(x,q,1)*2-1)*3.5};return D((a,b)=>perim(a,b,zz,zz))(w,h,5)+D((a,b)=>perim(a,b,zz,zz))(w,h,12)}},
 {n:"sawtooth ramp",f:(w,h)=>{const sw=(x,L)=>{const q=per(x,L,20);return -((x%q)/q)*9};return D((a,b)=>perim(a,b,sw,sw))(w,h,10)}},
 {n:"scribble double",f:(w,h)=>PLJ(rrP(w-14,h-14,26).map(q=>[q[0]+7,q[1]+7]),3.2)+PLJ(rrP(w-14,h-14,20).map(q=>[q[0]+9,q[1]+5]),3.2)},
 {n:"double blob",f:(w,h)=>D(blobP)(w,h,6)+D(blobP)(w,h,14)},
 {n:"mid spikes",f:(w,h)=>{const x0=12,y0=12,x1=w-12,y1=h-12,mx=w/2,my=h/2;return PL([[x0,y0],[mx-12,y0],[mx,y0-11],[mx+12,y0],[x1,y0],[x1,my-12],[x1+11,my],[x1,my+12],[x1,y1],[mx+12,y1],[mx,y1+11],[mx-12,y1],[x0,y1],[x0,my+12],[x0-11,my],[x0,my-12]])}},
 {n:"scallop stamp",f:(w,h)=>D((a,b)=>perim(a,b,cloudF(26,6),cloudF(26,6)))(w,h,9)},
 {n:"diamond bites",f:(w,h)=>{const mx=w/2,my=h/2;return PL([[0,0],[mx-15,0],[mx,13],[mx+15,0],[w,0],[w,my-15],[w-13,my],[w,my+15],[w,h],[mx+15,h],[mx,h-13],[mx-15,h],[0,h],[0,my+15],[13,my],[0,my-15]])}},
 {n:"drips",f:(w,h)=>{const g=x=>[.2,.55,.82].reduce((s,c)=>s+17*Math.exp(-Math.pow((x-c*w)/11,2)),0),o=[[0,0],[w,0]];for(let x=w;x>=0;x-=6)o.push([x,h-20+g(x)]);return PL(o,false)}},
 {n:"banner waves",f:(w,h)=>{const t=[],b=[];for(let x=0;x<=w;x+=5){t.push([x,6+5*Math.sin(x/15)]);b.push([w-x,h-6-5*Math.sin((w-x)/15+1.4)])}const o=[...t,...b];const t2=[],b2=[];for(let x=14;x<=w-14;x+=5){t2.push([x,13+3.5*Math.sin(x/15+1)]);b2.push([w-x,h-13-3.5*Math.sin((w-x)/15+2.4)])}return PL(o,false)+PL([...t2,...b2],false)}},
 {n:"side teeth",f:(w,h)=>{const e=(x,L)=>0,s=(x,L)=>{const q=per(x,L,24);return -tri(x,q,11)};return D((a,b)=>perim(a,b,e,s))(w,h,12)}},
 {n:"tilted triple",f:(w,h)=>[-1.6,.8,2.1].map((deg,k)=>{const r=deg*Math.PI/180,cx=w/2,cy=h/2,ins=8+k*3;return PL(rrP(w-2*ins,h-2*ins,16).map(q=>{const x=q[0]+ins-cx,y=q[1]+ins-cy;return [cx+x*Math.cos(r)-y*Math.sin(r),cy+x*Math.sin(r)+y*Math.cos(r)]}),false)}).join("")}
];

/* ---- GLOBAL category -> shape map (Eman 26 Nov): same category = same shape on every pack and page.
   Lead / chip / pluck / arp / stab all count as "synth". Packs with other categories get their own shape from EXTRA (stable by name). */
var CK_GROUP={LEAD:"synth",LEADS:"synth",CHIP:"synth",PLUCK:"synth",PLUCKS:"synth",ARP:"synth",ARPS:"synth",STAB:"synth",STABS:"synth",SYNTH:"synth",
  BASS:"bass","808":"bass",SUB:"bass",
  PAD:"pad",PADS:"pad",TEXTURE:"pad",TEXTURES:"pad",ATMOS:"pad",
  KEYS:"keys",KEY:"keys",BELL:"keys",BELLS:"keys",PIANO:"keys",CHORD:"keys",CHORDS:"keys",
  VOX:"vox",VOCAL:"vox",VOCALS:"vox",
  FX:"fx",SFX:"fx",RISER:"fx",RISERS:"fx",IMPACT:"fx"};
var CK_SHAPE={
  bass:(w,h)=>SHAPES[1].synth(0,0,w,h),                       /* 05 cut corners */
  synth:(w,h)=>SHAPES[2].synth(0,0,w,h),                      /* 04 zigzag receipt */
  pad:(w,h)=>SHAPES[1].pad(0,0,w,h)+SHAPES[1].pad(7,7,w-14,h-14), /* 01 wavy double */
  keys:(w,h)=>SHAPES[2].keys(0,0,w,h),                        /* 03 ticket notches */
  vox:(w,h)=>{const sp=8,c=16,j=()=>(rnd()-.5)*2.6;const P=[[c,0],[w*.35,j()],[w*.7,j()],[w-c,0],[w+sp,-sp],[w,c],[w+j(),h*.35],[w+j(),h*.7],[w,h-c],[w+sp,h+sp],[w-c,h],[w*.65,h+j()],[w*.3,h+j()],[c,h],[-sp,h+sp],[0,h-c],[j(),h*.65],[j(),h*.3],[0,c],[-sp,-sp]];return "M"+P.map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join("L")+"Z"}, /* 02 thorn pillow */
  fx:(w,h)=>SHAPES[1].bass(0,0,w,h)                           /* 06 notched block */
};
var CK_EXTRA=[(w,h)=>SHAPES[2].bass(0,0,w,h),(w,h)=>SHAPES[3].bass(0,0,w,h),(w,h)=>SHAPES[1].keys(0,0,w,h),(w,h)=>SHAPES[3].synth(0,0,w,h)];
function ckGroup(k){k=String(k||"").toUpperCase().trim();return CK_GROUP[k]||CK_GROUP[k.replace(/S$/,"")]||null}
var CK_SRV=null,CK_DONE=false;
function ckHas(l){return !!(l&&((l.ck&&Object.keys(l.ck).length)||(l.ckShapes&&l.ckShapes.length)))}
function ckLookObj(){var adm=false;try{adm=ckAdm()}catch(e){}
  try{if(window.ADM){var AL=window.ADM.look=window.ADM.look||{};if(CK_SRV&&ckHas(CK_SRV)&&!ckHas(AL)){if(CK_SRV.ck)AL.ck=JSON.parse(JSON.stringify(CK_SRV.ck));if(CK_SRV.ckShapes&&!(AL.ckShapes&&AL.ckShapes.length))AL.ckShapes=CK_SRV.ckShapes.slice()}}}catch(e){}
  try{if(adm&&window.ADM&&window.ADM.look)return window.ADM.look}catch(e){}
  if(CK_DONE&&CK_SRV)return CK_SRV;
  try{if(typeof LOOK!=="undefined"&&LOOK&&ckHas(LOOK))return LOOK}catch(e){}
  try{if(window.ADM&&window.ADM.look)return window.ADM.look}catch(e){}
  try{if(typeof LOOK!=="undefined"&&LOOK)return LOOK}catch(e){}
  try{return (window.__CKD&&window.__CKD.look)||{}}catch(e){}return {}}
/* customers: fetch the saved category settings ourselves, do not depend on the shop script handing them over */
(function(){var fin=function(){CK_DONE=true;try{ckSig="";ckScan()}catch(e){}};try{(window.__ckP||fetch("/api/products?lite=1&ck="+Date.now(),{credentials:"same-origin",cache:"no-store"}).then(function(r){return r&&r.ok?r.json():null}))/* speed 27 Nov: reuse the page's own (small) product list; it has the same look settings. Was a 2nd full 1 MB download */.then(function(d){var l=d&&(d.look||(d.D&&d.D.look)||(d.data&&d.data.look));if(l)CK_SRV=l;try{if(window.ADM&&l&&ckHas(l)){var AL=window.ADM.look=window.ADM.look||{};if(!ckHas(AL)){if(l.ck)AL.ck=JSON.parse(JSON.stringify(l.ck));if(l.ckShapes)AL.ckShapes=l.ckShapes.slice()}}}catch(e){}fin()}).catch(fin);setTimeout(function(){if(!CK_DONE)fin()},2500)}catch(e){CK_DONE=true}})();
function ckGKey(k){return String(k||"").toUpperCase().trim().replace(/([^S])S$/,"$1")}
var CK_ALIAS={SYNTH:"LEAD"};
function ckCfg(k){var L=ckLookObj(),g=ckGKey(k);return (L.ck&&(L.ck[g]||(CK_ALIAS[g]&&L.ck[CK_ALIAS[g]])))||{}}
var CK_DEFIDX={bass:4,synth:3,pad:0,keys:2,vox:1,fx:5},CK_ORDER=["bass","synth","pad","keys","vox","fx"];
/* ONLY Eman's shapes: the 6 marked "selected" (01-06) + every number he marked green in the clean-test picker (localStorage ck-shape-marks, copied to the server by the admin) */
function ckMarks(){var a=[];try{a=JSON.parse(localStorage.getItem("ck-shape-marks")||"[]")}catch(e){}var s=(ckLookObj().ckShapes)||[];return a.concat(s).filter(function(n,i,x){return n>=1&&n<=SHP.length&&x.indexOf(n)===i}).sort(function(p,q){return p-q})}
function ckPicks(){var m=ckMarks(),o=m.slice();[1,2,3,4,5,6].forEach(function(n){if(o.indexOf(n)<0)o.push(n)});var l=o.map(function(n){return n-1}),ex=[];for(var xi=31;xi<SHP.length;xi++)if(l.indexOf(xi)<0)ex.push(xi);return {marks:m,list:l,all:l.concat(ex)}}
var CK_CATORDER=["SYNTH","PLUCK","BASS","PAD","KEY","FX","VOX","KICK","SNARE","HAT","PERC","808","LEAD","CHIP","ARP","STAB","TEXTURE","BELL","SYNTH","CHORD","CHOIR","SAW","FLUTE","HOOVER","DRONE","SONG","KICK","SNARE","CLAP","HAT","OPEN","PERC","LOOP","RIM","CRASH","SHAKER","CYMBAL","FOLEY","CHIME","ROLL","TOM","RIDE","FILL","DRUM","GUITAR","BRASS","ORGAN","PIANO","STRINGS"];
function ckDefIdx(k){var p=ckPicks().list,g=ckGKey(k),i=CK_CATORDER.indexOf(g);if(i<0){i=0;for(var q=0;q<g.length;i=(i*31+g.charCodeAt(q++))>>>0);i=CK_CATORDER.length+i}return p[i%p.length]}
function ckShapeFor(k){var c=ckCfg(k),pk=ckPicks().all;if(c.shape==="none")return function(){return ""};if(c.shape!=null&&SHP[c.shape]&&pk.indexOf(c.shape)>=0)return SHP[c.shape].f;var di=ckDefIdx(k);if(di!=null&&SHP[di])return SHP[di].f;var g=ckGroup(k);if(g)return CK_SHAPE[g];var h=0,s=String(k||"").toUpperCase();for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return CK_EXTRA[h%CK_EXTRA.length]}
window.CK_SHP=SHP;window.CK_CATSHAPE={group:CK_GROUP,shapes:CK_SHAPE,extra:CK_EXTRA,shapeFor:ckShapeFor};

/* ---- audio: remember the page's player so the cards can show time + status ---- */
var CK_AUDIO=null;try{var op0=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){CK_AUDIO=this;return op0.apply(this,arguments)}}catch(e){}
var ckFmt=function(s){s=Math.max(0,s|0);return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
var CK_DUR={};
function ckDur(src,cb){if(CK_DUR[src]!==undefined){cb(CK_DUR[src]);return}
  var sm=String(src||"").match(/#t=([\d.]+),([\d.]+)$/);if(sm){CK_DUR[src]=Math.max(0,sm[2]-sm[1]);cb(CK_DUR[src]);return}   /* speed 27 Nov: a sprite slice knows its own length; no 11-17 MB pack file opened just to read a duration */
  ckDurQ.push([src,cb]);ckDurRun()}
/* speed 27 Nov: card lengths are read 2 at a time after the page has loaded (was ~60 audio files opened at once while the page was still loading) */
var ckDurQ=[],ckDurN=0,ckDurGo=document.readyState==="complete";if(!ckDurGo)addEventListener("load",function(){ckDurGo=true;ckDurRun();ckDurRun()});
function ckDurRun(){if(!ckDurGo||ckDurN>=2||!ckDurQ.length)return;var j=ckDurQ.shift(),src=j[0],cb=j[1];if(CK_DUR[src]!==undefined){cb(CK_DUR[src]);return ckDurRun()}ckDurN++;var done=function(){ckDurN--;ckDurRun()};
  try{var a=new Audio();a.preload="metadata";a.addEventListener("loadedmetadata",function(){CK_DUR[src]=a.duration||0;cb(CK_DUR[src]);a.removeAttribute("src");a.load();done()});a.addEventListener("error",function(){CK_DUR[src]=0;done()});a.src=src}catch(e){done()}}

/* ---- build ---- */
var CK_N=0;
function ckPrefix(){var m=location.pathname.match(/^\/pack\/([^/?#]+)/),s=m?decodeURIComponent(m[1]):(window.CS_PACK||new URLSearchParams(location.search).get("id")||"pack");
  var w=String(s).split("-").filter(function(x){return x&&!/^(i{1,3}|iv|v|vi{0,3}|\d+)$/.test(x)});return "CK-"+(w.map(function(x){return x[0]}).join("").toUpperCase().slice(0,3)||"PK")}
function ckFrame(btn){var f=btn.querySelector(".ck-fr");if(!f)return;var w=btn.clientWidth,h=btn.clientHeight;if(!w||!h)return;
  fs=7+(+btn.dataset.ck||0)*13;var c=ckCfg(btn.dataset.ckcat),fn=ckShapeFor(btn.dataset.ckcat),dash=false;try{var pk2=ckPicks().all,ix=(c.shape!=null&&pk2.indexOf(c.shape)>=0)?c.shape:ckDefIdx(btn.dataset.ckcat);dash=ix!=null&&SHP[ix]&&SHP[ix].dash}catch(e){}f.innerHTML='<path'+(dash?' class="dash"':"")+' d="'+fn(w,h)+'"/>'}
var ckRO=window.ResizeObserver?new ResizeObserver(function(es){es.forEach(function(e){ckFrame(e.target)})}):null;
function ckCard(btn,key,typeTxt){
  if(btn.dataset.ckdone)return;btn.dataset.ckdone=1;var i=CK_N++;btn.dataset.ck=i;btn.dataset.ckcat=key;
  var mt=(btn.querySelector(".mt")||{}).textContent||"",p=mt.split("·"),bpm=parseInt(p[0],10),ky=(p[1]||"").trim().toUpperCase();
  var nm=btn.querySelector(".nm"),pre=typeTxt.toLowerCase()+" - ";
  if(nm){try{var tw=document.createTreeWalker(nm,NodeFilter.SHOW_TEXT),tn;while((tn=tw.nextNode())){if(!tn.nodeValue.trim())continue;var re=new RegExp("^\\s*"+typeTxt.replace(/[^a-z0-9]/gi,"")+"s?\\b\\s*","i");if(re.test(tn.nodeValue)&&!nm.querySelector(".tc"))tn.nodeValue=tn.nodeValue.replace(re,"");break}}catch(e){}nm.setAttribute("data-ck",pre)}
  var fr=document.createElementNS("http://www.w3.org/2000/svg","svg");fr.setAttribute("class","ck-fr");fr.appendChild(document.createElementNS("http://www.w3.org/2000/svg","path"));btn.insertBefore(fr,btn.firstChild);
  var top=document.createElement("span");top.className="ck-top";
  top.innerHTML='<i class="ck-chip">'+ckPrefix()+"-"+String(i+1).padStart(3,"0")+'</i><svg class="ck-ic" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linejoin="round" stroke-linecap="round">'+ICONS[i%ICONS.length]+'</svg>';
  btn.insertBefore(top,nm||null);
  var meta=document.createElement("span");meta.className="ck-meta";meta.innerHTML="<b>&gt; "+typeTxt+"</b><b>"+(bpm?bpm+" BPM":"")+(bpm&&ky?" / ":"")+ky+"</b>";
  var wf=btn.querySelector("canvas.wf");btn.insertBefore(meta,wf||null);
  var ts=document.createElement("span");ts.className="ck-ts";ts.innerHTML='<i class="ck-tm">0:00 / 0:00</i><i class="ck-st">STATUS: &gt; IDLE</i>';meta.appendChild(ts);
  ckDur(btn.dataset.src,function(d){if(!btn.classList.contains("on"))ts.firstChild.textContent="0:00 / "+ckFmt(d)});
  if(ckRO)ckRO.observe(btn);ckFrame(btn)}
function ckMix(hex,t){var m=/^#([0-9a-f]{6})$/i.exec(hex||"");if(!m)return hex;var n=parseInt(m[1],16),r=n>>16,g=(n>>8)&255,b=n&255,k=[14,13,18];return "#"+[r,g,b].map(function(v,i){return ("0"+Math.round(v*(1-t)+k[i]*t).toString(16)).slice(-2)}).join("")}
function ckApplySec(sec){var c=ckCfg(sec.getAttribute("data-k")||""),ln=c.col||"",tt=c.tcol||"";
  if(ln)sec.style.setProperty("--ck-line",ln);else sec.style.removeProperty("--ck-line");
  if(tt)sec.style.setProperty("--ck-title",tt);else sec.style.removeProperty("--ck-title");
  sec.__ckc=ln||"";sec.__ckcd=ln?ckMix(ln,.3):"";sec.__ckw=+c.wave||0}
var ckSig="";
function ckSigNow(){try{return JSON.stringify(ckLookObj().ck||{})+"|"+ckPicks().list.join(",")}catch(e){return ""}}

/* ---- top preview card chips: colour of their own category, live ---- */
var CK_K2G={LEAD:"SYNTH",SYNTH:"SYNTH",SAW:"SYNTH",HOOVER:"SYNTH",CHIP:"SYNTH",FLUTE:"SYNTH",PLUCK:"PLUCK",ARP:"PLUCK",STAB:"PLUCK",BASS:"BASS","808":"BASS",SUB:"BASS",PAD:"PAD",DRONE:"PAD",CHOIR:"PAD",KEY:"KEYS",KEYS:"KEYS",CHORD:"KEYS",BELL:"KEYS",CHIME:"KEYS",PIANO:"KEYS",TEXTURE:"FX",FX:"FX",SFX:"FX",RISER:"FX",IMPACT:"FX",VOX:"VOX",VOCAL:"VOX",KICK:"KICK",SNARE:"SNARE",CLAP:"SNARE",HAT:"HAT",OPEN:"HAT",CRASH:"HAT",CYMBAL:"HAT",ROLL:"HAT",SHAKER:"HAT",PERC:"PERC",RIM:"PERC",FOLEY:"PERC"};
function ckChips(){var ks=document.querySelectorAll(".cs-pv.cs-card .pc-k");for(var i=0;i<ks.length;i++){var w=ckGKey(ks[i].textContent),g=CK_K2G[w]||w,c=ckCfg(g).col;if(c)ks[i].style.setProperty("--pck",c);else ks[i].style.removeProperty("--pck")}}

/* ---- per-pack category order (drag list in the admin editor). Saved at look.ck._ORDER[packId] so it rides the same protected save. ---- */
function ckPackId(){var m=document.getElementById("opMag");return (m&&m.dataset.id)||(location.pathname.match(/^\/pack\/([^/?#]+)/)||[])[1]||window.CS_PACK||"pack"}
function ckOrderNow(){try{var L=ckLookObj(),o=L.ck&&L.ck._ORDER;return (o&&o[ckPackId()])||null}catch(e){return null}}
function ckApplyOrder(){var mag=document.getElementById("opMag"),od=ckOrderNow();if(!mag)return;
  var secs=[].slice.call(mag.querySelectorAll(".op-cat")).filter(function(s){return s.parentNode===mag});if(secs.length<2)return;
  secs.forEach(function(s,i){if(s.dataset.ck0==null)s.dataset.ck0=i});
  var rank=function(s){if(!od||!od.length)return +s.dataset.ck0;var i=od.indexOf(s.getAttribute("data-k"));return i<0?1000+(+s.dataset.ck0):i};
  var sorted=secs.slice().sort(function(a,b){return rank(a)-rank(b)});var same=true;for(var i=0;i<secs.length;i++)if(secs[i]!==sorted[i]){same=false;break}if(same)return;
  var marks=secs.map(function(s){var m=document.createComment("");s.parentNode.insertBefore(m,s);return m});
  sorted.forEach(function(s,i){marks[i].parentNode.insertBefore(s,marks[i])});marks.forEach(function(m){m.remove()})}
function ckOrderList(){var mag=document.getElementById("opMag");if(!mag)return "";
  var secs=[].slice.call(mag.querySelectorAll(".op-cat")).filter(function(s){return s.parentNode===mag});if(secs.length<2)return "";
  return '<div class="lb">Order on this pack (drag)</div><div class="odl">'+secs.map(function(s){var nm=((s.querySelector(".ck-ch b")||{}).textContent||s.getAttribute("data-k")||"").toUpperCase(),n=s.querySelectorAll(".pv>button").length;return '<div class="od" draggable="true" data-k="'+(s.getAttribute("data-k")||"").replace(/"/g,"")+'"><i>&#8942;&#8942;</i><span>'+nm+'</span><b>'+n+'</b></div>'}).join("")+'</div><div class="row"><button data-oreset>Reset order</button></div>'}
function ckOrderBind(el){var box=el.querySelector(".odl");if(!box)return;var drag=null;
  box.addEventListener("dragstart",function(e){drag=e.target.closest(".od");if(!drag)return;drag.classList.add("dg");try{e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",drag.dataset.k)}catch(x){}});
  box.addEventListener("dragover",function(e){if(!drag)return;e.preventDefault();var t=e.target.closest(".od");if(!t||t===drag)return;var r=t.getBoundingClientRect(),after=e.clientY>r.top+r.height/2;box.insertBefore(drag,after?t.nextSibling:t)});
  var done=function(){if(!drag)return;drag.classList.remove("dg");drag=null;var arr=[].map.call(box.querySelectorAll(".od"),function(x){return x.dataset.k});ckSet("_ORDER",ckPackId(),arr)};
  box.addEventListener("drop",function(e){e.preventDefault();done()});box.addEventListener("dragend",done)}
function ckRefresh(){try{ckPvKey="";window.ckPvApply&&window.ckPvApply()}catch(e){}ckChips();ckApplyOrder();document.querySelectorAll("#opMag .op-cat").forEach(ckApplySec);document.querySelectorAll("#opMag .pv>button[data-ckdone]").forEach(ckFrame);if(typeof window.ckApplyLook==="function")try{window.ckApplyLook(ckLookObj())}catch(e){}}
function ckSection(sec){
  var key=sec.getAttribute("data-k")||"",box=sec.querySelector(".op-box"),nm=(box?box.textContent.split("·")[0]:key).trim(),n=sec.querySelectorAll(".pv>button").length;
  if(!sec.querySelector(".ck-ch")){var h=document.createElement("div");h.className="ck-ch";h.innerHTML="<b>"+nm.toLowerCase()+"</b><span>"+n+(sec.getAttribute("data-drum")?" SAMPLE":" PRESET")+(n===1?"":"S")+"</span>";sec.insertBefore(h,sec.firstChild)}
  var typeTxt=(key||nm).replace(/([^S])S$/,"$1");
  sec.querySelectorAll(".pv>button").forEach(function(b){var tc=b.querySelector(".nm .tc"),w="";if(!tc){var n0=b.querySelector(".nm");w=n0?(n0.textContent||"").trim().split(/\s+/)[0].replace(/[^A-Za-z0-9]/g,""):"";w=w.replace(/([^sS])s$/,"$1");if(!/^[A-Za-z0-9]{2,}$/.test(w))w=""}ckCard(b,key||nm,(tc?tc.textContent:(w||typeTxt)).trim()||typeTxt)});
}
var ckBusy=0;
function ckScan(){if(ckBusy)return;ckBusy=1;try{try{ckChips();ckApplyOrder();window.ckPvApply()}catch(e){}
  var de=document.documentElement;if(!de.classList.contains("opium2")){return}
  var secs=document.querySelectorAll("#opMag .op-cat");if(!secs.length)return;
  de.classList.add("ck-cards");de.classList.toggle("ck-adm",ckAdm());ckSyncMarks();ckRestore();secs.forEach(ckSection);var sg=ckSigNow();if(sg!==ckSig){ckSig=sg;ckRefresh()}if(CK_DONE||ckAdm())requestAnimationFrame(function(){de.classList.add("ck-ready")})}finally{ckBusy=0}}

/* ---- 5 waveform designs per category (called from the canvas fill hook in top.js) ---- */
var CK_WNAMES=["Lines","Bars","Smooth","Outline","Floor peaks"];
/* thin-pen zig-zag inside the Outline waveform (Eman 27 Nov). While a sound plays the pen draws behind the marker. When it stops or pauses, what was drawn stays a moment and then fades away. A new play starts a new drawing at once while the old one keeps fading. Nothing is saved. env(x) = half height of the wave at x; redraw() repaints this waveform while idle */
var CK_SCR={};
window.ckScribble=function(g,env,mid,W,H,key,f,col,redraw){var S=CK_SCR[key]||(CK_SCR[key]={L:[],live:null,raf:0}),now=performance.now();
  if(S.live&&(f==null||f<S.live.max-.04)){S.live.stop=now;S.live=null}                       /* stopped, paused or restarted */
  if(f!=null&&f>0&&W>0){var cu=S.live;
    if(!cu){cu=S.live={pts:[],x:f*W,max:0,up:Math.random()<.5?1:-1,sd:1+Math.floor(Math.random()*2147483000),stop:0};S.L.push(cu)}
    var tx=f*W,r=function(){cu.sd=(cu.sd*16807)%2147483647;return cu.sd/2147483647};
    if(tx-cu.x>W*.12)cu.x=tx;                                                             /* a seek or a stalled frame: jump, never scribble over the gap */
    while(cu.x<tx){var h=Math.max(1.2,env(cu.x)*(.78+r()*.2));cu.pts.push([cu.x/W,cu.up*h/H]);cu.up=-cu.up;cu.x+=3.4+r()*3.6}
    if(f>cu.max)cu.max=f}
  S.L=S.L.filter(function(L){return !L.stop||now-L.stop<4300});
  if(S.L.length){g.save();g.strokeStyle=col;g.lineCap="round";g.lineJoin="round";g.lineWidth=.9;
    S.L.forEach(function(L){if(L.pts.length<2)return;var a=.85;if(L.stop){var t=now-L.stop;a=t<900?.85:.85*Math.max(0,1-(t-900)/3400)}g.globalAlpha=a;g.beginPath();L.pts.forEach(function(p,i){var x=p[0]*W,y=mid+p[1]*H;if(i)g.lineTo(x,y);else g.moveTo(x,y)});g.stroke()});
    g.restore()}
  if(redraw&&!S.raf&&S.L.some(function(L){return L.stop})){S.raf=1;var tick=function(){try{redraw()}catch(e){}if(S.L.some(function(L){return L.stop})||S.live)requestAnimationFrame(tick);else S.raf=0};requestAnimationFrame(tick)}};
/* the marker position the site paints on the card (works for sprite slices and short samples too) */
(function(){var tr=0;(function wrap(){var d=window.drawWave;if(typeof d==="function"){if(d.__ckph)return;var f=function(btn,ph){try{if(btn)btn.__ph=ph}catch(e){}return d.apply(this,arguments)};for(var k in d)try{f[k]=d[k]}catch(e){}f.__ckph=1;window.drawWave=f;return}if(tr++<120)setTimeout(wrap,250)})()})();
window.ckWave=function(g,cv,r,mode,col){
  var W=Math.round(cv.clientWidth)||100,H=Math.round(cv.clientHeight)||40,mid=H/2,pts=[],last=-9;
  for(var i=0;i<r.length;i+=4){var x=r[i];if(x-last<3)continue;last=x;pts.push([x,r[i+3]/2])}
  if(pts.length<4)return false;var mx=1;pts.forEach(function(q){if(q[1]>mx)mx=q[1]});
  g.save();g.fillStyle=col;g.strokeStyle=col;g.globalAlpha=1;
  if(mode===1){for(var a=0;a<pts.length;a+=5/3>1?2:1){var q=pts[a],h=Math.max(1,q[1]);g.fillRect(q[0],mid-h,3,h*2)}}
  else if(mode===2||mode===3){g.beginPath();g.moveTo(0,mid);pts.forEach(function(q){g.lineTo(q[0],mid-Math.max(.8,q[1]))});for(var b=pts.length-1;b>=0;b--)g.lineTo(pts[b][0],mid+Math.max(.8,pts[b][1]));g.closePath();
    if(mode===2)g.fill();else{g.globalAlpha=.14;g.fill();g.globalAlpha=1;g.lineWidth=1.3;g.stroke();try{var bt=cv.closest&&cv.closest('button'),au=(typeof CK_AUDIO!=='undefined')?CK_AUDIO:null;if(bt&&bt.dataset.src){{var fp=(bt.classList.contains('on')&&au&&!au.paused&&typeof bt.__ph==='number'&&bt.__ph>0)?bt.__ph:null;window.ckScribble(g,function(x){var lo=0,hi=pts.length-1;while(hi-lo>1){var m=(lo+hi)>>1;if(pts[m][0]<=x)lo=m;else hi=m}return pts[lo][1]},mid,W,H,bt.dataset.src,fp,col,function(){if(!bt.classList.contains('on')&&window.drawWave)window.drawWave(bt,null)})}}}catch(e){}}}
  else if(mode===4){for(var c=0;c<pts.length;c+=2){var h2=Math.max(1,Math.min(H-1,pts[c][1]*1.9));g.fillRect(pts[c][0],H-h2,2,h2)}}
  g.restore();return true};

/* ---- admin: press a category title (D admin) to set its shape, colours and waveform for the whole site ---- */
function ckAdm(){return !!window.ADM&&!document.documentElement.classList.contains("adm-pv")}
var ckSaveT=0,ckTry=0;
function ckSyncMarks(){if(!ckAdm())return;var m=[];try{m=JSON.parse(localStorage.getItem("ck-shape-marks")||"[]")}catch(e){}m=m.filter(function(n){return n>=1&&n<=SHP.length}).sort(function(a,b){return a-b});if(!m.length)return;var L=window.ADM.look=window.ADM.look||{};if(JSON.stringify(L.ckShapes||[])!==JSON.stringify(m)){L.ckShapes=m;ckSig=ckSigNow();ckRefresh();ckSave()}}
var ckDirty={};
function ckFind(s){try{if(!s)return null;if(s.look)return s.look;if(s.D&&s.D.look)return s.D.look;if(s.packs&&s.packs.look)return s.packs.look;if(s.data&&s.data.look)return s.data.look}catch(e){}return null}
function ckToast(t,bad){var d=document.createElement("div");d.className="adm-toast";d.textContent=t;if(bad)d.style.cssText="background:#ff3b30!important;color:#fff!important";document.body.appendChild(d);setTimeout(function(){d.remove()},bad?6000:1600)}
function ckSave(ms){clearTimeout(ckSaveT);ckSaveT=setTimeout(function(){
  /* stale-tab safe: read what the server has now, keep other categories from it, lay only the edits made in this tab on top */
  fetch("/api/admin/state",{credentials:"same-origin"}).then(function(r){return r&&r.ok?r.json():null}).catch(function(){return null}).then(function(s){
    var sl=ckFind(s),L=window.ADM.look=window.ADM.look||{};
    if(sl){var m={};var sc=sl.ck||{};Object.keys(sc).forEach(function(g){m[g]=JSON.parse(JSON.stringify(sc[g]))});
      Object.keys(ckDirty).forEach(function(g){var d=ckDirty[g];if(d===null){delete m[g];return}m[g]=m[g]||{};Object.keys(d).forEach(function(k){if(d[k]==null)delete m[g][k];else m[g][k]=d[k]});if(!Object.keys(m[g]).length)delete m[g]});
      var bs=(s&&(s.D||s.data))||s;try{Object.keys(bs).forEach(function(k){if(k!=="look"&&(k==="cats"||k in window.ADM))window.ADM[k]=bs[k]})}catch(e){}
      Object.keys(sl).forEach(function(k){if(k!=="ck"&&k!=="ckShapes")L[k]=sl[k]});
      L.ck=m;if(sl.ckShapes&&!(L.ckShapes&&L.ckShapes.length))L.ckShapes=sl.ckShapes}
    return fetch("/api/admin/packs",{method:"PUT",headers:{"content-type":"application/json","X-Look-Edit":"1"},credentials:"same-origin",body:JSON.stringify(window.ADM)}).then(function(r){var o={ok:!!(r&&r.ok),st:r?r.status:0};return r&&r.ok?r.json().then(function(j){if(j&&j.lookKept){o.ok=false;o.kept=1}return o}).catch(function(){return o}):(r?r.json().then(function(j){o.detail=j&&(j.detail||j.error)||"";return o}).catch(function(){return o}):o)}).catch(function(){return {ok:false,st:0}})
  }).then(function(o){if(o.ok)ckTry=0;else if(!o.kept&&ckTry<8){ckTry++;ckToast("NOT SAVED ("+(o.st||"no connection")+(o.detail?" "+o.detail:"")+") - trying again "+ckTry+"/8",true);ckSave(Math.min(2000*ckTry,12000));return}else ckToast(o.kept?"NOT SAVED - reload the page":"STILL NOT SAVED ("+(o.st||"no connection")+(o.detail?" "+o.detail:"")+") - your change is only in this tab",true);if(o.ok)ckToast("Saved · live");if(o.ok){ckDirty={};try{CK_SRV=JSON.parse(JSON.stringify(window.ADM.look||{}));CK_DONE=true}catch(e){}}try{localStorage.removeItem("ck-prod");localStorage.removeItem("ck-draft")}catch(e){}})
},ms||350)}
function ckBak(){try{var L=window.ADM.look||{};localStorage.setItem("ck-bak",JSON.stringify({ck:L.ck||{},ts:Date.now()}))}catch(e){}}
function ckRestore(){try{if(!ckAdm())return;var L=window.ADM.look=window.ADM.look||{};if(L.ck&&Object.keys(L.ck).length)return;var b=JSON.parse(localStorage.getItem("ck-bak")||"null");if(b&&b.ck&&Object.keys(b.ck).length){L.ck=b.ck;ckSig=ckSigNow();ckRefresh();ckSave()}}catch(e){}}
function ckSet(k,key,val){var L=window.ADM.look=window.ADM.look||{};L.ck=L.ck||{};var g=ckGKey(k);L.ck[g]=L.ck[g]||{};if(val==null||val==="")delete L.ck[g][key];else L.ck[g][key]=val;ckDirty[g]=ckDirty[g]||{};ckDirty[g][key]=(val==null||val==="")?null:val;if(!Object.keys(L.ck[g]).length)delete L.ck[g];ckBak();ckSig=ckSigNow();ckRefresh();ckSave()}
function ckEditor(sec){
  var k=sec.getAttribute("data-k")||"",nm=((sec.querySelector(".ck-ch b")||{}).textContent||k),g=ckGKey(k),old=document.querySelector(".ck-ed");if(old)old.remove();
  var pkl=ckPicks().all,c=ckCfg(k),defIdx=ckDefIdx(k),cur=(c.shape!=null&&pkl.indexOf(c.shape)>=0)?c.shape:(defIdx!=null?defIdx:-1);
  var el=document.createElement("div");el.className="ck-ed";
  var thumbs=pkl.map(function(i){var sh=SHP[i];fs=99;var d=sh.f(52,34);return '<button data-sh="'+i+'" class="'+(i===cur?"on":"")+'" title="'+(i+1)+" "+sh.n+'"><svg viewBox="-12 -12 76 58"><path'+(sh.dash?' class="dash"':"")+' d="'+d+'"/></svg><i>'+String(i+1).padStart(2,"0")+'</i></button>'}).join("");
  el.innerHTML='<h5><span>'+nm.toUpperCase()+' · whole site</span><button class="x" data-x>×</button></h5>'+
   '<div class="lb">Shape (only '+nm.toLowerCase()+', every pack)</div><div class="shg">'+thumbs+'</div><div class="row"><button data-sh="none" class="'+(c.shape==="none"?"on":"")+'">No shape</button><button data-sh="-1">Default shape</button></div>'+
   '<div class="lb">Colours</div><label class="lk"><input type="checkbox" data-l'+(c.link?' checked':'')+'> Link colours (move one, both match)</label><div class="cl"><span>Cards + preview</span><input type="color" data-c="col" value="'+(c.col||"#ecebf0")+'"><button data-r="col">Reset</button></div>'+
   '<div class="cl"><span>Category title</span><input type="color" data-c="tcol" value="'+(c.tcol||"#ecebf0")+'"><button data-r="tcol">Reset</button></div>'+
   '<div class="lb">Waveform</div><div class="row">'+CK_WNAMES.map(function(n,i){return '<button data-w="'+i+'" class="'+((+c.wave||0)===i?"on":"")+'">'+n+'</button>'}).join("")+'</div>'+ckOrderList();
  document.body.appendChild(el);ckOrderBind(el);
  el.addEventListener("input",function(e){var i=e.target.closest("[data-c]");if(!i)return;ckSet(k,i.dataset.c,i.value);
    var lk=el.querySelector("[data-l]");if(lk&&lk.checked){var o=i.dataset.c==="col"?"tcol":"col",oi=el.querySelector('[data-c="'+o+'"]');if(oi)oi.value=i.value;ckSet(k,o,i.value)}});
  el.addEventListener("change",function(e){var l=e.target.closest("[data-l]");if(!l)return;ckSet(k,"link",l.checked?true:null);
    if(l.checked){var ci=el.querySelector('[data-c="col"]'),ti=el.querySelector('[data-c="tcol"]'),v=(ckCfg(k).col||ckCfg(k).tcol||ci.value);ci.value=v;ti.value=v;ckSet(k,"col",v);ckSet(k,"tcol",v)}});
  el.addEventListener("click",function(e){e.stopPropagation();var t=e.target;
    if(t.closest("[data-x]")){el.remove();return}
    var s=t.closest("[data-sh]");if(s){var v=s.dataset.sh==="none"?"none":+s.dataset.sh;ckSet(k,"shape",v===-1?null:v);el.querySelectorAll(".shg button").forEach(function(b){b.classList.toggle("on",b.dataset.sh===String(v))});el.querySelectorAll(".row [data-sh]").forEach(function(b){b.classList.toggle("on",b.dataset.sh==="none"&&v==="none")});return}
    var r=t.closest("[data-r]");if(r){ckSet(k,r.dataset.r,null);ckEditor(sec);return}
    if(t.closest("[data-oreset]")){ckSet("_ORDER",ckPackId(),null);ckEditor(sec);return}
    var w=t.closest("[data-w]");if(w){var n=+w.dataset.w;ckSet(k,"wave",n||null);el.querySelectorAll("[data-w]").forEach(function(b){b.classList.toggle("on",+b.dataset.w===n)})}})}
document.addEventListener("click",function(e){var h=e.target.closest&&e.target.closest(".ck-ch");if(!h||!ckAdm())return;var sec=h.closest(".op-cat");if(!sec)return;e.preventDefault();e.stopPropagation();ckEditor(sec)},true);
document.addEventListener("keydown",function(e){if(e.key==="Escape"){var o=document.querySelector(".ck-ed");if(o)o.remove()}});


/* ---- PREVIEW PACK box (Eman 27 Nov): admin press the title to set shape (10), colours, waveform and divider line ---- */
var CK_DVN=["Dashed (as now)","Hand zig-zag","Small spikes","Plain line","Wobbly","Hand straight"];
function ckPvList(){var a=ckPicks().all.slice(0,10),i=0;while(a.length<10&&i<SHP.length){if(a.indexOf(i)<0)a.push(i);i++}return a}
function ckPvDef(){for(var i=0;i<SHP.length;i++)if(SHP[i].n==="sketch double pass")return i;return 0}
window.ckPvCfg=function(){var c=ckCfg("_PV");return {col:c.col||"#8b6cf6",tcol:c.tcol||"#ffffff",wave:+c.wave||0,div:+c.div||0,shape:c.shape}};
function ckDvPath(st,w,sd){var r=function(){sd=(sd*16807)%2147483647;return sd/2147483647},d="M0 0",x=0,y;
  if(st===3)return "M0 0H"+w;
  if(st===1){var up=1;d="M0 0";while(x<w){x+=9+r()*8;y=up*(2.6+r()*2.4);up=-up;d+="L"+Math.min(x,w).toFixed(1)+" "+y.toFixed(1)}return d+"L"+w+" 0"}
  if(st===2){d="M0 0";while(x<w){var s=5+r()*5;d+="L"+(x+s*.5).toFixed(1)+" "+(-(3+r()*5)).toFixed(1)+"L"+(x+s).toFixed(1)+" 0";x+=s}return d}
  if(st===4){d="M0 0";var yy=0;while(x<w){x+=22+r()*14;var ny=(r()-.5)*5;d+="Q"+(x-11).toFixed(1)+" "+(yy+(ny-yy)*1.6).toFixed(1)+" "+Math.min(x,w).toFixed(1)+" "+ny.toFixed(1);yy=ny}return d}
  if(st===5){d="M0 "+((r()-.5)*1.4).toFixed(1);while(x<w){x+=26+r()*30;d+="L"+Math.min(x,w).toFixed(1)+" "+((r()-.5)*1.8).toFixed(1)}return d}
  return ""}
var ckPvKey="";
window.ckPvApply=function(force){if(force)ckPvKey="";var sec=document.querySelector(".cs-pv.cs-card");if(!sec)return;var c=window.ckPvCfg(),pc=sec.querySelector(".pc"),f=sec.querySelector(".pc-fr");if(!pc||!f)return;
  sec.style.setProperty("--pcp",c.col);sec.style.setProperty("--pct",c.tcol);
  var w=pc.clientWidth,h=pc.clientHeight,key=[JSON.stringify(ckCfg("_PV")),w,h,sec.querySelectorAll(".cs-pvr").length].join("|");if(!w||!h||key===ckPvKey)return;ckPvKey=key;
  var ix=(c.shape==="none")?-1:(c.shape!=null&&SHP[c.shape]?c.shape:ckPvDef());
  if(ix<0)f.innerHTML="";else{var sv=fs;fs=3;try{f.innerHTML='<path'+(SHP[ix].dash?' class="dash"':"")+' d="'+SHP[ix].f(w,h)+'"/>'}finally{fs=sv}}
  sec.classList.remove("pv-dv0","pv-dv1","pv-dv2","pv-dv3","pv-dv4","pv-dv5");sec.classList.add("pv-dv"+c.div);
  sec.querySelectorAll(".pc-dv").forEach(function(e){e.remove()});
  if(c.div){var rows=sec.querySelectorAll(".cs-pvr"),n=0;var mk=function(host,bot){var s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.setAttribute("class","pc-dv"+(bot?" bot":""));var ww=host.clientWidth||w;s.setAttribute("viewBox","0 -8 "+ww+" 16");s.setAttribute("preserveAspectRatio","none");s.innerHTML='<path d="'+ckDvPath(c.div,ww,11+n*37)+'"/>';n++;host.appendChild(s)};
    rows.forEach(function(r){mk(r,0)});var rw=sec.querySelector(".pc-rows");if(rw)mk(rw,1)}
  try{if(window.ckPvRedraw)window.ckPvRedraw()}catch(e){}};
function ckPvEditor(){var old=document.querySelector(".ck-ed");if(old)old.remove();var c=ckCfg("_PV"),pl=ckPvList(),cur=(c.shape!=null)?c.shape:ckPvDef();
  var el=document.createElement("div");el.className="ck-ed";
  var thumbs=pl.map(function(i){var sh=SHP[i],sv=fs;fs=99;var d=sh.f(52,34);fs=sv;return '<button data-sh="'+i+'" class="'+(i===cur&&c.shape!=="none"?"on":"")+'" title="'+(i+1)+" "+sh.n+'"><svg viewBox="-12 -12 76 58"><path'+(sh.dash?' class="dash"':"")+' d="'+d+'"/></svg><i>'+String(i+1).padStart(2,"0")+'</i></button>'}).join("");
  el.innerHTML='<h5><span>PREVIEW PACK · whole site</span><button class="x" data-x>×</button></h5>'+
   '<div class="lb">Box shape</div><div class="shg">'+thumbs+'</div><div class="row"><button data-sh="none" class="'+(c.shape==="none"?"on":"")+'">No shape</button><button data-sh="-1">Default shape</button></div>'+
   '<div class="lb">Colours</div><div class="cl"><span>Box, lines, waves</span><input type="color" data-c="col" value="'+(c.col||"#8b6cf6")+'"><button data-r="col">Reset</button></div>'+
   '<div class="cl"><span>Play + title</span><input type="color" data-c="tcol" value="'+(c.tcol||"#ffffff")+'"><button data-r="tcol">Reset</button></div>'+
   '<div class="lb">Waveform</div><div class="row">'+CK_WNAMES.map(function(n,i){return '<button data-w="'+i+'" class="'+((+c.wave||0)===i?"on":"")+'">'+n+'</button>'}).join("")+'</div>'+
   '<div class="lb">Line between waveforms</div><div class="row">'+CK_DVN.map(function(n,i){return '<button data-d="'+i+'" class="'+((+c.div||0)===i?"on":"")+'">'+n+'</button>'}).join("")+'</div>';
  document.body.appendChild(el);
  el.addEventListener("input",function(e){var i=e.target.closest("[data-c]");if(i)ckSet("_PV",i.dataset.c,i.value)});
  el.addEventListener("click",function(e){e.stopPropagation();var t=e.target;
    if(t.closest("[data-x]")){el.remove();return}
    var s=t.closest("[data-sh]");if(s){var v=s.dataset.sh==="none"?"none":+s.dataset.sh;ckSet("_PV","shape",v===-1?null:v);ckPvEditor();return}
    var r=t.closest("[data-r]");if(r){ckSet("_PV",r.dataset.r,null);ckPvEditor();return}
    var w=t.closest("[data-w]");if(w){var n=+w.dataset.w;ckSet("_PV","wave",n||null);ckPvEditor();return}
    var d=t.closest("[data-d]");if(d){var m=+d.dataset.d;ckSet("_PV","div",m||null);ckPvEditor()}})}
document.addEventListener("click",function(e){var h=e.target.closest&&e.target.closest(".cs-pv.cs-card .pc-top");if(!h||!ckAdm())return;if(e.target.closest(".pc-play"))return;e.preventDefault();e.stopPropagation();ckPvEditor()},true);
/* time + status for the playing card */
var ckLast=null;
function ckLoop(){var b=document.querySelector("#opMag .pv>button.on"),a=CK_AUDIO;
  if(ckLast&&ckLast!==b){var t0=ckLast.querySelector(".ck-ts");if(t0){t0.lastChild.textContent="STATUS: > IDLE";var d0=CK_DUR[ckLast.dataset.src];t0.firstChild.textContent="0:00 / "+ckFmt(d0||0)}ckLast=null}
  if(b&&a){var ts=b.querySelector(".ck-ts");if(ts){var d=a.duration||CK_DUR[b.dataset.src]||0;ts.firstChild.textContent=ckFmt(a.currentTime)+" / "+ckFmt(d);ts.lastChild.textContent="STATUS: > "+(a.paused?"PAUSED":"PLAYING");ckLast=b}}
  requestAnimationFrame(ckLoop)}
var ckT=0;function ckSoon(){clearTimeout(ckT);ckT=setTimeout(ckScan,120)}
if(window.MutationObserver)new MutationObserver(ckSoon).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
document.addEventListener("ck-cur",function(){ckSig="";ckSoon()});setInterval(ckScan,1500);document.addEventListener("DOMContentLoaded",ckSoon);requestAnimationFrame(ckLoop);


/* ---- D (admin on/off) keeps the page where it is: remember what sits at the top of the screen, put it back after the layout changes ---- */
(function(){
  var Y=function(){return Math.min(140,Math.round(window.innerHeight/3))};
  function pick(){var y=Y(),el=null,b=null,s;
    [0,30,60,90,120,160,200,-40].some(function(o){el=document.elementFromPoint(Math.round(window.innerWidth/2),y+o);b=el&&el.closest&&el.closest(".pv>button[data-src]");return !!b});   /* 16 Dec: look a little lower too, a gap between two sounds used to fall back to the whole section, whose height changes with D */
    if(!b){el=document.elementFromPoint(Math.round(window.innerWidth/2),y);b=el&&el.closest&&el.closest(".pv")}
    if(b){var bb=b.matches&&b.matches("button")?b:b.querySelector("button[data-src]");if(bb&&bb.dataset.src)return {sel:'#opMag .pv>button[data-src="'+String(bb.dataset.src).replace(/"/g,'\\"')+'"]',off:bb.getBoundingClientRect().top-y}}
    var secs=document.querySelectorAll("#opMag .op-cat");
    for(var i=0;i<secs.length;i++){var r=secs[i].getBoundingClientRect();if(r.top<=y&&r.bottom>y){var k=secs[i].getAttribute("data-k");if(k)return {sel:'#opMag .op-cat[data-k="'+k+'"]',off:r.top-y}}}
    for(var j=0;j<secs.length;j++){var r2=secs[j].getBoundingClientRect();if(r2.top>y){var k2=secs[j].getAttribute("data-k");if(k2)return {sel:'#opMag .op-cat[data-k="'+k2+'"]',off:r2.top-y}}}
    return null}
  var run=0;
  function hold(a){var t0=performance.now(),stable=0,id=++run;
    var stop=function(){run++;lastT=0;last=null};["wheel","touchstart","pointerdown"].forEach(function(n){window.addEventListener(n,stop,{once:true,passive:true})});   /* 16 Dec: once you scroll yourself the old spot is forgotten, so the next D does not jump back to it */
    window.addEventListener("keydown",function k(e){if(/^(Arrow|Page|Home|End| )/.test(e.key)){stop();window.removeEventListener("keydown",k)}},{passive:true});
    (function f(){if(id!==run)return;var el=document.querySelector(a.sel);if(el){var d=el.getBoundingClientRect().top-Y()-a.off;if(Math.abs(d)>1){window.scrollBy({top:d,left:0,behavior:"instant"});stable=0}else stable++}
      if(performance.now()-t0<3200&&stable<90)requestAnimationFrame(f)})()}
  /* keep a fresh "where am I" note every 150 ms, so even if the admin code changes the layout before our key handler runs we still know the spot from just before */
  var last=null,lastT=0;
  setInterval(function(){if(performance.now()-lastT<3200&&lastT)return;try{var p=pick();if(p)last=p}catch(x){}},150);
  addEventListener("keydown",function(e){if(e.key!=="d"&&e.key!=="D")return;if(e.metaKey||e.ctrlKey||e.altKey||e.repeat)return;
    var t=e.target;if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;
    var a=last;if(!a)try{a=pick()}catch(x){a=null}
    if(a){lastT=performance.now();hold(a);setTimeout(function(){try{var p=pick();if(p)last=p}catch(x){}lastT=0},3300)}},true);
})();

/* PACK STATUS (Eman 29 Nov): admin only, next to the pack title: tick DONE / IN WORK / NOT STARTED. Default NOT STARTED. Saved at look.ck._ST[packId] (same protected save as the shapes), customers never see it. */
(function(){
  var OPT=[["done","DONE","#E4FF3A"],["work","IN WORK","#ffb347"],["none","NOT STARTED","#ff5470"]];
  function cur(){try{var o=ckLookObj().ck;var v=o&&o._ST&&o._ST[ckPackId()];return v==="done"||v==="work"?v:"none"}catch(e){return"none"}}
  function paintSt(w){var c=cur();[].forEach.call(w.querySelectorAll("button"),function(b){var on=b.dataset.v===c;b.setAttribute("aria-pressed",on);b.querySelector("i").textContent=on?"\u2713":"";b.style.opacity=on?"1":".55"})}
  function ensure(){
    try{
      if(!ckAdm()){var o=document.getElementById("ckSt");if(o)o.remove();return}
      var h=document.querySelector("#pkBan h1, h1");if(!h)return;
      var w=document.getElementById("ckSt");
      if(!w){w=document.createElement("span");w.id="ckSt";w.setAttribute("style","display:inline-flex;gap:8px;margin-left:18px;vertical-align:middle;font:600 11px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em;text-transform:none");
        w.innerHTML=OPT.map(function(o){return '<button type="button" data-v="'+o[0]+'" style="all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:6px 9px;border:1.5px solid '+o[2]+';color:'+o[2]+';background:rgba(0,0,0,.55);border-radius:3px"><i style="display:inline-block;width:14px;height:14px;border:1.5px solid '+o[2]+';text-align:center;font:700 12px/13px sans-serif;font-style:normal;color:'+o[2]+'"></i>'+o[1]+'</button>'}).join("");
        w.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;e.preventDefault();e.stopPropagation();ckSet("_ST",ckPackId(),b.dataset.v==="none"?null:b.dataset.v);paintSt(w)},true)}
      if(w.parentNode!==h)h.appendChild(w);paintSt(w)
    }catch(e){}
  }
  setInterval(ensure,700);
})();
})();
