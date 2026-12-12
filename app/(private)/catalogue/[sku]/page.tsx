import { ProductDetail } from "@/components/product";
export const metadata = {title:"Product detail"};
export default async function Page({params,searchParams}:{params:Promise<{sku:string}>;searchParams:Promise<{tab?:string}>}) {
  const [{sku},{tab}] = await Promise.all([params,searchParams]);
  return <ProductDetail sku={sku} tab={tab==="sources" || tab==="simulator" ? tab : "overview"}/>;
}
