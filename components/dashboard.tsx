"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ArrowUpRight, ChartNoAxesCombined, CircleCheck, Package, ShieldCheck, Upload } from "lucide-react";
import { evaluate, money } from "@/lib/pricing";
import { Empty, Loading, Note, PageHead, Status } from "./common";
import { useWorkspace } from "./workspace";

export function Dashboard() {
  const { workspace, pending, save, saving } = useWorkspace();
  const [margin,setMargin] = useState(String(workspace.margin));
  const [message,setMessage] = useState({text:"",error:false});
  useEffect(()=>{setMargin(String(workspace.margin));},[workspace.margin,workspace.title]);
  const quotes = useMemo(()=>workspace.products.map(product=>evaluate(workspace,product)),[workspace]);
  const proposals = quotes.filter(quote=>quote.suggested !== null);
  const compliant = proposals.filter(quote=>quote.suggested! >= quote.floor).length;
  const needsReview = quotes.filter(quote=>quote.action==="Review").length;
  const openProposals = proposals.filter(({product,suggested,reason}) => !workspace.decisions.some(decision => decision.sku === product.sku && decision.current === product.price && decision.proposed === suggested && decision.reason === reason));
  const priorities = openProposals.slice(0,5);
  return <div className="container app-page">
    <PageHead title="Pricing overview" description="See what to change, where to look closer, and how each proposal affects your margin."><Link href="/import" className="button secondary"><Upload size={16}/> Import CSVs</Link></PageHead>
    {pending ? <Loading/> : <>
      <div className="metrics">
        {[
          {icon:Package,label:"Products tracked",value:quotes.length,detail:"Active catalogue"},
          {icon:ChartNoAxesCombined,label:"Price proposals",value:proposals.length,detail:`${proposals.filter(q=>q.action==="Raise").length} raise · ${proposals.filter(q=>q.action==="Lower").length} lower`},
          {icon:ShieldCheck,label:"Clear the margin floor",value:proposals.length ? `${compliant}/${proposals.length}` : "—",detail:`At a ${workspace.margin}% margin target`},
          {icon:CircleCheck,label:"Needs review",value:needsReview,detail:"Evidence or margin constraints"}
        ].map(({icon:Icon,label,value,detail})=><div className="metric panel" key={label}><div className="metric-top"><span>{label}</span><div className="metric-icon"><Icon size={17}/></div></div><strong>{value}</strong><small>{detail}</small></div>)}
      </div>
      <div className="dashboard-grid">
        <section className="panel priority">
          <div className="panel-head"><div><h2>Priority recommendations</h2><p>Open a product to check the evidence and model a new price.</p></div><Link className="text-link" href="/catalogue">Catalogue <ArrowRight size={15}/></Link></div>
          {!priorities.length ? <Empty title="No pending price proposals" text={quotes.length ? "Check the catalogue for product details and review flags." : "Import your catalogue, sales history, and market listings to get started."} link={quotes.length ? "/catalogue" : "/import"} label={quotes.length ? "Open catalogue" : "Import data"}/> :
            <div className="table-scroll" role="region" aria-label="Priority recommendations table" tabIndex={0}><table><thead><tr><th>Product</th><th>Signal</th><th>Current</th><th>Proposed</th><th><span className="sr-only">Details</span></th></tr></thead>
            <tbody>{priorities.map(({product,action,suggested})=><tr key={product.sku}><td><Link className="product-name" href={`/catalogue/${product.sku}`}>{product.name}</Link><small>{product.sku} · {product.pack} {product.unit}</small></td><td><Status action={action}/></td><td>{money(product.price)}</td><td><strong>{money(suggested!)}</strong></td><td><Link className="icon-button row-link" aria-label={`Open ${product.name}`} href={`/catalogue/${product.sku}`}><ArrowUpRight size={17}/></Link></td></tr>)}</tbody></table></div>}
        </section>
        <section className="panel guardrail" id="margin">
          <div className="guard-top"><ShieldCheck size={24}/><span>Margin guardrail</span></div>
          <div className="guard-number">{workspace.margin}<span>%</span></div>
          <p>Minimum gross margin</p>
          <div className="guard-divider"/>
          <p>The minimum price is unit cost divided by one minus your target margin, rounded up to the nearest paise.</p>
          <form onSubmit={async e=>{e.preventDefault();try{await save({kind:"margin",margin:Number(margin)});setMessage({text:"Margin target saved.",error:false});}catch(failure){setMessage({text:(failure as Error).message,error:true});}}}>
            <label htmlFor="margin-input">Set target (%)</label>
            <div className="inline-fields"><input id="margin-input" type="number" min="0" max="95" step="1" required value={margin} onChange={e=>setMargin(e.target.value)}/><button disabled={saving} className="button secondary small">Save</button></div>
            <Note message={message.text} error={message.error}/>
          </form>
        </section>
      </div>
    </>}
  </div>;
}
