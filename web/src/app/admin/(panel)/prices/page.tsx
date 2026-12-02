"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { changePrice, formatUSD, priceUpdateSchema, type AdminBrandRow, type AdminPriceProduct, type PriceChange } from "@latelylebanon/shared";
import { adminFetch } from "@/lib/admin-api";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field, Input, MoneyInput, Select } from "@/components/ui/Field";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/admin/Toast";
import { EmptyBlock, ErrorBlock, FormError, LoadingBlock, PageHeader, Section } from "@/components/admin/ui";
import { useAdminQuery } from "@/components/admin/use-admin-query";
import { useSave } from "@/components/admin/use-save";

/** What's typed in the boxes. An empty box is null. */
interface Draft {
  priceCents: number | null;
  compareAtCents: number | null;
  variants: Record<number, number | null>;
}

const toDraft = (p: AdminPriceProduct): Draft => ({
  priceCents: p.priceCents,
  compareAtCents: p.compareAtCents,
  variants: Object.fromEntries(p.variants.map((v) => [v.id, v.priceCents])),
});

const toDrafts = (products: AdminPriceProduct[]) => Object.fromEntries(products.map((p) => [p.id, toDraft(p)]));

function isChanged(p: AdminPriceProduct, d: Draft) {
  return d.priceCents !== p.priceCents || d.compareAtCents !== p.compareAtCents || p.variants.some((v) => d.variants[v.id] !== v.priceCents);
}

/** Applies one change to every price of a product, or null when one of them would drop to zero. */
function changeDraft(d: Draft, change: PriceChange): Draft | null {
  let blocked = false;
  const next = (cents: number | null) => {
    if (cents == null) return null;
    const result = changePrice(cents, change);
    if (result == null) blocked = true;
    return result;
  };
  const priceCents = next(d.priceCents);
  let compareAtCents = next(d.compareAtCents);
  const variants = Object.fromEntries(Object.entries(d.variants).map(([id, cents]) => [id, next(cents)]));
  // Rounding can make the crossed-out price equal to the new one, which isn't a sale any more.
  if (compareAtCents != null && priceCents != null && compareAtCents <= priceCents) compareAtCents = null;
  return blocked ? null : { priceCents, compareAtCents, variants };
}

function Was({ cents, now }: { cents: number | null; now: number | null }) {
  if (cents === now) return null;
  return <span className="text-xs text-muted tabular-nums">Was {cents == null ? "empty" : formatUSD(cents)}</span>;
}

