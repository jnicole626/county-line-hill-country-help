import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { bookingPhotoUrl } from "@/lib/office-client";
import { errorMessage } from "./validation";

export function BookingPhotos({ paths }: { paths: string[] }) {
  if (!paths.length) return <p className="mt-3 text-xs text-char/60">No photos attached.</p>;
  return (
    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
      {paths.map((path, i) => (
        <PrivatePhoto path={path} index={i} key={path} />
      ))}
    </div>
  );
}
function PrivatePhoto({ path, index }: { path: string; index: number }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let current = true;
    setUrl(null);
    setError(null);
    void bookingPhotoUrl(path)
      .then((signed) => {
        if (current) setUrl(signed);
      })
      .catch((err: unknown) => {
        if (current) setError(errorMessage(err));
      });
    const timer = window.setInterval(() => setVersion((v) => v + 1), 240_000);
    return () => {
      current = false;
      window.clearInterval(timer);
    };
  }, [path, version]);
  return (
    <div className="overflow-hidden rounded-lg border border-tan bg-cream">
      {url && !error ? (
        <a href={url} target="_blank" rel="noopener noreferrer">
          <img
            src={url}
            alt={`Customer-submitted job photo ${index + 1}`}
            className="h-28 w-full object-cover"
            onError={() => setError("Photo could not be loaded. Refresh its private link.")}
          />
          <span className="block px-2 py-1 text-xs text-pine">Open photo {index + 1}</span>
        </a>
      ) : (
        <div className="p-3 text-xs">
          {error ? (
            <>
              <p role="alert">{error}</p>
              <Button
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={() => setVersion((v) => v + 1)}
              >
                Retry photo
              </Button>
            </>
          ) : (
            <p role="status">Loading photo…</p>
          )}
        </div>
      )}
    </div>
  );
}
