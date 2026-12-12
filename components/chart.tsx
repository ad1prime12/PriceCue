"use client";

import { Chart as ChartJS, CategoryScale, LinearScale, BarController, BarElement, LineController, LineElement, PointElement, Tooltip, Filler } from "chart.js";
import { useEffect, useRef } from "react";

ChartJS.register(CategoryScale, LinearScale, BarController, BarElement, LineController, LineElement, PointElement, Tooltip, Filler);

export function PriceChart({type,labels,values,label,format="number"}:{type:"bar"|"line";labels:string[];values:number[];label:string;format?:"number"|"money"}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const labelsKey = JSON.stringify(labels);
  const valuesKey = JSON.stringify(values);
  useEffect(()=>{
    if (!canvas.current) return;
    const chart = new ChartJS(canvas.current,{
      type,data:{labels:JSON.parse(labelsKey),datasets:[{label,data:JSON.parse(valuesKey),backgroundColor:type==="line" ? "#eeeafe" : ["#c9bcff","#6d50e2","#b6a4ff","#a28bf4"],borderColor:"#684bdb",fill:type==="line",tension:.32,pointRadius:4,borderRadius:6,maxBarThickness:52}]},
      options:{
        responsive:true,maintainAspectRatio:false,
        animation:matchMedia("(prefers-reduced-motion: reduce)").matches ? false : {duration:230},
        plugins:{tooltip:{displayColors:false}},
        scales:{x:{grid:{display:false},border:{display:false},ticks:{color:"#55566b"}},y:{beginAtZero:true,grid:{color:"#eeedf4"},border:{display:false},ticks:{maxTicksLimit:5,color:"#55566b",callback:value=>format==="money" ? `₹${value}` : value}}}
      }
    });
    return ()=>chart.destroy();
  },[type,labelsKey,valuesKey,label,format]);
  return <div className="chart"><canvas ref={canvas} role="img" aria-label={`${label}. ${labels.map((value,i)=>`${value} ${format==="money"?"₹":""}${values[i]}`).join(", ")}`}/></div>;
}
