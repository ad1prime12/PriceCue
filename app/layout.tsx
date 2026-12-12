import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { Shell } from "@/components/shell";
import { WorkspaceProvider } from "@/components/workspace";
import "./styles.css";

export const metadata: Metadata = {title:{default:"PriceCue",template:"%s · PriceCue"},description:"Know which prices to change, and why.",icons:{icon:"/pricecue-mark.webp"}};

export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en" className={GeistSans.className}><body><WorkspaceProvider><Shell>{children}</Shell></WorkspaceProvider></body></html>;
}
