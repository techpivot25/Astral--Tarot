import { createServerFn } from "@tanstack/react-start";
import { attachAdminAuth } from "./admin-session";

export interface AdminAuthStatusDTO {
  mode: "env" | "claimed" | "setup_required";
  defaultEmail: string;
}

export const getAdminAuthStatusFn = createServerFn({ method: "GET" }).handler(
  async (): Promise<AdminAuthStatusDTO> => {
    const { getAdminAuthStatus } = await import("./admin-auth.server");
    return getAdminAuthStatus();
  },
);

export const claimAdminAccountFn = createServerFn({ method: "POST" })
  .inputValidator((input: { email: string; password: string }) => {
    if (!input || typeof input.email !== "string") {
      throw new Error("Email is required.");
    }
    if (typeof input.password !== "string" || !input.password) {
      throw new Error("Password is required.");
    }
    return { email: input.email, password: input.password };
  })
  .handler(async ({ data }): Promise<{ token: string; email: string }> => {
    const { claimAdminCredentials } = await import("./admin-auth.server");
    return claimAdminCredentials(data);
  });

export const loginAdminFn = createServerFn({ method: "POST" })
  .inputValidator((input: { email: string; password: string }) => {
    if (!input || typeof input.email !== "string") {
      throw new Error("Email is required.");
    }
    if (typeof input.password !== "string" || !input.password) {
      throw new Error("Password is required.");
    }
    return { email: input.email, password: input.password };
  })
  .handler(async ({ data }): Promise<{ token: string; email: string }> => {
    const { loginAdminWithPassword } = await import("./admin-auth.server");
    return loginAdminWithPassword(data);
  });

export const verifyAdminSessionFn = createServerFn({ method: "GET" })
  .middleware([attachAdminAuth])
  .handler(async (): Promise<{ email: string }> => {
    const { verifyAdminRequest } = await import("./admin-auth.server");
    return verifyAdminRequest();
  });
