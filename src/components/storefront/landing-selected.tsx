import { ImageOff, Minus, Plus, Trash2 } from "lucide-react";
import { Field, Select } from "@/components/ui/form";
import { useI18n } from "@/lib/i18n-context";
import { localized } from "@/lib/i18n";
import { formatLandingPrice, type ResolvedLandingLine } from "@/lib/landing";
import {
  productImage,
  sortVariants,
  type CatalogueProduct,
  type CatalogueVariant,
} from "@/lib/queries";

/**
 * The order's lines, above the address fields.
 *
 * Each line carries its own variant select (when the product has several),
 * quantity stepper capped at that variant's stock, and remove button. The
 * add-product select below appends another product's default variant.
 */
export function LandingLines({
  products,
  lines,
  onAddProduct,
  onLineVariant,
  onLineQuantity,
  onRemoveLine,
}: {
  products: CatalogueProduct[];
  lines: ResolvedLandingLine[];
  onAddProduct: (product: CatalogueProduct) => void;
  onLineVariant: (
    fromVariantId: string,
    product: CatalogueProduct,
    variant: CatalogueVariant,
  ) => void;
  onLineQuantity: (variantId: string, quantity: number) => void;
  onRemoveLine: (variantId: string) => void;
}) {
  const { t, locale } = useI18n();

  return (
    <div className="flex flex-col gap-4 rounded-[16px] border border-outline bg-surface p-5">
      <span className="text-xs font-semibold text-on-surface-muted">{t("landing.selected")}</span>

      {lines.length === 0 ? (
        <p className="text-sm text-on-surface-muted">{t("landing.orderEmpty")}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {lines.map((line) => (
            <LineRow
              key={line.variant.id}
              line={line}
              onVariant={(variant) => onLineVariant(line.variant.id, line.product, variant)}
              onQuantity={(quantity) => onLineQuantity(line.variant.id, quantity)}
              onRemove={() => onRemoveLine(line.variant.id)}
            />
          ))}
        </ul>
      )}

      <Field label={t("landing.addProduct")}>
        <Select
          value=""
          onChange={(event) => {
            const next = products.find((p) => p.id === event.target.value);
            if (next) onAddProduct(next);
          }}
        >
          <option value="" disabled>
            {t("landing.addProduct")}
          </option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {localized(locale, p.name, p.name_fr)}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

function LineRow({
  line,
  onVariant,
  onQuantity,
  onRemove,
}: {
  line: ResolvedLandingLine;
  onVariant: (variant: CatalogueVariant) => void;
  onQuantity: (quantity: number) => void;
  onRemove: () => void;
}) {
  const { t, locale } = useI18n();
  const { product, variant, quantity } = line;
  const image = productImage(product);
  const variants = sortVariants(product.product_variants);
  const name = localized(locale, product.name, product.name_fr);
  const clamp = (next: number) => onQuantity(Math.min(Math.max(next, 1), variant.stock));

  return (
    <li className="flex flex-col gap-3 border-b border-outline pb-4 last:border-b-0 last:pb-0">
      <div className="flex items-center gap-3">
        <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-[10px] bg-surface-high">
          {image ? (
            <img src={image} alt={name} className="size-full object-cover" />
          ) : (
            <ImageOff size={22} aria-hidden="true" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-sm font-semibold leading-snug">{name}</span>
          <span className="block text-sm font-bold" dir="ltr">
            {formatLandingPrice(variant.price * quantity, locale)}
          </span>
        </span>
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex min-h-9 items-center gap-1 rounded-full border border-outline px-3 text-sm text-error"
        >
          <Trash2 size={14} aria-hidden="true" />
          {t("landing.removeLine")}
        </button>
      </div>

      {variants.length > 1 && (
        <Field label={t("landing.chooseVariant")}>
          <Select
            value={variant.id}
            onChange={(event) => {
              const next = variants.find((v) => v.id === event.target.value);
              if (next) onVariant(next);
            }}
          >
            {variants.map((v) => (
              <option key={v.id} value={v.id} disabled={v.stock <= 0}>
                {v.color_name ?? v.size ?? formatLandingPrice(v.price, locale)}
              </option>
            ))}
          </Select>
        </Field>
      )}

      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{t("landing.quantity")}</span>
        <span className="inline-flex items-center gap-3">
          <button
            type="button"
            aria-label="-"
            disabled={quantity <= 1}
            onClick={() => clamp(quantity - 1)}
            className="grid size-9 place-items-center rounded-full border border-outline disabled:opacity-40"
          >
            <Minus size={16} aria-hidden="true" />
          </button>
          <span className="min-w-8 text-center font-mono font-semibold" dir="ltr">
            {quantity}
          </span>
          <button
            type="button"
            aria-label="+"
            disabled={quantity >= variant.stock}
            onClick={() => clamp(quantity + 1)}
            className="grid size-9 place-items-center rounded-full border border-outline disabled:opacity-40"
          >
            <Plus size={16} aria-hidden="true" />
          </button>
        </span>
      </div>
    </li>
  );
}
