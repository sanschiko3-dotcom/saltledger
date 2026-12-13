// Provides reproducible random streams and collection helpers.
export function mulberry32(seed=1){let state=seed>>>0;const rng=()=>{let t=state+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};rng.getState=()=>state>>>0;rng.setState=value=>{state=value>>>0;};return rng;}
export const range=(rng,min,max)=>min+(max-min)*rng();
export const integer=(rng,min,max)=>Math.floor(range(rng,min,max+1));
export const pick=(rng,items)=>items.length?items[Math.floor(rng()*items.length)]:undefined;
export function shuffle(rng,items){const result=[...items];for(let i=result.length-1;i>0;i--){const j=integer(rng,0,i);[result[i],result[j]]=[result[j],result[i]];}return result;}
