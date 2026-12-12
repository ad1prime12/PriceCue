import Papa from "papaparse";

const units = { g: ["mass", 1], kg: ["mass", 1000], ml: ["volume", 1], l: ["volume", 1000], each: ["count", 1] } as const;
type Unit = keyof typeof units;

export type Product = { sku: string; name: string; variant: string; pack: number; unit: Unit; cost: number; price: number; stock: number };
export type Sale = { sku: string; month: string; units: number };
export type Listing = { sku: string; name: string; variant: string; seller: string; pack: number; unit: Unit; price: number; source: string; date: string; synthetic: boolean };
export type Action = "Raise" | "Lower" | "Keep" | "Review";
export type Decision = { id: string; sku: string; name: string; date: string; accepted: boolean; current: number; proposed: number; reason: string };
export type Workspace = { title: string; demo: boolean; margin: number; products: Product[]; sales: Sale[]; listings: Listing[]; decisions: Decision[] };
export const emptyWorkspace = (): Workspace => ({ title: "My workspace", demo: false, margin: 25, products: [], sales: [], listings: [], decisions: [] });
export const money = (value: number) => new Intl.NumberFormat("en-IN", {style:"currency", currency:"INR", maximumFractionDigits:2, minimumFractionDigits:0}).format(value);
export const round = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const floorPrice = (cost: number, margin: number) => Math.ceil(Math.round(cost * 100) * 100 / (100 - margin)) / 100;
export const grossMargin = (price: number, cost: number) => (price - cost) / price * 100;
export const isoDay = (date = new Date()) => date.toISOString().slice(0, 10);
const day = 86_400_000;
const nameKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

export function evidence(workspace: Workspace, product: Product) {
  return workspace.listings.filter(listing => listing.sku === product.sku || (!listing.sku && nameKey(listing.name) === nameKey(product.name))).map(listing => {
    const compatible = units[listing.unit][0] === units[product.unit][0];
    const matched = nameKey(product.name) === nameKey(listing.name) && nameKey(product.variant) === nameKey(listing.variant);
    const stale = Date.parse(isoDay()) - Date.parse(listing.date) > 30 * day;
    const normalized = compatible ? round(listing.price * (product.pack * units[product.unit][1]) / (listing.pack * units[listing.unit][1])) : null;
    const status = !compatible ? "Incompatible unit" : !matched ? "Uncertain match" : stale ? "Stale" : "Comparable";
    return { ...listing, normalized, stale, status };
  });
}

export function evaluate(workspace: Workspace, product: Product) {
  const listings = evidence(workspace, product);
  const prices = listings.filter(listing => listing.status === "Comparable").map(listing => listing.normalized!).sort((a,b) => a-b);
  const middle = Math.floor(prices.length / 2);
  const median = prices.length ? round((prices[middle] + prices[Math.floor((prices.length - 1) / 2)]) / 2) : null;
  const recent = workspace.sales.filter(sale => sale.sku === product.sku).sort((a,b)=>a.month.localeCompare(b.month)).slice(-3);
  const latest = recent.at(-1)?.units ?? 0;
  const first = recent[0]?.units ?? 0;
  const trend = recent.length === 3 && first > 0 ? (latest - first) / first * 100 : null;
  const floor = floorPrice(product.cost, workspace.margin);
  let action: Action = "Keep";
  let suggested: number | null = null;
  let reason = "The market and recent sales do not point to a clear price change.";
  if (product.price < floor) {
    action = "Raise";
    suggested = floor;
    reason = `The current price is below your ${workspace.margin}% gross-margin target. ${money(floor)} is the minimum that clears it.`;
  } else if (median === null || prices.length < 2 || trend === null) {
    action = "Review";
    reason = "Add at least two fresh comparable listings and three months of sales with a positive starting month to assess a price change.";
  } else if (median < floor) {
    action = "Review";
    reason = `The market median of ${money(median)} is below your ${money(floor)} margin floor. Review costs or positioning before lowering the price.`;
  } else if (product.price > median * 1.06 && trend <= -10) {
    action = "Lower";
    suggested = median;
    reason = `The current price is above the ${money(median)} market median and sales fell ${Math.abs(Math.round(trend))}% over the three observed months. Test moving toward the median.`;
  } else if (product.price < median * .94 && trend >= 10) {
    action = "Raise";
    suggested = Math.min(median, round((product.price + median) / 2));
    reason = `The current price is below the ${money(median)} market median and sales rose ${Math.round(trend)}%. Test a smaller step toward the market median.`;
  }
  return { product, listings, low: prices[0] ?? null, high: prices.at(-1) ?? null, median, recent, latest, trend, floor, action, suggested, reason };
}

