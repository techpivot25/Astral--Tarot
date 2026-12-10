import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { clearAdminSession, getAdminEmail } from "@/lib/admin-session";
import { Button } from "@/components/ui/button";

export function AdminBrand() {
  return (
    <span className="inline-flex items-center rounded-md bg-[#040208] px-1.5 py-0.5 ring-1 ring-primary/25">
      <img
        src="/assets/aistudio/logo-logo_875fa064.webp"
        alt="Astral Tarot 24"
        className="h-9 w-auto object-contain"
      />
    </span>
  );
}

export function AdminShell({
  right,
  children,
}: {
  right?: ReactNode;
  children: ReactNode;
}) {
  const adminEmail = getAdminEmail();
  return (
    <div className="admin-shell min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-4">
            <Link to="/admin/dashboard">
              <AdminBrand />
            </Link>
            {adminEmail && (
              <span className="hidden rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-xs text-muted-foreground sm:inline-block">
                {adminEmail}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5 text-sm">
            <Button asChild variant="ghost" size="sm">
              <Link to="/blog">
                <ExternalLink className="size-3.5" /> View Blog
              </Link>
            </Button>
            {right}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-10">{children}</main>
    </div>
  );
}

export function SignOutButton() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={async () => {
        clearAdminSession();
        await queryClient.cancelQueries();
        queryClient.clear();
        await supabase.auth.signOut().catch(() => undefined);
        navigate({ to: "/admin/login", replace: true });
      }}
    >
      <LogOut className="size-4" /> Logout
    </Button>
  );
}

export function StatCard({
  icon,
  value,
  label,
}: {
  icon: ReactNode;
  value: ReactNode;
  label: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-5">
      <span className="grid size-11 place-items-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </span>
      <span>
        <span className="block text-2xl font-semibold leading-tight">
          {value}
        </span>
        <span className="block text-sm text-muted-foreground">{label}</span>
      </span>
    </div>
  );
}
