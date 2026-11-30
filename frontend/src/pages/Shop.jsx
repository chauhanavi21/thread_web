import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import ProductCard from '../components/ProductCard.jsx';
import { Status } from '../components/Status.jsx';
import { useAsync } from '../components/useAsync.js';
import { useSite } from '../context/SiteContext.jsx';
import { useInventoryVersion } from '../context/InventoryContext.jsx';
import { matchesVariant } from '../variants.js';

const SORTS = [
  ['featured', 'Featured'],
  ['rating', 'Top rated'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
  ['name', 'Name'],
];

const titleCase = (s) => s.replace(/-/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

function VariantFilter({ label, value, options = [], onChange }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm text-brand-700">
      {label}
      <select className="input min-w-0 rounded-full py-2 pr-8 sm:min-w-36" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Any {label.toLowerCase()}</option>
        {value && !options.includes(value) && <option value={value}>{value}</option>}
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

export default function Shop() {
  const inventoryVersion = useInventoryVersion();
  const [params, setParams] = useSearchParams();
  const { categories } = useSite();
  const labels = Object.fromEntries(categories.map((c) => [c.key, c.title]));
  const category = params.get('category') || '';
  const type = params.get('type') || '';
  const q = params.get('q') || '';
  const sort = params.get('sort') || 'featured';
  const size = params.get('size') || '';
  const color = params.get('color') || '';
  const hasVariantFilters = Boolean(size || color);

  const meta = useAsync(() => api.productMeta(), []);
  const { data, error, loading } = useAsync(
    () => api.products({ category, type, q, sort, size, color }),
    [category, type, q, sort, size, color, inventoryVersion],
  );

  const update = (changes) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    setParams(next);
  };

  const types = category ? meta.data?.categories[category] ?? [] : [];
  const heading = q ? `Results for “${q}”` : category ? labels[category] ?? titleCase(category) : 'All pieces';
  const results = data?.flatMap((product) => {
    if (!hasVariantFilters) return [{ product }];
    const matchingVariant = product.variants.find((variant) => variant.stock > 0 && matchesVariant(variant, { size, color }));
    return matchingVariant ? [{ product, matchingVariant }] : [];
  });
  const firstPhoto = results?.slice(0, 4).find(({ product }) => product.image)?.product;

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Shop</p>
          <h1 className="mt-2 text-5xl sm:text-7xl">{heading}</h1>
          {results && (!loading || results.length > 0) && (
            <p className="mt-2 text-sm text-brand-500" role="status">{results.length} {results.length === 1 ? 'piece' : 'pieces'}</p>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm text-brand-600">
          Sort by
          <select className="input w-auto rounded-full py-2 pr-8" value={sort} onChange={(e) => update({ sort: e.target.value })}>
            {SORTS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
          </select>
        </label>
      </div>

      {/* Filters scroll sideways on a phone instead of wrapping into a tall block. */}
      <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Category">
        <button className={`chip ${!category ? 'chip-on' : ''}`} onClick={() => update({ category: '', type: '' })}>All</button>
        {categories.map((c) => (
          <button key={c.key} className={`chip ${category === c.key ? 'chip-on' : ''}`} onClick={() => update({ category: c.key, type: '' })}>{c.title}</button>
        ))}
      </div>
      {types.length > 0 && (
        <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Type">
          <button className={`chip !px-3 !py-1 !text-xs ${!type ? 'chip-on' : ''}`} onClick={() => update({ type: '' })}>All types</button>
          {types.map((t) => (
            <button key={t.type} className={`chip !px-3 !py-1 !text-xs ${type === t.type ? 'chip-on' : ''}`} onClick={() => update({ type: t.type })}>
              {titleCase(t.type)}{!hasVariantFilters && ` (${t.count})`}
            </button>
          ))}
        </div>
      )}

      <fieldset className="mt-5">
        <legend className="text-sm font-medium text-brand-800">In-stock options</legend>
        <div className="mt-2 grid grid-cols-2 items-end gap-3 sm:flex">
          <VariantFilter label="Size" value={size} options={meta.data?.sizes} onChange={(value) => update({ size: value })} />
          <VariantFilter label="Colour" value={color} options={meta.data?.colors} onChange={(value) => update({ color: value })} />
          {hasVariantFilters && (
            <button type="button" className="col-span-2 min-h-10 justify-self-start rounded-full px-3 text-sm text-brand-700 underline underline-offset-4 transition-colors hover:text-accent-600" onClick={() => update({ size: '', color: '' })}>
              Clear size and colour
            </button>
          )}
        </div>
      </fieldset>

      <div className="mt-8" aria-busy={loading}>
        <Status loading={loading && !results?.length} error={error} />
        {!loading && results?.length === 0 && <Status>{hasVariantFilters ? 'No pieces are in stock for these filters.' : 'No pieces match your search.'}</Status>}
        {results?.length > 0 && (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
            {results.map(({ product, matchingVariant }) => (
              <ProductCard key={product.id} product={product} matchingVariant={matchingVariant} photoPriority={product === firstPhoto} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
