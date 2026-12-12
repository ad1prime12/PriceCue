import { Login } from "@/components/auth";
export const metadata = {title:"Log in"};
export default async function Page({searchParams}:{searchParams:Promise<{error?:string}>}) {
  return <Login callbackError={(await searchParams).error==="callback"}/>;
}
