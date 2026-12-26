"use client";

// كرت «إضافة منتجات من ملف إكسل» في الإعدادات:
// نزّل القالب ← عبّيه ← ارفعه ← نوريه شن لقينا والأخطاء ← يدوس «زيد» ← نبعتوه دفعات.

import { useState } from "react";
import { fill, texts } from "@/texts";
import { rpc } from "@/lib/supabase";
import { useRpc } from "@/lib/use-rpc";
import { categoryLabels, knownCategory, parseRows, TEMPLATE_HEADERS, type Cell, type CategoryOption, type ImportProduct, type RowError } from "@/lib/product-import";

const T = texts.admin.import;
// كل نداء لقاعدة البيانات ياخذ 100 منتج، باش الملف الكبير ما يطولش ويوقف
const BATCH = 100;
const MAX_ROWS = 3000;

type Parsed = { products: ImportProduct[]; errors: RowError[]; rowCount: number; variants: number };
type Result = { created: number; updated: number; skipped: string[]; errors: { row: number; name: string; error: string }[] };

const errorText = (key: string) => (texts.errors as Record<string, string>)[key] ?? T.errPrice;

async function downloadTemplate(cats: CategoryOption[]) {
  // المكتبة تتحمّل بس لما يدوس الزر، باش ما تثقلش لوحة التحكم
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const head = TEMPLATE_HEADERS.map((value) => ({ value, fontWeight: "bold" as const, backgroundColor: "#F6EEE6" }));
  const example = [
    [T.exampleName, T.exampleCategory, T.exampleVariant1, 120, null, T.yes, T.exampleDescription, null, T.no, null],
    [T.exampleName, T.exampleCategory, T.exampleVariant2, 180, 150, T.yes, null, null, null, null],
  ];
  const columns = [{ width: 30 }, { width: 30 }, { width: 12 }, { width: 10 }, { width: 14 }, { width: 8 }, { width: 40 }, { width: 40 }, { width: 8 }, { width: 16 }];
  await writeXlsxFile(
    [
      { sheet: T.sheetProducts, data: [head], columns, rightToLeft: true, stickyRowsCount: 1 },
      { sheet: T.sheetExample, data: [head, ...example], columns, rightToLeft: true },
      {
        sheet: T.sheetCategories,
        data: [[{ value: T.categoriesHelp, fontWeight: "bold" as const }], ...categoryLabels(cats).map((c) => [c])],
        columns: [{ width: 45 }],
        rightToLeft: true,
      },
    ],
  ).toFile(T.templateFile);
}

async function readFile(file: File): Promise<Cell[][]> {
  const { default: readXlsxFile } = await import("read-excel-file/browser");
  const sheets = await readXlsxFile(file);
  // نقراو ورقة «المنتجات» لو موجودة، ولا أول ورقة
  const sheet = sheets.find((s) => s.sheet.trim() === T.sheetProducts) ?? sheets[0];
  return (sheet?.data ?? []) as Cell[][];
}

