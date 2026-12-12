import Link from "next/link";
import { ArrowRight, ChartNoAxesCombined, Database, ShieldCheck, Waypoints } from "lucide-react";
import { HeroScene } from "@/components/hero-scene";

export default function Home() {
  return <div className="container home">
    <section className="home-hero">
      <div className="home-copy">
        <div className="eyebrow"><Waypoints size={16}/> Pricing tools for independent brands</div>
        <h1>Know which prices to change, <em>and why.</em></h1>
        <p>Compare your prices to the market, protect your margins, and see how many units a new price would need to sell.</p>
        <div className="actions"><Link className="button primary" href="/import">Import your data <ArrowRight size={17}/></Link><Link className="button secondary" href="/login">Log in</Link></div>
      </div>
      <div className="hero-visual">
        <div className="hero-visual-label"><ChartNoAxesCombined size={17}/> Market comparison</div>
        <HeroScene/>
      </div>
    </section>
    <div className="home-features">
      <div><Database size={22}/><div><h2>Compare equivalent packs</h2><p>See competitor prices converted to your pack size.</p></div></div>
      <div><ShieldCheck size={22}/><div><h2>Set a margin floor</h2><p>Calculate the lowest price that meets your target.</p></div></div>
      <div><ChartNoAxesCombined size={22}/><div><h2>Model before you decide</h2><p>See what a price change could do to gross profit.</p></div></div>
    </div>
  </div>;
}
