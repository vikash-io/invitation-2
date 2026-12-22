import { accountFeedback, accountSuccess, type FeedbackCode, type AccountAction } from "@/lib/account-feedback";
import { AuthForm } from "./forms";

export type AccountPageProps = {
  searchParams: Promise<{ result?: string | string[] }>;
};

export async function AccountPage({
  action, searchParams,
}: AccountPageProps & { action: AccountAction }) {
  const { result } = await searchParams;
  const text = typeof result === "string" && Object.hasOwn(accountFeedback, result)
    ? accountFeedback[result as FeedbackCode]
    : "";
  const success = result === accountSuccess[action] || (action === "signup" && result === "created-resend");
  const signedOut = action === "login" && result === "logout-unavailable";
  return (
    <AuthForm
      action={action}
      initialNotice={signedOut ? text : ""}
      initialError={success || signedOut ? "" : text}
      initialMessage={success ? text : ""}
    />
  );
}
