"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Icon } from "@/components/ui/Icon";

type Mode = "sign-in" | "sign-up";
type Field = "name" | "email" | "password";
type Errors = Partial<Record<Field, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function friendlyAuthError(err: { code?: string; message?: string; status?: number }, signup: boolean): string {
  const code = (err.code ?? "").toUpperCase();
  if (code.includes("USER_ALREADY_EXISTS")) return "An account with this email already exists. Try signing in instead.";
  if (code.includes("INVALID_EMAIL_OR_PASSWORD") || err.status === 401) return "That email and password don't match. Check them and try again.";
  if (code.includes("PASSWORD_TOO_SHORT")) return "Your password must be at least 8 characters.";
  if (code.includes("PASSWORD_TOO_LONG")) return "Your password must be 128 characters or fewer.";
  if (code.includes("INVALID_EMAIL")) return "Enter a valid email address.";
  if (err.status === 429) return "Too many attempts. Wait a minute and try again.";
  return signup ? "We couldn't create your account. Please try again." : "We couldn't sign you in. Please try again.";
}

export function AuthForm({ mode, next, reason }: { mode: Mode; next: string; reason?: "expired" }) {
  const router = useRouter();
  const signup = mode === "sign-up";
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const set = (k: Field) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
    if (formError) setFormError("");
  };

  function validate(): Errors {
    const x: Errors = {};
    if (signup && (values.name.trim().length < 2 || values.name.trim().length > 100)) x.name = "Enter your name (2 to 100 characters).";
    if (!EMAIL.test(values.email.trim())) x.email = "Enter a valid email address.";
    if (values.password.length < 8) x.password = "Use at least 8 characters.";
    else if (values.password.length > 128) x.password = "Use 128 characters or fewer.";
    return x;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setFormError("");
    const x = validate();
    setErrors(x);
    const first = (["name", "email", "password"] as Field[]).find((k) => x[k]);
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name=${first}]`)?.focus();
      return;
    }
    setLoading(true);
    try {
      const email = values.email.trim();
      const result = signup
        ? await authClient.signUp.email({ name: values.name.trim(), email, password: values.password })
        : await authClient.signIn.email({ email, password: values.password });
      if (result.error) {
        setFormError(friendlyAuthError(result.error, signup));
        return;
      }
      router.replace(next);
      router.refresh();
    } catch {
      setFormError("We couldn't reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const other = `${signup ? "/login" : "/signup"}${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`;

  const field = (k: Field, label: string, input: React.ReactNode) => (
    <div className="fld">
      <label htmlFor={`auth-${k}`}>{label}</label>
      {input}
      {errors[k] && <span className="err" id={`auth-${k}-e`}>{errors[k]}</span>}
    </div>
  );
  const common = (k: Field) => ({
    id: `auth-${k}`, name: k, value: values[k], onChange: set(k), disabled: loading,
    "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `auth-${k}-e` : undefined,
  });

  return (
    <main className="auth">
      <section className="auth-card" aria-labelledby="auth-h">
        <div className="auth-brand">
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <rect width="24" height="24" rx="6" fill="var(--ac)" />
            <path d="M7 16l5-8 5 8" stroke="var(--onac)" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>OpsPilot</span>
        </div>
        <h1 id="auth-h">{signup ? "Create your account" : "Welcome back"}</h1>
        <p className="muted">
          {signup ? "You'll get your own workspace to start with." : "Sign in to continue to your workspace."}
        </p>
        {reason === "expired" && !formError && (
          <div className="notice" role="status">Your session expired. Sign in again to continue.</div>
        )}
        <form ref={form} onSubmit={handleSubmit} noValidate aria-busy={loading}>
          {signup && field("name", "Full name", <input {...common("name")} autoComplete="name" maxLength={100} placeholder="Your name" />)}
          {field("email", "Email", <input {...common("email")} type="email" autoComplete="email" placeholder="you@company.com" />)}
          {field("password", "Password", (
            <div className="pw">
              <input {...common("password")} type={showPw ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} maxLength={128} placeholder="At least 8 characters" />
              <button type="button" className="pw-toggle" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? "Hide password" : "Show password"} aria-pressed={showPw}>
                <Icon name={showPw ? "eyeOff" : "eye"} size={16} />
              </button>
            </div>
          ))}
          {formError && <div className="form-error" role="alert">{formError}</div>}
          <button type="submit" className="btn pri lg" disabled={loading} aria-busy={loading}>
            {loading ? (signup ? "Creating account…" : "Signing in…") : signup ? "Create account" : "Sign in"}
          </button>
        </form>
        <p className="auth-alt">
          {signup ? "Already have an account? " : "New to OpsPilot? "}
          <Link href={other}>{signup ? "Sign in" : "Create account"}</Link>
        </p>
      </section>
    </main>
  );
}
