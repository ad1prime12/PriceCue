"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, Pencil, ShieldCheck } from "lucide-react";
import { evaluate, grossMargin, money, round, simulate } from "@/lib/pricing";
import { Empty, Loading, Note, PageHead, Status } from "./common";
import { PriceChart } from "./chart";
import { useWorkspace } from "./workspace";

type Quote = ReturnType<typeof evaluate>;
const priceOrDash = (val:number|null) => val === null ? "—" : money(val);
const monthName = (month:string) => new Intl.DateTimeFormat("en",{month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(`${month}-01T00:00:00Z`));
function safeSource(value:string) {
  try { const url = new URL(value); return ["https:","http:"].includes(url.protocol) ? url.href : null; } catch { return null; }
}

export function ProductDetail({sku,tab}:{sku:string;tab:string}) {
  const {workspace,pending,mode} = useWorkspace();
  const product = workspace.products.find(p=>p.sku===sku);
  const path = `/catalogue/${encodeURIComponent(sku)}`;
  const quote = product ? evaluate(workspace,product) : null;
  return <div className="container app-page">
    <Link className="text-link back-link" href="/catalogue"><ArrowLeft size={16}/> Catalogue</Link>
    {pending ? <Loading/> : !quote || !product ? <Empty title="Product unavailable" text="Choose a product from the active workspace catalogue." link="/catalogue" label="View catalogue"/> : <>
      <PageHead title={product.name} description={`${product.sku} · ${product.variant || "Standard"} · ${product.pack} ${product.unit}`}><Status action={quote.action}/></PageHead>
      <nav className="tabs" aria-label="Product sections">
        {[["Overview","overview"],["Competitor sources","sources"],["What-if simulator","simulator"]].map(([label,key])=><Link key={key} href={key==="overview"?path:`${path}?tab=${key}`} className={tab===key?"selected":""} aria-current={tab===key?"page":undefined}>{label}</Link>)}
      </nav>
      {tab==="overview" && <Overview key={`${mode}-${product.sku}`} quote={quote} path={path}/>}
      {tab==="sources" && <Sources quote={quote}/>}
      {tab==="simulator" && <Simulator quote={quote} key={`${workspace.title}-${product.sku}-${quote.suggested}`}/>}
    </>}
  </div>;
}

function Overview({quote,path}:{quote:Quote;path:string}) {
  const {saving} = useWorkspace();
  const {product,suggested,floor,recent,median,low,high} = quote;
  const [editing,setEditing] = useState(false);
  const [saved,setSaved] = useState(false);
  return <>
    <section className="panel recommendation">
      <div><div className="eyebrow"><ShieldCheck size={16}/> Pricing recommendation</div><h2>{suggested === null ? quote.action==="Review" ? "Review this product" : "Keep the current price" : `Test ${money(suggested)}`}</h2><p>{quote.reason}</p>
      <div className="actions">
        {suggested !== null && <Link href={`${path}?tab=simulator`} className="button primary small">Run a what-if <ArrowRight size={15}/></Link>}
        <button
          type="button" className="button secondary small" aria-expanded={editing} disabled={saving}
          onClick={()=>{setSaved(false);setEditing(previous=>!previous);}}
        ><Pencil size={14}/> Edit product</button>
      </div>
      {saved && <Note message="Product updated. Pricing recommendations have been recalculated."/>}
      </div>
      {editing ? <ProductEditor
        product={product}
        onCancel={()=>setEditing(false)}
        onSaved={()=>{setEditing(false);setSaved(true);}}
      /> : <dl><div><dt>Current price</dt><dd>{money(product.price)}</dd></div><div><dt>Unit cost</dt><dd>{money(product.cost)}</dd></div><div><dt>Margin floor</dt><dd>{money(floor)}</dd></div><div><dt>Stock on hand</dt><dd>{product.stock} units</dd></div><div><dt>Gross margin</dt><dd>{grossMargin(product.price,product.cost).toFixed(1)}%{suggested !== null && <> → {grossMargin(suggested,product.cost).toFixed(1)}%</>}</dd></div></dl>}

    </section>
    <div className="two-up">
      <section className="panel pad"><h2>Monthly sales</h2><p className="muted">Latest three observed months</p>
        {recent.length ? <><PriceChart type="line" label="Units sold" labels={recent.map(s=>monthName(s.month))} values={recent.map(s=>s.units)}/><div className="chart-foot">{recent.map(s=><span key={s.month}>{monthName(s.month)} <strong>{s.units}</strong></span>)}</div></> : <p>No sales records available.</p>}
      </section>
      <section className="panel pad"><h2>Market price range</h2><p className="muted">Comparable listings per {product.pack} {product.unit}</p>
        {median !== null ? <><PriceChart type="bar" label="Price" format="money" labels={["Low","Median","High","Yours"]} values={[low!,median,high!,product.price]}/><div className="chart-foot"><span>Low <strong>{money(low!)}</strong></span><span>Median <strong>{money(median)}</strong></span><span>High <strong>{money(high!)}</strong></span></div></> : <p>No fresh comparable listings available.</p>}
      </section>
    </div>
  </>;
}

function ProductEditor({product,onCancel,onSaved}:{
  product:Quote["product"];onCancel:()=>void;onSaved:()=>void;
}) {
  const {mode,saving,save} = useWorkspace();
  const [price,setPrice] = useState(String(product.price));
  const [cost,setCost] = useState(String(product.cost));
  const [stock,setStock] = useState(String(product.stock));
  const [error,setError] = useState("");
  const changed = Number(price)!==product.price || Number(cost)!==product.cost || Number(stock)!==product.stock;

  return <form className="form-stack" aria-label="Edit product details" onSubmit={async event=>{
    event.preventDefault();
    if (saving || !changed) return;
    setError("");
    try {
      await save({kind:"updateProduct",sku:product.sku,price:Number(price),cost:Number(cost),stock:Number(stock)});
      onSaved();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not update this product.");
    }
  }}>
    <p className="muted">Updates apply to your {mode==="cloud"?"cloud":"browser-local"} catalogue.</p>
    <label htmlFor="edit-price">Current pack price (₹)</label>
    <input id="edit-price" type="number" min=".01" max="1000000000" step=".01" inputMode="decimal" required autoFocus disabled={saving} value={price} onChange={event=>setPrice(event.target.value)}/>
    <label htmlFor="edit-cost">Unit cost (₹)</label>
    <input id="edit-cost" type="number" min="0" max="1000000000" step=".01" inputMode="decimal" required disabled={saving} value={cost} onChange={event=>setCost(event.target.value)}/>
    <label htmlFor="edit-stock">Stock on hand (units)</label>
    <input id="edit-stock" type="number" min="0" max="1000000000" step="1" inputMode="numeric" required disabled={saving} value={stock} onChange={event=>setStock(event.target.value)}/>
    <Note message={error} error/>
    <div className="actions">
      <button type="submit" className="button primary small" disabled={saving || !changed}>{saving ? "Saving…" : "Save product"}</button>
      <button type="button" className="button secondary small" disabled={saving} onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}

function Sources({quote}:{quote:Quote}) {
  return <section className="panel">
    <div className="panel-head"><div><h2>Competitor listings</h2><p>Prices are normalized to {quote.product.pack} {quote.product.unit}. Only fresh, comparable listings feed the market range.</p></div></div>
    {!quote.listings.length ? <div className="no-results">No competitor listings matched this product.</div> : <div className="table-scroll" role="region" aria-label="Competitor listings table" tabIndex={0}><table><thead><tr><th>Listing and seller</th><th>Original pack</th><th>Normalized</th><th>Source</th><th>Observed</th><th>Status</th></tr></thead>
    <tbody>{quote.listings.map((listing,i)=>{
      const url = safeSource(listing.source);
      return <tr key={i}>
        <td><strong>{listing.name}</strong><small>{listing.seller} · {listing.variant || "Standard"}</small></td>
        <td>{money(listing.price)} / {listing.pack} {listing.unit}</td><td>{priceOrDash(listing.normalized)}</td>
        <td>{url ? <a className="text-link" href={url} target="_blank" rel="noreferrer">Open source <ExternalLink size={13}/></a> : listing.source}{listing.synthetic && <small>Synthetic observation</small>}</td>
        <td className="nowrap">{listing.date}</td><td><span className={listing.status==="Comparable"?"badge raise":"badge review"}>{listing.status}</span>{listing.stale && listing.status!=="Stale" && <small>Also stale</small>}</td>
      </tr>;
    })}</tbody></table></div>}
  </section>;
}

function Simulator({quote}:{quote:Quote}) {
  const {workspace,saving,save} = useWorkspace();
  const {product,latest,suggested,floor} = quote;
  const [price,setPrice] = useState(String(suggested ?? product.price));
  const [quantity,setQuantity] = useState(String(latest));
  const [message,setMessage] = useState({text:"",error:false});
  const val = Number(price);
  const count = Number(quantity);
  const valid = price !== "" && Number.isFinite(val) && val>0 && val<=1e9 && round(val)===val && quantity!=="" && Number.isInteger(count) && count>=0 && count<=1e9;
  const result = valid ? simulate(product,latest,val,count) : null;
  const baseline = simulate(product,latest,product.price,latest);
  const recorded = workspace.decisions.find(d=>d.sku===product.sku&&d.current===product.price&&d.proposed===suggested&&d.reason===quote.reason);
  async function record(accepted:boolean) {
    try { await save({kind:"decision",sku:product.sku,accepted});setMessage({text:accepted?"Acceptance saved.":"Rejection saved.",error:false}); }
    catch(failure){setMessage({text:(failure as Error).message,error:true});}
  }
  return <>
    <div className="two-up">
      <section className="panel pad">
        <h2>Simulated assumptions</h2><p className="muted">Edit the price and units to see how gross profit changes.</p>
        <div className="form-stack scenario">
          <label htmlFor="scenario-price">Price per pack (₹)</label><input id="scenario-price" type="number" min=".01" max="1000000000" step=".01" value={price} onChange={e=>setPrice(e.target.value)} aria-describedby="scenario-minimum"/>
          <span id="scenario-minimum" className={valid && val<floor?"negative":"muted"}>Margin floor {money(floor)}{valid && val<floor ? " · simulated price falls below the target" : ""}</span>
          <label htmlFor="scenario-units">Units sold</label><input id="scenario-units" type="number" min="0" max="1000000000" step="1" value={quantity} onChange={e=>setQuantity(e.target.value)}/>
        </div>
        {!valid && <Note message="Enter a positive price in rupees and a whole number of units." error/>}
        {!quote.recent.length && <p className="muted">Import sales to calculate the break-even volume against an observed month.</p>}
        <div className="break-even"><span>Units to match latest gross profit</span><strong>{quote.recent.length && result?.breakEven!=null ? result.breakEven.toLocaleString("en-IN") : "—"}</strong></div>
      </section>
      <section className="panel pad">
        <h2>Projected results</h2><p className="muted">Baseline uses {latest} units at {money(product.price)}.</p>
        <dl className="scenario-results">
          <div><dt>Revenue</dt><dd>{result ? money(result.revenue) : "—"}</dd></div>
          <div><dt>Gross profit</dt><dd>{result ? money(result.profit) : "—"}</dd></div>
          <div><dt>Gross margin</dt><dd>{result ? `${result.margin.toFixed(1)}%` : "—"}</dd></div>
        </dl>
        {result && <PriceChart type="bar" label="Gross profit" format="money" labels={["Baseline","Simulated"]} values={[baseline.profit,result.profit]}/>}
      </section>
    </div>
    <section className="panel pad decision-box">
      <div><h2>{suggested===null ? "No price proposal" : `Record a decision for ${money(suggested)}`}</h2><p className="muted">{suggested===null ? "Review the evidence or keep the current price." : "Acceptance records the proposed price in PriceCue. Your store price stays as entered."}</p><Note message={message.text} error={message.error}/></div>
      {suggested !== null && (recorded ? <Link className="button secondary" href={`/decisions?status=${recorded.accepted?"accepted":"rejected"}`}>{recorded.accepted?"Accepted":"Rejected"} · View decision <ArrowRight size={15}/></Link> :
        <div className="actions"><button className="button secondary" onClick={()=>record(false)} disabled={saving}>Reject proposal</button><button className="button primary" onClick={()=>record(true)} disabled={saving}>Accept {money(suggested)}</button></div>)}
    </section>
  </>;
}
