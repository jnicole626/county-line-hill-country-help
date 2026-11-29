import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createCardCheckout, confirmCardCheckout, getPaymentSetup } from "@/lib/payment.functions";
import { formatMoney } from "@/lib/documents";
import { Notice, OfficeContact, primaryButton, secondaryButton } from "./portal-ui";

export type CheckoutReturn = { checkout?: "success" | "cancelled"; session_id?: string };
export function checkoutReturnSearch(search: Record<string, unknown>): CheckoutReturn {
  const value = search["checkout"] ?? search["payment"];
  const checkout =
    value === "success" || value === "returned"
      ? "success"
      : value === "cancelled" || value === "cancel"
        ? "cancelled"
        : undefined;
  const session = search["session_id"];
  return {
    ...(checkout ? { checkout } : {}),
    ...(typeof session === "string" && /^cs_[A-Za-z0-9_]{1,297}$/.test(session)
      ? { session_id: session }
      : {}),
  };
}
export function useCardSetup(userId: string) {
  return useQuery({
    queryKey: ["portal-payment-setup", userId],
    queryFn: () => getPaymentSetup(),
    staleTime: 60_000,
    retry: 1,
  });
}
export function CardCheckout({
  documentType,
  documentId,
  amountCents,
  cardReady,
  setupLoading,
  setupError,
}: {
  documentType: "invoice" | "estimate";
  documentId: string;
  amountCents: number;
  cardReady: boolean;
  setupLoading: boolean;
  setupError: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  async function prepare() {
    setBusy(true);
    setError(null);
    setUrl(null);
    try {
      const result = await createCardCheckout({
        data: { documentType, documentId, origin: window.location.origin },
      });
      const target = new URL(result.url);
      if (target.origin !== "https://checkout.stripe.com" || target.username || target.password)
        throw new Error("The secure checkout link was not valid. Please contact the office.");
      setUrl(target.href);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Checkout could not be opened. No payment was recorded. Please try again or call the office.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (amountCents <= 0) return null;
  if (setupLoading)
    return (
      <p role="status" className="text-sm">
        Checking secure card payment availability…
      </p>
    );
  if (!cardReady || setupError)
    return (
      <Notice>
        Online card payment is currently unavailable. No payment has been taken. <OfficeContact />{" "}
        to arrange payment.
      </Notice>
    );
  return (
    <div className="space-y-3">
      <p className="text-sm text-char/70">
        Secure card checkout opens in a separate tab. Keep this account tab open; after paying,
        refresh to see the server-confirmed payment. Returning from checkout alone does not mark a
        balance paid.
      </p>
      {error && <Notice error>{error}</Notice>}
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" className={primaryButton}>
          Open secure checkout — {formatMoney(amountCents)}{" "}
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => void prepare()}
          className={primaryButton}
        >
          {busy
            ? "Preparing secure checkout…"
            : `Pay ${documentType === "estimate" ? "deposit" : "balance"} by card · ${formatMoney(amountCents)}`}
        </button>
      )}
      {url && (
        <button type="button" className={`${secondaryButton} ml-2`} onClick={() => setUrl(null)}>
          Get a new link
        </button>
      )}
    </div>
  );
}
export function CheckoutReturnNotice({
  returned,
  refresh,
}: {
  returned: CheckoutReturn;
  refresh: () => Promise<unknown>;
}) {
  const [state, setState] = useState<"waiting" | "confirmed" | "error">("waiting");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const sessionId = returned.session_id;
  const checkout = returned.checkout;
  useEffect(() => {
    if (!checkout) return;
    let active = true;
    async function verify() {
      setState("waiting");
      setBusy(true);
      try {
        if (checkout === "success" && sessionId) {
          const result = await confirmCardCheckout({ data: { sessionId } });
          await refresh();
          if (active) setState(result.confirmed ? "confirmed" : "waiting");
        } else {
          await refresh();
        }
      } catch {
        if (active) {
          setState("error");
          setMessage(
            "We couldn’t verify this checkout yet. No payment has been assumed. Refresh the recorded payments below or contact the office.",
          );
        }
      } finally {
        if (active) setBusy(false);
      }
    }
    void verify();
    return () => {
      active = false;
    };
    // Refresh is supplied by the workspace hook, whose callback is not memoized.
    // Re-run only when the actual checkout return changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, checkout]);
  if (!checkout) return null;
  return (
    <Notice error={state === "error"}>
      <p className="font-semibold">
        {checkout === "cancelled"
          ? "Checkout cancelled"
          : state === "confirmed"
            ? "Payment confirmed by the server"
            : "Awaiting server payment confirmation"}
      </p>
      <p className="mt-2">
        {checkout === "cancelled"
          ? "No payment is assumed from this return. Your recorded payment history and balances below remain authoritative. You can try again when ready."
          : state === "confirmed"
            ? "Your checkout was verified securely and the account records have been refreshed. Review your payment history and receipt below."
            : state === "error"
              ? message
              : "A checkout return is not proof of payment. We’ve refreshed your persisted payment records; only confirmed payments below reduce your balance. If payment is still processing, check again shortly."}
      </p>
      <button
        type="button"
        disabled={busy}
        className={`${secondaryButton} mt-3`}
        onClick={async () => {
          setBusy(true);
          try {
            if (checkout === "success" && sessionId) {
              const result = await confirmCardCheckout({ data: { sessionId } });
              await refresh();
              setState(result.confirmed ? "confirmed" : "waiting");
            } else {
              await refresh();
              setState("waiting");
            }
          } catch {
            setState("error");
            setMessage(
              "We couldn’t refresh payment confirmation. No payment has been assumed. Please try again or contact the office.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Checking account records…" : "Refresh recorded payments"}
      </button>
    </Notice>
  );
}