export function simulate(product: Product, latest: number, price: number, quantity: number) {
  const contribution = Math.round(price * 100) - Math.round(product.cost * 100);
  const baseline = (Math.round(product.price * 100) - Math.round(product.cost * 100)) * latest;
  const breakEven = baseline <= 0 && contribution >= 0 ? 0 : contribution > 0 ? Math.ceil(baseline / contribution) : null;
  return { revenue: round(price * quantity), profit: round((price - product.cost) * quantity), margin: grossMargin(price, product.cost), breakEven };
}

export const csvHeaders = {
  catalogue: ["sku", "name", "variant", "pack", "unit", "cost", "price", "stock"],
  sales: ["sku", "month", "units"],
  market: ["sku", "name", "variant", "seller", "pack", "unit", "price", "source", "date"]
};
export type CsvKind = keyof typeof csvHeaders;
export type CsvFiles = Record<CsvKind, string>;

function parse(text: string, kind: CsvKind) {
  const result = Papa.parse<string[]>(text, { skipEmptyLines: "greedy", delimiter: "," });
  if (result.errors.length) throw new Error(`${kind} record ${(result.errors[0].row ?? 0) + 1}: ${result.errors[0].message}`);
  const [header, ...rows] = result.data;
  const columns = header?.map(value => value.trim().toLowerCase()) ?? [];
  if (new Set(columns).size !== columns.length || csvHeaders[kind].some(field => !columns.includes(field))) {
    throw new Error(`${kind} row 1: expected these unique columns: ${csvHeaders[kind].join(", ")}.`);
  }
  if (rows.length > 5000) throw new Error(`${kind} has more than 5,000 records.`);
  return rows.map((row, index) => {
    const fail = (message: string): never => { throw new Error(`${kind} record ${index + 2}: ${message}`); };
    if (row.length !== columns.length) fail("Column count differs from the header. Put values containing commas in double quotes.");
    const raw = (field: string) => row[columns.indexOf(field)]?.trim() ?? "";
    const value = (field: string, required = true) => {
      const val = raw(field);
      if ((!val && required) || val.length > 300) fail(`${field} must contain valid text (up to 300 characters).`);
      return val;
    };
    const number = (field: string, min: number, decimals = 0) => {
      const val = raw(field);
      const pattern = decimals ? new RegExp(`^\\d+(?:\\.\\d{1,${decimals}})?$`) : /^\d+$/;
      if (!pattern.test(val) || Number(val) < min || Number(val) > 1_000_000_000) fail(`${field} must be a number from ${min} to 1,000,000,000 with up to ${decimals} decimal places.`);
      return Number(val);
    };
    const unit = () => {
      const val = raw("unit").toLowerCase();
      if (!Object.hasOwn(units, val)) fail("unit must be g, kg, ml, L or each.");
      return val as Unit;
    };
    return { fail, value, number, unit };
  });
}

