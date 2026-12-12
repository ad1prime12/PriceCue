import { Catalogue } from "@/components/catalogue";
export const metadata = {title:"Catalogue"};
export default async function Page({searchParams}:{searchParams:Promise<{filter?:string}>}) {
  const {filter} = await searchParams;
  const valid = ["Raise","Lower","Review","Keep"].includes(filter ?? "") ? filter! : "";
  return <Catalogue key={valid} initialFilter={valid}/>;
}
