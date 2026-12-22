// Head geometry adapted from Digital Reality Lab's HSRD-100 (CC BY 4.0).
// See /themes/glow/credits.txt for individual scan IDs, attribution and modifications.
import { shapeHair, dressHair } from "./grooming.js";
import { T, V } from "./forms.js";

const guests = [
  "dune",
  "coral",
  "reef",
  "tide",
  "drift",
  "mist",
  "pearl",
  "drift",
  "shell",
  "reef",
  "coral",
  "dune",
];
// Calibrate each scan from its own midtones.
// Each entry is the target skin midtone, the measured scan midtone and hair.
const profiles = {
  nila: [0xc58665, 0xcfa38f, 0x583120],
  vikram: [0xac6e50, 0x695044, 0x201817],
  dune: [0xb87b58, 0xc49386, 0x443e38],
  coral: [0xce9270, 0xd0a48b, 0x724529],
  reef: [0x935b40, 0x6c5045, 0x33241c],
  tide: [0xad714f, 0x685347, 0x37251d],
  drift: [0x995d41, 0xa57c68, 0x31231d],
  mist: [0xc18763, 0xa57f65, 0x4b2b1d],
  pearl: [0xb67551, 0xbf8d79, 0x895735],
  shell: [0xb47a57, 0xc08e73, 0x39241b],
};
const model = (lead, f, style) =>
  lead ? (f ? "nila" : "vikram") : guests[style];
export const complexion = (lead, f, style) =>
  new T.Color(profiles[model(lead, f, style)][0]);
