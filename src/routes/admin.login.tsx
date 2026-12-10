import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { AdminBrand } from "@/components/admin/admin-chrome";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  claimAdminAccountFn,
  getAdminAuthStatusFn,
  loginAdminFn,
} from "@/lib/admin-auth.functions";
import { hasAdminSession, setAdminSession } from "@/lib/admin-session";

export const Route = createFileRoute("/admin/login")({
  ssr: false,
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Admin Login | Astral Tarot 24" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLogin,
});

function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("astraktarot24@gmauil.com");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mode, setMode] = useState<"env" | "claimed" | "setup_required">(
    "claimed",
  );
  const [setupView, setSetupView] = useState(false);
  const [statusLoaded, setStatusLoaded] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (hasAdminSession()) {
      navigate({ to: "/admin/dashboard", replace: true });
      return;
    }

    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        navigate({ to: "/admin/dashboard", replace: true });
      }
    });

    void getAdminAuthStatusFn()
      .then((res) => {
        setMode(res.mode);
        setSetupView(res.mode === "setup_required");
        if (res.defaultEmail) setEmail(res.defaultEmail);
      })
      .finally(() => setStatusLoaded(true));
  }, [navigate]);

  async function onSubmitLogin(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const session = await loginAdminFn({
        data: { email: email.trim(), password },
      });
      setAdminSession(session.token, session.email);
      toast.success("Login successful", {
        description: "Welcome to the admin dashboard.",
      });
      navigate({ to: "/admin/dashboard", replace: true });
      return;
    } catch {
      // Fall back to Supabase auth if an existing Supabase admin logs in
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (!error) {
        const { data: sess } = await supabase.auth.getSession();
        if (sess.session?.access_token) {
          setAdminSession(sess.session.access_token, email.trim());
        }
        toast.success("Login successful", {
          description: "Welcome to the admin dashboard.",
        });
        navigate({ to: "/admin/dashboard", replace: true });
        return;
      }
      toast.error("Sign in failed", {
        description: "Check the email address and password and try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function onSubmitSetup(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setBusy(true);
    try {
      const session = await claimAdminAccountFn({
        data: { email: email.trim(), password },
      });
      setAdminSession(session.token, session.email);
      toast.success("Admin access configured", {
        description: "Welcome to the Astral Tarot 24 blog CMS.",
      });
      navigate({ to: "/admin/dashboard", replace: true });
    } catch (err) {
      toast.error("Setup failed", {
        description:
          err instanceof Error
            ? err.message
            : "Could not configure admin login.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-shell grid min-h-screen place-items-center bg-background px-5 py-10 text-foreground">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
        <div className="flex items-center justify-between">
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" /> Back to Blog
          </Link>
          <AdminBrand />
        </div>

        <div className="mt-8 grid place-items-center">
          <span className="grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
            {setupView ? (
              <ShieldCheck className="size-6" />
            ) : (
              <Lock className="size-6" />
            )}
          </span>
        </div>

        <h1 className="mt-5 text-center text-2xl font-semibold">
          {setupView ? "Set Up Admin Access" : "Admin Login"}
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          {setupView
            ? "First-time setup: claim the admin login for your blog CMS."
            : "Sign in to manage blogs, scheduling, and analytics."}
        </p>

        {!statusLoaded ? (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            Checking admin status…
          </p>
        ) : setupView ? (
          <form onSubmit={onSubmitSetup} className="mt-7 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="setup-email">Admin Email</Label>
              <Input
                id="setup-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="setup-password">Admin Password</Label>
              <Input
                id="setup-password"
                type="password"
                autoComplete="new-password"
                placeholder="Choose your admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="setup-confirm">Confirm Password</Label>
              <Input
                id="setup-confirm"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Configuring…" : "Claim Admin Access & Sign In"}
            </Button>
            <button
              type="button"
              onClick={() => setSetupView(false)}
              className="block w-full text-center text-xs text-muted-foreground hover:text-foreground"
            >
              Already have an account? Switch to Sign In
            </button>
          </form>
        ) : (
          <form onSubmit={onSubmitLogin} className="mt-7 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Signing in…" : "Sign In"}
            </Button>
            {mode === "setup_required" && (
              <button
                type="button"
                onClick={() => setSetupView(true)}
                className="block w-full text-center text-xs text-primary hover:underline"
              >
                First time here? Set up your admin password
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
