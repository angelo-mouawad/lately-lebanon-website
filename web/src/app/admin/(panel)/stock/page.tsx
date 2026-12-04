"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { stockUpdateSchema, type AdminBrandRow, type AdminStockProduct, type StockUpdateResult } from "@latelylebanon/shared";
import { adminFetch } from "@/lib/admin-api";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, Select } from "@/components/ui/Field";
import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/admin/Toast";
import { EmptyBlock, ErrorBlock, FormError, LoadingBlock, PageHeader, Section } from "@/components/admin/ui";
import { useAdminQuery } from "@/components/admin/use-admin-query";
import { useSave } from "@/components/admin/use-save";

const LOW = 3;
const MAX = 100_000;

/** Typed stock per variant id. An empty box is null. */
type Drafts = Record<number, number | null>;

const toDrafts = (products: AdminStockProduct[]): Drafts =>
  Object.fromEntries(products.flatMap((p) => p.variants.map((v) => [v.id, v.stock])));

const clamp = (n: number) => Math.min(MAX, Math.max(0, Math.round(n)));

function StockInput({ label, value, was, onChange }: { label: string; value: number | null; was: number; onChange: (n: number | null) => void }) {
  const changed = value !== was;
  return (
    <div className="flex flex-col gap-1">
      <span className="truncate text-sm text-muted" title={label}>
        {label}
      </span>
      <div className="flex">
        <button
          type="button"
          aria-label={`One less ${label}`}
          disabled={value == null || value <= 0}
          onClick={() => onChange(clamp((value ?? 0) - 1))}
          className="flex size-11 items-center justify-center border border-line-strong hover:bg-sand disabled:opacity-40"
        >
          <MinusIcon className="size-4" />
        </button>
        <div className="w-20">
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            aria-label={`Stock for ${label}`}
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value === "" ? null : clamp(Number(e.target.value)))}
            invalid={value == null}
            className={cn("border-x-0 text-center tabular-nums", value === 0 && "text-danger")}
          />
        </div>
        <button
          type="button"
          aria-label={`One more ${label}`}
          onClick={() => onChange(clamp((value ?? 0) + 1))}
          className="flex size-11 items-center justify-center border border-line-strong hover:bg-sand"
        >
          <PlusIcon className="size-4" />
        </button>
      </div>
      <span className="h-4 text-xs text-muted tabular-nums">{changed ? `Was ${was}` : ""}</span>
    </div>
  );
}

