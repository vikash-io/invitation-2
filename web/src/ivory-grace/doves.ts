import * as T from "three";
import { workshop } from "./chapel";

// Each dove has a rigid body and two hinged pairs of wing bones. Local +X
// points along the bill, +Z along the wing. Bake the plumage once for both.
function sculpt() {
  const body = new T.Group();
  const plumage = workshop(body);
  const oval = (x:number,y:number,z:number) => new T.SphereGeometry(1,14,9).scale(x,y,z);
  const white = 0xfffefa;
  plumage.cast(oval(.36,.158,.145),white,0,0,0,0,new T.Euler(0,0,.24));
  plumage.cast(oval(.129,.164,.115),white,.237,.117,0,0,new T.Euler(0,0,-.52));
  plumage.cast(oval(.124,.119,.113),white,.298,.231,0);
  plumage.cast(new T.ConeGeometry(.045,.157,8),0xeea44c,.445,.203,0,0,new T.Euler(0,0,-1.8));
  for(const side of [-1,1]) plumage.cast(oval(.02,.019,.016),0x291909,.353,.252,.094*side);
  for(let i=-4;i<=4;i++) {
    const a=i*.117;
    plumage.cast(oval(.25,.019,.058), i%2 ? 0xfff4de:white,-.422+.014*Math.abs(i),-.089+.003*i*i,.4*Math.sin(a),0,new T.Euler(0,a,.12));
  }
  plumage.finish();
  const arm=new T.Group(), hand=new T.Group();
  const elbow=workshop(arm), tip=workshop(hand);
  elbow.cast(oval(.237,.073,.286),white,-.015,0,.185);
  for(let i=0;i<7;i++){
    const k=i/6;
    elbow.cast(oval(.227,.023,.061),i%2 ? white:0xfff5df,-.163+.084*k,-.027,k*.327+.065,0,new T.Euler(0,.15+k*.39,.09));
  }
  for(let i=0;i<10;i++){
    const k=i/9;
    const angle = 1.39-k*1.36;
    const length=.20+.127*k;
    tip.cast(oval(.055,.023,length),i%2?white:0xfff3dc,.063-Math.sin(angle)*length+.115*k,-.065*k,Math.cos(angle)*length,0,new T.Euler(.21*k,-angle,0));
  }
  tip.cast(oval(.157,.048,.24),white,.033,0,.08,0,new T.Euler(0,-.32,0));
  elbow.finish();tip.finish();
  hand.position.set(.01,0,.36);
  arm.add(hand);
  for(const side of [-1,1]){
    const wing=arm.clone();
    wing.scale.z=side;
    wing.position.set(.04,.045,side*.045);
    body.add(wing);
  }
  return body;
}

const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const smooth=(n:number)=>{const x=clamp(n);return x*x*(3-2*x)};
function heart(a:number,side:number,p:T.Vector3) {
  return p.set(side*3.93*Math.sin(a)**3,2.98+.153*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a)), 3.16+.31*Math.sin(a));
}

export function flight(scene:T.Scene, halo:T.Texture) {
  const model=sculpt();
  const point=new T.Vector3();
  const birds=[model,model.clone()].map((body,i)=>{
    const wings=body.children.filter(c=>c instanceof T.Group);
    const side=i===0?-1:1;
    const trail=[];
    for(let j=0;j<200;j++){
      heart(j*Math.PI/199,side,point);
      trail.push(point.clone());
    }
    const geometry=new T.BufferGeometry().setFromPoints(trail);
    const ribbon=new T.Points(geometry,new T.PointsMaterial({map:halo,size:.45,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    scene.add(body,ribbon);
    return {body,wings,side,ribbon};
  });
  let launch=-10;
  return {
    release(t:number){launch=t},
    update(t:number,intro:number,enter:number,still:boolean){
      const time=t-launch;
      const path=clamp((time-.83)/2.1);
      const forming=smooth(time/.83)*(1-smooth((time-2.93)/1.36));
      birds.forEach(({body,wings,side,ribbon})=>{
        ribbon.visible=!still && time<4.6 && path>0;
        if(ribbon.visible){
          ribbon.geometry.setDrawRange(0,Math.ceil(path*200));
          ribbon.material.opacity=(.75+.17*Math.sin(t*8))*(1-smooth((time-3.15)/1.45))*(1-enter);
        }
        const phase=still?0:t*1.28+side*.74;
        const beat=still?.72:Math.sin(t*8.8+side*.83);
        const bounce=still?0:Math.cos(phase)*.46-beat*.052;
        body.position.set(side*(3.55+.52*Math.sin(phase)),3.65+bounce,1.4+Math.cos(phase)*.78);
        if(!still && forming>0){
          heart(path*Math.PI,side,point);
          // Depart from opposite sides of the heart after crossing below.
          point.x+=side*.29*Math.cos(path*Math.PI);
          point.y+=Math.sin(Math.PI*clamp((time-2.93)/1.36))*.97;
          body.position.lerp(point,forming);
        }
        const appear=still?1:smooth((intro-.45)/.55);
        body.position.x+=side*((1-appear)*2+enter*4);
        body.position.y+=enter*2;
        body.scale.setScalar((.95+.11*Math.cos(phase)+.1*forming)*appear);
        body.rotation.set(0,(side===1?Math.PI:0)+side*(.37+.35*Math.sin(phase)-forming*Math.PI*(1-smooth((path-.3)/.35))),.13+.15*Math.cos(phase)+forming*(.38-path*1.2),'YXZ');
        wings.forEach((wing,j)=>{
          const sign=j?1:-1;
          wing.rotation.x=-sign*(.49+beat*.94);
          wing.children[wing.children.length-1].rotation.x=sign*(.33+.47*Math.sin(t*8.8+side*.83-1));
        });
      });
    }
  };
}
