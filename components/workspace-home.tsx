"use client";

import Link from "next/link";
import { ArrowRight, ChartNoAxesCombined, History, Package, Upload } from "lucide-react";
import { Loading, PageHead } from "./common";
import { useWorkspace } from "./workspace";

const sections = [
  {href:"/dashboard",title:"Pricing overview",description:"Prioritize price changes and set your minimum margin.",icon:ChartNoAxesCombined},
  {href:"/catalogue",title:"Product catalogue",description:"Compare market prices and test a price change.",icon:Package},
  {href:"/import",title:"Import data",description:"Upload your catalogue, sales, and competitor listings.",icon:Upload},
  {href:"/decisions",title:"Decision history",description:"Review and export accepted or rejected proposals.",icon:History}
];

export function WorkspaceHome() {
  const {workspace,pending,error} = useWorkspace();
  const hasProducts = workspace.products.length>0;
  return <div className="container app-page">
    <PageHead title="Your pricing workspace" description="Review your prices, test a change, and keep track of the decisions you make."/>
    {pending ? <Loading/> : <>
      {!error && <section className="panel recommendation workspace-start">
        <div>
          <h2>{hasProducts ? "Review your pricing recommendations" : "Start with your product data"}</h2>
          <p>{hasProducts
            ? `${workspace.products.length} ${workspace.products.length===1?"product is":"products are"} in your catalogue. Open the overview to see which prices need attention.`
            : "Bring your catalogue, monthly sales, and competitor listings together. You can preview the rows before saving them."}</p>
          <Link href={hasProducts?"/dashboard":"/import"} className="button primary">
            {hasProducts?"View pricing overview":"Import your data"} <ArrowRight size={17}/>
          </Link>
        </div>
      </section>}
      <nav className="workspace-sections" aria-label="Workspace sections">
        {sections.map(({href,title,description,icon:Icon})=><Link key={href} href={href} className="panel pad workspace-section">
          <span className="metric-icon"><Icon size={18}/></span>
          <h2>{title} <ArrowRight size={15} aria-hidden="true"/></h2>
          <p>{description}</p>
        </Link>)}
      </nav>
    </>}
  </div>;
}