function StockEditor({ brandId, onDirty }: { brandId: number; onDirty: (dirty: boolean) => void }) {
  const query = useAdminQuery<AdminStockProduct[]>(`/brands/${brandId}/stock`);
  const { notify } = useToast();
  const save = useSave();
  const [drafts, setDrafts] = useState<Drafts>({});
  const [lowOnly, setLowOnly] = useState(false);
  const [action, setAction] = useState<"set" | "add" | "remove">("set");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [skipped, setSkipped] = useState<StockUpdateResult["skipped"]>([]);

  useEffect(() => {
    if (query.data) setDrafts(toDrafts(query.data));
  }, [query.data]);

  const products = query.data;
  const allVariants = useMemo(() => (products ?? []).flatMap((p) => p.variants), [products]);
  const changed = allVariants.filter((v) => v.id in drafts && drafts[v.id] !== v.stock);
  const dirty = changed.length > 0;
  const shown = useMemo(
    () => (products ?? []).filter((p) => !lowOnly || p.variants.some((v) => (drafts[v.id] ?? v.stock) <= LOW || v.stock <= LOW)),
    [products, lowOnly, drafts],
  );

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

  function applyToShown(e: FormEvent) {
    e.preventDefault();
    const n = Number(amount);
    if (amount === "" || !Number.isInteger(n) || n < 0) return setMessage("Enter a whole number, for example 5.");
    const next = { ...drafts };
    for (const v of shown.flatMap((p) => p.variants)) {
      const current = next[v.id] ?? v.stock;
      next[v.id] = clamp(action === "set" ? n : action === "add" ? current + n : current - n);
    }
    setDrafts(next);
    setAmount("");
    setMessage(
      `${lowOnly ? "The low stock items below have" : "Every item below has"} been updated. Check the numbers, then press Save. Nothing is on the website yet.`,
    );
  }

  async function submit() {
    const body = { variants: changed.map((v) => ({ id: v.id, stock: drafts[v.id], expected: v.stock })) };
    if (!stockUpdateSchema.safeParse(body).success) return save.setError("Every box needs a number. Empty boxes are marked in red.");
    const result = await save.run(() => adminFetch<StockUpdateResult>(`/brands/${brandId}/stock`, { method: "PUT", body }));
    if (!result) return;
    query.setData(result.products);
    setSkipped(result.skipped);
    setMessage(null);
    if (result.saved) notify(result.saved === 1 ? "1 stock number updated" : `${result.saved} stock numbers updated`);
  }

  return (
    <div className="flex flex-col gap-6">
      <Section title="Change many at once" description="Applies to every size shown below. Tick 'Only low stock' first to restock just what's running out.">
        <form onSubmit={applyToShown} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end" noValidate>
          <Field label="Action">
            <Select value={action} onChange={(e) => setAction(e.target.value as typeof action)}>
              <option value="set">Set stock to</option>
              <option value="add">Add</option>
              <option value="remove">Remove</option>
            </Select>
          </Field>
          <Field label="How many">
            <Input type="number" inputMode="numeric" min={0} step={1} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="5" />
          </Field>
          <Button type="submit" variant="secondary">
            Fill in stock
          </Button>
        </form>
        <div className="mt-4">
          <Checkbox label={`Only low stock (${LOW} or less)`} checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />
        </div>
        {message && (
          <p role="status" className="mt-4 text-sm text-ink-soft">
            {message}
          </p>
        )}
      </Section>

      <FormError message={save.error} />
      {skipped.length > 0 && (
        <div role="alert" className="border border-terracotta bg-warning-soft p-4 text-sm">
          <p className="font-medium">Not saved because an order changed the stock while you were editing:</p>
          <ul className="mt-2 list-disc ps-5">
            {skipped.map((s) => (
              <li key={s.id}>
                {s.name}
                {s.stock != null && `: now ${s.stock} in stock`}
              </li>
            ))}
          </ul>
          <p className="mt-2">The numbers below show the latest stock. Change them again if needed and save.</p>
        </div>
      )}

      {shown.length === 0 ? (
        <EmptyBlock title="Nothing is low on stock." />
      ) : (
        <ul className="divide-y divide-line border border-line bg-paper">
          {shown.map((p) => {
            const total = p.variants.reduce((sum, v) => sum + v.stock, 0);
            return (
              <li key={p.id} className={cn("flex flex-wrap items-start gap-4 p-4", p.variants.some((v) => drafts[v.id] !== v.stock) && "bg-warning-soft/50")}>
                <div className="relative size-14 shrink-0 bg-sand-deep">
                  {p.image && <Image src={p.image.sm} alt="" fill sizes="56px" className="object-cover" />}
                </div>
                <div className="min-w-40 flex-1">
                  <p className="font-medium">{p.name}</p>
                  <div className="mt-1 flex gap-2">
                    {p.status === "DRAFT" && <Badge>Draft</Badge>}
                    {total === 0 && <Badge tone="danger">Sold out</Badge>}
                  </div>
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-3">
                  {p.variants.map((v) => (
                    <StockInput
                      key={v.id}
                      label={v.label || (p.variants.length > 1 ? "Standard" : "In stock")}
                      value={v.id in drafts ? (drafts[v.id] ?? null) : v.stock}
                      was={v.stock}
                      onChange={(n) => setDrafts((d) => ({ ...d, [v.id]: n }))}
                    />
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border border-ink bg-paper p-4">
        <p className="text-sm" aria-live="polite">
          {dirty ? `${changed.length} ${changed.length === 1 ? "number" : "numbers"} changed, not saved yet` : "No changes"}
        </p>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            disabled={!dirty || save.busy}
            onClick={() => {
              setDrafts(toDrafts(products));
              setMessage(null);
              save.setError(null);
            }}
          >
            Undo changes
          </Button>
          <Button onClick={() => void submit()} disabled={!dirty} loading={save.busy}>
            Save stock
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function StockPage() {
  const brands = useAdminQuery<AdminBrandRow[]>("/brands");
  const [brandId, setBrandId] = useState<number | null>(null);
  const [dirty, setDirty] = useState(false);
  const [switchTo, setSwitchTo] = useState<number | null>(null);

  return (
    <>
      <PageHeader title="Stock" description="Update how many of each item a brand has, in one go." />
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
          {brandId && <StockEditor key={brandId} brandId={brandId} onDirty={setDirty} />}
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
        message="The stock you changed for this brand hasn't been saved."
        confirmLabel="Leave"
      />
    </>
  );
}
