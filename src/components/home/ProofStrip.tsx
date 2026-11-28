import { Reveal } from "@/components/ui/Reveal";
import { getCategoryTree } from "@/lib/catalogue";

/**
 * Verifiable facts only: the category count comes from the live catalogue tree, the rest are capabilities
 * stated in the taxonomy brief. No invented numbers, certifications or client logos.
 */
export function ProofStrip() {
  const categories = getCategoryTree();
  const types = categories.reduce((n, c) => n + c.children.length, 0);
  const items = [
    {
      title: "Made to your size",
      body: "Send the inside length, width and height and we quote a box to that size.",
    },
    {
      title: "3, 5 and 7-ply board",
      body: "Corrugated boxes in the ply that suits your load.",
    },
    {
      title: "Printed boxes",
      body: "Flexographic or offset printing, with your logo, colours, barcode or QR code.",
    },
    {
      title: `${categories.length} product categories`,
      body: `From paper cups and food boxes to corrugated cartons, in ${types} product types.`,
    },
  ];
  return (
    <Reveal as="ul" mode="stagger" className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <li key={item.title} className="border-l-[1.5px] border-ink pl-4">
          <h3 className="font-subheading text-lg">{item.title}</h3>
          <p className="mt-1 text-[0.9375rem] text-slate">{item.body}</p>
        </li>
      ))}
    </Reveal>
  );
}
