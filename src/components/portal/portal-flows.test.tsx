import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const api = vi.hoisted(() => ({
  signEstimate: vi.fn(),
  requestAppointment: vi.fn(),
  createCardCheckout: vi.fn(),
  confirmCardCheckout: vi.fn(),
  getPaymentSetup: vi.fn(),
}));
vi.mock("@/lib/office-client", () => ({
  signEstimate: api.signEstimate,
  requestAppointment: api.requestAppointment,
}));
vi.mock("@/lib/payment.functions", () => ({
  createCardCheckout: api.createCardCheckout,
  confirmCardCheckout: api.confirmCardCheckout,
  getPaymentSetup: api.getPaymentSetup,
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    params,
    search: _search,
    children,
    ...props
  }: {
    to: string;
    params?: Record<string, string>;
    search?: unknown;
    children?: ReactNode;
  }) => (
    <a href={params ? `/documents/${params["kind"]}/${params["id"]}` : to} {...props}>
      {children}
    </a>
  ),
}));
import { EstimateCard } from "./estimate-card";
import { CardCheckout, CheckoutReturnNotice, checkoutReturnSearch } from "./card-checkout";
import { PrintDocument } from "./print-document";
import { AppointmentRequestForm } from "./appointments";
import { estimateFixture, customerFixture, workspaceFixture } from "./portal-test-fixtures";
import { resolveDocument } from "./resolve-document";

beforeEach(() => {
  vi.clearAllMocks();
  api.signEstimate.mockResolvedValue(undefined);
  api.requestAppointment.mockResolvedValue({ id: "saved-request" });
  api.confirmCardCheckout.mockResolvedValue({ confirmed: false });
  api.createCardCheckout.mockResolvedValue({
    url: "https://checkout.stripe.com/c/pay/cs_test_example",
  });
});
afterEach(cleanup);

