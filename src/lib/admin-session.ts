import { createMiddleware } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";

let inMemoryAdminToken: string | null = null;
let inMemoryAdminEmail: string | null = null;

export function getAdminToken(): string | null {
  return inMemoryAdminToken;
}

export function getAdminEmail(): string | null {
  return inMemoryAdminEmail;
}

export function hasAdminSession(): boolean {
  return Boolean(inMemoryAdminToken);
}

export function setAdminSession(token: string, email: string): void {
  inMemoryAdminToken = token;
  inMemoryAdminEmail = email;
}

export function clearAdminSession(): void {
  inMemoryAdminToken = null;
  inMemoryAdminEmail = null;
}

export const attachAdminAuth = createMiddleware({ type: "function" }).client(
  async ({ next }) => {
    let token = inMemoryAdminToken;
    if (!token) {
      const { data } = await supabase.auth.getSession();
      token = data.session?.access_token ?? null;
    }
    return next({
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
);
