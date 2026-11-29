import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/site/page-shell";
import { usePortalAuth } from "@/hooks/use-portal-auth";
import { useWorkspace } from "@/lib/office-client";
import {
  AccessState,
  Notice,
  OfficeContact,
  Panel,
  primaryButton,
  secondaryButton,
} from "@/components/portal/portal-ui";
import { resolveDocument } from "@/components/portal/resolve-document";
import { PrintDocument } from "@/components/portal/print-document";

export const Route = createFileRoute("/documents/$kind/$id")({
  head: () => ({
    meta: [
      { title: "Private customer document | County Line" },
      { name: "robots", content: "noindex, nofollow, noarchive" },
    ],
  }),
  headers: () => ({
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow, noarchive",
  }),
  component: DocumentPage,
});
function DocumentPage() {
  const auth = usePortalAuth();
  const allowed = !auth.loading && !auth.error && auth.user?.email_confirmed_at;
  return (
    <PageShell mobileBar={false}>
      <div data-print-wrap className="mx-auto max-w-5xl space-y-5 px-5 py-8 md:px-10 md:py-12">
        {!allowed || !auth.user ? (
          <AccessState auth={auth} document />
        ) : (
          <OwnedDocument key={auth.user.id} userId={auth.user.id} isStaff={auth.isStaff} />
        )}
      </div>
    </PageShell>
  );
}
function OwnedDocument({ userId, isStaff }: { userId: string; isStaff: boolean }) {
  const { kind, id } = Route.useParams();
  const workspace = useWorkspace(userId, isStaff);
  if (workspace.isPending) return <Notice>Loading your private document…</Notice>;
  if (workspace.isError)
    return (
      <Notice error>
        We couldn’t load this document. No account records have been changed.{" "}
        <button
          type="button"
          onClick={() => void workspace.refetch()}
          className="font-semibold underline"
        >
          Try loading again
        </button>
      </Notice>
    );
  const document = resolveDocument(kind, id, workspace.data, isStaff, userId);
  if (!document)
    return (
      <Panel title="Document unavailable">
        <p className="mb-5 text-sm leading-relaxed">
          This document was not found or is not available to your account. Private records can only
          be opened by their customer or authorized office staff.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <Link to={isStaff ? "/office" : "/portal"} className={secondaryButton}>
            Back to my account
          </Link>
          <OfficeContact />
        </div>
      </Panel>
    );
  return (
    <>
      <div data-print-hide className="flex flex-wrap items-center justify-between gap-3">
        <Link to={isStaff ? "/office" : "/portal"} className={secondaryButton}>
          Back to {isStaff ? "office" : "my account"}
        </Link>
        <button type="button" onClick={() => window.print()} className={primaryButton}>
          Print / Save as PDF
        </button>
      </div>
      <p data-print-hide className="text-sm text-char/65">
        Use your browser’s print dialog and choose “Save as PDF” for a private copy. No document is
        uploaded to an external PDF service.
      </p>
      <PrintDocument document={document} data={workspace.data} />
    </>
  );
}
