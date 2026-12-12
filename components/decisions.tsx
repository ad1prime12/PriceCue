"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import { isoDay, money } from "@/lib/pricing";
import { downloadCsv } from "@/lib/csv-download";
import { Empty, Loading, PageHead } from "./common";
import { useWorkspace } from "./workspace";

export function Decisions({accepted}:{accepted:boolean}) {
  const {workspace,pending} = useWorkspace();
  const items = workspace.decisions.filter(d=>d.accepted===accepted);
  const status = accepted ? "accepted" : "rejected";

  function exportDecisions() {
    downloadCsv(
      `pricecue-${status}-decisions-${isoDay()}.csv`,
      ["decision_id","sku","product","status","current_price_inr","proposed_price_inr","recorded_at_utc","reason"],
      items.map(item=>[item.id,item.sku,item.name,status,item.current,item.proposed,item.date,item.reason])
    );
  }

  return <div className="container app-page">
    <PageHead title="Decision history" description="Review the prices and evidence recorded when each proposal was accepted or rejected.">
      {!pending && <button type="button" className="button secondary" onClick={exportDecisions} disabled={!items.length}>
        <Download size={16}/> Export {status} decisions
      </button>}
    </PageHead>
    <nav className="tabs" aria-label="Decision status">
      <Link href="/decisions?status=accepted" className={accepted?"selected":""} aria-current={accepted?"page":undefined}>Accepted</Link>
      <Link href="/decisions?status=rejected" className={!accepted?"selected":""} aria-current={!accepted?"page":undefined}>Rejected</Link>
    </nav>
    {pending ? <Loading/> : !items.length ? <Empty title={`No ${accepted?"accepted":"rejected"} proposals yet`} text="Open a product with a price proposal and record your decision from the what-if simulator." link="/dashboard" label="View recommendations"/> :
      <section className="panel table-scroll" aria-label="Recorded decisions table" tabIndex={0}><table><thead><tr><th>Product</th><th>Recorded price</th><th>Date</th><th>Evidence at decision time</th></tr></thead>
      <tbody>{items.map(item=><tr key={item.id}><td><strong>{item.name}</strong><small>{item.sku}</small></td><td className="nowrap">{money(item.current)} → <strong>{money(item.proposed)}</strong></td><td className="nowrap">{new Date(item.date).toLocaleDateString("en-IN")}</td><td>{item.reason}</td></tr>)}</tbody></table></section>}
  </div>;
}