export function ProductImport() {
  const options = useRpc<{ categories: CategoryOption[] }>("admin_form_options");
  const cats = options.data?.categories ?? [];
  const [update, setUpdate] = useState(false);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [fail, setFail] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const reset = () => {
    setParsed(null);
    setResult(null);
    setFail(null);
  };

  const onFile = async (file: File | undefined) => {
    reset();
    if (!file) return;
    setBusy(T.reading);
    try {
      const rows = await readFile(file);
      if (rows.length > MAX_ROWS + 1) throw new Error(T.tooMany);
      const r = parseRows(rows, { requireCategory: !update });
      // القسم: نتأكدوا قبل الإرسال باش الأخطاء تبان مرة وحدة مع رقم السطر
      const bad = r.products.filter((p) => !knownCategory(p.category, cats));
      const errors = [...r.errors, ...bad.map((p) => ({ row: p.row, message: fill(T.errUnknownCategory, { name: p.category }) }))].sort((a, b) => a.row - b.row);
      const products = r.products.filter((p) => !bad.includes(p));
      setParsed({ products, errors, rowCount: r.rowCount, variants: products.reduce((n, p) => n + p.variants.length, 0) });
    } catch (e) {
      setFail(e instanceof Error && e.message === T.tooMany ? T.tooMany : T.badFile);
    }
    setBusy(null);
  };

  const run = async () => {
    if (!parsed) return;
    const total: Result = { created: 0, updated: 0, skipped: [], errors: [] };
    try {
      for (let i = 0; i < parsed.products.length; i += BATCH) {
        setBusy(fill(T.progress, { done: i, total: parsed.products.length }));
        const r = await rpc<Result>("admin_import_products", { p_items: parsed.products.slice(i, i + BATCH), p_update: update });
        total.created += r.created;
        total.updated += r.updated;
        total.skipped.push(...r.skipped);
        total.errors.push(...r.errors);
      }
      setParsed(null);
    } catch (e) {
      setFail(e instanceof Error ? e.message : String(e));
    }
    // حتى لو وقف في النص، نوريوه شن تزاد لين توا
    setResult(total);
    setBusy(null);
  };

  return (
    <section className="card space-y-3 p-4">
      <h2 className="font-black">{T.title}</h2>
      <p className="text-sm text-muted">{T.help}</p>

      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => downloadTemplate(cats).catch((e) => { console.error("Import template failed", e); setFail(texts.common.unexpectedError); })} disabled={!options.data} className="btn-ghost">
          {T.template}
        </button>
        <label className={`btn-primary cursor-pointer ${busy ? "pointer-events-none opacity-50" : ""}`}>
          {T.choose}
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="sr-only"
            onChange={(e) => {
              onFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={update} onChange={(e) => { setUpdate(e.target.checked); reset(); }} className="mt-1 size-4 accent-[var(--brand)]" />
        <span>
          <span className="font-bold">{T.updateExisting}</span>
          <span className="block text-xs text-muted">{T.updateHelp}</span>
        </span>
      </label>

      {busy && <p role="status" className="text-sm font-bold text-brand">{busy}</p>}
      {fail && <p role="alert" className="text-sm font-bold text-danger">{fail}</p>}

      {parsed && !busy && (
        <div className="space-y-3 rounded-xl bg-surface p-3">
          <p className="font-bold">{fill(T.summary, { products: parsed.products.length, variants: parsed.variants, rows: parsed.rowCount })}</p>
          <ErrorList title={T.rowErrors} items={parsed.errors.map((e) => `${fill(T.row, { n: e.row })}: ${e.message}`)} />
          {parsed.products.length > 0 && (
            <>
              <p className="text-xs font-bold text-muted">{T.preview}</p>
              <ul className="divide-y divide-line rounded-lg bg-bg text-sm">
                {parsed.products.slice(0, 8).map((p) => (
                  <li key={p.row} className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-3 py-2">
                    <span className="font-bold">{p.name}</span>
                    <span className="text-muted">{p.category}</span>
                    <span className="ms-auto text-xs text-muted">{fill(T.variantsCount, { count: p.variants.length })}</span>
                  </li>
                ))}
              </ul>
              <button onClick={run} className="btn-primary">{fill(T.start, { count: parsed.products.length })}</button>
            </>
          )}
        </div>
      )}

      {result && !busy && (
        <div className="space-y-1.5 rounded-xl bg-surface p-3 text-sm">
          {result.created > 0 && <p className="font-bold">{fill(T.doneCreated, { count: result.created })}</p>}
          {result.updated > 0 && <p className="font-bold">{fill(T.doneUpdated, { count: result.updated })}</p>}
          {result.skipped.length > 0 && <p>{fill(T.doneSkipped, { count: result.skipped.length })}</p>}
          <ErrorList
            title={fill(T.doneErrors, { count: result.errors.length })}
            items={result.errors.map((e) => `${fill(T.row, { n: e.row })} (${e.name}): ${errorText(e.error)}`)}
          />
          <button onClick={reset} className="btn-ghost mt-2">{T.again}</button>
        </div>
      )}
    </section>
  );
}

function ErrorList({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <div className="text-sm text-danger">
      <p className="font-bold">{title}</p>
      <ul className="mt-1 list-inside list-disc space-y-0.5">
        {items.slice(0, 15).map((t, i) => <li key={i}>{t}</li>)}
      </ul>
      {items.length > 15 && <p className="mt-1">{fill(T.more, { count: items.length - 15 })}</p>}
    </div>
  );
}
