import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const service = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signOut: vi.fn(),
  from: vi.fn(),
  role: vi.fn(),
  unsubscribe: vi.fn(),
  callback: undefined as undefined | ((event: string, session: Session | null) => void),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: service.getSession,
      onAuthStateChange: service.onAuthStateChange,
      signOut: service.signOut,
    },
    from: service.from,
  },
}));
import { usePortalAuth } from "./use-portal-auth";

function session(email = "customer@example.com", verified = true, id = "customer-a"): Session {
  return {
    access_token: `token-${id}`,
    refresh_token: "refresh",
    expires_in: 3600,
    token_type: "bearer",
    user: { id, email, email_confirmed_at: verified ? "2026-01-01T00:00:00Z" : undefined } as User,
  };
}
function harness(client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  return {
    client,
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  };
}
beforeEach(() => {
  vi.clearAllMocks();
  service.callback = undefined;
  service.getSession.mockResolvedValue({ data: { session: null }, error: null });
  service.onAuthStateChange.mockImplementation((callback) => {
    service.callback = callback;
    return { data: { subscription: { unsubscribe: service.unsubscribe } } };
  });
  service.signOut.mockResolvedValue({ error: null });
  service.role.mockResolvedValue({ data: null, error: null });
  const chain = { select: vi.fn(), eq: vi.fn(), maybeSingle: service.role };
  chain.select.mockReturnValue(chain);
  chain.eq.mockReturnValue(chain);
  service.from.mockReturnValue(chain);
});
afterEach(async () => {
  cleanup();
  await new Promise((resolve) => setTimeout(resolve, 5));
});

describe("usePortalAuth", () => {
  it("restores the real session and returns the exact public contract", async () => {
    service.getSession.mockResolvedValue({ data: { session: session() }, error: null });
    const { result } = renderHook(() => usePortalAuth(), harness());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user?.id).toBe("customer-a");
    expect(result.current.isStaff).toBe(false);
    expect(Object.keys(result.current).sort()).toEqual(
      ["user", "session", "isStaff", "loading", "error", "signOut"].sort(),
    );
    expect(service.from).toHaveBeenCalledWith("user_roles");
  });
  it.each([
    ["jennrequenes@co-line-prop.com", true, true, true],
    ["JEREMYREQUENES@CO-LINE-PROP.COM", true, true, true],
    ["someone@example.com", true, true, false],
    ["jennrequenes@co-line-prop.com", true, false, false],
    ["jeremyrequenes@co-line-prop.com", false, true, false],
  ])(
    "requires confirmed allowlisted email AND DB role: %s verified %s role %s",
    async (email, verified, hasRole, expected) => {
      service.getSession.mockResolvedValue({
        data: { session: session(email, verified) },
        error: null,
      });
      service.role.mockResolvedValue({ data: hasRole ? { role: "staff" } : null, error: null });
      const { result } = renderHook(() => usePortalAuth(), harness());
      await waitFor(() => expect(result.current.loading).toBe(false));
      expect(result.current.isStaff).toBe(expected);
    },
  );
  it("fails closed with a recoverable error when the role query fails", async () => {
    service.getSession.mockResolvedValue({
      data: { session: session("jennrequenes@co-line-prop.com") },
      error: null,
    });
    service.role.mockResolvedValue({
      data: { role: "staff" },
      error: { message: "RLS unavailable" },
    });
    const { result } = renderHook(() => usePortalAuth(), harness());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isStaff).toBe(false);
    expect(result.current.error).toMatch(/refresh/i);
  });
  it("shares one auth listener across consumers", async () => {
    const { wrapper } = harness();
    renderHook(
      () => {
        usePortalAuth();
        return usePortalAuth();
      },
      { wrapper },
    );
    await waitFor(() => expect(service.getSession).toHaveBeenCalledTimes(1));
    expect(service.onAuthStateChange).toHaveBeenCalledTimes(1);
  });
  it("clears cached private data immediately on user change and on sign-out", async () => {
    service.getSession.mockResolvedValue({ data: { session: session() }, error: null });
    const { client, wrapper } = harness();
    const { result } = renderHook(() => usePortalAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    client.setQueryData(["workspace", "customer-a", false], { private: "old customer" });
    act(() => service.callback?.("SIGNED_IN", session("b@example.com", true, "customer-b")));
    expect(client.getQueryData(["workspace", "customer-a", false])).toBeUndefined();
    await waitFor(() => expect(result.current.user?.id).toBe("customer-b"));
    client.setQueryData(["workspace", "customer-b", false], { private: "new customer" });
    await act(async () => result.current.signOut());
    expect(client.getQueryCache().getAll()).toHaveLength(0);
    expect(result.current.user).toBeNull();
    expect(service.signOut).toHaveBeenCalledTimes(1);
  });
  it("ignores a stale role query that resolves after an account switch", async () => {
    let resolveOld: (value: unknown) => void = () => {};
    service.role.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveOld = resolve;
      }),
    );
    service.getSession.mockResolvedValue({
      data: { session: session("jennrequenes@co-line-prop.com") },
      error: null,
    });
    const { result } = renderHook(() => usePortalAuth(), harness());
    await waitFor(() => expect(service.role).toHaveBeenCalledTimes(1));
    act(() => service.callback?.("SIGNED_IN", session("new@example.com", true, "new-user")));
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => resolveOld({ data: { role: "staff" }, error: null }));
    expect(result.current.user?.id).toBe("new-user");
    expect(result.current.isStaff).toBe(false);
  });
  it("shows a recoverable state when persisted session recovery fails", async () => {
    service.getSession.mockRejectedValue(new Error("offline"));
    const { result } = renderHook(() => usePortalAuth(), harness());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(result.current.error).toMatch(/refresh/i);
  });
});
