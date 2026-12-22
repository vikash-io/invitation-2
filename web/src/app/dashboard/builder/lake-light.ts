import * as T from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

// A small tile of filtered random values supplies multiple scales of cloud,
// stone and wave detail. The scene needs no remote textures.
export function makeNoise(random: () => number) {
  const cells = new Uint8Array(256 * 256);
  for (let i = 0; i < cells.length; i++) cells[i] = Math.floor(random() * 256);
  const map = new T.DataTexture(cells, 256, 256, T.RedFormat);
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}

const atmosphere = `
 uniform sampler2D grain;
 uniform float time;
 uniform float dusk;
 const vec3 sunDir = vec3(0.108,0.119,-0.987);
 float noiseAt(vec2 point) {return texture2D(grain,point/256.).r;}
`;

export function lakeLight(grain: T.DataTexture) {
  const uniforms = {
    grain: { value: grain },
    time: { value: 0 },
    dusk: { value: 0 },
  };
  const sky = new T.Mesh(
    new T.SphereGeometry(140, 48, 32),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
   varying vec3 ray;
   void main(){
    ray=position-cameraPosition;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
      fragmentShader:
        atmosphere +
        `
   varying vec3 ray;
   float clouds(vec2 p){
    mat2 turn=mat2(.82,.57,-.57,.82);
    float density=0.;
    float gain=.52;
    for(int i=0;i<5;i++){
     density+=gain*noiseAt(p);
     p=turn*p*2.11+8.1;
     gain*=.49;
    }
    return density;
   }
   void main(){
    vec3 n=normalize(ray);
    float height=max(n.y,0.);
    vec3 sun=normalize(sunDir-vec3(0.,.19*dusk,0.));
    float r=distance(sun,n);
    vec3 horizon=mix(vec3(.99,.376,.157),vec3(.44,.112,.117),dusk);
    vec3 middle=mix(vec3(.352,.105,.154),vec3(.053,.041,.113),dusk);
    vec3 color=mix(horizon,middle,smoothstep(.012,.275,height));
    color=mix(color,vec3(.008,.014,.047),smoothstep(.18,.55,height));
    color+=vec3(1.,.52,.194)*exp(-r*6.7)*(1.-.7*dusk);
    // Streaks of high cirrus above a low bank of sunset clouds.
    vec2 uv=n.xz/(height+.14)*vec2(1.64,2.52);
    uv.x+=time*.022;
    float strands=clouds(uv*2.5+vec2(7.,time*.008));
    float mist=clouds(uv+vec2(.4*strands,.15*strands));
    float opacity=smoothstep(.38,.78,mist+.16*strands)*smoothstep(.01,.145,height);
    vec3 shade=mix(vec3(.19,.072,.13),vec3(.015,.017,.053),smoothstep(.07,.46,height));
    float rim=exp(-23.*abs(mist-.459))*(1.-smoothstep(.18,.49,height));
    shade+=vec3(1.,.425,.167)*(rim*.69+.55*strands)*exp(-r*2.7)*(1.-.73*dusk);
    color=mix(color,shade,opacity*.9);
    color+=vec3(1.,.64,.21)*(.46*exp(-r*27.)+2.3*(1.-smoothstep(.025,.0265,r)))*(1.-.69*opacity);
    // Fixed points on the sky dome, with a slow change in brightness.
    vec2 grid = n.xy*82.;
    vec2 cell = floor(grid);
    float id = noiseAt(cell+.5);
    vec2 point=fract(grid)-.18-.64*vec2(noiseAt(cell+23.5),noiseAt(cell-62.5));
    float radius=length(point);
    float sparkle=(1.-smoothstep(.012,.094,radius))+.19*exp(-radius*11.);
    float visibility=smoothstep(.19,.48,height+.15*dusk)*(1.-opacity*.81);
    color+=vec3(1.,.82,.52)*sparkle*step(.91,id)*visibility*(.7+.3*sin(1.65*time+id*400.));
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`,
    }),
  );
  // World-space strikes stay on the water as the camera moves.
  const strikes = Array.from({ length: 6 }, () => new T.Vector4(0, 0, -10, 0));
  const cursor = [0, 0];
  const lake = new Reflector(new T.PlaneGeometry(170, 170), {
    textureWidth: 768,
    textureHeight: 640,
    multisample: 0,
    clipBias: 0.0005,
    shader: {
      name: "Lake reflection",
      uniforms: {
        color: { value: null },
        textureMatrix: { value: null },
        tDiffuse: { value: null },
        grain: { value: null },
        time: { value: 0 },
        dusk: { value: 0 },
        boat: { value: new T.Vector2() },
      },
      vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 reflection;
    varying vec3 world;
    void main(){
     world=(modelMatrix*vec4(position,1.)).xyz;
     reflection=textureMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader:
        atmosphere +
        `
    uniform sampler2D tDiffuse;
    uniform vec2 boat;
    uniform vec4 strikes[6];
    varying vec4 reflection;
    varying vec3 world;
    void main(){
     vec2 p=world.xz;
     vec3 viewDir=normalize(cameraPosition-world);
     vec2 drift=vec2(time*.45,time*.76);
     // Crossing swells, short wind ripples and a wake around the hull.
     float a=noiseAt(p*vec2(1.4,5.9)-drift);
     float b=noiseAt(p*vec2(4.1,12.5)+drift*.72);
     float c=noiseAt(p*vec2(8.8,34.)-drift*1.97+a);
     float dist=length((p-boat)*vec2(.48,1.));
     float wake=sin(18.*dist-3.3*time)*exp(-1.52*dist);
     vec2 slope=vec2(.037*(b-a)+.012*(c-.5),.087*(a-.5)+.04*(c-b)+.072*wake);
     float shimmer=0.;
     for(int i=0;i<6;i++){
       vec4 strike=strikes[i];
       float age=time-strike.z;
       if(age<0.||age>2.7)continue;
       vec2 away=p-strike.xy;
       float d=length(away);
       float wave=d-1.28*age;
       float amplitude=strike.w*(1.-smoothstep(.12,2.7,age))*exp(-6.*abs(wave));
       slope+=.22*away/max(.01,d)*sin(23.*wave)*amplitude;
       shimmer+=amplitude*pow(.5+.5*cos(wave*23.),3.);
     }
     vec3 normal=normalize(vec3(slope.x,1.,slope.y));
     vec2 uv=reflection.xy/reflection.w;
     vec2 offset=slope*vec2(.22,.47)*smoothstep(.003,.14,viewDir.y);
     uv=clamp(uv+offset,.002,.998);
     vec3 mirrored=texture2D(tDiffuse,uv).rgb;
     mirrored+=texture2D(tDiffuse,uv+vec2(0.,.0035)).rgb*.34;
     mirrored+=texture2D(tDiffuse,uv-vec2(0.,.0035)).rgb*.34;
     float fresnel=pow(1.-clamp(dot(viewDir,normal),0.,1.),3.);
     vec3 depth=mix(vec3(.018,.049,.066),vec3(.008,.016,.044),dusk);
     vec3 color=mix(depth,mirrored/1.68,.31+.64*fresnel);
     vec3 reflected=reflect(-viewDir,normal);
     float glint=max(0.,dot(reflected,normalize(sunDir-vec3(0.,.19*dusk,0.))));
     color+=vec3(1.,.54,.18)*(.12*pow(glint,145.)+1.9*pow(glint,2200.))*(1.-dusk);
     color*=.58+.42*smoothstep(.45,1.32,dist);
     color+=vec3(1.,.62,.21)*shimmer*(.48+.32*c);
     gl_FragColor=vec4(color,1.);
     #include <colorspace_fragment>
    }`,
    },
  });
  lake.rotation.x = -Math.PI / 2;
  const water = (lake.material as T.ShaderMaterial).uniforms;
  Object.assign(water, uniforms, { strikes: { value: strikes } });
  return {
    sky,
    lake,
    ripple(x: number, z: number, strength: number) {
      // Preserve tap waves when the mouse travels across the lake.
      const bank = strength === 1 ? 0 : 1;
      strikes[bank * 3 + cursor[bank]].set(x, z, uniforms.time.value, strength);
      cursor[bank] = (cursor[bank] + 1) % 3;
    },
    update(time: number, dusk: number, boat: T.Vector3) {
      uniforms.time.value = time;
      uniforms.dusk.value = dusk;
      water.boat.value.set(boat.x, boat.z);
    },
  };
}
