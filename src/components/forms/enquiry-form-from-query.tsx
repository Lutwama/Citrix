"use client";

import { useSearchParams } from "next/navigation";
import { EnquiryForm } from "./enquiry-form";

// Reads ?service= and ?product= so links from service and product pages open
// the form with the right service chosen and the product named.
export function EnquiryFormFromQuery({
  services,
  products,
}: {
  services: { slug: string; title: string; icon: string }[];
  products: { service: string; slug: string; title: string }[];
}) {
  const params = useSearchParams();
  const service = params.get("service") ?? "";
  const product = products.find((p) => p.service === service && p.slug === params.get("product"));
  return (
    <EnquiryForm
      services={services}
      initialService={service}
      initialDescription={product ? `I'd like a quote for ${product.title}.\nQuantity: \nSize / options: \n` : ""}
    />
  );
}
