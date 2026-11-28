"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type ReactNode,
} from "react";
import { ArrowLeft, ArrowRight, ChevronDown, CircleAlert, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Textarea } from "@/components/ui/Field";
import { useEnquiry } from "@/components/enquiry/EnquiryProvider";
import { ENQUIRY_STORAGE_KEY, type CatalogueEnquiryItem } from "@/lib/enquiry";
import { cn } from "@/lib/cn";
import { submitQuote } from "@/app/quote/actions";
import { CustomBoxForm } from "./CustomBoxForm";
import { describedBy, OptionGroup, TextField } from "./fields";
import { ItemList, qtyFieldId } from "./ItemList";
import { describeItem, DRAFT_KEY, SUBMITTED_FLAG, type PickerProduct } from "./items";
import { PRODUCT_PICKER_ID, ProductPicker } from "./ProductPicker";
import { QuoteSummary } from "./QuoteSummary";
import {
  ARTWORK_ACCEPT,
  ARTWORK_HELP,
  EMPTY_VALUES,
  FIELD_LABELS,
  orderedErrorKeys,
  stepOfKey,
  textFieldKeys,
  validateArtwork,
  validateField,
  validateQuantity,
  validateValues,
  type QuoteActionState,
  type QuoteValues,
  type TextFieldKey,
} from "./validation";

type Step = 1 | 2 | 3;

const STEP_TITLES: Record<Step, string> = { 1: "What you need", 2: "Delivery", 3: "Your details" };

const SEND_FAILED =
  "Something went wrong while sending. Check your connection and try again. If you attached large artwork, try without it and send the file by email or WhatsApp.";

const ORDER_TYPES = [
  { value: "one_off", label: "One-off order" },
  { value: "repeat", label: "Repeat order" },
] as const;

/** Client wrapper around the Server Action so a network or size-limit failure shows in the form, not an error page. */
async function sendQuote(prev: QuoteActionState, formData: FormData): Promise<QuoteActionState> {
  try {
    window.sessionStorage.setItem(SUBMITTED_FLAG, "1");
  } catch {
    // Without this flag the thanks page just won't clear the list automatically.
  }
  try {
    const result = await submitQuote(prev, formData);
    if (result && result.ok === false) window.sessionStorage.removeItem(SUBMITTED_FLAG);
    return result ?? { ok: true };
  } catch (error) {
    // A successful submit ends in redirect(), which surfaces here as a NEXT_REDIRECT error. Let Next handle it.
    const digest = (error as { digest?: unknown } | null)?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw error;
    window.sessionStorage.removeItem(SUBMITTED_FLAG);
    return { ok: false, errors: { form: SEND_FAILED } };
  }
}

function localTodayUtcMs() {
  const d = new Date();
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
}

function readDraft(): string | null {
  try {
    return window.localStorage.getItem(DRAFT_KEY) ?? "";
  } catch {
    return "";
  }
}

function parseDraft(raw: string): QuoteValues {
  try {
    const data = JSON.parse(raw) as Partial<Record<keyof QuoteValues, unknown>>;
    const values: QuoteValues = { ...EMPTY_VALUES };
    for (const key of textFieldKeys) {
      if (key === "orderType") continue;
      if (typeof data[key] === "string") values[key] = (data[key] as string).slice(0, 2000);
    }
    if (data.orderType === "repeat") values.orderType = "repeat";
    if (data.whatsapp === true) values.whatsapp = true;
    return values;
  } catch {
    return EMPTY_VALUES;
  }
}

const noopSubscribe = () => () => {};

export function QuoteForm({
  products,
  prefill,
  children,
}: {
  products: PickerProduct[];
  prefill: CatalogueEnquiryItem | null;
  /** Server-rendered guidance shown above the form on mobile and in the sidebar on desktop. */
  children?: ReactNode;
}) {
  // `null` on the server and during hydration, then the saved draft (or "") on the client. Remounting the inner
  // form once with the real draft avoids a hydration mismatch.
  const draft = useSyncExternalStore(noopSubscribe, readDraft, () => null);

  return (
    <QuoteFormInner
      key={draft === null ? "server" : "client"}
      products={products}
      prefill={prefill}
      initialValues={draft ? parseDraft(draft) : EMPTY_VALUES}
      persist={draft !== null}
    >
      {children}
    </QuoteFormInner>
  );
}