// Preserve the original landmarks for expression and stubble masks. Fit the
// resting face before computing normals so the new planes catch the sunset.
function fitGroom(geometry, raw) {
  const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
  const landmarks = new Float32Array(raw.count * 3);
  for (let i = 0; i < raw.count; i++) {
    const n = i * 5,
      x = raw.array[n],
      y = raw.array[n + 1],
      z = raw.array[n + 2];
    landmarks.set([x, y, z], 3 * i);
    const a = Math.abs(x),
      front = smooth(0.35, 0.88, z);
    const lower = smooth(0.35, 0.97, -y),
      jaw = smooth(0.71, 1.15, -y);
    const tip = smooth(1.166, 1.3, -y);
    const lip = Math.exp(-56 * x * x - 77 * (y + 0.985) ** 2);
    const ridge = Math.exp(-96 * x * x - 12 * (y + 0.405) ** 2) * front;
    const nose = Math.exp(-16 * x * x - 51 * (y + 0.604) ** 2) * front;
    const cheek =
      Math.exp(-24 * (a - 0.427) ** 2 - 38 * (y + 0.514) ** 2) * front;
    const chin = smooth(0.992, 1.199, -y) * front;
    const temple = smooth(0.63, 0.93, a) * smooth(-0.34, -0.05, y);
    raw.array[n] =
      x *
      (1 -
        0.082 * lower +
        0.015 * jaw -
        0.098 * nose -
        0.038 * temple -
        0.27 * tip +
        0.032 * cheek);
    raw.array[n + 1] =
      y +
      smooth(-0.16, 0.72, z) *
        (0.166 * (1 - smooth(-0.23, 0.55, y)) - 0.06 * tip) +
      0.029 * cheek +
      0.03 * nose +
      0.041 * tip -
      0.087 * smooth(1.027, 1.23, -y) * front;
    const depth =
      z -
      lower * front * (0.132 + 0.036 * lip) +
      0.068 * ridge -
      0.031 * nose +
      0.067 * chin +
      0.029 * cheek;
    raw.array[n + 2] = T.MathUtils.lerp(depth, -0.175, 0.8 * tip);
  }
  geometry.setAttribute("landmark", new T.BufferAttribute(landmarks, 3));
}
async function readHead(name) {
  const result = await fetch("/themes/glow/" + name + ".bin");
  if (!result.ok) throw Error("Missing head model: " + name);
  const data = await result.arrayBuffer();
  const [n, count] = new Uint32Array(data, 0, 2);
  const raw = new T.InterleavedBuffer(new Float32Array(data, 8, n * 5), 5);
  shapeHair(name, raw.array);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    "position",
    new T.InterleavedBufferAttribute(raw, 3, 0),
  );
  geometry.setAttribute("uv", new T.InterleavedBufferAttribute(raw, 2, 3));
  geometry.setIndex(
    new T.BufferAttribute(new Uint16Array(data, 8 + n * 20, count), 1),
  );
  if (name === "vikram") fitGroom(geometry, raw);
  else geometry.setAttribute("landmark", geometry.attributes.position);
  geometry.computeVertexNormals();
  // A single smooth normal at a vertex even when it straddles texture islands.
  const normals = geometry.attributes.normal,
    shared = new Map(),
    refs = [];
  for (let i = 0; i < n; i++) {
    const key = raw.array.subarray(i * 5, i * 5 + 3).join(",");
    if (!shared.has(key)) shared.set(key, V());
    refs.push(shared.get(key).add(V().fromBufferAttribute(normals, i)));
  }
  for (let i = 0; i < n; i++) refs[i].normalize().toArray(normals.array, 3 * i);
  const blob = new Blob([new Uint8Array(data, 8 + n * 20 + count * 2)], {
    type: "image/webp",
  });
  const map = new T.Texture(
    await createImageBitmap(blob, { colorSpaceConversion: "none" }),
  );
  map.flipY = false;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return [name, { geometry, map }];
}
const cast = Object.fromEntries(
  await Promise.all(Object.keys(profiles).map(readHead)),
);
export function portrait(head, lead, f, style, expression) {
  const name = model(lead, f, style);
  const { geometry, map } = cast[name];
  const material = new T.MeshStandardMaterial({
    map,
    roughness: 0.77,
    metalness: 0,
  });
  material.onBeforeCompile = (shader) => {
    const shades = profiles[name].map((hex) =>
      new T.Color(hex).convertLinearToSRGB(),
    );
    shader.uniforms.targetShade = { value: shades[0] };
    shader.uniforms.baseShade = { value: shades[1] };
    shader.uniforms.hairTint = { value: shades[2] };
    shader.uniforms.emotion = expression;
    shader.uniforms.lady = { value: +f };
    shader.uniforms.cut = {
      value:
        name === "vikram" ? 1 : name === "dune" || name === "drift" ? 2 : 0,
    };

    const common =
      "uniform vec2 emotion;uniform float lady,cut;varying vec3 point;\n";
    shader.vertexShader =
      common +
      "attribute vec3 landmark;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
 #include <begin_vertex>
 point=landmark;
 float x=abs(point.x),y=point.y;
 float front=smoothstep(.45,.73,point.z);
 float lip=mix(-.644,-.632,lady);
 float corner=exp(-33.*pow(abs(x-.255),2.)-42.*pow(abs(y-lip),2.))*front;
 float cheek=exp(-22.*pow(abs(x-.396),2.)-28.*pow(abs(y+.37),2.))*front;
 float smile=cut==1.?0.:.53+.62*emotion.y;
 transformed.y+=smile*(.12*corner+.052*cheek);
 transformed.x+=sign(position.x)*smile*(.055*corner+.017*cheek);
 transformed.z+=.025*cheek*smile;
  if(cut==1.){
   // Work in the groom's original scan coordinates, before the jaw is fitted.
   float cheekLift=exp(-26.*pow(abs(x-.412),2.)-25.*pow(abs(y+.627),2.))*front;
   float grin=.57+.46*emotion.y;
   float mouth=exp(-35.*pow(abs(x-.283),2.)-46.*pow(abs(y+.975),2.))*front;
   transformed.y+=grin*(.064*mouth+.055*cheekLift);
   transformed.x+=sign(position.x)*grin*(.036*mouth+.015*cheekLift);
   transformed.z+=.026*cheekLift-.032*mouth;
   transformed.y+=.017*grin*exp(-118.*pow(abs(y+.383),2.)-45.*pow(abs(x-.305),2.))*front;

 }
 float eyeY=cut==1.?-.314:mix(-.06,.0,lady);
 float lid=(1.-smoothstep(.08,.17,abs(x-.31)))*(1.-smoothstep(.054,.136,abs(y-eyeY)))*front;
 transformed.y-=lid*(y-eyeY+.024)*emotion.x*.86;
 `,
      );
    shader.fragmentShader =
      common +
      "uniform vec3 targetShade,baseShade,hairTint;\n" +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
 vec3 texel=sRGBTransferOETF(diffuseColor).rgb;
 vec3 p=point;
 float x=abs(p.x);
 float zone=1.-smoothstep(.36,.71,p.y);
 float face=smoothstep(.15,.54,p.z)*(1.-smoothstep(.48,.78,x))*zone;
 float warmth=(texel.r-texel.b)/max(.13,texel.r);
 float skin=smoothstep(.065,.255,warmth)*smoothstep(.102,.238,texel.r);
 skin=max(skin,face*smoothstep(.11,.273,texel.r)*.92);
 float lipY=cut==1.?-.98:mix(-.66,-.633,lady);
 float lips=exp(-22.*p.x*p.x-144.*pow(abs(p.y-lipY),2.))*face;
 float eyes=exp(-46.*pow(abs(x-.318),2.)-214.*pow(abs(p.y+(cut==1.?.311:.044)),2.))*face;
 float brow=exp(-46.*pow(abs(x-.319),2.)-225.*pow(abs(p.y-(cut==1.?-.11:.093)),2.))*face;
 vec3 diff=texel-baseShade;
 vec3 corrected=targetShade+diff*min(vec3(1.41),targetShade/baseShade);
 corrected-=vec3(.006,.062,.055)*lips;
 // Preserve the natural shadows at the hairline, lips and temples.
 float contrast=1.-smoothstep(.38,.67,baseShade.r);
 float side=smoothstep(.55,.83,x)*(1.-smoothstep(.09,.57,p.z));
 float temple=side*smoothstep(-.12,.21,p.y);
 float beard=(1.-lady)*smoothstep(.43,.83,-p.y)*(1.-smoothstep(.45,.94,p.z));
 float accent=clamp(temple*.65+beard*.47+.49*lips,.0,.82);
 corrected=mix(corrected,texel,accent*contrast);
 corrected*=1.-.17*contrast*max(eyes,brow);
 float l=dot(texel,vec3(.299,.587,.114));
 float coverage=clamp(1.-.75*eyes-.61*brow,0.,1.);
 float hairline=smoothstep(.39,.70,p.y+.19*x);
 // Blend the short hair through the temples, keeping the ear and brow clear.
 if(cut>0.){
   float contour=smoothstep(.09,.68,p.z);
   float templeHeight=mix(.035,.475,contour)-.39*smoothstep(.4,1.,-p.z);
   float grain=fract(sin(dot(floor(198.*p),vec3(13.12,81.2,27.4)))*27248.6);
   float wear=smoothstep(templeHeight-.09,templeHeight+.18,p.y+.066*(grain-.5));
   hairline=max(hairline,wear);
 }
 if(cut==1.){
    // The hairline and the sideburns overlap. Follow the top of the ears
    // at both temples and feather the edge in the scan's own coordinates.
    float theta=atan(x,p.z*.85);
    float rim=.303+.04*smoothstep(.04,.35,theta)-.235*smoothstep(.4,.86,theta)
       -.56*smoothstep(1.01,1.21,theta)-.074*smoothstep(1.21,1.33,theta)
       +.192*smoothstep(1.33,1.54,theta)-.53*smoothstep(1.76,2.26,theta)
       -.067*smoothstep(2.26,3.,theta);
    float strand=sin(179.*theta+11.*p.y+2.*sin(27.*theta));
    hairline=smoothstep(rim-.09,rim+.018,p.y+.009*strand);
 }
 float locks=max(hairline,(1.-face)*smoothstep(.48,.76,x)*lady);
 float isHair=max(locks,(1.-face)*smoothstep(.13,.73,-p.z))*(1.-.89*skin*(1.-hairline));
 vec3 groomed=hairTint*(.4+1.77*l)+vec3((l-.3)*.39);
 vec3 colour=mix(texel,corrected,skin*coverage*(1.-hairline));
 if(cut>0.){
   vec3 fibres=hairTint*(.35+1.36*l)+vec3(.072*max(0.,l-.29));
   colour=mix(colour,fibres,hairline*(cut==1.?.994:.92));
 }else colour=mix(colour,groomed,.73*isHair);
  if(cut==1.){
  // Stubble density follows the scanned cheek, lip line and whisker growth.
  float chin=-p.y;
  float st=atan(x,p.z+.14);
  float f=fract(sin(dot(floor(vec3(st*242.,p.y*121.,p.z*133.)),vec3(7.8,24.17,58.1)))*15824.);
  float strands=.5+.5*sin(st*701.+7.*sin(32.*st+3.*chin)+chin*22.);
  float hairNoise=(f-.5)*.047+(strands-.5)*.021;
  float cheekEdge=1.088-.69*pow(clamp((st-.154)/1.03,0.,1.),1.83);
  float bristle=smoothstep(cheekEdge-.127,cheekEdge+.146,chin+hairNoise);
  bristle*=mix(smoothstep(.128,.3,p.z),smoothstep(-.25,.12,p.z),smoothstep(.64,.956,chin));
  float upperLip=.803+.114*pow(min(1.,x/.304),1.74);
  float moustache=(1.-smoothstep(.23,.347,x))*smoothstep(.854,1.04,p.z)
   *(1.-smoothstep(.022,.075,abs(chin-upperLip+hairNoise*.48)))*(.76+.24*smoothstep(.006,.09,x));
  float gap=1.-smoothstep(.002,.046,abs(chin-.993)+.143*pow(min(x/.307,1.5),3.4)-.089);
  float temple=smoothstep(.804,1.11,st+hairNoise)*(1.-smoothstep(1.14,1.31,st+hairNoise));
  float sideBurn=temple*smoothstep(-.754,-.419,p.y)*smoothstep(.042,.199,p.z)*(.67+.25*f);
  float bridge=smoothstep(.263,.336,x)*(1.-smoothstep(.35,.44,x))*smoothstep(.864,.987,chin)*smoothstep(.746,.915,p.z);
  float density=max(moustache*.84,max(max(bristle,sideBurn)*(1.-gap),bridge*.38));
  vec3 dark=vec3(.098,.069,.059)*(.59+.63*f+.32*strands)+.077*colour;
  colour=mix(colour,dark,clamp(density*(.616+.195*f+.094*strands),0.,.975));
  float arc=-.123+.037*sin(7.*(x-.105))-.035*smoothstep(.345,.5,x);
  float arch=smoothstep(.083,.17,x)*(1.-smoothstep(.433,.538,x))*(1.-smoothstep(.013,.063,abs(p.y-arc+.23*hairNoise)))*smoothstep(.41,.72,p.z);
  colour=mix(colour,dark,arch*.58);
  colour*=1.-.28*smoothstep(.64,.87,p.z)*(1.-smoothstep(.014,.055,abs(chin-.981)))*(1.-smoothstep(.21,.33,x));
 }
 colour*=1.-.22*contrast*face*(1.-smoothstep(.12,.35,l));
 diffuseColor.rgb=sRGBTransferEOTF(vec4(clamp(colour,0.,1.),1.)).rgb;`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
 // Wrapped, diffuse fill on the camera side of the backlit faces.
 float soft=.5+.5*dot(normal,normalize(vec3(.23,.63,.74)));
 float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
 outgoingLight+=diffuseColor.rgb*(.165+.33*soft);
 outgoingLight+=vec3(.22,.092,.049)*pow(edge,3.)*(diffuseColor.r+.035);
 if(cut==1.){
   float glint=length((vec2(abs(point.x+.018),point.y)-vec2(.304,-.312))*vec2(1.,1.4));
   outgoingLight+=vec3(.37,.32,.275)*(1.-smoothstep(.005,.021,glint))*(1.-emotion.x)*smoothstep(.5,.77,point.z);
   float temple=atan(abs(point.x),point.z*.85);
   float root=mix(.34,-.34,smoothstep(.51,1.29,temple));
   float mask=smoothstep(root-.035,root+.089,point.y);
   outgoingLight=mix(outgoingLight,min(outgoingLight,vec3(.034,.022,.018)),mask);
 }
 #include <opaque_fragment>`,
        );
  };
  const bust = new T.Mesh(geometry, material);
  bust.name = "HSRD " + name;
  bust.castShadow = bust.receiveShadow = true;
  head.add(bust);
  dressHair(head, name, style, lead);
}
