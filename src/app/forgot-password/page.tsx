"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { usePlayer } from "@/context/PlayerContext";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { showToast } = usePlayer();

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || "Something went wrong", "error");
        return;
      }

      sessionStorage.setItem("pending_reset_email", email);
      showToast("OTP sent to your email", "success");
      router.push(`/verify-otp-psw?email=${encodeURIComponent(email)}`);
    } catch {
      showToast("Network error", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Forgot Password"
      subtitle="Enter your registered email to receive an OTP"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-xs font-medium text-zinc-300"
          >
            E-mail
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            placeholder="Enter E-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#e50914] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-[#e50914] py-2.5 text-sm font-bold text-white transition hover:bg-[#f40612] disabled:opacity-60"
        >
          {submitting ? "Sending OTP..." : "Reset Password"}
        </button>

        <p className="pt-2 text-center text-sm text-zinc-400">
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-semibold text-white hover:text-[#e50914]"
          >
            Login
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
