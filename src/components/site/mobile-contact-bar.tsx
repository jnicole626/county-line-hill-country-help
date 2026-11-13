import { MessageSquare, Phone } from "lucide-react";

import { SMS_LINK, TEL_LINK } from "@/lib/site";

/** Thumb-reach call / text buttons for phones. */
export function MobileContactBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-tan bg-surface/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
      <div className="grid grid-cols-2 gap-3">
        <a href={TEL_LINK} className="flex h-12 items-center justify-center gap-2 rounded-full border-2 border-forest font-semibold text-forest">
          <Phone className="h-4 w-4" /> Call the Office
        </a>
        <a href={SMS_LINK} className="flex h-12 items-center justify-center gap-2 rounded-full bg-forest font-semibold text-gold">
          <MessageSquare className="h-4 w-4" /> Text Jenn
        </a>
      </div>
    </div>
  );
}
