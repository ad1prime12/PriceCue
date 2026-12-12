"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Download, Search, Upload } from "lucide-react";
import { evaluate, isoDay, money, round } from "@/lib/pricing";
import { downloadCsv } from "@/lib/csv-download";
import { Empty, Loading, PageHead, Status } from "./common";
import { useWorkspace } from "./workspace";

export function Catalogue({initialFilter}:{initialFilter:string}) {
  const {workspace,pending} = useWorkspace();
  const [search,setSearch] = useState("");
  const [filter,setFilter] = useState(initialFilter);
  const quotes = useMemo(()=>workspace.products.map(product=>evaluate(workspace,product)),[workspace]);
  const results = quotes.filter(({product,action})=>(!filter || action===filter) && `${product.name} ${product.sku} ${product.variant}`.toLowerCase().includes(search.trim().toLowerCase()));

  function exportResults() {
    downloadCsv(
      `pricecue-recommendations-${isoDay()}.csv`,
      [
        "sku","product","variant","pack_size","pack_unit","stock_units","current_price_inr",
        "market_low_inr","market_median_inr","market_high_inr","sales_trend_pct",
        "margin_floor_inr","recommendation","proposed_price_inr","reason"
      ],
      results.map(({product,low,median,high,trend,floor,action,suggested,reason})=>[
        product.sku,product.name,product.variant,product.pack,product.unit,product.stock,product.price,
        low,median,high,trend===null?null:round(trend),floor,action,suggested,reason
      ])
    );
  }

  return <div className="container app-page">
    <PageHead title="Product catalogue" description="Compare current prices with the market for the same pack size."><Link href="/import" className="button secondary"><Upload size={16}/> Import CSVs</Link></PageHead>
    {pending ? <Loading/> : !quotes.length ? <Empty title="Your catalogue is empty" text="Upload the three CSVs to analyse your products." link="/import" label="Import data"/> :
      <section className="panel">
        <div className="filters"><label><Search size={16}/><span className="sr-only">Search products</span><input type="search" placeholder="Search name, SKU or variant" value={search} onChange={e=>setSearch(e.target.value)}/></label>
          <select aria-label="Filter by recommendation" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All recommendations</option>{["Raise","Lower","Keep","Review"].map(option=><option key={option}>{option}</option>)}</select>
          <span className="muted" role="status">{results.length} of {quotes.length} products</span>
          <button type="button" className="button secondary small" onClick={exportResults} disabled={!results.length}>
            <Download size={16}/> Export shown products
          </button>
        </div>
        {!results.length ? <div className="no-results">No products match your search.</div> :
          <div className="table-scroll" role="region" aria-label="Product catalogue table" tabIndex={0}><table><thead><tr><th>Product</th><th>Current price</th><th>Market low / median / high</th><th>Sales trend</th><th>Signal</th><th><span className="sr-only">Details</span></th></tr></thead>
          <tbody>{results.map(({product,action,low,median,high,trend})=><tr key={product.sku}>
            <td><Link className="product-name" href={`/catalogue/${product.sku}`}>{product.name}</Link><small>{product.sku} · {product.pack} {product.unit}</small></td>
            <td>{money(product.price)}</td><td className="nowrap">{median === null ? "—" : <>{money(low!)} / <strong>{money(median)}</strong> / {money(high!)}</>}</td>
            <td className={trend !== null && trend<0 ? "negative" : "muted"}>{trend === null ? "—" : `${trend>0?"+":""}${Math.round(trend)}%`}</td><td><Status action={action}/></td>
            <td><Link className="icon-button row-link" href={`/catalogue/${product.sku}`} aria-label={`Open ${product.name}`}><ArrowUpRight size={16}/></Link></td>
          </tr>)}</tbody></table></div>}
      </section>}
  </div>;
}
