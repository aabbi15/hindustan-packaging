"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessageCircle, Phone } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { telHref, whatsappHref } from "@/lib/site";

/** Sticky bottom actions on phones and tablets. Hidden on the quote flow, which has its own submit bar. */
export function MobileActionBar({ phone, whatsapp }: { phone: string | null; whatsapp: string | null }) {
  const pathname = usePathname();
  if (pathname.startsWith("/quote")) return null;

  return (
    <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-bone/95 px-4 pt-2.5 shadow-[0_-8px_20px_-12px_rgb(14_14_14/0.3)] backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-xl gap-2">
        <Link href="/quote" className={buttonClasses({ size: "lg", className: "flex-1" })}>
          Get a quote
        </Link>
        {whatsapp ? (
          <a
            href={whatsappHref(whatsapp, "Hello, I'd like a quote for packaging.")}
            aria-label="Chat on WhatsApp"
            className={buttonClasses({ variant: "secondary", size: "lg", className: "w-12 px-0" })}
          >
            <MessageCircle aria-hidden className="h-5 w-5" />
          </a>
        ) : null}
        {phone ? (
          <a href={telHref(phone)} aria-label={`Call ${phone}`} className={buttonClasses({ variant: "secondary", size: "lg", className: "w-12 px-0" })}>
            <Phone aria-hidden className="h-5 w-5" />
          </a>
        ) : null}
      </div>
    </div>
  );
}
