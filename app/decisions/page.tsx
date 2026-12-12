import { Decisions } from "@/components/decisions";
export const metadata = {title:"Decision history"};
export default async function Page({searchParams}:{searchParams:Promise<{status?:string}>}) {
  const {status} = await searchParams;
  return <Decisions accepted={status!=="rejected"}/>;
}
