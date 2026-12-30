import {flightTime} from './flight-physics.js';
import * as T from './three.js';

// Dawn above the thermal canal. Distant districts are procedural silhouettes;
// from the waterfront to the flight deck all surfaces have world-space depth.
const common = `
uniform float clockTime, dawn, pulse, crest, aurora;
float dice(vec2 p){
 vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
vec3 skyColor(vec3 ray) {
 float h=max(0.,ray.y);
 float heat=exp(-2.2*abs(ray.x-.26));
 vec3 horizon=mix(vec3(.39,.20,.46),vec3(.96,.41,.42),dawn);
 horizon += heat*vec3(.19,.10,.018);
 vec3 mid=mix(vec3(.08,.14,.35),vec3(.49,.19,.48),dawn);
 vec3 high=vec3(.018,.049,.169);
 return mix(high,mix(mid,horizon,exp(-h*7.)),exp(-h*2.7));
}
void outputColor(vec3 col){
 gl_FragColor=vec4(col*col,1.);
 #include <colorspace_fragment>
}
`;
const skyFragment =
  common +
  `
varying vec3 sight;
void main(){
 vec3 ray=normalize(sight);
 vec2 p=ray.xy;
 vec3 col=skyColor(ray);
 vec2 sun=p-vec2(.26,.185+.035*dawn);
 float d=length(sun);
 float halo=exp(-d*6.);
 col+=halo*vec3(1.,.34,.1);
 vec3 disc=mix(vec3(1.,.13,.21),vec3(1.,.92,.56),smoothstep(-.11,.105,sun.y));
 float stripes=1.-step(.008,mod(p.y,.011))*smoothstep(-.005,.087,-sun.y);
 col=mix(col,disc,(1.-smoothstep(.102,.105,d))*stripes);
 vec2 uv=p*vec2(16.,243.)+vec2(clockTime*.09,0.);
 float cell=floor(uv.y);
 float band=smoothstep(.35,.5,dice(vec2(cell,.5)))*dice(vec2(cell,1.))*
   smoothstep(.1,.8,sin(uv.x*.46+cell))*smoothstep(.5,1.,fract(uv.y));
 col+=vec3(.63,.24,.25)*band*(.08+halo*.35);
 vec2 starUV=p*424.;
 col+=vec3(.65,.85,1.)*step(.997,dice(floor(starUV)))*smoothstep(.16,.42,p.y);
 // Layered city silhouettes with pinnacles breaking the warm horizon.
 for(int i=0;i<3;i++){
   float k=float(i);
   float u=(p.x+cameraPosition.x*.00042)* (132.-37.*k)+k*11.;
   float seed=dice(vec2(floor(u),k));
   float height=.028-.032*k+seed*seed*(.04+k*.016);
   height+=.011*step(abs(fract(u)-.5),.26)+.035*step(.84,seed)*step(abs(fract(u)-.5),.05);
   vec3 facade=mix(vec3(.25,.15,.37),vec3(.71,.34,.41),dawn)*(1.-.16*k);
   facade+=vec3(.45,.2,.1)*halo;
   col=mix(col,facade,1.-smoothstep(height-.002,height,p.y));
 }
 if(aurora>0.){
   float veil=p.y-.32-.095*sin(p.x*6.+clockTime*.31)-.036*cos(p.x*15.-clockTime*.5);
   float thread=dice(vec2(floor(p.x*700.),0.));
   col+=vec3(.11,.61,.8)*aurora*exp(-abs(veil)*(veil<0.?53.:10.))*(.53+.47*thread);
 }
 outputColor(col);
}
`;
const blockFragment =
  common +
  `
varying vec3 world, face, extent;
varying vec2 tile;
varying vec2 style;
float lineMask(float x,float width) {
 float w=max(.001,fwidth(x));
 return 1.-smoothstep(width,width+w,abs(x));
}
void main() {
 vec3 toEye=cameraPosition-world;
 float dist=length(toEye);
 vec3 ray=-toEye/dist;
 float seed=style.x, type=style.y;
 vec3 led=mix(vec3(.20,.86,1.),vec3(1.,.165,.375),step(.48,seed));
 led=mix(led,vec3(1.,.64,.25),step(.9,seed));
 float sideLight=max(0.,dot(face,normalize(vec3(.38,.47,-.82))));
 float alt=clamp(.65+(world.y-cameraPosition.y)*.021,.18,1.);
 vec3 col=mix(vec3(.045,.07,.155),vec3(.075,.12,.23),seed);
 col+=sideLight*mix(vec3(.1,.17,.22),vec3(.415,.15,.15),dawn);
 col+=vec3(.09,.02,.08)*face.z;
 col*=alt;
 vec2 size=abs(face.y)>.5?extent.xz:vec2(abs(face.x)>.5?extent.z:extent.x,extent.y);
 vec2 pixel=tile*size;
 vec2 edge=min(pixel,size-pixel);
 float top=size.y-pixel.y;
 if(type<.5 && abs(face.y)<.5){
   vec2 repeatSize=vec2(.58+seed*.68,1.05+seed*.55);
   vec2 window=(pixel-vec2(.3))/repeatSize;
   vec2 pane=fract(window);
   float block=dice(floor(window/vec2(4.,2.))+seed*10.);
   float lit=step(.49,block)*step(.25,dice(floor(window)+seed));
   float mask=step(.18,pane.x)*step(.54,pane.y)*step(.62,edge.x)*step(.7,edge.y);
   col+=mask*(.13+lit*.73)*mix(led,vec3(1.,.84,.63),block*.56)*(.9-.65*smoothstep(42.,105.,dist));
   col*=1.-lineMask(mod(pixel.x,3.)-.15,.05)*.36;
   col+=led*lineMask(top-.48,.055)*step(.35,seed)*.88;
   float strip=step(.75,seed)*lineMask(edge.x-.18,.06);
   col+=led*strip*(.68+pulse*.26);
   col+=led*.07*exp(-edge.x*1.6);
 } else if(type<1.5){
   col*=.80+.20*step(.08,fract(pixel.x*.43));
   col+=led*.12*lineMask(edge.y,.035);
 } else if(type<2.5) {
   col=led*(.9+.3*pulse)+vec3(.19);
   if(face.y>.5)col*=.13+.73*lineMask(min(edge.x,edge.y),.09);
 } else if(type<3.5) {
   // Backlit stacked glyphs cut into a hanging sign.
   vec2 g=vec2(tile.x,fract(tile.y*4.))-.5;
   float row=floor(tile.y*4.);
   float glyph=dice(vec2(row,seed)*8.);
   float mark=lineMask(g.y-.22,.028)*step(.25,glyph);
   mark=max(mark,lineMask(g.y+.19,.034)*step(glyph,.71));
   mark=max(mark,lineMask(g.x-.105,.04)*step(.54,glyph));
   mark=max(mark,lineMask(g.y*.76+g.x*(step(.5,glyph)*2.-1.),.026));
   mark=max(mark,lineMask(max(abs(g.x),abs(g.y))-.21,.02)*step(glyph,.38));
   mark*=step(max(abs(g.x),abs(g.y)),.32);
   vec3 tint=mix(vec3(.13,.74,1.),vec3(.94,.13,.37),step(.23,seed));
   col=tint*(.16+mark)+vec3(mark*.52)+tint*.76*lineMask(min(edge.x,edge.y),.08);
 } else {
   // Reflections of the two banks on the dark water between them.
   float ripple=sin(world.z*13.+world.x*3.+clockTime*.8)*.026;
   ripple+=.025*(dice(floor(world.xz*vec2(2.,21.)))-.5);
   float view=ray.x+ripple;
   float strip=floor(view*24.);
   float tower=dice(vec2(strip,57.));
   vec3 reflection=mix(vec3(.09,.58,.86),vec3(.85,.08,.19),step(.5,tower));
   float width=smoothstep(.04,.40,abs(view));
   float mask=step(.51,dice(vec2(strip,floor(world.z*.96))));
   float sunset=exp(-abs(view-.26)*19.);
   col=mix(vec3(.031,.076,.16),vec3(.15,.105,.23),dawn);
   col+=reflection*width*(.12+mask*.29)*(.8+pulse*.26);
   col+=vec3(.91,.19,.085)*sunset*(.12+.4*dawn);
   col+=vec3(.25,.14,.23)*exp(-abs(view)*6.);
 }
 vec3 haze=mix(vec3(.17,.14,.335),vec3(.60,.245,.36),dawn);
 haze+=vec3(.48,.16,.03)*exp(-length(ray.xy-vec2(.26,.2))*5.);
 // The two drops send a front of reflected light across successive buildings.
 float front=abs(dist-crest);
 if(front<21.) col+=vec3(1.,.65,.23)*(.35+.5*seed)*(1.-smoothstep(0.,21.,front));
 float mist=1.-exp(-dist*dist*.000112);
 col=mix(col,haze,mist*.91);
 outputColor(col);
}
`;

