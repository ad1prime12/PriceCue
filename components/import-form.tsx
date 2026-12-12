"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2, Download, FileSpreadsheet } from "lucide-react";
import { csvHeaders, importData, money, type CsvFiles, type CsvKind } from "@/lib/pricing";
import { Loading, Note, PageHead } from "./common";
import { useWorkspace } from "./workspace";

const files = [
  { kind:"catalogue", title:"Product catalogue",description:"SKU, product, pack, cost, current price and stock." },
  { kind:"sales", title:"Monthly sales",description:"One row per SKU and month with units sold." },
  { kind:"market", title:"Competitor listings",description:"Pack prices with a source and observation date." }
] as const;

function downloadTemplate(kind:CsvKind) {
  const header = csvHeaders[kind].join(",");
  const blob = new Blob([header,"\r\n"],{type:"text/csv;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `pricecue-${kind}-template.csv`;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

type Preview = {
  input: CsvFiles;
  data: ReturnType<typeof importData>;
  mode: ReturnType<typeof useWorkspace>["mode"];
};

export function ImportForm() {
  const {pending,saving,mode,save} = useWorkspace();
  const [selected,setSelected] = useState<Partial<Record<CsvKind,File>>>({});
  const [preview,setPreview] = useState<Preview|null>(null);
  const [result,setResult] = useState("");
  const [error,setError] = useState("");
  const [reading,setReading] = useState(false);
  const validating = useRef(false);
  const ready = preview?.mode === mode ? preview : null;

  async function validate(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (validating.current || saving) return;
    validating.current = true;
    setReading(true);
    setPreview(null);
    setError("");
    setResult("");

    try {
      const entries = await Promise.all(files.map(async ({kind,title})=>{
        const file = selected[kind];
        if (!file) throw new Error(`Choose a CSV for ${title.toLowerCase()}.`);
        if (file.size > 750_000) throw new Error(`${file.name} exceeds 750 KB.`);
        return [kind,(await file.text()).replace(/^\uFEFF/,"")] as const;
      }));
      const input = Object.fromEntries(entries) as CsvFiles;
      setPreview({input,data:importData(input),mode});
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not read the CSV files.");
    } finally {
      validating.current = false;
      setReading(false);
    }
  }

  async function confirm() {
    if (!ready || reading || saving) return;
    setError("");
    const {products,sales,listings} = ready.data;
    try {
      await save({kind:"import",files:ready.input});
      setPreview(null);
      setResult(`Imported ${products.length} products, ${sales.length} sales rows, and ${listings.length} listings.`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save the import.");
    }
  }

  return <div className="container app-page">
    <PageHead title="Import data" description="Add a catalogue, monthly sales, and competitor listings for the same products."/>
    {pending ? <Loading/> : <form onSubmit={validate}>
      <div className="file-grid">{files.map(({kind,title,description})=><section className="panel pad import-tile" key={kind}>
        <div className="metric-icon"><FileSpreadsheet size={19}/></div>
        <h2>{title}</h2>
        <p className="muted">{description}</p>
        <label className="field-label" htmlFor={kind}>Select {kind} CSV</label>
        <input
          id={kind} type="file" accept=".csv,text/csv" required disabled={reading || saving}
          onChange={event=>{
            const file = event.currentTarget.files?.[0];
            setSelected(previous=>({...previous,[kind]:file}));
            setPreview(null);
            setResult("");
            setError("");
          }}
        />
        <button type="button" className="text-link" onClick={()=>downloadTemplate(kind)}><Download size={15}/> Download blank CSV</button>
      </section>)}</div>

      <section className="panel pad import-result" id="results">
        <div>
          <h2>{ready ? "Review your import" : "Validate your files"}</h2>
          <p className="muted">{ready
            ? `Confirm to replace products, sales, and listings in your ${mode==="cloud" ? "cloud" : "browser-local"} workspace. Previous decisions stay in your history.`
            : "Check the CSV files and review a preview before saving."}</p>
        </div>
        {!ready && <button className="button primary" disabled={reading || saving}>{reading ? "Validating…" : "Preview import"} <ArrowRight size={17}/></button>}

        <div className="result-message">
          <Note message={error} error/>
          <Note message={result}/>
          {preview && !ready && <Note message="The active workspace changed. Preview the files again before importing." error/>}
          {ready && <>
            <Note message={`Ready to import ${ready.data.products.length} products, ${ready.data.sales.length} sales rows, and ${ready.data.listings.length} competitor listings.`}/>
            {ready.data.listings.some(listing=>listing.synthetic) && <p className="muted">Some competitor listings in these files are marked synthetic.</p>}
            <div className="table-scroll" role="region" aria-label="Catalogue preview" tabIndex={0}>
              <table>
                <caption>First {Math.min(5,ready.data.products.length)} products in the CSV</caption>
                <thead><tr><th>Product</th><th>SKU</th><th>Pack</th><th>Current price</th></tr></thead>
                <tbody>{ready.data.products.slice(0,5).map(product=><tr key={product.sku}>
                  <td>{product.name}</td><td className="nowrap">{product.sku}</td>
                  <td className="nowrap">{product.pack} {product.unit}</td><td className="nowrap">{money(product.price)}</td>
                </tr>)}</tbody>
              </table>
            </div>
            <div className="actions">
              <button type="button" className="button secondary" onClick={()=>{setPreview(null);setError("");}} disabled={saving}>Cancel preview</button>
              <button type="button" className="button primary" onClick={confirm} disabled={saving}>
                <CheckCircle2 size={16}/> {saving ? "Importing…" : "Confirm import"}
              </button>
            </div>
          </>}
          {result && <Link href="/catalogue" className="text-link">Open catalogue <ArrowRight size={15}/></Link>}
        </div>
      </section>
    </form>}
  </div>;
}
