"use client";

import { useEffect } from "react";
import { useEnquiry } from "@/components/enquiry/EnquiryProvider";
import { DRAFT_KEY, SUBMITTED_FLAG } from "./items";

/**
 * Rendered on the thanks page. Clears the enquiry list and the saved draft, but only when this browser just
 * sent a request, so reopening an old confirmation link can't wipe a new list.
 */
export function ClearOnSuccess() {
  const { clear } = useEnquiry();

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(SUBMITTED_FLAG) !== "1") return;
      window.sessionStorage.removeItem(SUBMITTED_FLAG);
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      return;
    }
    clear();
  }, [clear]);

  return null;
}
