import { useState } from "react";
import { Calculator as CalculatorIcon, X, Delete } from "lucide-react";

export default function FloatingCalculator(){
 const [open,setOpen]=useState(false),[display,setDisplay]=useState("0"),[stored,setStored]=useState<number|null>(null),[operator,setOperator]=useState<string|null>(null),[fresh,setFresh]=useState(false);
 function digit(v:string){setDisplay(old=>fresh||old==="0"?v:old.length<14?old+v:old);setFresh(false);}
 function decimal(){if(fresh){setDisplay("0.");setFresh(false);}else if(!display.includes("."))setDisplay(display+".");}
 function clear(){setDisplay("0");setStored(null);setOperator(null);setFresh(false);}
 function choose(op:string){const n=Number(display);if(stored!==null&&operator&&!fresh){const result=calculate(stored,n,operator);setDisplay(String(result));setStored(result);}else setStored(n);setOperator(op);setFresh(true);}
 function equals(){if(stored===null||!operator)return;const result=calculate(stored,Number(display),operator);setDisplay(String(result));setStored(null);setOperator(null);setFresh(true);}
 function calculate(a:number,b:number,op:string){const n=op==="+"?a+b:op==="−"?a-b:op==="×"?a*b:b===0?NaN:a/b;return Number.isFinite(n)?Number(n.toFixed(8)):0;}
 function back(){setDisplay(v=>v.length>1?v.slice(0,-1):"0");setFresh(false);}
 const keys=[["AC","clear"],["⌫","back"],["%","percent"],["÷","÷"],["7","digit"],["8","digit"],["9","digit"],["×","×"],["4","digit"],["5","digit"],["6","digit"],["−","−"],["1","digit"],["2","digit"],["3","digit"],["+","+"],["0","zero"],[".","decimal"],["=","equals"]];
 function press(label:string,action:string){if(action==="clear")clear();else if(action==="back")back();else if(action==="percent"){setDisplay(String(Number(display)/100));setFresh(true);}else if(action==="decimal")decimal();else if(action==="equals")equals();else if(action==="zero")digit("0");else if(action==="digit")digit(label);else choose(action);}
 return <div className="floating-calculator">
  <button className="calculator-launch" aria-label="Open calculator" title="Calculator" onClick={()=>setOpen(v=>!v)}><CalculatorIcon size={19}/></button>
  {open&&<section className="calculator-panel" aria-label="Calculator">
   <header><b>Calculator</b><button aria-label="Close calculator" onClick={()=>setOpen(false)}><X size={17}/></button></header>
   <div className="calculator-display" aria-live="polite">{display}</div>
   <div className="calculator-keys">{keys.map(([label,action],i)=><button key={i} className={action==="equals"?"calc-equals":(["÷","×","−","+"].includes(label)?"calc-operator":"")+(action==="clear"?" calc-clear":"")} style={action==="zero"?{gridColumn:"span 2"}:undefined} onClick={()=>press(label,action)}>{label==="⌫"?<Delete size={17}/>:label}</button>)}</div>
  </section>}
 </div>;
}
