/**
 * Static homepage content, transcribed from the Figma homepage design.
 * Swap these for API/CMS data when the catalogue backend is ready.
 */

import { LISTING_PATH } from "./catalog";

export type Product = {
  id: string;
  brand: "URBIX" | "URNOVA";
  name: string;
  image: string;
  /** "inset": packshot sits inside the well (bestsellers); "cover": fills it. */
  imageFit: "inset" | "cover";
  badge?: string;
  sizes: string[];
  defaultSize: string;
  price: string;
  unitPrice: string;
};

export const bestsellers: Product[] = [
  {
    id: "peri-peri-chips",
    brand: "URBIX",
    name: "Peri Peri Chips",
    image: "/images/product-peri-peri-chips.png",
    imageFit: "inset",
    badge: "Bestseller",
    sizes: ["50 g", "150 g"],
    defaultSize: "50 g",
    price: "₹50",
    unitPrice: "₹100 / 100 g",
  },
  {
    id: "sour-cream-chips",
    brand: "URBIX",
    name: "Sour Cream Chips",
    image: "/images/product-sour-cream-chips.png",
    imageFit: "inset",
    sizes: ["50 g", "150 g"],
    defaultSize: "50 g",
    price: "₹50",
    unitPrice: "₹100 / 100 g",
  },
  {
    id: "cheese-onion-chips",
    brand: "URBIX",
    name: "Cheese Onion Chips",
    image: "/images/product-cheese-onion-chips.png",
    imageFit: "inset",
    sizes: ["50 g", "150 g"],
    defaultSize: "50 g",
    price: "₹50",
    unitPrice: "₹100 / 100 g",
  },
  {
    id: "a2-cow-ghee",
    brand: "URBIX",
    name: "A2 Cow Ghee",
    image: "/images/product-a2-cow-ghee.png",
    imageFit: "inset",
    sizes: ["500 ml", "1 L"],
    defaultSize: "500 ml",
    price: "₹699",
    unitPrice: "₹139.80 / 100 ml",
  },
  {
    id: "mustard-oil",
    brand: "URBIX",
    name: "Mustard Oil",
    image: "/images/product-mustard-oil.png",
    imageFit: "inset",
    sizes: ["500 ml", "1 L"],
    defaultSize: "1 L",
    price: "₹229",
    unitPrice: "₹229 / L",
  },
];

export const essentials: Product[] = [
  {
    id: "classic-salted-chips",
    brand: "URBIX",
    name: "Classic Salted Chips",
    image: "/images/product-classic-salted-chips.png",
    imageFit: "cover",
    badge: "New",
    sizes: ["50 g", "100 g"],
    defaultSize: "50 g",
    price: "₹20",
    unitPrice: "₹40 / 100 g",
  },
  {
    id: "spicy-masala-chips",
    brand: "URBIX",
    name: "Spicy Masala Chips",
    image: "/images/product-spicy-masala-chips.png",
    imageFit: "cover",
    sizes: ["50 g", "100 g"],
    defaultSize: "50 g",
    price: "₹20",
    unitPrice: "₹40 / 100 g",
  },
  {
    id: "urnova-drinking-water",
    brand: "URNOVA",
    name: "Drinking Water",
    image: "/images/product-drinking-water.png",
    imageFit: "cover",
    sizes: ["500 ml", "1 L"],
    defaultSize: "500 ml",
    price: "₹20",
    unitPrice: "₹20 / L",
  },
  {
    id: "turmeric-powder",
    brand: "URBIX",
    name: "Turmeric Powder",
    image: "/images/product-turmeric-powder.png",
    imageFit: "cover",
    sizes: ["100 g", "200 g"],
    defaultSize: "100 g",
    price: "₹45",
    unitPrice: "₹45 / 100 g",
  },
  {
    id: "red-chilli-powder",
    brand: "URBIX",
    name: "Red Chilli Powder",
    image: "/images/product-red-chilli-powder.png",
    imageFit: "cover",
    sizes: ["100 g", "200 g"],
    defaultSize: "200 g",
    price: "₹110",
    unitPrice: "₹55 / 100 g",
  },
];

export type HeroSlide = {
  id: string;
  image: string;
  /** Image frame geometry inside the 1344×600 hero, as % of the hero box. */
  imageFrame: { left: string; top: string; width: string; height: string };
  scrim: string;
  eyebrow: string;
  title: [string, string];
  body: string;
  primary: string;
  secondary: string;
  /** Vertical offset of the copy block and spacing between its rows (px). */
  copyTop: number;
  copyGap: number;
  theme: "light" | "dark" | "neutral";
};

