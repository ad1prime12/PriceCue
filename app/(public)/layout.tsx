import Link from "next/link";

export default function PublicLayout({children}:{children:React.ReactNode}) {
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="top">
      <div className="top-inner">
        <Link href="/" className="brand" aria-label="PriceCue home">
          <img src="/pricecue-mark.webp" alt="" width="34" height="34"/>
          PriceCue<span className="brand-dot">.</span>
        </Link>
      </div>
    </header>
    <main id="main" tabIndex={-1}>{children}</main>
  </>;
}