describe("customer electronic signature", () => {
  it("requires explicit agreement and typed name before calling the acceptance RPC helper", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    render(
      <EstimateCard
        estimate={estimateFixture}
        data={workspaceFixture()}
        setup={{ cardReady: false, loading: false, error: false }}
        refresh={refresh}
      />,
    );
    const submit = screen.getByRole("button", { name: "Agree & sign estimate" });
    expect(submit).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Your full name"), {
      target: { value: "Customer One" },
    });
    expect(submit).toBeDisabled();
    expect(api.signEstimate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(submit);
    await waitFor(() =>
      expect(api.signEstimate).toHaveBeenCalledWith("estimate-1", "Customer One"),
    );
    expect(refresh).toHaveBeenCalledTimes(1);
  });
  it("does not offer signing on accepted or declined estimates", () => {
    render(
      <EstimateCard
        estimate={{
          ...estimateFixture,
          status: "accepted",
          signed_name: "Customer One",
          signed_at: "2026-01-03T10:30:00Z",
        }}
        data={workspaceFixture()}
        setup={{ cardReady: false, loading: false, error: false }}
        refresh={vi.fn()}
      />,
    );
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.getByText("Accepted by Customer One")).toBeInTheDocument();
    expect(screen.getByText(/^Signed /)).toHaveTextContent("2026");
  });
});
describe("online card payments", () => {
  const props = {
    documentType: "invoice" as const,
    documentId: "invoice-1",
    amountCents: 10825,
    cardReady: true,
    setupLoading: false,
    setupError: false,
  };
  it("shows an honest unavailable contact state when card processing is not configured", () => {
    render(<CardCheckout {...props} cardReady={false} />);
    expect(screen.getByText(/Online card payment is currently unavailable/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Pay balance/ })).not.toBeInTheDocument();
    expect(api.createCardCheckout).not.toHaveBeenCalled();
  });
  it("uses the current origin and opens only the hosted provider in a separate tab", async () => {
    render(<CardCheckout {...props} />);
    fireEvent.click(screen.getByRole("button", { name: /Pay balance by card/ }));
    const link = await screen.findByRole("link", { name: /Open secure checkout/ });
    expect(api.createCardCheckout).toHaveBeenCalledWith({
      data: { documentType: "invoice", documentId: "invoice-1", origin: window.location.origin },
    });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
  it("rejects unsafe or unexpected checkout URLs", async () => {
    api.createCardCheckout.mockResolvedValue({ url: "javascript:alert(1)" });
    render(<CardCheckout {...props} />);
    fireEvent.click(screen.getByRole("button", { name: /Pay balance/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/checkout link was not valid/);
    expect(screen.queryByRole("link", { name: /Open secure checkout/ })).not.toBeInTheDocument();
  });
  it("never marks an unpaid checkout return as paid", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    render(
      <CheckoutReturnNotice
        returned={{ checkout: "success", session_id: "cs_test_unpaid" }}
        refresh={refresh}
      />,
    );
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(api.confirmCardCheckout).toHaveBeenCalledWith({ data: { sessionId: "cs_test_unpaid" } });
    expect(screen.getByText("Awaiting server payment confirmation")).toBeInTheDocument();
    expect(screen.queryByText("Payment confirmed by the server")).not.toBeInTheDocument();
  });
  it("requires server ownership/payment confirmation and persisted-record refresh before showing confirmed", async () => {
    api.confirmCardCheckout.mockResolvedValue({ confirmed: true });
    const refresh = vi.fn().mockResolvedValue(undefined);
    render(
      <CheckoutReturnNotice
        returned={{ checkout: "success", session_id: "cs_test_paid" }}
        refresh={refresh}
      />,
    );
    expect(await screen.findByText("Payment confirmed by the server")).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });
  it("does not confirm a bare success parameter or a cancelled return", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    const { unmount } = render(
      <CheckoutReturnNotice returned={{ checkout: "success" }} refresh={refresh} />,
    );
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByRole("button", { name: "Refresh recorded payments" })).toBeEnabled());
    expect(api.confirmCardCheckout).not.toHaveBeenCalled();
    unmount();
    render(
      <CheckoutReturnNotice
        returned={{ checkout: "cancelled", session_id: "cs_test_fake" }}
        refresh={refresh}
      />,
    );
    expect(screen.getByText("Checkout cancelled")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Refresh recorded payments" })).toBeEnabled());
    expect(api.confirmCardCheckout).not.toHaveBeenCalled();
  });
  it("matches the server return convention and drops invalid session values", () => {
    expect(checkoutReturnSearch({ checkout: "returned", session_id: "cs_test_valid" })).toEqual({
      checkout: "success",
      session_id: "cs_test_valid",
    });
    expect(
      checkoutReturnSearch({ checkout: "success", session_id: "https://attacker.example" }),
    ).toEqual({ checkout: "success" });
  });
});
describe("appointment requests", () => {
  it("saves a preferred date/time/service/notes request and explains confirmation is still needed", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    render(<AppointmentRequestForm customers={[customerFixture]} refresh={refresh} />);
    fireEvent.change(screen.getByLabelText("Preferred service date"), {
      target: { value: "2099-06-15" },
    });
    fireEvent.change(screen.getByLabelText("Service notes (optional)"), {
      target: { value: "Please use the side gate." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send preferred-date request" }));
    await waitFor(() =>
      expect(api.requestAppointment).toHaveBeenCalledWith(
        expect.objectContaining({
          customer_id: "customer-1",
          service: "lawn",
          preferred_date: "2099-06-15",
          notes: "Please use the side gate.",
        }),
      ),
    );
    expect(await screen.findByRole("status")).toHaveTextContent("not yet a scheduled appointment");
    expect(refresh).toHaveBeenCalled();
  });
});
describe("branded printable documents", () => {
  it.each([
    ["estimate", "estimate-1"],
    ["agreement", "estimate-1"],
    ["invoice", "invoice-1"],
    ["receipt", "payment-1"],
  ])("prints real %s content without invented contract clauses", (kind, id) => {
    const data = workspaceFixture();
    const document = resolveDocument(kind!, id!, data, false, "user-1");
    if (!document) throw new Error("Fixture document missing");
    const { container } = render(<PrintDocument document={document} data={data} />);
    expect(screen.getByText("County Line Property and Equipment")).toBeInTheDocument();
    expect(screen.getByText("Customer One")).toBeInTheDocument();
    expect(container.textContent).toContain("(830) 330-4384");
    expect(container.textContent).toContain("No electrical work.");
    expect(container.textContent).not.toMatch(/licensed|insured|warranty|indemnif/i);
    expect(container.querySelector("style")?.textContent).toContain("@media print");
    if (kind === "agreement") {
      expect(screen.getByText("Trim along the fence.")).toBeInTheDocument();
      expect(screen.getByText("50% deposit required")).toBeInTheDocument();
    }
    if (kind === "invoice")
      expect(screen.getByText("Remaining balance").nextElementSibling).toHaveTextContent("$108.25");
    if (kind === "receipt") {
      expect(screen.getByText("Amount received").nextElementSibling).toHaveTextContent("$108.25");
      expect(screen.getByText("Cash")).toBeInTheDocument();
    }
  });
});
