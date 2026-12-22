import jennPortrait from "@/assets/jenn-portrait.webp";
import jermPortrait from "@/assets/jerm-portrait.webp";
import { JERM_PHONE_DISPLAY, JERM_SMS_LINK, JERM_TEL_LINK, OFFICE_PHONE_DISPLAY, SMS_LINK, TEL_LINK } from "@/lib/site";

export function TeamSection() {
  return (
    <section className="grid gap-10 bg-tan/50 px-5 py-16 md:grid-cols-2 md:px-12 md:py-20">
      <div className="flex items-start gap-5 md:gap-6">
        <img
          src={jermPortrait}
          alt="Jerm, who does the on-site work"
          width={445}
          height={443}
          loading="lazy"
          className="h-28 w-28 shrink-0 rounded-full border-4 border-forest object-cover md:h-36 md:w-36"
        />
        <div className="min-w-0">
          <h3 className="font-display text-2xl text-forest">Meet Jerm</h3>
          <p className="mt-2 text-char/75">On-site labor and equipment, from mower decks to fence lines.</p>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <a href={JERM_TEL_LINK} className="rounded-full border-2 border-forest px-4 py-1.5 font-semibold text-forest hover:bg-surface">
              Call {JERM_PHONE_DISPLAY}
            </a>
            <a href={JERM_SMS_LINK} className="rounded-full bg-forest px-4 py-1.5 font-semibold text-gold hover:bg-pine">
              Text Jerm
            </a>
          </div>
        </div>
      </div>
      <div className="flex items-start gap-5 md:gap-6">
        <img
          src={jennPortrait}
          alt="Jenn, who runs the office"
          width={330}
          height={510}
          loading="lazy"
          className="h-28 w-28 shrink-0 rounded-full border-4 border-amber object-cover object-[50%_10%] md:h-36 md:w-36"
        />
        <div className="min-w-0">
          <h3 className="font-display text-2xl text-forest">&amp; Jenn</h3>
          <p className="mt-2 text-char/75">Coordinates estimates and your schedule from the office.</p>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <a href={TEL_LINK} className="rounded-full border-2 border-forest px-4 py-1.5 font-semibold text-forest hover:bg-surface">
              Call {OFFICE_PHONE_DISPLAY}
            </a>
            <a href={SMS_LINK} className="rounded-full bg-forest px-4 py-1.5 font-semibold text-gold hover:bg-pine">
              Text Jenn
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