function QuoteFormInner({
  products,
  prefill,
  initialValues,
  persist,
  children,
}: {
  products: PickerProduct[];
  prefill: CatalogueEnquiryItem | null;
  initialValues: QuoteValues;
  persist: boolean;
  children?: ReactNode;
}) {
  const { items, add } = useEnquiry();

  const [values, setValues] = useState<QuoteValues>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState<Step>(1);
  const [summaryNonce, setSummaryNonce] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(true);
  const [boxOpen, setBoxOpen] = useState(false);

  const [state, formAction, pending] = useActionState(sendQuote, { ok: true } as QuoteActionState);
  const [seenState, setSeenState] = useState(state);

  const fileRef = useRef<HTMLInputElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const headingRefs = useRef<Partial<Record<Step, HTMLHeadingElement | null>>>({});
  const previousStep = useRef<Step>(1);

  // Server response: show its errors the same way as client ones.
  if (state !== seenState) {
    setSeenState(state);
    if (!state.ok && state.errors) {
      setErrors(state.errors);
      setSummaryNonce((n) => n + 1);
      const first = orderedErrorKeys(state.errors)[0];
      if (first) setStep(stepOfKey(first));
    }
  }

  // Add the item from ?product=&variant=&qty= once, without overwriting an item the buyer already edited.
  useEffect(() => {
    if (!prefill) return;
    try {
      const raw = window.localStorage.getItem(ENQUIRY_STORAGE_KEY);
      const saved = raw ? (JSON.parse(raw) as { key?: string }[]) : [];
      if (saved.some((i) => i.key === prefill.key)) return;
    } catch {
      // Fall through and add it.
    }
    add(prefill);
  }, [prefill, add]);

  // Save the draft (text fields only; files can't be stored).
  useEffect(() => {
    if (!persist) return;
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(values));
    } catch {
      // Storage unavailable: the form still works.
    }
  }, [values, persist]);

  // Mobile: move focus to the new step's heading.
  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    if (window.matchMedia("(min-width: 1024px)").matches) return;
    topRef.current?.scrollIntoView({ block: "start" });
    headingRefs.current[step]?.focus({ preventScroll: true });
  }, [step]);

  // Move focus to the error summary whenever a submit or "Next" fails.
  useEffect(() => {
    if (summaryNonce > 0) summaryRef.current?.focus();
  }, [summaryNonce]);

  function setError(key: string, message: string | null | undefined) {
    setErrors((cur) => {
      if (!message) {
        if (!(key in cur)) return cur;
        const next = { ...cur };
        delete next[key];
        return next;
      }
      return { ...cur, [key]: message };
    });
  }

  function setValue<K extends keyof QuoteValues>(key: K, value: QuoteValues[K]) {
    const next = { ...values, [key]: value };
    setValues(next);
    if (errors[key] && (textFieldKeys as readonly string[]).includes(key)) {
      setError(key, validateField(key as TextFieldKey, next, localTodayUtcMs()));
    }
  }

  function blur(key: TextFieldKey) {
    setError(key, validateField(key, values, localTodayUtcMs()));
  }

  function collectErrors(): Record<string, string> {
    const found = validateValues(values, localTodayUtcMs());
    if (items.length === 0) found.items = "Add at least one product or custom box so we know what to quote.";
    for (const item of items) {
      const error = validateQuantity(item.quantity);
      if (error) found[`qty:${item.key}`] = error;
    }
    const artworkError = validateArtwork(fileRef.current?.files?.[0]);
    if (artworkError) found.artwork = artworkError;
    return found;
  }

  function focusField(key: string) {
    setStep(stepOfKey(key));
    if (key === "items") setPickerOpen(true);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        let el: HTMLElement | null = null;
        if (key === "items") el = document.getElementById(PRODUCT_PICKER_ID);
        else if (key === "orderType") el = document.querySelector<HTMLElement>('input[name="orderType"]:checked');
        else if (key.startsWith("qty:")) el = document.getElementById(qtyFieldId(key.slice(4)));
        else if (key === "form") el = null;
        else el = document.getElementById(`quote-${key}`);
        el?.focus();
      }),
    );
  }

  function goNext() {
    const all = collectErrors();
    const here = Object.fromEntries(Object.entries(all).filter(([key]) => stepOfKey(key) === step));
    const kept = Object.fromEntries(Object.entries(errors).filter(([key]) => stepOfKey(key) !== step));
    setErrors({ ...kept, ...here });
    if (Object.keys(here).length > 0) {
      setSummaryNonce((n) => n + 1);
      return;
    }
    setStep((step + 1) as Step);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    // Enter pressed in a field on a phone's step 1 or 2 means "next", not "send".
    if (step < 3 && !window.matchMedia("(min-width: 1024px)").matches) {
      goNext();
      return;
    }
    const found = collectErrors();
    setErrors(found);
    const keys = orderedErrorKeys(found);
    if (keys.length > 0) {
      setStep(stepOfKey(keys[0]));
      setSummaryNonce((n) => n + 1);
      return;
    }
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  const errorKeys = orderedErrorKeys(errors);
  const showSummary = summaryNonce > 0 && errorKeys.length > 0;

  function labelForError(key: string) {
    if (key.startsWith("qty:")) {
      const item = items.find((i) => i.key === key.slice(4));
      return item ? `Quantity for ${describeItem(item).title}` : "Quantity";
    }
    return FIELD_LABELS[key] ?? key;
  }

  const section = (n: Step) => cn(n === step ? "step-in block lg:animate-none" : "hidden lg:block");
  const stepHeading = (n: Step) => (
    <h2
      id={`quote-step-${n}`}
      ref={(el) => {
        headingRefs.current[n] = el;
      }}
      tabIndex={-1}
      className="font-heading text-h2 scroll-mt-24 focus:outline-none"
    >
      {STEP_TITLES[n]}
    </h2>
  );

  const submitLabel = pending ? (
    <>
      <Loader2 aria-hidden className="h-4 w-4 animate-spin motion-reduce:animate-none" />
      Sending…
    </>
  ) : (
    "Send quote request"
  );

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-x-12">
      <aside
        aria-label="About this request"
        className="space-y-6 lg:sticky lg:top-24 lg:col-start-8 lg:col-end-13 lg:row-start-1 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto lg:p-1 lg:-m-1"
      >
        <div className="hidden lg:block">
          <QuoteSummary />
        </div>
        {children}
      </aside>

      <form
        noValidate
        onSubmit={handleSubmit}
        aria-label="Quote request"
        className="relative space-y-8 pb-28 lg:col-start-1 lg:col-end-8 lg:row-start-1 lg:pb-0"
      >
        <div ref={topRef} className="scroll-mt-20 lg:hidden">
          <nav aria-label="Progress">
            <p className="font-semibold">
              Step {step} of 3: <span className="font-normal text-slate">{STEP_TITLES[step]}</span>
            </p>
            <ol className="mt-2 grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as const).map((n) => (
                <li
                  key={n}
                  aria-current={n === step ? "step" : undefined}
                  className={cn("h-1.5 rounded-full transition-colors duration-300 ease-out-strong", n <= step ? "bg-ink" : "bg-rule")}
                >
                  <span className="sr-only">
                    Step {n}: {STEP_TITLES[n]}
                    {n < step ? ", done" : ""}
                  </span>
                </li>
              ))}
            </ol>
          </nav>
        </div>

        <div aria-live="polite">
          {showSummary ? (
            <div
              ref={summaryRef}
              tabIndex={-1}
              className="fade-in rounded-card border-2 border-cut bg-board p-4 focus-visible:outline-offset-4"
            >
              <h2 className="flex items-start gap-2 font-subheading text-h3 text-cut">
                <CircleAlert aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
                {errorKeys.length === 1 && errorKeys[0] === "form"
                  ? "We couldn\u2019t send your request"
                  : `Fix ${errorKeys.length} ${errorKeys.length === 1 ? "thing" : "things"} before sending`}
              </h2>
              <ul className="mt-3 space-y-1.5 text-[0.9375rem]">
                {errorKeys.map((key) => (
                  <li key={key}>
                    {key === "form" ? (
                      errors[key]
                    ) : (
                      <a
                        href={`#quote-${key === "items" ? "add-product" : key.replace(/[^a-zA-Z0-9_-]/g, "_")}`}
                        className="link"
                        onClick={(e) => {
                          e.preventDefault();
                          focusField(key);
                        }}
                      >
                        {labelForError(key)}: {errors[key]}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>

        {/* Step 1 */}
        <section aria-labelledby="quote-step-1" className={cn(section(1), "space-y-6")}>
          {stepHeading(1)}

          <div className="space-y-3">
            <h3 className="font-subheading text-h3">Your list</h3>
            <ItemList errors={errors} onError={setError} />
            {errors.items ? (
              <p id="quote-items-error" className="flex items-start gap-1.5 text-sm font-medium text-cut">
                <CircleAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errors.items}</span>
              </p>
            ) : null}
          </div>

          {products.length > 0 ? (
            <Disclosure title="Add a product from our range" open={pickerOpen} onToggle={setPickerOpen}>
              <ProductPicker products={products} />
            </Disclosure>
          ) : null}
          <Disclosure title="Add a custom corrugated box" open={boxOpen} onToggle={setBoxOpen}>
            <CustomBoxForm />
          </Disclosure>

          <ArtworkField fileRef={fileRef} error={errors.artwork} onError={(m) => setError("artwork", m)} />
        </section>

        {/* Step 2 */}
        <section
          aria-labelledby="quote-step-2"
          className={cn(section(2), "space-y-6 lg:border-t lg:border-rule lg:pt-10")}
        >
          {stepHeading(2)}
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="quote-city"
              name="city"
              label="City or town"
              autoComplete="address-level2"
              value={values.city}
              error={errors.city}
              onChange={(e) => setValue("city", e.target.value)}
              onBlur={() => blur("city")}
            />
            <TextField
              id="quote-pin"
              name="pin"
              label="PIN code"
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={6}
              value={values.pin}
              error={errors.pin}
              onChange={(e) => setValue("pin", e.target.value.replace(/\D/g, "").slice(0, 6))}
              onBlur={() => blur("pin")}
            />
          </div>
          <TextField
            id="quote-requiredBy"
            name="requiredBy"
            type="date"
            label="Required by"
            optional
            hint="The date you need the order delivered, if there is one."
            autoComplete="off"
            value={values.requiredBy}
            error={errors.requiredBy}
            onChange={(e) => setValue("requiredBy", e.target.value)}
            onBlur={() => blur("requiredBy")}
            className="max-w-64"
          />
          <OptionGroup
            id="quote-orderType"
            legend="Is this a one-off or a repeat order?"
            name="orderType"
            value={values.orderType}
            onChange={(v) => setValue("orderType", v === "repeat" ? "repeat" : "one_off")}
            options={ORDER_TYPES}
            error={errors.orderType}
          />
        </section>

        {/* Step 3 */}
        <section
          aria-labelledby="quote-step-3"
          className={cn(section(3), "space-y-6 lg:border-t lg:border-rule lg:pt-10")}
        >
          {stepHeading(3)}
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField
              id="quote-name"
              name="name"
              label="Your name"
              autoComplete="name"
              value={values.name}
              error={errors.name}
              onChange={(e) => setValue("name", e.target.value)}
              onBlur={() => blur("name")}
            />
            <TextField
              id="quote-company"
              name="company"
              label="Company"
              optional
              autoComplete="organization"
              value={values.company}
              error={errors.company}
              onChange={(e) => setValue("company", e.target.value)}
              onBlur={() => blur("company")}
            />
          </div>
          <TextField
            id="quote-email"
            name="email"
            type="email"
            label="Work email"
            autoComplete="email"
            spellCheck={false}
            value={values.email}
            error={errors.email}
            onChange={(e) => setValue("email", e.target.value)}
            onBlur={() => blur("email")}
          />
          <div className="space-y-2">
            <TextField
              id="quote-phone"
              name="phone"
              type="tel"
              label="Phone"
              autoComplete="tel"
              value={values.phone}
              error={errors.phone}
              onChange={(e) => setValue("phone", e.target.value)}
              onBlur={() => blur("phone")}
            />
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[0.9375rem]">
              <input
                type="checkbox"
                name="whatsapp"
                checked={values.whatsapp}
                onChange={(e) => setValue("whatsapp", e.target.checked)}
                className="h-5 w-5 shrink-0 accent-ink"
              />
              Also contact me on WhatsApp
            </label>
          </div>
          <TextField
            id="quote-gstin"
            name="gstin"
            label="GSTIN"
            optional
            hint="15 characters, for example 27AAAAA0000A1Z5. Add it if you want a GST invoice."
            autoComplete="off"
            spellCheck={false}
            autoCapitalize="characters"
            maxLength={20}
            value={values.gstin}
            error={errors.gstin}
            onChange={(e) => setValue("gstin", e.target.value)}
            onBlur={() => {
              const next = { ...values, gstin: values.gstin.replace(/\s/g, "").toUpperCase() };
              setValues(next);
              setError("gstin", validateField("gstin", next, localTodayUtcMs()));
            }}
          />
          <Field
            label="Message"
            htmlFor="quote-message"
            optional
            hint="Anything that helps us quote: how the box is used, strength needs, delivery limits."
            error={errors.message}
          >
            <Textarea
              id="quote-message"
              name="message"
              rows={4}
              autoComplete="off"
              value={values.message}
              aria-invalid={errors.message ? true : undefined}
              aria-describedby={describedBy("quote-message", { hint: true, error: Boolean(errors.message) })}
              onChange={(e) => setValue("message", e.target.value)}
              onBlur={() => blur("message")}
            />
          </Field>
        </section>

        <input type="hidden" name="items" value={JSON.stringify(items)} />
        {/* Honeypot: hidden from people and assistive tech, tempting to bots. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label>
            Leave this field empty
            <input type="text" name="contact_url" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        {/* Desktop submit */}
        <div className="hidden border-t border-rule pt-8 lg:block">
          <Button type="submit" size="lg" disabled={pending} aria-disabled={pending}>
            {submitLabel}
          </Button>
          <p className="mt-3 text-sm text-slate">We use these details only to reply to this request.</p>
        </div>

        {/* Mobile step bar */}
        <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-bone/95 px-4 pt-2.5 shadow-[0_-8px_20px_-12px_rgb(14_14_14/0.3)] backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-xl gap-2">
            {step > 1 ? (
              <Button
                key="back"
                variant="secondary"
                size="lg"
                onClick={() => setStep((step - 1) as Step)}
                className="shrink-0"
              >
                <ArrowLeft aria-hidden className="h-4 w-4" />
                Back
              </Button>
            ) : null}
            {step < 3 ? (
              <Button key="next" size="lg" onClick={goNext} className="flex-1">
                Next: {STEP_TITLES[(step + 1) as Step].toLowerCase()}
                <ArrowRight aria-hidden className="h-4 w-4" />
              </Button>
            ) : (
              <Button key="send" type="submit" size="lg" disabled={pending} className="flex-1">
                {submitLabel}
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

function Disclosure({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <details
      open={open}
      onToggle={(e) => onToggle(e.currentTarget.open)}
      className="group rounded-card border border-rule bg-board"
    >
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-subheading text-lg [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown aria-hidden className="h-5 w-5 shrink-0 transition-transform duration-150 group-open:rotate-180" />
      </summary>
      <div className="border-t border-rule p-4">{children}</div>
    </details>
  );
}

function ArtworkField({
  fileRef,
  error,
  onError,
}: {
  fileRef: React.RefObject<HTMLInputElement | null>;
  error?: string;
  onError: (message: string | null) => void;
}) {
  const [fileName, setFileName] = useState("");

  return (
    <Field
      label="Artwork"
      htmlFor="quote-artwork"
      optional
      hint={
        <>
          {ARTWORK_HELP}{" "}The file isn&rsquo;t saved in your draft, so attach it again if you come back later.
        </>
      }
      error={error}
    >
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileRef}
          id="quote-artwork"
          name="artwork"
          type="file"
          accept={ARTWORK_ACCEPT}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy("quote-artwork", { hint: true, error: Boolean(error) })}
          onChange={(e) => {
            const file = e.target.files?.[0];
            const problem = validateArtwork(file);
            onError(problem);
            if (problem) {
              e.target.value = "";
              setFileName("");
            } else {
              setFileName(file?.name ?? "");
            }
          }}
          className="block min-h-11 w-full max-w-full rounded-control border border-control bg-board text-base file:mr-3 file:min-h-11 file:cursor-pointer file:border-0 file:border-r file:border-control file:bg-flute file:px-4 file:font-semibold file:text-ink aria-[invalid=true]:border-2 aria-[invalid=true]:border-cut"
        />
        {fileName ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (fileRef.current) fileRef.current.value = "";
              setFileName("");
              onError(null);
            }}
            aria-label={`Remove ${fileName}`}
            className="underline"
          >
            <X aria-hidden className="h-4 w-4" />
            Remove file
          </Button>
        ) : null}
      </div>
    </Field>
  );
}