/**
 * Retailer Login Page
 * Allows retailers to login with email and password
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { validateEmail, validatePassword } from "@/lib/validation";
import type { IRetailerLoginRequest } from "@/types/auth.types";

export default function RetailerLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { login } = useAuth();

  // Validate email on blur
  const handleEmailBlur = () => {
    const error = validateEmail(email);
    setEmailError(error);
  };

  // Validate password on blur
  const handlePasswordBlur = () => {
    const error = validatePassword(password);
    setPasswordError(error);
  };

  // Validate email on change (clear error if valid)
  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEmail(value);
    // Clear error if user starts typing and email becomes valid
    if (emailError && validateEmail(value) === null) {
      setEmailError(null);
    }
  };

  // Validate password on change (clear error if valid)
  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPassword(value);
    // Clear error if user starts typing and password becomes valid
    if (passwordError && validatePassword(value) === null) {
      setPasswordError(null);
    }
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    // Validate all fields
    const emailValidationError = validateEmail(email);
    const passwordValidationError = validatePassword(password);

    setEmailError(emailValidationError);
    setPasswordError(passwordValidationError);

    // If there are validation errors, don't submit
    if (emailValidationError || passwordValidationError) {
      return;
    }

    setIsLoading(true);

    try {
      // Call login API
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password } as IRetailerLoginRequest),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setSubmitError(
          data.error || "Login failed. Please check your credentials."
        );
        setIsLoading(false);
        return;
      }

      if (data.user?.userType === "admin") {
        login(data.token, data.user);
        router.push("/admin/dashboard");
        return;
      }

      // Check if user is a retailer
      if (data.user?.userType !== "retailer") {
        setSubmitError("This account is not a retailer account");
        setIsLoading(false);
        return;
      }

      // Login successful - save token and redirect to dashboard
      if (data.token && data.user) {
        login(data.token, data.user);
        router.push("/retailers/dashboard");
      }
    } catch (err) {
      console.error("Login error:", err);
      setSubmitError("An error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Retailer Login</CardTitle>
          <CardDescription>Sign in to access your dashboard</CardDescription>
        </CardHeader>
        <CardContent>
          {submitError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-md text-sm">
              {submitError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="text"
                value={email}
                onChange={handleEmailChange}
                onBlur={handleEmailBlur}
                disabled={isLoading}
                className={`focus:ring-orange-500 ${
                  emailError
                    ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                    : ""
                }`}
                aria-invalid={!!emailError}
                aria-describedby={emailError ? "email-error" : undefined}
              />
              {emailError && (
                <FormError id="email-error" message={emailError} />
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={handlePasswordChange}
                onBlur={handlePasswordBlur}
                disabled={isLoading}
                className={`focus:ring-orange-500 ${
                  passwordError
                    ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                    : ""
                }`}
                aria-invalid={!!passwordError}
                aria-describedby={passwordError ? "password-error" : undefined}
              />
              {passwordError && (
                <FormError id="password-error" message={passwordError} />
              )}
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white"
            >
              {isLoading ? "Logging in..." : "Login"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
