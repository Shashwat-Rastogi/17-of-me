export default async({p,shot})=>{await shot('ti0');await p.evaluate(()=>{document.querySelector('#mv').click();__dbg.draw()});await shot('ti1');}
