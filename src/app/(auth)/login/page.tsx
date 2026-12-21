import { Suspense } from "react";
import AuthForm from "@/components/auth-form";
import { safeNext } from "@/lib/validation";
export const metadata = { title: "Welcome back." };
async function Form({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  return <AuthForm next={params.next ? safeNext(params.next) : ""} />;
}
export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <>
      <span className="eyebrow">YOUR CAMPUS, YOUR COMMUNITY</span>
      <h1>Welcome back.</h1>
      <p className="muted">Your next good find is waiting.</p>
      <Suspense fallback={<p>Opening secure form…</p>}>
        <Form searchParams={searchParams} />
      </Suspense>
    </>
  );
}
