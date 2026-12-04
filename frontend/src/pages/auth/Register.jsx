import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, CircleAlert, LoaderCircle, Mail, Lock, User } from "lucide-react";
import AuthLayout from "../../layouts/AuthLayout";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import leaderboardService from "../../services/leaderboardService";
import SocialLoginButtons from "../../components/auth/SocialLoginButtons";

export default function Register() {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();
  const [loading, setLoading] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [usernameCheck, setUsernameCheck] = useState({ state: "idle", message: "" });
  const { register: registerUser, loginWithGoogle } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const username = watch("username", "");

  useEffect(() => {
    const candidate = (username || "").trim();
    if (!candidate) {
      setUsernameCheck({ state: "idle", message: "" });
      return undefined;
    }
    if (!/^[A-Za-z0-9_]{3,20}$/.test(candidate)) {
      setUsernameCheck({ state: "invalid", message: "Use 3–20 letters, numbers, or underscores." });
      return undefined;
    }

    let active = true;
    setUsernameCheck({ state: "checking", message: "Checking availability…" });
    const timer = window.setTimeout(async () => {
      try {
        const result = await leaderboardService.checkUsername(candidate);
        if (active) setUsernameCheck(result.available
          ? { state: "available", message: "Username available" }
          : { state: "taken", message: "Username already taken" });
      } catch {
        if (active) setUsernameCheck({ state: "error", message: "Could not check availability. Try again." });
      }
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [username]);

  const onSubmit = async (formData) => {
    setLoading(true);
    try {
      await registerUser({ ...formData, username: formData.username.trim().toLowerCase() });
      toast.success("Account created. Let's get you set up!");
      navigate("/app/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.message || "Registration failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const onGoogleCredential = async (idToken) => {
    await loginWithGoogle(idToken);
    toast.success("Account created. Let's get you set up!");
    navigate("/app/dashboard");
  };

  return (
    <AuthLayout title="Create your account" subtitle="Start tracking your prep in under two minutes.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Full name"
          icon={User}
          placeholder="Aarav Sharma"
          error={errors.name?.message}
          {...register("name", { required: "Name is required" })}
        />
        <div>
          <Input
            label="Username"
            icon={User}
            placeholder="aarav_sharma"
            autoComplete="username"
            error={errors.username?.message}
            {...register("username", {
              required: "Username is required",
              pattern: { value: /^[A-Za-z0-9_]{3,20}$/, message: "Use 3–20 letters, numbers, or underscores." },
            })}
          />
          {usernameCheck.message && !errors.username && (
            <p className={`mt-1.5 flex items-center gap-1.5 text-xs ${usernameCheck.state === "available" ? "text-emerald-400" : usernameCheck.state === "checking" ? "text-text-muted" : "text-danger"}`} aria-live="polite">
              {usernameCheck.state === "available" ? <CheckCircle2 size={13} /> : usernameCheck.state === "checking" ? <LoaderCircle className="animate-spin" size={13} /> : <CircleAlert size={13} />}
              {usernameCheck.message}
            </p>
          )}
        </div>
        <Input
          label="Email"
          type="email"
          icon={Mail}
          placeholder="you@college.edu"
          error={errors.email?.message}
          {...register("email", { required: "Email is required" })}
        />
        <Input
          label="College (optional)"
          icon={User}
          placeholder="Your college or university"
          maxLength={120}
          {...register("college")}
        />
        <Input
          label="Password"
          type="password"
          icon={Lock}
          placeholder="••••••••"
          error={errors.password?.message}
          {...register("password", { required: "Password is required", minLength: { value: 6, message: "Minimum 6 characters" } })}
        />
        <Input
          label="Confirm password"
          type="password"
          icon={Lock}
          placeholder="••••••••"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword", {
            required: "Please confirm your password",
            validate: (v) => v === watch("password") || "Passwords do not match",
          })}
        />

        <label className="flex items-start gap-2 text-xs text-text-muted">
          <input
            type="checkbox"
            required
            checked={termsAccepted}
            onChange={(event) => setTermsAccepted(event.target.checked)}
            className="mt-0.5 rounded border-bg-border accent-primary"
          />
          I agree to the Terms of Service and Privacy Policy.
        </label>

        <Button type="submit" className="w-full" loading={loading} disabled={loading || usernameCheck.state !== "available"}>
          Create account
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-text-subtle">
        <span className="h-px flex-1 bg-bg-border" />
        <span>or continue with</span>
        <span className="h-px flex-1 bg-bg-border" />
      </div>
      <SocialLoginButtons onCredential={onGoogleCredential} disabled={!termsAccepted} />
      {!termsAccepted && (
        <p className="mt-2 text-center text-xs text-text-muted">
          Agree to the Terms of Service and Privacy Policy to continue with Google.
        </p>
      )}

      <p className="mt-8 text-center text-sm text-text-muted">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
