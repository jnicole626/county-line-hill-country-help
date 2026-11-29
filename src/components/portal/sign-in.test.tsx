import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const auth = vi.hoisted(() => ({
  user: null,
  session: null,
  isStaff: false,
  loading: false,
  error: null,
  signOut: vi.fn(),
}));
const api = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  resend: vi.fn(),
  oauth: vi.fn(),
  navigate: vi.fn(),
}));
vi.mock("@/hooks/use-portal-auth", () => ({ usePortalAuth: () => auth }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { signInWithPassword: api.signInWithPassword, signUp: api.signUp, resend: api.resend },
  },
}));
vi.mock("@/integrations/lovable", () => ({ lovable: { auth: { signInWithOAuth: api.oauth } } }));
vi.mock("@/components/site/page-shell", () => ({
  PageShell: ({ children }: { children: ReactNode }) => <main>{children}</main>,
  PageBand: ({ title, children }: { title: string; children: ReactNode }) => (
    <section>
      <h1>{title}</h1>
      {children}
    </section>
  ),
}));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => api.navigate,
  createFileRoute: () => (options: unknown) => ({
    options,
    useSearch: () => ({ next: "/office" }),
  }),
  Link: ({
    to,
    search: _search,
    children,
    ...props
  }: {
    to: string;
    search?: unknown;
    children?: ReactNode;
  }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));
import { Route } from "@/routes/sign-in";

beforeEach(() => {
  vi.clearAllMocks();
  api.signInWithPassword.mockResolvedValue({ data: { session: null }, error: null });
  api.signUp.mockResolvedValue({ data: { session: null }, error: null });
  api.resend.mockResolvedValue({ error: null });
  api.oauth.mockResolvedValue({ redirected: false });
});
afterEach(cleanup);
function display() {
  const Component = Route.options.component;
  if (!Component) throw new Error("Sign-in route component missing");
  return render(<Component />);
}
function credentials() {
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "customer@example.com" },
  });
  fireEvent.change(screen.getByLabelText(/^Password/), { target: { value: "a-long-password" } });
}
describe("Supabase and Lovable sign-in", () => {
  it("uses the real password-login action, not a local or mock user", async () => {
    display();
    credentials();
    fireEvent.click(screen.getByRole("button", { name: "Sign in securely" }));
    await waitFor(() =>
      expect(api.signInWithPassword).toHaveBeenCalledWith({
        email: "customer@example.com",
        password: "a-long-password",
      }),
    );
    expect(api.navigate).not.toHaveBeenCalled();
  });
  it("creates an email account with a fixed callback and provides verification instructions", async () => {
    display();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    credentials();
    fireEvent.click(screen.getAllByRole("button", { name: "Create account" })[1]!);
    await waitFor(() =>
      expect(api.signUp).toHaveBeenCalledWith({
        email: "customer@example.com",
        password: "a-long-password",
        options: { emailRedirectTo: `${window.location.origin}/sign-in?next=%2Foffice` },
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(
      /Check your email for a verification link/,
    );
    expect(api.navigate).not.toHaveBeenCalled();
  });
  it("keeps Google OAuth on the existing Lovable integration", async () => {
    display();
    fireEvent.click(screen.getByRole("button", { name: "Continue with Google" }));
    await waitFor(() =>
      expect(api.oauth).toHaveBeenCalledWith("google", {
        redirect_uri: `${window.location.origin}/sign-in?next=%2Foffice`,
      }),
    );
    await screen.findByText(/Google sign-in completed/);
  });
  it("reports authentication errors accessibly and allows retry", async () => {
    api.signInWithPassword.mockResolvedValue({ error: new Error("Invalid login credentials") });
    display();
    credentials();
    fireEvent.click(screen.getByRole("button", { name: "Sign in securely" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid login credentials");
    expect(screen.getByRole("button", { name: "Sign in securely" })).toBeEnabled();
  });
  it("resends verification using the same fixed origin and account destination", async () => {
    display();
    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "customer@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Need another verification email?" }));
    await waitFor(() =>
      expect(api.resend).toHaveBeenCalledWith({
        type: "signup",
        email: "customer@example.com",
        options: { emailRedirectTo: `${window.location.origin}/sign-in?next=%2Foffice` },
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent("a new link has been requested");
  });
});
