"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MIN_PASSWORD_LENGTH, passwordProblem } from "@/lib/password-rules";

export default function ResetPasswordPage() {
  const router = useRouter();
  const tokenRef = useRef("");
  const [linkStatus, setLinkStatus] = useState("checking"); // checking | ready | missing
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Keep the token in memory only, and take it out of the address bar and history.
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (token) {
      tokenRef.current = token;
      window.history.replaceState(null, "", window.location.pathname);
    }
    setLinkStatus(tokenRef.current ? "ready" : "missing");
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem =
      passwordProblem(password) || (password !== confirmPassword ? "Passwords do not match" : null);
    if (problem) {
      setError(problem);
      return;
    }

    setError("");
    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tokenRef.current, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Something went wrong. Please try again.");
        return;
      }
      const result = await signIn("credentials", { email: data.email, password, redirect: false });
      router.push(result?.ok ? "/profile" : "/auth/signin");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[70dvh] w-full px-4 py-10">
      <Card className="w-full max-w-md rounded-2xl shadow-sm">
        <CardHeader className="space-y-3">
          <CardTitle className="display text-3xl text-center">Choose a new password</CardTitle>
          {linkStatus === "missing" && (
            <CardDescription className="text-center">
              This reset link is incomplete. Open the link from your email again, or request a new one.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="space-y-6">
          {linkStatus === "ready" && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">New password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={MIN_PASSWORD_LENGTH}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  At least {MIN_PASSWORD_LENGTH} characters
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm new password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
              <Button
                type="submit"
                className="w-full bg-[#FFC107] text-black hover:bg-[#ffd454]"
                disabled={isLoading}
              >
                {isLoading ? "Saving..." : "Save password"}
              </Button>
            </form>
          )}
          <p className="text-center text-sm">
            <Link href="/auth/forgot-password" className="text-emerald-800 hover:underline font-semibold">
              Request a new link
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
