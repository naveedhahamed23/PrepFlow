import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Mail, Lock } from "lucide-react";
import AuthLayout from "../../layouts/AuthLayout";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import SocialLoginButtons from "../../components/auth/SocialLoginButtons";

export default function Login() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();
  const [loading, setLoading] = useState(false);
  const { login, loginWithGoogle } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const onSubmit = async (formData) => {
    setLoading(true);
    try {
      await login(formData);
      toast.success("Welcome back!");
      navigate(location.state?.from?.pathname || "/app/dashboard");
    } catch (err) {
      const status = err?.response?.status;
      const message = [502, 503, 504].includes(status)
        ? "Can't reach the PrepFlow API. Check that the backend is running on port 8081 and try again."
        : err?.response?.data?.message ||
          (err?.request
            ? "Couldn't connect to the PrepFlow API. Check your connection and try again."
            : "Login failed. Please try again.");
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const onGoogleCredential = async (idToken) => {
    await loginWithGoogle(idToken);
    toast.success("Welcome back!");
    navigate(location.state?.from?.pathname || "/app/dashboard");
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to pick up your prep exactly where you left off.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Email"
          type="email"
          icon={Mail}
          placeholder="you@college.edu"
          error={errors.email?.message}
          {...register("email", { required: "Email is required" })}
        />
        <Input
          label="Password"
          type="password"
          icon={Lock}
          placeholder="••••••••"
          error={errors.password?.message}
          {...register("password", { required: "Password is required", minLength: { value: 6, message: "Minimum 6 characters" } })}
        />

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm text-text-muted">
            <input type="checkbox" className="rounded border-bg-border accent-primary" />
            Remember me
          </label>
          <span className="text-xs text-text-subtle">Password reset is not configured.</span>
        </div>

        <Button type="submit" className="w-full" loading={loading}>
          Log in
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-text-subtle">
        <span className="h-px flex-1 bg-bg-border" />
        <span>or continue with</span>
        <span className="h-px flex-1 bg-bg-border" />
      </div>
      <SocialLoginButtons onCredential={onGoogleCredential} />

      <p className="mt-8 text-center text-sm text-text-muted">
        Don&apos;t have an account?{" "}
        <Link to="/register" className="font-medium text-primary hover:underline">
          Sign up free
        </Link>
      </p>
    </AuthLayout>
  );
}
