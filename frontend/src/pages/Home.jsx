import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, money } from '../api.js';
import { accent, useSite } from '../context/SiteContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import ProductImage from '../components/ProductImage.jsx';
import Reveal from '../components/Reveal.jsx';
import Slider from '../components/Slider.jsx';
import { Status } from '../components/Status.jsx';
import { useAsync } from '../components/useAsync.js';
import { useInventoryVersion } from '../context/InventoryContext.jsx';

const heroPhotoSizes = '(min-width: 1320px) 578px, (min-width: 1024px) calc((100vw - 136px) / 2.05), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)';
const sliderPhotoSizes = '(min-width: 1320px) 292px, (min-width: 1024px) 23.5vw, (min-width: 768px) 31vw, (min-width: 640px) 40vw, 68vw';

function Subscribe() {
  const [done, setDone] = useState(false);
  return (
    <section className="page mt-20 sm:mt-28">
      <div className="grid gap-8 rounded-3xl bg-brand-100 p-8 sm:p-12 lg:grid-cols-2 lg:items-end">
        <div>
          <p className="eyebrow">Newsletter</p>
          <h2 className="mt-3 text-4xl sm:text-5xl">Stay in the <em>loop</em></h2>
          <p className="mt-3 max-w-sm text-brand-600">New drops, restocks and the occasional offer. Never more than once a week.</p>
        </div>
        {done ? (
          <p className="text-lg" role="status">Thank you. This demo does not send email, so nothing was stored.</p>
        ) : (
          <form
            onSubmit={(e) => { e.preventDefault(); setDone(true); }}
            className="flex items-end gap-3 border-b border-brand-900 pb-2"
          >
            <label className="sr-only" htmlFor="sub-email">Email address</label>
            <input id="sub-email" type="email" required placeholder="Your email" className="w-full bg-transparent font-display text-3xl placeholder:text-brand-400 focus:outline-none sm:text-4xl" />
            <button className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-900 text-white transition hover:bg-accent-600" aria-label="Subscribe">→</button>
          </form>
        )}
      </div>
    </section>
  );
}