export const heroSlides: HeroSlide[] = [
  {
    id: "goodness",
    image: "/images/hero-1.png",
    imageFrame: { left: "0%", top: "-1.17%", width: "105.8%", height: "102.17%" },
    scrim:
      "linear-gradient(90deg, rgba(242,223,207,0.92) 0%, rgba(242,223,207,0.6) 55%, rgba(242,223,207,0) 100%)",
    eyebrow: "URBIX · URNOVA",
    title: ["Goodness in", "Every Bite"],
    body: "Fresh masalas, crunchy namkeen and pure Urnova water — all from URBIX.",
    primary: "Shop Now",
    secondary: "Explore range",
    copyTop: 128,
    copyGap: 20,
    theme: "light",
  },
  {
    id: "urnova",
    image: "/images/hero-2.png",
    imageFrame: { left: "-11.83%", top: "-4%", width: "111.83%", height: "108%" },
    scrim:
      "linear-gradient(90deg, rgba(0,60,140,0.55) 0%, rgba(0,60,140,0.25) 55%, rgba(0,60,140,0) 100%)",
    eyebrow: "URNOVA · DRINKING WATER",
    title: ["The original,", "made new."],
    body: "Pure, balanced drinking water — from 250 ml bottles to 20 L jars.",
    primary: "Shop Drinks",
    secondary: "Subscribe & save",
    copyTop: 160,
    copyGap: 34,
    theme: "dark",
  },
  {
    id: "masalas",
    image: "/images/hero-3.png",
    imageFrame: { left: "-11.83%", top: "-4%", width: "111.83%", height: "108%" },
    scrim:
      "linear-gradient(90deg, rgba(245,232,220,0.75) 0%, rgba(245,232,220,0.4) 55%, rgba(245,232,220,0) 100%)",
    eyebrow: "URBIX · MASALAS & MORE",
    title: ["Masalas, made", "the old way."],
    body: "Ground fresh and packed with care — spices, pickles and namkeen for every kitchen.",
    primary: "Shop Masalas",
    secondary: "Our story",
    copyTop: 96,
    copyGap: 12,
    theme: "neutral",
  },
];

export type Testimonial = {
  id: string;
  name: string;
  city: string;
  quote: string;
  photo: string;
  avatar: string;
};

export const testimonials: Testimonial[] = [
  {
    id: "priya",
    name: "Priya S.",
    city: "Mumbai",
    quote:
      "“The chips are absolutely delicious! Crispy, flavourful and perfect for family snacks.”",
    photo: "/images/review-1.png",
    avatar: "/images/avatar-1.png",
  },
  {
    id: "rohit",
    name: "Rohit M.",
    city: "Delhi",
    quote: "“Urnova water is so pure and refreshing. Our whole family loves it!”",
    photo: "/images/review-2.png",
    avatar: "/images/avatar-2.png",
  },
  {
    id: "anita",
    name: "Anita K.",
    city: "Bengaluru",
    quote:
      "“Great taste, great quality. The Classic Salted chips never disappoint!”",
    photo: "/images/review-3.png",
    avatar: "/images/avatar-3.png",
  },
  {
    id: "meera",
    name: "Meera R.",
    city: "Pune",
    quote:
      "“URBIX masalas smell just like my nani’s kitchen. Fresh, strong and full of flavour.”",
    photo: "/images/review-4.png",
    avatar: "/images/avatar-4.png",
  },
  {
    id: "vikram",
    name: "Vikram S.",
    city: "Hyderabad",
    quote:
      "“The 20 L jar subscription is so easy. Clean water arrives on time, every week.”",
    photo: "/images/review-5.png",
    avatar: "/images/avatar-5.png",
  },
];

/** Each label with where it goes; "#" until that page exists. */
const footerLinks = (href: string, labels: string[]) => labels.map((label) => ({ label, href }));

export const footerColumns = [
  {
    title: "Shop",
    links: footerLinks(LISTING_PATH, ["Masalas", "Chips & Namkeen", "Drinks", "Kitchen Boxes", "Gift hampers"]),
  },
  {
    title: "Our brands",
    links: footerLinks("#", ["URBIX story", "Urnova story", "About URBIX", "Quality & lab tests"]),
  },
  {
    title: "Help",
    links: footerLinks("#", ["Track order", "Returns & refunds", "Shipping", "FAQ", "Contact us"]),
  },
  {
    title: "Business",
    links: footerLinks("#", ["Bulk & office orders", "Become a distributor", "Careers"]),
  },
];
