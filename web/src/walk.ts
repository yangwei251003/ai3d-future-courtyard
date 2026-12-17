// Walkable union of the six terraces and their connecting bridges, in metres.
export function walkable(x:number,z:number){
  const a=Math.abs(x)
  const r=Math.hypot(a,z+12)
  const garden=Math.hypot(a-22,z-6)
  if(r<4.96 || Math.hypot(a-24,z-7)<.87 || Math.hypot(a-24,z+13)<.95)return false
  if(garden>5.1&&garden<6.5){
    const angle=Math.atan2(z-6,a-22)
    if(Math.cos(angle*8)<-.62)return false
  }
  if(r>5.39&&r<7.58){
    const b=Math.atan2(z+12,a)
    if(Math.cos(12*b)<-.43 && Math.cos(4*b)>-.5)return false
  }
  return (a<2.48&&z>=8&&z<39.5)||(a<2.03&&z>=-8&&z<=2)||
    Math.hypot(a,z-6)<7.56||garden<6.56||r<7.57||Math.hypot(a-22,z+12)<4.56||
    (a>=7&&a<=19&&(Math.abs(z-6)<1.53||Math.abs(z+12)<1.53))||
    (Math.abs(a-22)<1.53&&z>=-9&&z<=1)
}
