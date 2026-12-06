"use client";

import { useParams } from "next/navigation";
import { ListingEditor } from "@/components/ListingEditor";

export default function EditListingPage() {
  const params = useParams<{ slug: string }>();
  return <ListingEditor slug={params.slug} />;
}
