"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useAuth } from "@/store/auth";
import { showToast } from "./Toaster";

interface Props {
  mode: "login" | "register";
}

const ALLOWED_CUSTOMER_REDIRECTS = ["/checkout", "/orders"];

export function AuthForm({ mode }: Props) {
  const router = useRouter();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const set = (key: keyof typeof form, value: string) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));

    if (error) {
      setError("");
    }
  };

  const getDestination = (role: string): string => {
    // Administrators always go directly to the dashboard
    if (role === "ADMIN") {
      return "/admin";
    }

    // Preserve valid customer redirect destinations
    const params = new URLSearchParams(window.location.search);
    const redirectTo = params.get("redirect");

    if (redirectTo && ALLOWED_CUSTOMER_REDIRECTS.includes(redirectTo)) {
      return redirectTo;
    }

    // Default destination for regular users
    return "/";
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading) return;

    setError("");

    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    const password = form.password.trim();

    // Validate registration fields
    if (mode === "register" && !name) {
      setError("Please enter your full name.");
      return;
    }

    // Validate email
    if (!email) {
      setError("Please enter your email address.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    // Validate phone number during registration
    if (mode === "register" && !phone) {
      setError("Please enter your phone number.");
      return;
    }

    // Validate password during login
    if (mode === "login" && !password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);

    try {
      const payload =
        mode === "register"
          ? {
              name,
              email,
              phone,
            }
          : {
              email,
              password,
            };

      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.error || "Something went wrong. Please try again.",
        );
      }

      if (!data.user) {
        throw new Error("Unable to retrieve user details.");
      }

      // Synchronize the shared authentication store
      useAuth.getState().setUser(data.user);

      // Determine the correct redirect destination
      const destination = getDestination(data.user.role);

      // Display success notification
      showToast(
        mode === "register"
          ? "Account created successfully"
          : data.user.role === "ADMIN"
            ? `Welcome back, ${data.user.name || "Admin"}!`
            : "Login successful",
        "success",
      );

      // Replace the authentication page in browser history
      router.replace(destination);

      // Refresh server components with the updated session
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full border border-gray-200 rounded-xl px-4 py-3 text-sm " +
    "outline-none focus:border-green-400 focus:ring-2 " +
    "focus:ring-green-100 transition-all " +
    "disabled:bg-gray-50 disabled:cursor-not-allowed";

  const labelClass =
    "text-xs font-semibold text-gray-500 uppercase tracking-wide";

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4 pb-12"
    >
      {/* Registration information */}
      {mode === "register" && (
        <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 text-sm text-blue-800">
          Your phone number will automatically become your login password.
        </div>
      )}

      {/* Login information */}
      {mode === "login" && (
        <div className="rounded-xl bg-green-50 border border-green-200 p-3 text-sm text-green-800">
          Customers can use their registered phone number as their password when
          signing in. Administrators should use their assigned password.
        </div>
      )}

      {/* Full name */}
      {mode === "register" && (
        <div>
          <label htmlFor="name" className={labelClass}>
            Full Name
          </label>

          <input
            id="name"
            name="name"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder="John Kamau"
            autoComplete="name"
            disabled={loading}
            required
            className={`mt-1.5 ${inputClass}`}
          />
        </div>
      )}

      {/* Email address */}
      <div>
        <label htmlFor="email" className={labelClass}>
          Email Address
        </label>

        <input
          id="email"
          name="email"
          value={form.email}
          onChange={(e) => set("email", e.target.value)}
          placeholder="you@example.com"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          disabled={loading}
          required
          className={`mt-1.5 ${inputClass}`}
        />
      </div>

      {/* Registration phone number */}
      {mode === "register" && (
        <div>
          <label htmlFor="phone" className={labelClass}>
            Phone Number
          </label>

          <input
            id="phone"
            name="phone"
            value={form.phone}
            onChange={(e) => set("phone", e.target.value)}
            placeholder="0712345678"
            type="tel"
            autoComplete="tel"
            disabled={loading}
            required
            className={`mt-1.5 ${inputClass}`}
          />

          <p className="mt-1 text-xs text-gray-500">
            This phone number will be used as your login password.
          </p>
        </div>
      )}

      {/* Login password */}
      {mode === "login" && (
        <div>
          <label htmlFor="password" className={labelClass}>
            Password
          </label>

          <div className="relative mt-1.5">
            <input
              id="password"
              name="password"
              value={form.password}
              onChange={(e) => set("password", e.target.value)}
              placeholder="Enter your password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              disabled={loading}
              required
              className={`${inputClass} pr-11`}
            />

            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              disabled={loading}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 disabled:opacity-50"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <p className="mt-1 text-xs text-gray-500">
            Customers should enter their registered phone number.
          </p>
        </div>
      )}

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
        >
          {error}
        </div>
      )}

      {/* Submit button */}
      <button
        type="submit"
        disabled={loading}
        aria-busy={loading}
        className="w-full bg-[color:var(--green-600)] hover:bg-[color:var(--green-800)] disabled:opacity-60 disabled:cursor-not-allowed text-white py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all mt-2"
      >
        {loading ? (
          <>
            <Loader2 size={16} className="animate-spin" />
            {mode === "login" ? "Signing in..." : "Creating account..."}
          </>
        ) : mode === "login" ? (
          "Sign In →"
        ) : (
          "Create Account →"
        )}
      </button>
    </form>
  );
}
