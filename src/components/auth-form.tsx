"use client";
import { useState } from "react";
import Link from "next/link";
import { loginAction, registerAction } from "@/actions";
import { ActionForm } from "./forms";
export default function AuthForm({
  register = false,
  next,
}: {
  register?: boolean;
  next: string;
}) {
  const [role, setRole] = useState("buyer");
  return (
    <ActionForm
      action={register ? registerAction : loginAction}
      label={register ? "Create account" : "Sign in"}
    >
      <input type="hidden" name="next" value={next} />
      {register && (
        <>
          <label>
            Your name
            <input
              name="name"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
            />
          </label>
          <label>
            Account type
            <select
              name="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="buyer">Buyer · discover and reserve</option>
              <option value="vendor">Vendor · open a campus store</option>
            </select>
          </label>
          {role === "vendor" && (
            <label>
              Store name
              <input name="vendorName" required minLength={3} maxLength={80} />
            </label>
          )}
        </>
      )}
      <label>
        Email address
        <input
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          placeholder="you@university.edu"
        />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          required
          minLength={register ? 10 : 1}
          maxLength={128}
          autoComplete={register ? "new-password" : "current-password"}
        />
        {register && <span className="muted">At least 10 characters.</span>}
      </label>
      <p className="muted">
        {register ? "Already part of the campus?" : "New around here?"}{" "}
        <Link
          href={`${register ? "/login" : "/register"}?next=${encodeURIComponent(next)}`}
        >
          {register ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </ActionForm>
  );
}
