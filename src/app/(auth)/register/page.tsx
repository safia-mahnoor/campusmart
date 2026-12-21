import { Suspense } from "react";
import AuthForm from "@/components/auth-form";
import { safeNext } from "@/lib/validation";
export const metadata = { title: "Create your account" };
async function Form({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  return <AuthForm register next={params.next ? safeNext(params.next) : ""} />;
}
export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <>
      <span className="eyebrow">YOUR CAMPUS, YOUR COMMUNITY</span>
      <h1>Create your account</h1>
      <p className="muted">
        Find your next favourite, or start a little store.
      </p>
      <Suspense fallback={<p>Opening secure form…</p>}>
        <Form searchParams={searchParams} />
      </Suspense>
    </>
  );
}
