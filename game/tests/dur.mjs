export default async({p})=>{console.log(await p.evaluate(()=>Object.values(__dbg.clips).map(c=>c.name+' '+c.duration.toFixed(2)).join(', ')))}
