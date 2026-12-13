import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { Field } from "../components/Field";
import { ApiError } from "../lib/api";
import { useAuth } from "../lib/auth";
import { AUTH_PHOTO, photoUrl } from "../lib/photos";

type Mode = "login" | "register";

const COPY: Record<Mode, { title: string; button: string; busy: string; switchText: string; switchLink: string; to: string }> = {
  login: {
    title: "Sign in",
    button: "Sign in",
    busy: "Signing in…",
    switchText: "New here?",
    switchLink: "Create an account",
    to: "/register",
  },
  register: {
    title: "Create account",
    button: "Create account",
    busy: "Creating account…",
    switchText: "Already have an account?",
    switchLink: "Sign in",
    to: "/login",
  },
};

export function AuthPage({ mode }: { mode: Mode }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const copy = COPY[mode];

  if (user) return <Navigate to="/" replace />;

  const set = (key: keyof typeof values) => (e: { target: { value: string } }) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    setErrors((errs) => ({ ...errs, [key]: [] }));
  };

  /** Quick checks in the browser; the API validates again. */
  function validate(): Record<string, string[]> {
    const errs: Record<string, string[]> = {};
    if (mode === "register" && values.name.trim().length < 2) errs.name = ["Enter your name"];
    if (!/^\S+@\S+\.\S+$/.test(values.email)) errs.email = ["Enter a valid email address"];
    if (mode === "register" && values.password.length < 8) errs.password = ["Use at least 8 characters"];
    if (mode === "login" && !values.password) errs.password = ["Enter your password"];
    return errs;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setSubmitting(true);
    try {
      if (mode === "login") await login(values.email, values.password);
      else await register(values.name, values.email, values.password);
      const from = (location.state as { from?: string } | null)?.from ?? "/";
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.details);
        setFormError(err.message);
      } else {
        setFormError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface lg:min-h-[38rem] lg:grid-cols-[1.15fr_1fr]">
      <div className="relative isolate flex min-h-64 flex-col justify-end overflow-hidden p-6 sm:min-h-80 sm:p-10">
        <img
          src={photoUrl(AUTH_PHOTO.id, 1400)}
          alt={AUTH_PHOTO.alt}
          className="absolute inset-0 -z-10 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-night from-25% via-night/75 to-night/10" />
        <p className="enter font-display text-[clamp(3rem,7vw,5.75rem)] font-extrabold uppercase leading-[0.85] tracking-tight">
          Your next
          <br />
          <span className="text-lime">night out</span>
        </p>
        <p className="enter-2 mt-4 max-w-sm text-ink">
          Concerts, plays, matches and meetups in one list. Plans change? Cancel before the show and the seats go back on sale.
        </p>
      </div>

      <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-14">
        <p className="label-mono text-lime">{mode === "login" ? "Welcome back" : "Takes a minute"}</p>
        <h1 className="mt-2 font-display text-5xl font-bold uppercase leading-none">{copy.title}</h1>
        <p className="mt-3 text-ink-soft">
          {copy.switchText}{" "}
          <Link to={copy.to} className="link font-medium text-ink">
            {copy.switchLink}
          </Link>
        </p>

        <form onSubmit={submit} noValidate className="mt-8 space-y-5">
          {mode === "register" && (
            <Field label="Full name" name="name" autoComplete="name" value={values.name} onChange={set("name")} errors={errors.name} />
          )}
          <Field label="Email" name="email" type="email" autoComplete="email" value={values.email} onChange={set("email")} errors={errors.email} />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={values.password}
            onChange={set("password")}
            errors={errors.password}
            hint={mode === "register" ? "At least 8 characters." : undefined}
          />

          {formError && (
            <p role="alert" className="rounded-[10px] border border-coral/40 bg-coral-wash px-3 py-2 text-sm">
              {formError}
            </p>
          )}

          <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
            {submitting ? copy.busy : copy.button}
          </button>
        </form>
      </div>
    </div>
  );
}