function ProductRow({ p, d, error, onChange }: { p: AdminPriceProduct; d: Draft; error?: string; onChange: (d: Draft) => void }) {
  // A single version without its own price just uses the product's price.
  const variants = p.variants.length > 1 || p.variants.some((v) => v.priceCents != null) ? p.variants : [];
  return (
    <li className={isChanged(p, d) ? "bg-warning-soft/50 p-4" : "p-4"}>
      <div className="flex flex-wrap items-start gap-4">
        <div className="relative size-14 shrink-0 bg-sand-deep">
          {p.image && <Image src={p.image.sm} alt="" fill sizes="56px" className="object-cover" />}
        </div>
        <div className="min-w-40 flex-1">
          <p className="font-medium">{p.name}</p>
          {p.status === "DRAFT" && <Badge>Draft</Badge>}
        </div>
        <label className="flex w-32 flex-col gap-1 text-sm">
          Price
          <MoneyInput value={d.priceCents} onChange={(v) => onChange({ ...d, priceCents: v })} invalid={Boolean(error)} />
          <Was cents={p.priceCents} now={d.priceCents} />
        </label>
        <label className="flex w-32 flex-col gap-1 text-sm">
          Old price
          <MoneyInput value={d.compareAtCents} onChange={(v) => onChange({ ...d, compareAtCents: v })} placeholder="None" />
          <Was cents={p.compareAtCents} now={d.compareAtCents} />
        </label>
      </div>
      {variants.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-3 sm:ps-18">
          {variants.map((v) => (
            <li key={v.id}>
              <label className="flex w-32 flex-col gap-1 text-sm text-muted">
                <span className="truncate" title={v.label}>
                  {v.label || "Standard"}
                </span>
                <MoneyInput
                  value={d.variants[v.id] ?? null}
                  onChange={(cents) => onChange({ ...d, variants: { ...d.variants, [v.id]: cents } })}
                  placeholder="Same"
                />
                <Was cents={v.priceCents} now={d.variants[v.id] ?? null} />
              </label>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </li>
  );
}

function PriceEditor({ brandId, onDirty }: { brandId: number; onDirty: (dirty: boolean) => void }) {
  const query = useAdminQuery<AdminPriceProduct[]>(`/brands/${brandId}/prices`);
  const { notify } = useToast();
  const save = useSave();
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [direction, setDirection] = useState<"up" | "down">("up");
  const [mode, setMode] = useState<PriceChange["mode"]>("percent");
  const [amount, setAmount] = useState("");
  const [roundTo, setRoundTo] = useState("1");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (query.data) setDrafts(toDrafts(query.data));
  }, [query.data]);

  const products = query.data;
  const changed = useMemo(() => (products ?? []).filter((p) => drafts[p.id] && isChanged(p, drafts[p.id]!)), [products, drafts]);
  const dirty = changed.length > 0;

  useEffect(() => {
    onDirty(dirty);
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, onDirty]);

  if (query.error) return <ErrorBlock message={query.error} onRetry={query.reload} />;
  if (!products) return <LoadingBlock rows={5} />;
  if (products.length === 0) return <EmptyBlock title="This brand has no products yet." />;

  function applyToAll(e: FormEvent) {
    e.preventDefault();
    const n = Number(amount);
    if (!amount || !Number.isFinite(n) || n <= 0) return setMessage("Enter how much to change the prices by, for example 10.");
    const signed = direction === "up" ? n : -n;
    const change: PriceChange = { mode, value: mode === "percent" ? signed : Math.round(signed * 100), roundToCents: Number(roundTo) };
    const next = { ...drafts };
    const skipped: string[] = [];
    for (const p of products!) {
      const result = changeDraft(drafts[p.id] ?? toDraft(p), change);
      if (result) next[p.id] = result;
      else skipped.push(p.name);
    }
    setDrafts(next);
    setErrors({});
    setAmount("");
    setMessage(
      skipped.length
        ? `Left out because the price would drop to $0: ${skipped.join(", ")}. The others are ready to check.`
        : "New prices are filled in below. Check them, then press Save. Nothing is on the website yet.",
    );
  }

  async function submit() {
    const body = {
      products: changed.map((p) => {
        const d = drafts[p.id]!;
        return { id: p.id, priceCents: d.priceCents, compareAtCents: d.compareAtCents, variants: p.variants.map((v) => ({ id: v.id, priceCents: d.variants[v.id] ?? null })) };
      }),
    };
    const parsed = priceUpdateSchema.safeParse(body);
    if (!parsed.success) {
      const found: Record<number, string> = {};
      for (const issue of parsed.error.issues) {
        const row = body.products[Number(issue.path[1])];
        if (row) found[row.id] ??= issue.message;
      }
      setErrors(found);
      return save.setError("Some prices need fixing. They're marked in red below.");
    }
    setErrors({});
    const count = changed.length;
    const saved = await save.run(() => adminFetch<AdminPriceProduct[]>(`/brands/${brandId}/prices`, { method: "PUT", body }));
    if (!saved) return;
    query.setData(saved);
    setMessage(null);
    notify(count === 1 ? "1 product updated" : `${count} products updated`);
  }

  return (
    <div className="flex flex-col gap-6">
      <Section title="Change every price at once" description="Fills in the new prices below so you can check them before saving. Old prices and sizes with their own price change too.">
        <form onSubmit={applyToAll} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] lg:items-end" noValidate>
          <Field label="Direction">
            <Select value={direction} onChange={(e) => setDirection(e.target.value as "up" | "down")}>
              <option value="up">Raise prices</option>
              <option value="down">Lower prices</option>
            </Select>
          </Field>
          <Field label="By">
            <Input type="number" inputMode="decimal" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="10" />
          </Field>
          <Field label="Unit">
            <Select value={mode} onChange={(e) => setMode(e.target.value as PriceChange["mode"])}>
              <option value="percent">Percent (%)</option>
              <option value="amount">Dollars ($)</option>
            </Select>
          </Field>
          <Field label="Round to">
            <Select value={roundTo} onChange={(e) => setRoundTo(e.target.value)}>
              <option value="1">Don&apos;t round</option>
              <option value="25">Nearest $0.25</option>
              <option value="50">Nearest $0.50</option>
              <option value="100">Nearest $1</option>
            </Select>
          </Field>
          <Button type="submit" variant="secondary">
            Fill in prices
          </Button>
        </form>
        {message && (
          <p role="status" className="mt-4 text-sm text-ink-soft">
            {message}
          </p>
        )}
      </Section>

      <FormError message={save.error} />

      <ul className="divide-y divide-line border border-line bg-paper">
        {products.map((p) => (
          <ProductRow
            key={p.id}
            p={p}
            d={drafts[p.id] ?? toDraft(p)}
            error={errors[p.id]}
            onChange={(d) => setDrafts((all) => ({ ...all, [p.id]: d }))}
          />
        ))}
      </ul>

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border border-ink bg-paper p-4">
        <p className="text-sm" aria-live="polite">
          {dirty ? `${changed.length} of ${products.length} products changed, not saved yet` : "No changes"}
        </p>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            disabled={!dirty || save.busy}
            onClick={() => {
              setDrafts(toDrafts(products));
              setErrors({});
              setMessage(null);
              save.setError(null);
            }}
          >
            Undo changes
          </Button>
          <Button onClick={() => void submit()} disabled={!dirty} loading={save.busy}>
            Save prices
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function PricesPage() {
  const brands = useAdminQuery<AdminBrandRow[]>("/brands");
  const [brandId, setBrandId] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);
  const [switchTo, setSwitchTo] = useState<number | null>(null);

  return (
    <>
      <PageHeader title="Prices" description="Update a brand's prices in one go." />
      {brands.error && <ErrorBlock message={brands.error} onRetry={brands.reload} />}
      {!brands.data && !brands.error && <LoadingBlock rows={1} />}
      {brands.data && (
        <div className="flex flex-col gap-6">
          <Field label="Brand" className="max-w-sm">
            <Select
              value={brandId ?? ""}
              onChange={(e) => {
                const id = Number(e.target.value);
                if (dirty) setSwitchTo(id);
                else setBrandId(id);
              }}
            >
              <option value="" disabled>
                Choose a brand
              </option>
              {brands.data.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.productCount})
                </option>
              ))}
            </Select>
          </Field>
          {brandId && <PriceEditor key={brandId} brandId={brandId} onDirty={setDirty} />}
        </div>
      )}
      <ConfirmDialog
        open={switchTo != null}
        onCancel={() => setSwitchTo(null)}
        onConfirm={() => {
          setDirty(false);
          setBrandId(switchTo);
          setSwitchTo(null);
        }}
        title="Leave without saving?"
        message="The prices you changed for this brand haven't been saved."
        confirmLabel="Leave"
      />
    </>
  );
}
