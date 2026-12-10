import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { verifyAdminSessionFn } from "@/lib/admin-auth.functions";
import {
  clearAdminSession,
  hasAdminSession,
  setAdminSession,
} from "@/lib/admin-session";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  staticData: { sitemap: false },
  beforeLoad: async () => {
    if (hasAdminSession()) {
      try {
        const verified = await verifyAdminSessionFn();
        return { user: { email: verified.email } };
      } catch {
        clearAdminSession();
        throw redirect({ to: "/admin/login" });
      }
    }

    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: "/admin/login" });
    }

    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session?.access_token) {
      setAdminSession(
        sessionData.session.access_token,
        data.user.email ?? data.user.id,
      );
    }
    return { user: data.user };
  },
  component: () => <Outlet />,
});
