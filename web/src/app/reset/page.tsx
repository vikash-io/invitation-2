import { AccountPage, type AccountPageProps } from "@/app/account-page";

export default function Page({ searchParams }: AccountPageProps) {
  return <AccountPage action="reset" searchParams={searchParams} />;
}
