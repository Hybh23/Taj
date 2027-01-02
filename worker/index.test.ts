// اختبار تحويل روابط المشاركة المختصرة في الـ Worker نفسه، من غير ما نلمسوا الأصول.

import { describe, expect, it, vi } from "vitest";
import worker from "./index";

describe("worker short links", () => {
  it("GET على رابط قسم مختصر يرجع 308 وباقي الـ query محفوظ", async () => {
    const assetsFetch = vi.fn(async () => new Response("asset"));
    const res = await worker.fetch(
      new Request("https://taj.example/category/perfumes?utm_source=share"),
      { ASSETS: { fetch: assetsFetch } },
    );
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("/category/?utm_source=share&slug=perfumes");
    expect(assetsFetch).not.toHaveBeenCalled();
  });

  it("طلب Next الداخلي index.txt يمشي للأصول وما يفسدش slug", async () => {
    const assetsFetch = vi.fn(async () => new Response("rsc", { status: 200 }));
    const res = await worker.fetch(
      new Request("https://taj.example/product/index.txt?slug=rose"),
      { ASSETS: { fetch: assetsFetch } },
    );
    expect(res.status).toBe(200);
    expect(assetsFetch).toHaveBeenCalledOnce();
  });

  it("طلب مش GET ما يتحولش ويمشي للأصول زي ما هو", async () => {
    const assetsFetch = vi.fn(async () => new Response("asset", { status: 404 }));
    const res = await worker.fetch(
      new Request("https://taj.example/product/rose", { method: "POST" }),
      { ASSETS: { fetch: assetsFetch } },
    );
    expect(res.status).toBe(404);
    expect(assetsFetch).toHaveBeenCalledOnce();
  });
});
