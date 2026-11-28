"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { usePlayer } from "@/context/PlayerContext";

function VerifyOTPContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = usePlayer();

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const paramEmail = searchParams.get("email");
    const storedEmail = sessionStorage.getItem("pending_verify_email");
    setEmail(paramEmail || storedEmail || "");
  }, [searchParams]);

  useEffect(() => {
    if (timer <= 0) {
      setCanResend(true);
      return;
    }
    const interval = setInterval(() => setTimer((prev) => prev - 1), 1000);
    return () => clearInterval(interval);
  }, [timer]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || "Verification failed", "error");
        return;
      }
      sessionStorage.removeItem("pending_verify_email");
      showToast(data.message || "Email verified successfully", "success");
      router.push("/login");
    } catch {
      showToast("Verification failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const resendOtp = async () => {
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || "Failed to resend OTP", "error");
        return;
      }
      setTimer(60);
      setCanResend(false);
      showToast("OTP sent again", "success");
    } catch {
      showToast("Failed to resend OTP", "error");
    }
  };

  return (
    <AuthShell
      title="Verify OTP"
      subtitle={email ? `Code sent to ${email}` : "Enter your verification code"}
    >
      <form onSubmit={handleVerify} className="space-y-4">
        <input
          type="text"
          required
          placeholder="Enter 6-digit OTP"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-3 text-center text-lg font-bold tracking-[0.4em] text-white placeholder-zinc-500 focus:border-[#e50914] focus:outline-none"
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-[#e50914] py-2.5 text-sm font-bold text-white transition hover:bg-[#f40612] disabled:opacity-60"
        >
          {submitting ? "Verifying..." : "Verify OTP"}
        </button>

        <div className="flex items-center justify-between pt-2 text-xs text-zinc-400">
          <span>
            Expires in {Math.floor(timer / 60)}:
            {String(timer % 60).padStart(2, "0")}
          </span>
          <button
            type="button"
            onClick={resendOtp}
            disabled={!canResend}
            className="font-semibold text-white transition hover:text-[#e50914] disabled:cursor-not-allowed disabled:text-zinc-600"
          >
            Resend OTP
          </button>
        </div>
      </form>
    </AuthShell>
  );
}

export default function VerifyOTPPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-black text-zinc-400">
          Loading...
        </div>
      }
    >
      <VerifyOTPContent />
    </Suspense>
  );
}
