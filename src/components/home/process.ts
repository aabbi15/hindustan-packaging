export type ProcessStep = {
  id: string;
  title: string;
  /** One line, used on the home page. */
  summary: string;
  /** Expanded points, used on /how-we-work. */
  details: string[];
};

export const PROCESS_STEPS: ProcessStep[] = [
  {
    id: "enquiry",
    title: "Enquiry",
    summary: "Send the size, quantity and print you need, or add products to your enquiry list.",
    details: [
      "For a made-to-size box, give the inside length, width and height, the quantity and the print you want.",
      "For catalogue items such as cups or bags, add them to your enquiry list with the sizes and quantities you need.",
      "Tell us where the order is going. Delivery location affects how it is packed and sent.",
    ],
  },
  {
    id: "sample",
    title: "Sample",
    summary: "Check a sample of the box or the print before production is booked.",
    details: [
      "A sample lets you check the size, the board and the print on a real carton.",
      "Tell us which you want when you send the enquiry: a plain sample, or a sample with your artwork on it.",
    ],
  },
  {
    id: "approval",
    title: "Approval",
    summary: "You confirm the size, board, artwork and quantity before anything is made.",
    details: [
      "Size, style, ply, print and quantity are agreed in writing.",
      "Artwork is approved on the dieline, so you see exactly where each element sits on the box.",
    ],
  },
  {
    id: "production",
    title: "Production",
    summary: "The order is made to the approved sample and specification.",
    details: [
      "Boxes are made to the agreed size, board and print.",
      "If something in the specification needs to change after approval, we come back to you before going ahead.",
    ],
  },
  {
    id: "dispatch",
    title: "Dispatch",
    summary: "The order is packed and sent to the delivery address you gave us.",
    details: [
      "Finished boxes are packed for transport to your delivery address.",
      "Delivery arrangements are confirmed with you as part of the order.",
    ],
  },
];