export function importData(files: CsvFiles) {
  const seen = new Set<string>();
  const products: Product[] = parse(files.catalogue, "catalogue").map(r => {
    const sku = r.value("sku");
    if (!/^[A-Za-z0-9._-]+$/.test(sku)) r.fail("SKU may contain letters, numbers, dots, underscores and hyphens.");
    if (seen.has(sku)) r.fail(`Duplicate SKU "${sku}".`);
    seen.add(sku);
    return { sku, name:r.value("name"), variant:r.value("variant",false), pack:r.number("pack",.001,3), unit:r.unit(), cost:r.number("cost",0,2), price:r.number("price",.01,2), stock:r.number("stock",0) };
  });
  if (!products.length) throw new Error("Catalogue needs at least one product.");
  const salesKeys = new Set<string>();
  const sales: Sale[] = parse(files.sales, "sales").map(r => {
    const sku = r.value("sku");
    const month = r.value("month");
    if (!seen.has(sku)) r.fail(`Unknown SKU "${sku}".`);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || month > isoDay().slice(0,7)) r.fail("Use an observed month in YYYY-MM format.");
    const key = `${sku}:${month}`;
    if (salesKeys.has(key)) r.fail("Duplicate SKU and month.");
    salesKeys.add(key);
    return { sku, month, units:r.number("units",0) };
  });
  const listings: Listing[] = parse(files.market, "market").map(r => {
    const sku = r.value("sku", false);
    if (sku && !seen.has(sku)) r.fail(`Unknown SKU "${sku}". Leave it blank to try a name match.`);
    const date = r.value("date");
    const parsed = new Date(date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(parsed.valueOf()) || isoDay(parsed) !== date || date > isoDay()) r.fail("Use a valid observation date in YYYY-MM-DD format, no later than today.");
    const synthetic = r.value("synthetic",false).toLowerCase() || "false";
    if (!["true","false"].includes(synthetic)) r.fail("synthetic must be true or false.");
    return { sku, name:r.value("name"), variant:r.value("variant",false), seller:r.value("seller"), pack:r.number("pack",.001,3), unit:r.unit(), price:r.number("price",.01,2), source:r.value("source"), date, synthetic:synthetic === "true" };
  });
  return { products, sales, listings };
}

export type Command =
  | { kind: "margin"; margin: number }
  | { kind: "import"; files: CsvFiles }
  | { kind: "decision"; sku: string; accepted: boolean }
  | { kind: "updateProduct"; sku: string; price: number; cost: number; stock: number };

export function applyCommand(workspace: Workspace, command: Command): Workspace {
  if (command.kind === "margin") {
    if (!Number.isInteger(command.margin) || command.margin < 0 || command.margin > 95) throw new Error("Enter a whole-number margin between 0% and 95%.");
    return { ...workspace, margin: command.margin };
  }
  if (command.kind === "import") {
    if (!command.files || !Object.keys(csvHeaders).every(key => typeof command.files[key as CsvKind] === "string" && command.files[key as CsvKind].length <= 750_000)) throw new Error("Provide three CSV files under 750 KB each.");
    return { ...workspace, demo: false, title: "My workspace", ...importData(command.files) };
  }
  if (command.kind === "updateProduct") {
    const {sku,price,cost,stock} = command;
    if (!workspace.products.some(product=>product.sku===sku)) throw new Error("This product is no longer in the catalogue.");
    if (!Number.isFinite(price) || price < .01 || price > 1e9 || round(price) !== price) {
      throw new Error("Enter a current price from ₹0.01 to ₹1,000,000,000 with at most two decimal places.");
    }
    if (!Number.isFinite(cost) || cost < 0 || cost > 1e9 || round(cost) !== cost) {
      throw new Error("Enter a unit cost from ₹0 to ₹1,000,000,000 with at most two decimal places.");
    }
    if (!Number.isInteger(stock) || stock < 0 || stock > 1e9) {
      throw new Error("Enter a whole number of stock units from 0 to 1,000,000,000.");
    }
    return {
      ...workspace,
      products: workspace.products.map(product=>product.sku===sku ? {...product,price,cost,stock} : product)
    };
  }
  if (command.kind === "decision") {
    const product = workspace.products.find(p => p.sku === command.sku);
    if (!product || typeof command.accepted !== "boolean") throw new Error("Choose a valid product and decision.");
    const quote = evaluate(workspace, product);
    if (quote.suggested === null || quote.suggested < quote.floor) throw new Error("This product has no eligible price proposal.");
    if (workspace.decisions.some(d => d.sku === product.sku && d.current === product.price && d.proposed === quote.suggested && d.reason === quote.reason)) throw new Error("This recommendation already has a recorded decision.");
    const decision = { id: crypto.randomUUID(), sku:product.sku, name:product.name, date:new Date().toISOString(), accepted:command.accepted, current:product.price, proposed:quote.suggested, reason:quote.reason };
    return { ...workspace, decisions:[decision,...workspace.decisions] };
  }
  throw new Error("Unknown workspace action.");
}
