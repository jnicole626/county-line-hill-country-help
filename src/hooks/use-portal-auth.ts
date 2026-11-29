import { useCallback, useSyncExternalStore } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthState = {
  user: User | null;
  session: Session | null;
  isStaff: boolean;
  loading: boolean;
  error: string | null;
};
export type PortalAuth = AuthState & { signOut: () => Promise<void> };

const initial: AuthState = {
  user: null,
  session: null,
  isStaff: false,
  loading: true,
  error: null,
};
const officeEmails = new Set(["jennrequenes@co-line-prop.com", "jeremyrequenes@co-line-prop.com"]);
let state = initial;
const listeners = new Set<() => void>();
const clients = new Map<QueryClient, number>();
let unsubscribeAuth: (() => void) | undefined;
let cleanupTimer: ReturnType<typeof setTimeout> | undefined;
let generation = 0;
let events = 0;

function publish(next: AuthState) {
  state = next;
  listeners.forEach((notify) => notify());
}
function clearPrivateCaches() {
  for (const client of clients.keys()) {
    // Cancel first so an old user's in-flight request cannot repopulate the cache.
    void client.cancelQueries();
    client.clear();
  }
}
async function acceptSession(session: Session | null) {
  const current = ++generation;
  const user = session?.user ?? null;
  if (state.user?.id !== user?.id || !user) clearPrivateCaches();
  if (!user) {
    publish({ user: null, session: null, isStaff: false, loading: false, error: null });
    return;
  }
  publish({ user, session, isStaff: false, loading: true, error: null });
  if (!user.email_confirmed_at) {
    publish({ user, session, isStaff: false, loading: false, error: null });
    return;
  }
  try {
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "staff")
      .maybeSingle();
    if (current !== generation) return;
    if (error) throw error;
    publish({
      user,
      session,
      isStaff: officeEmails.has(user.email?.toLowerCase() ?? "") && data?.role === "staff",
      loading: false,
      error: null,
    });
  } catch {
    if (current !== generation) return;
    publish({
      user,
      session,
      isStaff: false,
      loading: false,
      error:
        "We couldn’t verify account access. Refresh this page to try again. No office access has been granted.",
    });
  }
}
function start() {
  const startedAt = ++events;
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    ++events;
    // Supabase auth callbacks must finish before another Supabase request runs.
    // Invalidating generations synchronously also prevents a stale role response winning.
    ++generation;
    if (state.user?.id !== session?.user.id || !session) {
      clearPrivateCaches();
      publish({
        user: session?.user ?? null,
        session,
        isStaff: false,
        loading: Boolean(session),
        error: null,
      });
    }
    const eventNumber = events;
    queueMicrotask(() => {
      if (eventNumber === events && listeners.size) void acceptSession(session);
    });
  });
  unsubscribeAuth = () => data.subscription.unsubscribe();
  void supabase.auth
    .getSession()
    .then(({ data: sessionData, error }) => {
      if (startedAt !== events || !listeners.size) return;
      if (error) {
        clearPrivateCaches();
        publish({
          ...initial,
          loading: false,
          error: "Your session could not be restored. Refresh the page or sign in again.",
        });
        return;
      }
      void acceptSession(sessionData.session);
    })
    .catch(() => {
      if (startedAt === events && listeners.size) {
        clearPrivateCaches();
        publish({
          ...initial,
          loading: false,
          error: "Your session could not be restored. Refresh the page or sign in again.",
        });
      }
    });
}
function subscribe(notify: () => void, client: QueryClient) {
  if (cleanupTimer) clearTimeout(cleanupTimer);
  listeners.add(notify);
  clients.set(client, (clients.get(client) ?? 0) + 1);
  if (!unsubscribeAuth) start();
  return () => {
    listeners.delete(notify);
    const count = (clients.get(client) ?? 1) - 1;
    if (count) clients.set(client, count);
    else clients.delete(client);
    // Header and page consumers share one subscription, including across route changes.
    if (!listeners.size)
      cleanupTimer = setTimeout(() => {
        if (listeners.size) return;
        unsubscribeAuth?.();
        unsubscribeAuth = undefined;
        ++generation;
        ++events;
        state = initial;
      }, 0);
  };
}
async function signOut(): Promise<void> {
  ++generation;
  ++events;
  clearPrivateCaches();
  publish({ ...initial, loading: false });
  try {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  } catch {
    const message =
      "Sign-out could not be completed. Refresh and try again; private data has been cleared from this page.";
    publish({ ...initial, loading: false, error: message });
    throw new Error(message);
  }
}

export function usePortalAuth(): PortalAuth {
  const client = useQueryClient();
  const listen = useCallback((notify: () => void) => subscribe(notify, client), [client]);
  const snapshot = useSyncExternalStore(
    listen,
    () => state,
    () => initial,
  );
  return { ...snapshot, signOut };
}