export function city(scene, route, lite,table) {
  const uniforms = {
    clockTime: { value: 0 },
    dawn: { value: 0 },
    pulse: { value: 0 },
    crest: { value: -99 },
    aurora: { value: 0 },
  };
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      vertexShader: `
    varying vec3 sight;
    void main(){
      sight=vec3((position.x+projectionMatrix[2].x)/projectionMatrix[0].x,
        (position.y+projectionMatrix[2].y)/projectionMatrix[1].y,-1.)*mat3(viewMatrix);
      gl_Position=vec4(position.xy,1.,1.);
    }`,
      fragmentShader: skyFragment,
    })
  );
  sky.frustumCulled = false;
  sky.renderOrder = 90;
  scene.add(sky);
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec2 facade;
      varying vec3 world,face,extent;
      varying vec2 tile,style;
      void main(){
        extent=vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
        world=(instanceMatrix*vec4(position,1.)).xyz;
        face=normal;
        tile=uv;
        style=facade;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: blockFragment,
  });
  let seed = 34197;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const groups = [];
  const transform = new T.Matrix4();
  for (let sector = -1; sector < Math.ceil(table.at(-1)/72)+3; sector++) {
    const parts = [];
    const block = (x, y, z, w, h, d, id, type) => parts.push([x, y, z, w, h, d, id, type]);
    const start = sector * 72;
    const base = route(flightTime(table,start+36));
    block(base.x, -7.2, -start - 36, 170, 1, 72, 0.5, 4);
    for (const side of [-1, 1]) {
      for (let row = 0; row < 5; row++) {
        const count = 6 - row;
        const pace = 72 / count;
        for (let i = 0; i < count; i++) {
          const along = start + (i + 0.5) * pace;
          const t = flightTime(table,along);
          const path = route(t);
          const w = (row ? 9 : 5) + rand() * (row ? 8 : 4);
          const d = pace * (0.62 + rand() * 0.32);
          const x = path.x + side * (11 + row * 16 + w / 2 + rand() * 2);
          const z = -along;
          const id = rand();
          let top = 5 + rand() * 22 + row * 4;
          if (t > 21.5) {
            top = 4 + rand() * 17 + row * 4;
            if (row > 1 && rand() > 0.64) top += rand() * 26;
            if (t > 32 && t < 46 && rand() > 0.39) top += 23;
            if (t > 54) top += 13;
            if (t > 73 && t < 107) top *= row === 0 ? 0.24 : 0.54;
            if (t > 122 && t < 130) top *= 0.56;
          }
          if (lite && row > 2) continue;
          block(x, (top - 9) / 2, z, w, top + 9, d, id, 0);
          block(x, top + 0.19, z, w + 0.42, 0.38, d + 0.42, id, 1);
          const upper = 1 + rand() * 4;
          block(x, top + upper / 2, z, w * 0.69, upper, d * 0.69, id, 0);
          if (row < (lite ? 1 : 2)) {
            block(x, top + upper + 0.045, z, w * 0.72, 0.09, d * 0.72, id, 2);
            block(x - w * 0.18, top + upper + 0.52, z, w * 0.23, 1, d * 0.42, id, 1);
            if (id > 0.35) {
              const spike = 1 + rand() * 6;
              block(x, top + upper + spike / 2, z, 0.17, spike, 0.17, id, 1);
              block(x, top + upper + spike, z, 0.24, 0.39, 0.24, 0.61, 2);
            }
            if (row === 0) {
              const hub = x - side * (w / 2 + 0.24);
              block(hub, top * 0.34, z, 0.54, 0.67, d + 0.34, id, 1);
              block(hub - side * 0.31, top * 0.34, z, 0.08, 0.17, d, id, 2);
              if (id < 0.39 && i % 2 === 0) block(hub - side * 0.95, top - 5, z + d * 0.33, 1.72, 7.6, 0.33, id, 3);
            }
          }
        }
      }
    }
    const geometry = new T.BoxGeometry();
    const mesh = new T.InstancedMesh(geometry, material, parts.length);
    const styles = new Float32Array(parts.length * 2);
    parts.forEach(([x, y, z, w, h, d, id, type], i) => {
      transform.makeScale(w, h, d).setPosition(x, y, z);
      mesh.setMatrixAt(i, transform);
      styles[i * 2] = id;
      styles[i * 2 + 1] = type;
    });
    geometry.setAttribute('facade', new T.InstancedBufferAttribute(styles, 2));
    // Put the opaque flight corridor ahead of the facade shader in the depth buffer.
    mesh.renderOrder = 5;
    mesh.frustumCulled = false;
    groups.push({ mesh, start });
    scene.add(mesh);
  }
  return (t, beat, distance, resonance) => {
    uniforms.clockTime.value = t;
    uniforms.dawn.value = T.MathUtils.smoothstep(t, 20.6, 22.72);
    {
      const ramp = T.MathUtils.smoothstep;
      uniforms.dawn.value *= 1 - 0.95 * ramp(t, 54, 76) + 0.95 * ramp(t, 119, 123);
      uniforms.aurora.value = ramp(t, 72, 81.52) - ramp(t, 101, 109);
      const age = t - (resonance?.findLast(at => at <= t) ?? -10);
      uniforms.crest.value = age < 1.8 ? age * 91 : -99;
    }
    uniforms.pulse.value = beat;
    for (const { mesh, start } of groups) mesh.visible = start < distance + (lite ? 121 : 160) && start + 72 > distance - 12;
  };
}
