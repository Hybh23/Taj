// اختبار التخزين في موبايل الزبون (device-storage.ts): المفضلة والطلبات اللي داره.
// الاختبارات تمشي في Node، فنعملوا localStorage وwindow بسيطين.

import { beforeEach, describe, expect, it, vi } from "vitest";
import { KEYS, readStored, rememberOrder, writeStored } from "./device-storage";

let store: Map<string, string>;

beforeEach(() => {
  store = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
  vi.stubGlobal("window", { dispatchEvent: vi.fn() });
});

describe("readStored / writeStored", () => {
  it("اللي نكتبوه نقروه", () => {
    writeStored("k", { a: 1 });
    expect(readStored("k", null)).toEqual({ a: 1 });
  });

  it("الكتابة تبلغ باقي الصفحة باش تتحدث", () => {
    writeStored("k", 1);
    expect(window.dispatchEvent).toHaveBeenCalled();
  });

  it("قيمة خربانة ولا مش موجودة ترجع القيمة الافتراضية", () => {
    store.set("bad", "{oops");
    expect(readStored("bad", [])).toEqual([]);
    expect(readStored("missing", "x")).toBe("x");
  });

  it("لو المتصفح مقفل التخزين (وضع خاص) ما يطيحش", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });
    expect(readStored("k", 5)).toBe(5);
    expect(() => writeStored("k", 1)).not.toThrow();
  });
});

describe("rememberOrder", () => {
  it("الطلب الجديد أول، وما يتكررش", () => {
    rememberOrder("a");
    rememberOrder("b");
    rememberOrder("a");
    expect(readStored(KEYS.orders, [])).toEqual(["b", "a"]);
  });

  it("ما نحفظوش أكثر من 50 طلب", () => {
    for (let i = 0; i < 60; i++) rememberOrder(`t${i}`);
    const saved = readStored<string[]>(KEYS.orders, []);
    expect(saved).toHaveLength(50);
    expect(saved[0]).toBe("t59");
  });
});
