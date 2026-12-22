import { AccountPage, type AccountPageProps } from "@/app/account-page";

export default function Page({ searchParams }: AccountPageProps) {
  return <AccountPage action="forgot-password" searchParams={searchParams} />;
}