export default function Home() {
  const inventoryVersion = useInventoryVersion();
  const { categories, settings, heroProduct, bannerProduct, loaded } = useSite();
  const featured = useAsync(() => api.products({ featured: '1' }), [inventoryVersion]);
  const all = useAsync(() => api.products({ sort: 'rating' }), [inventoryVersion]);
  const slides = featured.data?.slice(0, 10) ?? [];
  const grid = all.data?.slice(0, 8) ?? [];

  return (
    <>
      {/* ---------- Hero: copy on the left, a large picture with a floating product card on the right ---------- */}
      <section className="page grid items-center gap-8 py-8 sm:py-12 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:py-16">
        <div>
          {settings.heroEyebrow && <p className="eyebrow animate-fade-up">{settings.heroEyebrow}</p>}
          <h1 className="mt-4 min-h-[3.2em] animate-fade-up text-[clamp(3.1rem,9vw,6.6rem)] [animation-delay:120ms]" aria-busy={!loaded}>
            {accent(settings.heroTitle, 'text-accent-600')}
          </h1>
          {settings.heroText && (
            <p className="mt-5 max-w-md animate-fade-up text-base text-brand-600 [animation-delay:240ms] sm:text-lg">{settings.heroText}</p>
          )}
          <div className="mt-8 flex animate-fade-up flex-wrap gap-3 [animation-delay:360ms]">
            {categories.slice(0, 2).map((c, i) => (
              <Link key={c.key} to={`/shop?category=${c.key}`} className={`btn px-7 py-3.5 ${i ? 'btn-outline' : ''}`}>Shop {c.title.toLowerCase()}</Link>
            ))}
            {categories.length < 2 && <Link to="/shop" className="btn btn-outline px-7 py-3.5">Shop all</Link>}
          </div>
        </div>

        <div className="relative animate-fade-in [animation-delay:150ms]">
          <ProductImage image={heroProduct?.image} type={heroProduct?.type ?? 'dresses'} color="#b4532a" name={heroProduct?.name ?? ''} ratio="aspect-[4/5] sm:aspect-[5/6] lg:aspect-[4/5]" className="rounded-3xl" sizes={heroPhotoSizes} priority />
          {heroProduct && (
            <Link
              to={`/product/${heroProduct.slug}`}
              className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 rounded-2xl bg-white/90 p-3 shadow-lift backdrop-blur transition hover:bg-white sm:left-auto sm:right-5 sm:w-72"
            >
              <span>
                <span className="block text-xs capitalize text-brand-500">{heroProduct.type.replace(/-/g, ' ')}</span>
                <span className="block text-[15px] font-medium">{heroProduct.name}</span>
                <span className="block text-sm text-brand-600">{money(heroProduct.priceCents)}</span>
              </span>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-900 text-white" aria-hidden="true">↗</span>
            </Link>
          )}
        </div>
      </section>

      {/* ---------- Perks ---------- */}
      {settings.perks.length > 0 && (
        <section className="page">
          <ul className="grid gap-px overflow-hidden rounded-2xl border border-brand-200 bg-brand-200 sm:grid-cols-3">
            {settings.perks.map(({ title, text }) => (
              <li key={title} className="bg-brand-50 px-6 py-5">
                <p className="font-medium text-brand-900">{title}</p>
                <p className="text-sm text-brand-500">{text}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- See what's new: slider ---------- */}
      <section className="page mt-20 sm:mt-28">
        <Reveal className="mb-2 flex items-end justify-between gap-4">
          <h2 className="text-4xl sm:text-6xl">See what&rsquo;s <em>new</em></h2>
          <Link to="/shop" className="shrink-0 text-sm underline underline-offset-4 hover:text-accent-600">Shop all</Link>
        </Reveal>
        <Status loading={featured.loading} error={featured.error} />
        {slides.length > 0 && (
          <Slider label="new arrivals">
            {slides.map((p) => (
              <div key={p.id} className="w-[68%] shrink-0 snap-start sm:w-[40%] md:w-[31%] lg:w-[23.5%]">
                <ProductCard product={p} photoSizes={sliderPhotoSizes} />
              </div>
            ))}
          </Slider>
        )}
      </section>

      {/* ---------- Discount banner ---------- */}
      <section className="page mt-20 sm:mt-28">
        <Reveal className="relative overflow-hidden rounded-3xl bg-brand-900 text-white">
          <div className="grid items-stretch lg:grid-cols-2">
            <ProductImage image={bannerProduct?.image} type={bannerProduct?.type ?? 'dresses'} color="#b4532a" name="" ratio="aspect-[5/4] lg:aspect-auto lg:h-full" sizes="(min-width: 1320px) 620px, (min-width: 1024px) 50vw, 100vw" className="lg:min-h-[420px]" />
            <div className="flex flex-col justify-center gap-5 p-8 sm:p-12">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-accent-500 text-lg font-semibold">%</span>
              <h2 className="text-4xl !text-white sm:text-5xl">{accent(settings.bannerTitle)}</h2>
              {settings.bannerText && <p className="max-w-md text-brand-300">{settings.bannerText}</p>}
              <div><Link to="/shop?sort=rating" className="btn border-white bg-white text-brand-900 hover:border-accent-500 hover:bg-accent-500 hover:text-white">Shop collection →</Link></div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------- Categories ---------- */}
      <section className="page mt-20 sm:mt-28">
        <Reveal><h2 className="mb-8 text-4xl sm:text-6xl">Shop by <em>category</em></h2></Reveal>
        <div className={`grid gap-4 sm:gap-6 ${categories.length === 2 ? 'sm:grid-cols-2' : categories.length === 1 ? '' : 'sm:grid-cols-3'}`}>
          {categories.map((c, i) => (
            <Reveal key={c.key} delay={i * 100}>
              <Link to={`/shop?category=${c.key}`} className="group relative block overflow-hidden rounded-3xl">
                <ProductImage image={c.image} type="t-shirts" name="" ratio="aspect-[4/3] sm:aspect-[3/4]" sizes={categories.length === 1 ? '100vw' : `(min-width: 640px) ${categories.length === 2 ? 50 : 33}vw, 100vw`} className="transition-transform duration-300 ease-out motion-safe:group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-6 text-white">
                  <div>
                    <h3 className="text-4xl !text-white">{c.title}</h3>
                    {c.blurb && <p className="text-sm text-white/80">{c.blurb}</p>}
                  </div>
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-brand-900 transition group-hover:bg-accent-500 group-hover:text-white" aria-hidden="true">↗</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- Top rated grid ---------- */}
      <section className="page mt-20 sm:mt-28">
        <Reveal className="mb-8 flex items-end justify-between gap-4">
          <h2 className="text-4xl sm:text-6xl">Top <em>rated</em></h2>
          <Link to="/shop?sort=rating" className="shrink-0 text-sm underline underline-offset-4 hover:text-accent-600">View all</Link>
        </Reveal>
        <Status loading={all.loading} error={all.error} />
        {grid.length > 0 && (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
            {grid.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>

      <Subscribe />
    </>
  );
}
