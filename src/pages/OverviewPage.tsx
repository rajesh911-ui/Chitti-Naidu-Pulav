import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '@/context/AppContext';

export const OverviewPage: React.FC = () => {
  const { user, toggleTheme, theme } = useApp();
  const navigate = useNavigate();

  const goOrder = (target = '/menu') => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(target)}`);
    } else {
      navigate(target);
    }
  };

  const categories = [
    {
      title: 'Signature Pulaos',
      badge: '13 items',
      cat: 'Signature Pulaos',
      cta: 'Order Pulao →',
      items: [
        ['Gutti Vankaya Pulao (Veg)', '₹299'],
        ['Chicken Leg Pulao', '₹329'],
        ['Gongura Chicken Pulao', '₹348'],
        ['Chicken Joint Pulao', '₹419'],
        ['Mutton Curry / Ghee Roast Pulao', '₹479'],
      ],
    },
    {
      title: 'Pot & Dum Biryani',
      badge: 'Top Pick',
      cat: 'Pot & Dum Biryani',
      cta: 'Order Biryani →',
      items: [
        ['Pot Biryani (Earthen Handi)', '₹399'],
        ['Prawns Potlam Biryani', '₹448'],
        ['Mixed Biryani (Chicken, Prawns, Mutton)', '₹448'],
      ],
    },
    {
      title: 'Main Course',
      badge: '3 items',
      cat: 'Main Course',
      cta: 'Order Main Course →',
      items: [
        ['Nalli Koora Bagara Rice', '₹559'],
        ['Coconut Rice Chicken Curry', '₹449'],
        ['Chicken Joint Piece Curry', '₹299'],
      ],
    },
    {
      title: 'Snacks & Fries',
      badge: '5 items',
      cat: 'Snacks & Fries',
      cta: 'Order Snacks →',
      items: [
        ['Jeedipappu Chicken Pakoda', '₹329'],
        ['Chicken Pakoda', '₹298'],
        ['Nethalu Pakoda', '₹329'],
        ['Only Chicken Fry', '₹299'],
        ['Only Mutton Ghee Roast', '₹359'],
      ],
    },
    {
      title: 'Desserts & Drinks',
      badge: 'Veg',
      cat: 'Desserts & Drinks',
      cta: 'Order Desserts →',
      items: [
        ['Bellam Junnu (250 G)', '₹210'],
        ['Apricot Delight (200 G)', '₹220'],
        ['Badam Milk', '₹99'],
      ],
    },
  ];

  const gallery = [
    { img: 'images/image_2.png', title: 'Pot Biryani', price: '₹399' },
    { img: 'images/image_4.png', title: 'Mutton Pulao', price: '₹479' },
    { img: 'images/image_3.png', title: 'Chicken Joint', price: '₹419' },
    { img: 'images/gutti_vankaya_pulao.jpg', title: 'Gutti Vankaya Pulao', price: '₹299' },
    { img: 'images/kaju_paneer_pulao.jpg', title: 'Kaju Paneer Pulao', price: '₹319' },
    { img: 'images/mushroom_pepper_pulao.jpg', title: 'Mushroom Pepper Pulao', price: '₹289' },
    { img: 'images/image_5.png', title: 'Bellam Junnu', price: '₹210' },
    { img: 'images/image_2.png', title: 'Family Party Combo', price: '₹1,299' },
  ];

  return (
    <>
      {/* Hero */}
      <section className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-gutter-lg sm:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-dark-surface-container-lowest text-accent font-label text-xs font-semibold">
                <span className="material-symbols-outlined text-xs text-accent" style={{ fontVariationSettings: "'FILL' 1" }}>
                  local_fire_department
                </span>
                Andhra Specialty Kitchen
              </span>
              <span className="font-body text-xs text-light-primary-container">Delivery · Dine-in</span>
            </div>
            <h1 className="font-display text-3xl sm:text-[44px] sm:leading-[50px] font-bold tracking-tight text-dark-surface-container-lowest">
              Traditional Andhra Pulao &amp; Slow-Steamed Pot Biryani
            </h1>
            <p className="font-body text-base text-dark-surface-container-lowest max-w-prose">
              From tangy Gongura Chicken Pulao and slow-simmered Nalli Koora Bagara Rice to crispy Jeedipappu Chicken Pakoda and homemade Bellam Junnu — freshly cooked and packed with homestyle Telugu spices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-md border-t-2 border-dark-surface-container-lowest">
            <button
              type="button"
              onClick={() => goOrder('/menu')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded bg-light-primary text-light-on-primary border-2 border-dark-surface-container-lowest hover:bg-light-primary-container font-label text-sm font-semibold transition-colors"
            >
              <span>Order Online Now</span>
              <span className="material-symbols-outlined text-base">arrow_forward</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title="Toggle theme"
              className="inline-flex items-center justify-center px-4 py-3 rounded bg-dark-surface-container-lowest text-accent border-2 border-dark-surface-container-lowest hover:bg-dark-surface font-label text-sm transition-colors"
            >
              <span className="material-symbols-outlined text-base">
                {theme === 'light' ? 'dark_mode' : 'light_mode'}
              </span>
            </button>
            <a
              href="#categories"
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded bg-accent border-2 border-dark-surface-container-lowest text-dark-surface-container-lowest hover:bg-light-surface-container-highest font-label text-sm font-semibold transition-colors"
            >
              <span>See Menu &amp; Prices</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[300px] border-t-2 lg:border-t-0 lg:border-l-2 border-dark-surface-container-lowest">
          <img
            src="images/image_2.png"
            alt="Steaming Andhra Pot Biryani served in an earthen clay pot"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Key Facts */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md">
        {[
          ['3.6 ★', '103 Reviews', 'Known for counter service'],
          ['29+', 'Fresh Dishes', 'Pulao, Biryani, Snacks & Sweets'],
          ['2 Kg', 'Family Party Combo', 'Includes curry, pakoda, eggs & drinks'],
          ['NFC', 'Easy Access', 'Free parking lot & debit cards'],
        ].map(([stat, title, sub]) => (
          <div key={title} className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-md flex flex-col gap-1">
            <span className="font-mono text-[22px] font-semibold text-light-primary-container tabular-nums">{stat}</span>
            <span className="font-title text-base font-semibold text-dark-surface-container-lowest">{title}</span>
            <span className="font-body text-xs text-dark-surface-container-lowest">{sub}</span>
          </div>
        ))}
      </section>

      {/* Menu Highlights */}
      <section id="categories" className="flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md border-b-2 border-dark-surface-container-lowest pb-gutter-sm">
          <div>
            <h2 className="font-headline text-2xl sm:text-[32px] font-semibold text-dark-surface-container-lowest">
              Menu Highlights by Category
            </h2>
            <p className="font-body text-sm text-light-primary-container">
              Explore every section of our Andhra kitchen before placing your order
            </p>
          </div>
          <button
            type="button"
            onClick={() => goOrder('/menu')}
            className="inline-flex items-center gap-1.5 font-label text-sm font-semibold text-light-primary-container hover:underline"
          >
            <span>Open Full Interactive Menu</span>
            <span className="material-symbols-outlined text-base">arrow_forward</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
          {categories.map((c) => (
            <article key={c.title} className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-lg flex flex-col justify-between gap-gutter-md h-full">
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <h3 className="font-headline text-[22px] font-semibold text-dark-surface-container-lowest">{c.title}</h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-dark-surface-container-lowest font-mono text-xs text-accent tabular-nums">
                    {c.badge}
                  </span>
                </div>
                <ul className="flex flex-col gap-2 font-body text-xs text-dark-surface-container-lowest">
                  {c.items.map(([name, price]) => (
                    <li key={name} className="flex justify-between gap-2">
                      <span>{name}</span>
                      <span className="font-mono text-light-primary-container tabular-nums">{price}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => goOrder(`/menu?cat=${encodeURIComponent(c.cat)}`)}
                className="text-left font-label text-xs font-semibold text-light-primary-container hover:underline pt-2 border-t-2 border-dark-surface-container-lowest"
              >
                {c.cta}
              </button>
            </article>
          ))}

          {/* Family Party Combo */}
          <article className="rounded-md bg-dark-surface-container-lowest border-2 border-dark-surface-container-lowest p-gutter-lg flex flex-col justify-between gap-gutter-md h-full text-accent">
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-[22px] font-semibold text-accent">Family Party Combo</h3>
                <span className="font-mono text-base font-semibold text-light-primary-container bg-accent px-2.5 py-0.5 rounded tabular-nums">
                  ₹1,299
                </span>
              </div>
              <p className="font-body text-xs text-light-surface-container-high">
                Complete feast for groups &amp; family gatherings:
              </p>
              <ul className="grid grid-cols-2 gap-1.5 font-body text-xs text-accent">
                <li>· 2 Kg Fragrant Rice</li>
                <li>· 1 Kg Chicken Curry</li>
                <li>· 250g Chicken Pakoda</li>
                <li>· 6 Boiled Eggs</li>
                <li>· 3 Cooldrinks</li>
                <li>· Traditional Sweet</li>
              </ul>
            </div>
            <button
              type="button"
              onClick={() => goOrder('/menu?cat=Family+Party+Combo')}
              className="text-left font-label text-xs font-semibold text-accent hover:underline pt-2 border-t border-dark-outline-variant"
            >
              Order Party Combo →
            </button>
          </article>
        </div>
      </section>

      {/* Gallery */}
      <section id="gallery" className="flex flex-col gap-gutter-md">
        <div className="flex items-baseline justify-between border-b-2 border-dark-surface-container-lowest pb-gutter-sm">
          <div>
            <h2 className="font-headline text-2xl sm:text-[32px] font-semibold text-dark-surface-container-lowest">
              From Our Kitchen
            </h2>
            <p className="font-body text-sm text-light-primary-container">
              Real platters, clay pot biryanis, and crispy starters served daily
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md">
          {gallery.map((g) => (
            <figure
              key={g.title}
              onClick={() => goOrder('/menu')}
              className="cursor-pointer rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest overflow-hidden hover:translate-y-[-2px] transition-transform"
            >
              <img src={g.img} alt={g.title} className="w-full h-40 object-cover border-b-2 border-dark-surface-container-lowest" />
              <figcaption className="p-2.5 flex justify-between items-center font-label text-xs font-semibold">
                <span>{g.title}</span>
                <span className="font-mono text-light-primary-container">{g.price}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Reviews */}
      <section id="reviews" className="flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dark-surface-container-lowest pb-gutter-sm">
          <div>
            <h2 className="font-headline text-2xl sm:text-[32px] font-semibold text-dark-surface-container-lowest">Customer Reviews</h2>
            <p className="font-body text-sm text-light-primary-container">Verified dine-in, takeaway, and delivery ratings</p>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-dark-surface-container-lowest text-accent border-2 border-dark-surface-container-lowest">
            <span className="material-symbols-outlined text-base text-accent" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
            <span className="font-mono text-base font-semibold tabular-nums">3.6</span>
            <span className="font-label text-xs tabular-nums">· 103 reviews</span>
          </div>
        </div>
        <div className="rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest p-gutter-lg grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-center">
          <div className="md:col-span-5 flex flex-col gap-2">
            {[
              ['5★', '42%'],
              ['4★', '24%'],
              ['3★', '14%'],
              ['2★', '8%'],
              ['1★', '12%'],
            ].map(([stars, pct]) => (
              <div key={stars} className="flex items-center gap-3">
                <span className="font-mono text-xs font-semibold w-6 tabular-nums">{stars}</span>
                <div className="flex-1 h-2.5 rounded-full bg-accent border border-dark-surface-container-lowest overflow-hidden">
                  <div className="h-full bg-light-primary-container rounded-full" style={{ width: pct }} />
                </div>
                <span className="font-mono text-xs w-8 text-right tabular-nums">{pct}</span>
              </div>
            ))}
          </div>
          <div className="md:col-span-7 flex flex-col gap-gutter-sm md:border-l-2 md:border-dark-surface-container-lowest md:pl-gutter-lg">
            <span className="inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full bg-dark-surface-container-lowest font-label text-xs font-semibold text-accent">
              <span className="material-symbols-outlined text-xs text-accent" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
              Review Summary
            </span>
            <p className="font-body text-sm text-dark-surface-container-lowest">
              The restaurant is known for its good service. Other reviews mention the food can be lacking in flavor and the service can be unprofessional.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {['Counter service', 'Quick bite', 'Good for groups & kids'].map((tag) => (
                <span key={tag} className="px-2.5 py-1 rounded-full bg-accent border border-dark-surface-container-lowest font-label text-xs font-semibold">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
