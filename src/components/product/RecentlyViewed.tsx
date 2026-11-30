"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import type { ProductCardData } from "@/lib/catalog";
import { Container, SectionHeading } from "../ui/Section";
import { Carousel } from "../ui/Carousel";
import { ProductCard } from "./ProductCard";

export function RecentlyViewed({ excludeId, title }: { excludeId?: string; title: string }) {
  const locale = useLocale();
  const [items, setItems] = useState<ProductCardData[]>([]);
  useEffect(() => {
    let ids: string[] = [];
    try {
      ids = (JSON.parse(localStorage.getItem("monarch.recent") ?? "[]") as string[]).filter((x) => x !== excludeId).slice(0, 8);
    } catch {
      /* ignore */
    }
    if (!ids.length) return;
    fetch(`/api/products?ids=${ids.join(",")}&locale=${locale}`)
      .then((r) => r.json())
      .then((d) => setItems(d.products ?? []))
      .catch(() => {});
  }, [excludeId, locale]);
  if (!items.length) return null;
  return (
    <Container className="pb-16">
      <SectionHeading align="start" title={title} />
      <Carousel label={title}>
        {items.map((p) => (
          <ProductCard key={p.id} p={p} />
        ))}
      </Carousel>
    </Container>
  );
}
