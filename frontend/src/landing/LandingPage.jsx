import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Dumbbell, Search, User, Heart, ShoppingCart, Menu, X, Truck, CreditCard, RefreshCw,
  Headphones, Check, Star, Zap, HeartPulse, Flame, Weight, Target, MapPin, Clock, Mail,
  Phone, Facebook, Instagram, Twitter, Youtube, ArrowRight,
} from 'lucide-react';
import { getImage } from './images';

const PINK = '#ff2d78';
const scrollToId = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

/* ---------- Small reusable pieces ---------- */

function SafeImage({ name, alt, className = '', light = false }) {
  const src = getImage(name);
  if (!src) {
    return (
      <div
        className={`flex items-center justify-center ${
          light ? 'bg-gradient-to-br from-slate-100 to-slate-200 text-slate-300' : 'bg-gradient-to-br from-zinc-800 to-zinc-950 text-zinc-600'
        } ${className}`}
      >
        <Dumbbell size={40} />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
}

function PinkButton({ children, to = '/login', className = '' }) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center justify-center gap-2 px-7 py-3 bg-[#ff2d78] text-white text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors duration-300 ${className}`}
    >
      {children}
    </Link>
  );
}

function OutlineButton({ children, onClick, light = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center justify-center px-7 py-3 border text-xs font-bold uppercase tracking-widest transition-colors duration-300 ${
        light ? 'border-black text-black hover:bg-black hover:text-white' : 'border-white text-white hover:bg-white hover:text-black'
      }`}
    >
      {children}
    </button>
  );
}

function SocialRow({ className = '' }) {
  return (
    <div className={`flex gap-2 ${className}`}>
      {[Facebook, Twitter, Instagram, Youtube].map((Icon, i) => (
        <a
          key={i}
          href="#"
          onClick={(e) => e.preventDefault()}
          className="w-8 h-8 flex items-center justify-center bg-white/10 text-white hover:bg-[#ff2d78] transition-colors"
        >
          <Icon size={14} />
        </a>
      ))}
    </div>
  );
}

/* ---------- 1. Header ---------- */

function LandingNavbar({ cartCount, wishCount }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = [
    { label: 'Home', id: 'home' },
    { label: 'Shop', id: 'shop' },
    { label: 'About', id: 'about' },
    { label: 'Blog', id: 'blog' },
    { label: 'Pages', id: 'coaches' },
    { label: 'Contact', id: 'contact' },
  ];

  const go = (id) => {
    setOpen(false);
    scrollToId(id);
  };

  return (
    <header className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled || open ? 'bg-black/95 shadow-lg' : 'bg-transparent'}`}>
      <div className="max-w-7xl mx-auto px-5 h-20 flex items-center justify-between">
        <button onClick={() => go('home')} className="flex items-center gap-2 text-white">
          <span className="w-9 h-9 bg-[#ff2d78] flex items-center justify-center -rotate-6">
            <Dumbbell size={20} />
          </span>
          <span className="text-xl font-black uppercase tracking-tight">
            Apex<span className="text-[#ff2d78]">Gym</span>
          </span>
        </button>

        <nav className="hidden lg:flex items-center gap-8">
          {links.map((l) => (
            <button
              key={l.label}
              onClick={() => go(l.id)}
              className="text-white text-xs font-semibold uppercase tracking-widest hover:text-[#ff2d78] transition-colors"
            >
              {l.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-4 text-white">
          <button className="hover:text-[#ff2d78] transition-colors hidden sm:block" aria-label="Search">
            <Search size={18} />
          </button>
          <Link to="/login" className="hover:text-[#ff2d78] transition-colors" aria-label="Account">
            <User size={18} />
          </Link>
          <button className="relative hover:text-[#ff2d78] transition-colors hidden sm:block" aria-label="Wishlist">
            <Heart size={18} />
            {wishCount > 0 && (
              <span className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-[#ff2d78] text-[10px] flex items-center justify-center">{wishCount}</span>
            )}
          </button>
          <button className="relative hover:text-[#ff2d78] transition-colors" aria-label="Cart">
            <ShoppingCart size={18} />
            <span className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-[#ff2d78] text-[10px] flex items-center justify-center">{cartCount}</span>
          </button>
          <Link
            to="/login"
            className="hidden md:inline-block ml-2 px-5 py-2 border border-white text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors"
          >
            Sign In
          </Link>
          <Link
            to="/login"
            className="hidden md:inline-block px-5 py-2 bg-[#ff2d78] text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors"
          >
            Register
          </Link>
          <button className="lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden bg-black/95 border-t border-white/10 px-5 pb-6">
          {links.map((l) => (
            <button
              key={l.label}
              onClick={() => go(l.id)}
              className="block w-full text-left py-3 text-white text-sm font-semibold uppercase tracking-widest border-b border-white/10"
            >
              {l.label}
            </button>
          ))}
          <div className="flex gap-3 mt-5">
            <Link to="/login" className="flex-1 text-center py-3 border border-white text-white text-xs font-bold uppercase tracking-widest">
              Sign In
            </Link>
            <Link to="/login" className="flex-1 text-center py-3 bg-[#ff2d78] text-white text-xs font-bold uppercase tracking-widest">
              Register
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

/* ---------- 2. Hero ---------- */

function Hero() {
  return (
    <section id="home" className="relative min-h-screen flex items-center bg-black overflow-hidden">
      <div className="absolute inset-0">
        <SafeImage name="hero" alt="Bodybuilder training" className="w-full h-full object-center" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/50 to-black/10" />
      <div className="relative z-10 max-w-7xl mx-auto px-5 pt-24 w-full">
        <h1 className="text-5xl sm:text-7xl lg:text-8xl font-black uppercase leading-[0.95] text-white">
          <span className="text-[#ff2d78]">Create</span>
          <br />
          your own
          <br />
          new body
        </h1>
        <p className="mt-6 max-w-md text-slate-200 text-sm sm:text-base">
          Memberships, personal training and premium fitness gear, all under one roof. Start your transformation today.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <PinkButton>Join Now</PinkButton>
          <OutlineButton onClick={() => scrollToId('shop')}>Shop Now</OutlineButton>
        </div>
      </div>
    </section>
  );
}

/* ---------- 3. Service features ---------- */

function ServiceFeatures() {
  const items = [
    { icon: Truck, title: 'Free Shipping', text: 'Convenient delivery service for customers.' },
    { icon: CreditCard, title: 'Instant Payments', text: 'Secure and convenient payment options.' },
    { icon: RefreshCw, title: 'Exchange & Returns', text: 'Easy product exchange and return policy.' },
    { icon: Headphones, title: 'Customer Service', text: 'Professional customer support.' },
  ];
  return (
    <section className="bg-white">
      <div className="max-w-7xl mx-auto px-5 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-10">
        {items.map(({ icon: Icon, title, text }, i) => (
          <div key={title} className={`text-center px-6 ${i > 0 ? 'lg:border-l lg:border-slate-200' : ''}`}>
            <Icon size={42} strokeWidth={1.2} className="mx-auto text-[#ff2d78]" />
            <h3 className="mt-4 text-sm font-extrabold uppercase tracking-widest text-black">{title}</h3>
            <p className="mt-2 text-sm text-slate-500">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------- 4. Category grid ---------- */

function CategoryCard({ name, label, height }) {
  return (
    <Link to="/login" className={`group relative block overflow-hidden bg-black ${height}`}>
      <SafeImage name={name} alt={label} className="absolute inset-0 w-full h-full group-hover:scale-110 transition-transform duration-700" />
      <div className="absolute inset-0 bg-black/45 group-hover:bg-black/30 transition-colors" />
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-white text-xl sm:text-2xl font-black uppercase tracking-widest">{label}</span>
      </div>
    </Link>
  );
}

function CategoryGrid() {
  return (
    <section className="bg-white pb-14">
      <div className="max-w-7xl mx-auto px-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <CategoryCard name="cardio" label="Cardio" height="h-56" />
          <CategoryCard name="fitness" label="Fitness" height="h-56" />
          <CategoryCard name="workout" label="Workout" height="h-56" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <CategoryCard name="bodybuilding" label="Body Building" height="h-72 sm:h-80" />
          <CategoryCard name="exercise" label="Exercise Training" height="h-72 sm:h-80" />
        </div>
      </div>
    </section>
  );
}

/* ---------- 5. Gym promo banner ---------- */

function GymBanner() {
  const points = ['Professional trainers', 'Modern equipment', 'Flexible memberships', 'Open 6 days a week'];
  return (
    <section id="about" className="bg-[#14161b]">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2">
        <div className="h-72 lg:h-auto overflow-hidden group">
          <SafeImage name="gym" alt="Gym interior" className="w-full h-full group-hover:scale-105 transition-transform duration-700" />
        </div>
        <div className="px-6 sm:px-12 py-14 text-white">
          <h2 className="text-3xl sm:text-4xl font-black uppercase leading-tight">
            New York
            <br />
            Athletic <span className="text-[#ff2d78]">Club Gym.</span>
          </h2>
          <p className="mt-5 text-sm text-slate-300 max-w-lg">
            Train in a space built for results. Our club combines top-tier equipment, expert coaching and a motivating community so every
            session counts.
          </p>
          <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-2 text-sm text-slate-200">
                <Check size={16} className="text-[#ff2d78] shrink-0" />
                {p}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-4">
            <PinkButton>Join Now</PinkButton>
            <OutlineButton onClick={() => scrollToId('beginners')}>Read More</OutlineButton>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 6. New arrivals ---------- */

const PRODUCTS = [
  { id: 1, name: 'Whey Protein', price: 59, old: 69, rating: 5 },
  { id: 2, name: 'Gym Water Bottle', price: 14, old: null, rating: 4 },
  { id: 3, name: 'Sports Duffel Bag', price: 39, old: 49, rating: 5 },
  { id: 4, name: 'Fitness Gloves', price: 19, old: null, rating: 4 },
  { id: 5, name: 'Resistance Bands', price: 24, old: 29, rating: 4 },
  { id: 6, name: 'Fitness Bracelet', price: 34, old: null, rating: 5 },
  { id: 7, name: 'Protein Supplement', price: 44, old: 52, rating: 4 },
  { id: 8, name: 'Pre-Workout Supplement', price: 36, old: null, rating: 5 },
];

function ProductCard({ product, wished, onWish, onAdd }) {
  const [added, setAdded] = useState(false);
  const handleAdd = () => {
    onAdd();
    setAdded(true);
    setTimeout(() => setAdded(false), 1200);
  };
  return (
    <div className="group bg-white border border-slate-100 shadow-sm hover:shadow-xl transition-shadow duration-300">
      <div className="relative overflow-hidden h-56 bg-slate-50">
        <SafeImage
          name={`product-${product.id}`}
          alt={product.name}
          light
          className="w-full h-full group-hover:scale-110 transition-transform duration-500"
        />
        <button
          onClick={onWish}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white shadow flex items-center justify-center hover:scale-110 transition-transform"
          aria-label="Wishlist"
        >
          <Heart size={16} className={wished ? 'text-[#ff2d78] fill-[#ff2d78]' : 'text-slate-500'} />
        </button>
      </div>
      <div className="p-4 text-center">
        <h3 className="text-sm font-bold text-black">{product.name}</h3>
        <div className="flex justify-center gap-0.5 mt-2">
          {[1, 2, 3, 4, 5].map((s) => (
            <Star key={s} size={13} className={s <= product.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'} />
          ))}
        </div>
        <div className="mt-2 text-sm">
          <span className="font-extrabold text-[#ff2d78]">${product.price.toFixed(2)}</span>
          {product.old && <span className="ml-2 text-slate-400 line-through">${product.old.toFixed(2)}</span>}
        </div>
        <button
          onClick={handleAdd}
          className={`mt-4 w-full py-2.5 text-xs font-bold uppercase tracking-widest transition-colors ${
            added ? 'bg-black text-white' : 'bg-[#ff2d78] text-white hover:bg-black'
          }`}
        >
          {added ? 'Added ✓' : 'Add to Cart'}
        </button>
      </div>
    </div>
  );
}

function NewArrivals({ wishlist, toggleWish, addToCart }) {
  return (
    <section id="shop" className="bg-slate-50 py-20">
      <div className="max-w-7xl mx-auto px-5">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-black uppercase text-black">
            New <span className="text-[#ff2d78]">Arrivals</span>
          </h2>
          <p className="mt-3 text-slate-500 text-sm">Discover our latest fitness and workout products.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {PRODUCTS.map((p) => (
            <ProductCard key={p.id} product={p} wished={wishlist.includes(p.id)} onWish={() => toggleWish(p.id)} onAdd={addToCart} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- 7. Workout for beginners ---------- */

function BeginnerWorkout() {
  const items = [
    { icon: Dumbbell, title: 'Power Training', text: 'Build raw strength with guided lifts.' },
    { icon: Zap, title: 'Muscle Pump', text: 'Targeted sets for size and definition.' },
    { icon: HeartPulse, title: 'Cardio Exercises', text: 'Boost stamina and heart health.' },
    { icon: Flame, title: 'Heating & Stretching', text: 'Warm up right and recover faster.' },
    { icon: Weight, title: 'Weight Training', text: 'Progressive loading made simple.' },
    { icon: Target, title: 'Fitness Guidance', text: 'Plans tailored to your goals.' },
  ];
  return (
    <section id="beginners" className="bg-white py-20">
      <div className="max-w-7xl mx-auto px-5 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div>
          <h2 className="text-4xl sm:text-5xl font-black uppercase leading-tight text-black">
            Workout
            <br />
            for <span className="text-[#ff2d78]">Beginners.</span>
          </h2>
          <p className="mt-4 text-sm text-slate-500 max-w-lg">
            New to the gym? Start with a clear plan, the right coaching and a community that keeps you going.
          </p>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {items.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-3">
                <Icon size={26} strokeWidth={1.5} className="text-[#ff2d78] shrink-0" />
                <div>
                  <h4 className="text-sm font-extrabold uppercase text-black">{title}</h4>
                  <p className="text-xs text-slate-500 mt-1">{text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap gap-4">
            <PinkButton>Join Now</PinkButton>
            <OutlineButton light onClick={() => scrollToId('coaches')}>
              Read More
            </OutlineButton>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 h-64 sm:h-72 overflow-hidden group">
            <SafeImage name="beginners-1" alt="Training" className="w-full h-full group-hover:scale-105 transition-transform duration-700" />
          </div>
          <div className="h-44 sm:h-52 overflow-hidden group">
            <SafeImage name="beginners-2" alt="Training" className="w-full h-full group-hover:scale-105 transition-transform duration-700" />
          </div>
          <div className="h-44 sm:h-52 overflow-hidden group">
            <SafeImage name="beginners-3" alt="Training" className="w-full h-full group-hover:scale-105 transition-transform duration-700" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 8. Motivation banner ---------- */

function MotivationBanner() {
  return (
    <section className="relative bg-black overflow-hidden">
      <div className="absolute inset-0">
        <SafeImage name="motivation" alt="Workout" className="w-full h-full" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/70 to-black/90" />
      <div className="relative z-10 max-w-7xl mx-auto px-5 py-24 flex justify-end">
        <div className="w-full lg:w-1/2 text-white">
          <h2 className="text-4xl sm:text-5xl font-black uppercase leading-tight">
            Don't complain.
            <br />
            Just <span className="text-[#ff2d78]">work harder.</span>
          </h2>
          <p className="mt-5 text-sm text-slate-300 max-w-lg">
            Results do not come from excuses. Show up, push through the hard sets and let consistency do the rest.
          </p>
          <div className="mt-10 flex gap-14">
            <div>
              <div className="text-6xl font-black text-[#ff2d78]">21</div>
              <div className="mt-1 text-xs font-bold uppercase tracking-widest">Day programs</div>
            </div>
            <div>
              <div className="text-6xl font-black text-[#ff2d78]">340</div>
              <div className="mt-1 text-xs font-bold uppercase tracking-widest">Satisfied clients</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- 9 and 10. Coaches ---------- */

function TrainerCard({ imgName, name, role }) {
  return (
    <div className="group bg-white shadow-sm hover:shadow-xl transition-shadow">
      <div className="h-80 overflow-hidden bg-zinc-900">
        <SafeImage name={imgName} alt={name} className="w-full h-full group-hover:scale-105 transition-transform duration-700" />
      </div>
      <div className="p-4 text-center">
        <h4 className="text-sm font-extrabold uppercase text-black">{name}</h4>
        <p className="text-xs text-slate-500 mt-1">{role}</p>
        <div className="flex justify-center gap-2 mt-3">
          {[Facebook, Instagram, Twitter].map((Icon, i) => (
            <a
              key={i}
              href="#"
              onClick={(e) => e.preventDefault()}
              className="w-7 h-7 flex items-center justify-center bg-slate-100 text-slate-600 hover:bg-[#ff2d78] hover:text-white transition-colors"
            >
              <Icon size={13} />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

function TrainerSection({ id, heading, trainers, textFirst }) {
  const text = (
    <div className="flex flex-col justify-center">
      <h2 className="text-4xl sm:text-5xl font-black uppercase leading-tight text-black">
        {heading.before}
        <br />
        {heading.mid} <span className="text-[#ff2d78]">{heading.highlight}</span>
      </h2>
      <p className="mt-4 text-sm text-slate-500 max-w-md">{heading.text}</p>
      <div className="mt-8 flex flex-wrap gap-4">
        <PinkButton to="/login">{heading.primary}</PinkButton>
        <OutlineButton light onClick={() => scrollToId('contact')}>
          {heading.secondary}
        </OutlineButton>
      </div>
    </div>
  );
  const cards = (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      {trainers.map((t) => (
        // FIX: key ab imgName hai (unique), pehle name tha jo duplicate tha
        <TrainerCard key={t.imgName} {...t} />
      ))}
    </div>
  );
  return (
    <section id={id} className="bg-white py-16">
      <div className="max-w-7xl mx-auto px-5 grid grid-cols-1 lg:grid-cols-2 gap-12">
        {textFirst ? (
          <>
            {text}
            {cards}
          </>
        ) : (
          <>
            <div className="order-2 lg:order-1">{cards}</div>
            <div className="order-1 lg:order-2">{text}</div>
          </>
        )}
      </div>
    </section>
  );
}

/* ---------- 11. Contact ---------- */

function ContactSection() {
  return (
    <section id="contact" className="grid grid-cols-1 lg:grid-cols-2">
      <div className="bg-[#1c1e23] text-white px-6 sm:px-14 py-16">
        <h2 className="text-3xl sm:text-4xl font-black uppercase leading-tight">
          How to find
          <br />
          our <span className="text-[#ff2d78]">Athletic Gym.</span>
        </h2>
        <p className="mt-4 text-sm text-slate-400 max-w-md">Visit us any day of the week. Drop in for a free tour and meet our coaches.</p>
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div className="flex gap-3">
            <MapPin size={18} className="text-[#ff2d78] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold uppercase text-xs tracking-widest mb-1">Address</div>
              <div className="text-slate-400">Your gym address here, City, Country</div>
            </div>
          </div>
          <div className="flex gap-3">
            <Clock size={18} className="text-[#ff2d78] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold uppercase text-xs tracking-widest mb-1">Working hours</div>
              <div className="text-slate-400">Mon - Sat: 6:00 AM - 10:00 PM</div>
            </div>
          </div>
          <div className="flex gap-3">
            <Mail size={18} className="text-[#ff2d78] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold uppercase text-xs tracking-widest mb-1">Email</div>
              <div className="text-slate-400">info@yourgym.com</div>
            </div>
          </div>
          <div className="flex gap-3">
            <Phone size={18} className="text-[#ff2d78] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold uppercase text-xs tracking-widest mb-1">Phone</div>
              <div className="text-slate-400">+00 000 0000000</div>
            </div>
          </div>
        </div>
        <div className="mt-8">
          <div className="text-xs font-bold uppercase tracking-widest mb-3">Follow us</div>
          <SocialRow />
        </div>
        <div className="mt-8 flex max-w-sm">
          <input
            type="email"
            placeholder="Your email address"
            className="flex-1 bg-white/10 px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          <button className="bg-[#ff2d78] px-5 text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors">
            Subscribe
          </button>
        </div>
      </div>
      <div className="bg-slate-200 min-h-[320px] flex items-center justify-center">
        {/* Replace this block with a Google Maps <iframe> embed when you have the real address */}
        <div className="text-center text-slate-500">
          <MapPin size={44} className="mx-auto text-[#ff2d78]" />
          <p className="mt-3 text-sm font-semibold uppercase tracking-widest">Map location here</p>
          <p className="text-xs mt-1">Add your Google Maps embed</p>
        </div>
      </div>
    </section>
  );
}

/* ---------- 12. Footer ---------- */

function Footer() {
  const posts = [
    { title: 'Five tips for a stronger deadlift', date: 'Nov 12, 2026', img: 'post-1' },
    { title: 'What to eat before training', date: 'Nov 5, 2026', img: 'post-2' },
    { title: 'Building a weekly workout routine', date: 'Oct 28, 2026', img: 'post-3' },
  ];
  const col = (title, items) => (
    <div>
      <h4 className="text-sm font-extrabold uppercase tracking-widest mb-5">{title}</h4>
      <ul className="space-y-2.5 text-sm text-slate-400">
        {items.map((i) => (
          <li key={i}>
            <a href="#" onClick={(e) => e.preventDefault()} className="hover:text-[#ff2d78] transition-colors">
              {i}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <footer id="blog" className="bg-[#0d0e12] text-white">
      <div className="max-w-7xl mx-auto px-5 py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-9 h-9 bg-[#ff2d78] flex items-center justify-center -rotate-6">
              <Dumbbell size={20} />
            </span>
            <span className="text-xl font-black uppercase">
              Apex<span className="text-[#ff2d78]">Gym</span>
            </span>
          </div>
          <p className="mt-4 text-sm text-slate-400">A premium fitness club and store built to help you train smarter and stay consistent.</p>
          <SocialRow className="mt-5" />
        </div>
        <div>
          <h4 className="text-sm font-extrabold uppercase tracking-widest mb-5">Recent Posts</h4>
          <div className="space-y-4">
            {posts.map((p) => (
              <div key={p.title} className="flex gap-3">
                <SafeImage name={p.img} alt={p.title} className="w-14 h-14 shrink-0" />
                <div>
                  <div className="text-xs font-semibold leading-snug">{p.title}</div>
                  <div className="text-[11px] text-slate-500 mt-1">{p.date}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
        {col('Our Stores', ['Main Branch', 'City Centre Store', 'Online Store', 'Find a Location'])}
        {col('Useful Links', ['Privacy Policy', 'Terms & Conditions', 'Shipping Information', 'Returns Policy', 'Contact Us'])}
        {col('Customer Support', ['Help Center', 'FAQs', 'My Account', 'Order Tracking'])}
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} ApexGym. All rights reserved.
      </div>
    </footer>
  );
}

/* ---------- Page ---------- */

export default function LandingPage() {
  const [cartCount, setCartCount] = useState(0);
  const [wishlist, setWishlist] = useState([]);

  const toggleWish = (id) => setWishlist((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id]));

  return (
    <div className="bg-white text-black font-sans">
      <LandingNavbar cartCount={cartCount} wishCount={wishlist.length} />
      <Hero />
      <ServiceFeatures />
      <CategoryGrid />
      <GymBanner />
      <NewArrivals wishlist={wishlist} toggleWish={toggleWish} addToCart={() => setCartCount((c) => c + 1)} />
      <BeginnerWorkout />
      <MotivationBanner />
      <TrainerSection
        id="coaches"
        textFirst={false}
        heading={{
          before: 'Experienced',
          mid: 'Fitness',
          highlight: 'Coach.',
          text: 'Our certified coaches build programs around your goals and keep you accountable every step of the way.',
          primary: 'View More',
          secondary: 'Contact Us',
        }}
        trainers={[
          { imgName: 'trainer-1', name: 'Trainer Name', role: 'Strength Coach' },
          { imgName: 'trainer-2', name: 'Trainer Name', role: 'Fitness Instructor' },
        ]}
      />
      <TrainerSection
        id="movement"
        textFirst
        heading={{
          before: 'Master every',
          mid: 'Movement',
          highlight: 'Pattern.',
          text: 'From squats to presses, learn proper form from specialists who focus on technique, safety and long-term progress.',
          primary: 'View More',
          secondary: 'Contact Us',
        }}
        trainers={[
          { imgName: 'trainer-3', name: 'Trainer Name', role: 'Bodybuilding Specialist' },
          { imgName: 'trainer-4', name: 'Trainer Name', role: 'Conditioning Coach' },
        ]}
      />
      <ContactSection />
      <Footer />
    </div>
  );
}