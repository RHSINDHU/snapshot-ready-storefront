import azureBloom from "@/assets/azure-bloom.jpg.asset.json";
import azureBloomWorn from "@/assets/azure-bloom-worn.jpg.asset.json";
import teardropNecklace from "@/assets/teardrop-necklace.png.asset.json";
import teardropNecklaceWorn from "@/assets/teardrop-necklace-worn.png.asset.json";
import catEyeNecklace from "@/assets/cat-eye-necklace.jpg.asset.json";
import catEyeNecklaceDetail from "@/assets/cat-eye-necklace-detail.jpg.asset.json";
import catEyeNecklaceStyled from "@/assets/cat-eye-necklace-styled.jpg.asset.json";
import catEyeNecklaceWorn from "@/assets/cat-eye-necklace-worn.webp.asset.json";

export type ProductCategory = "Jewellery" | "Bags" | "Sunglasses" | "Accessories" | "Lifestyle";

export type Product = {
  id: number | string;
  slug: string;
  name: string;
  category: string;
  categorySlug?: string;
  currency?: string;
  regularPrice?: number;
  price: number;
  image: string;
  gallery: string[];
  description: string;
  details: string[];
  colors: { name: string; hex: string }[];
  sizes?: string[];
  badge?: string;
  isNew?: boolean;
  bestseller?: boolean;
  inStock: boolean;
};

export const categoryImages: Record<ProductCategory, string> = {
  Jewellery: "/images/jewellery-detail.jpg",
  Bags: "/images/bag-detail.jpg",
  Sunglasses: "/images/accessories-detail.jpg",
  Accessories: "/images/accessories-detail.jpg",
  Lifestyle: "/images/lifestyle-detail.jpg",
};

export const products: Product[] = [
  {
    id: 1,
    slug: "azure-bloom-earrings",
    name: "Azure Bloom Colourful Drop Earrings",
    category: "Jewellery",
    price: 32,
    image: azureBloom.url,
    gallery: [azureBloom.url, azureBloomWorn.url],
    description: "Ornate drop earrings with jewel-toned accents and a gold-tone setting. A statement silhouette that brings a little colour and elegance to your evening edit.",
    details: ["Decorative drop silhouette", "Green and purple-toned accents", "Gold-tone setting", "Materials and measurements to be confirmed"],
    colors: [{ name: "Gold & Jewel Tones", hex: "#6F796A" }],
    badge: "Bestseller",
    bestseller: true,
    inStock: true,
  },
  {
    id: 2,
    slug: "teardrop-charm-necklace",
    name: "Gold-Tone Teardrop Charm Necklace",
    category: "Jewellery",
    price: 38,
    image: teardropNecklace.url,
    gallery: [teardropNecklace.url, teardropNecklaceWorn.url],
    description: "A delicate gold-tone chain lined with clear teardrop charms. Light-catching details create a graceful finishing touch, whether worn with an open neckline or a simple everyday look.",
    details: ["Multiple teardrop-shaped charms", "Clear, faceted accents", "Gold-tone chain and settings", "Materials and measurements to be confirmed"],
    colors: [{ name: "Gold & Clear", hex: "#C6A76A" }],
    isNew: true,
    bestseller: true,
    inStock: true,
  },
  {
    id: 3,
    slug: "cat-eye-pendant-necklace",
    name: "Round Cat-Eye Pendant Necklace",
    category: "Jewellery",
    price: 36,
    image: catEyeNecklace.url,
    gallery: [catEyeNecklace.url, catEyeNecklaceWorn.url, catEyeNecklaceDetail.url, catEyeNecklaceStyled.url],
    description: "A round amber-toned pendant framed by a sculpted gold-tone border, suspended from a rope-style chain. Warm tones and a softly polished silhouette make it an effortless focal point.",
    details: ["Round amber-toned centre", "Sculpted gold-tone pendant border", "Rope-style chain", "Materials and measurements to be confirmed"],
    colors: [{ name: "Gold & Amber", hex: "#A66F27" }],
    badge: "Bestseller",
    bestseller: true,
    inStock: true,
  },
  {
    id: 4,
    slug: "solene-ring",
    name: "Solène Ring",
    category: "Jewellery",
    price: 28,
    image: "/images/solene-ring.jpg",
    gallery: ["/images/solene-ring.jpg", "/images/jewellery-detail.jpg"],
    description: "A fluid, twisted band with a quietly sculptural feel. Wear it solo for a subtle statement or stack it with simple bands.",
    details: ["18k gold-plated recycled brass", "Polished twist silhouette", "Nickel-free", "Presented in an ALORII pouch"],
    colors: [{ name: "Champagne Gold", hex: "#C6A76A" }],
    sizes: ["S", "M", "L"],
    isNew: true,
    inStock: true,
  },
  {
    id: 5,
    slug: "sienna-top-handle-bag",
    name: "Sienna Top-Handle Bag",
    category: "Bags",
    price: 68,
    image: "/images/sienna-bag.jpg",
    gallery: ["/images/sienna-bag.jpg", "/images/bag-detail.jpg"],
    description: "Polished, compact and endlessly versatile. Sienna pairs a structured silhouette with a soft grained finish and just enough room for your everyday essentials.",
    details: ["Premium vegan leather", "Cotton-lined interior", "Detachable adjustable shoulder strap", "22cm W × 17cm H × 9cm D"],
    colors: [{ name: "Taupe", hex: "#9A8170" }, { name: "Espresso", hex: "#4B352B" }],
    badge: "Bestseller",
    bestseller: true,
    inStock: true,
  },
  {
    id: 6,
    slug: "elise-woven-tote",
    name: "Elise Woven Tote",
    category: "Bags",
    price: 74,
    image: "/images/elise-tote.jpg",
    gallery: ["/images/elise-tote.jpg", "/images/bag-detail.jpg"],
    description: "An artfully woven tote with an easy, unhurried shape. Spacious enough for daily essentials, with a soft interior pouch to keep smaller pieces close.",
    details: ["Handwoven vegan leather", "Removable zip pouch", "Magnetic top closure", "34cm W × 29cm H × 12cm D"],
    colors: [{ name: "Oat", hex: "#D7C6AA" }, { name: "Cognac", hex: "#9B5E3C" }],
    isNew: true,
    inStock: true,
  },
  {
    id: 7,
    slug: "noa-cat-eye-sunglasses",
    name: "Noa Cat-Eye Sunglasses",
    category: "Sunglasses",
    price: 34,
    image: "/images/noa-sunglasses.jpg",
    gallery: ["/images/noa-sunglasses.jpg", "/images/accessories-detail.jpg"],
    description: "A refined cat-eye with a softer edge. Noa brings a little Riviera attitude to everyday dressing, with warm gradient lenses and a comfortable lightweight frame.",
    details: ["Acetate frame", "UV400 protective lenses", "Includes soft case and cleaning cloth", "Lens width 52mm"],
    colors: [{ name: "Espresso", hex: "#3D2C27" }, { name: "Honey Tortoise", hex: "#9A6944" }],
    badge: "Bestseller",
    bestseller: true,
    inStock: true,
  },
  {
    id: 8,
    slug: "colette-silk-scarf",
    name: "Colette Silk Scarf",
    category: "Accessories",
    price: 29,
    image: "/images/colette-scarf.jpg",
    gallery: ["/images/colette-scarf.jpg", "/images/accessories-detail.jpg"],
    description: "A fluid silk-touch scarf in an original abstract floral palette. Tie it at the neck, through your hair or around your favourite bag handle.",
    details: ["Silky recycled polyester", "Hand-rolled finish", "65cm × 65cm", "Exclusive ALORII artwork"],
    colors: [{ name: "Ivory Bloom", hex: "#E9DCC4" }, { name: "Rosewood", hex: "#9B6763" }],
    isNew: true,
    bestseller: true,
    inStock: true,
  },
  {
    id: 9,
    slug: "margot-hair-clip-set",
    name: "Margot Hair Clip Set",
    category: "Accessories",
    price: 18,
    image: "/images/margot-clips.jpg",
    gallery: ["/images/margot-clips.jpg", "/images/accessories-detail.jpg"],
    description: "Two polished claw clips in complementary tones, shaped for a secure yet gentle hold. An effortless finishing touch for loose hair and soft up-dos.",
    details: ["Set of two clips", "Durable cellulose acetate", "Gentle curved teeth", "Each clip measures 8cm"],
    colors: [{ name: "Ivory & Tortoise", hex: "#B89976" }],
    inStock: false,
  },
  {
    id: 10,
    slug: "lumiere-candle",
    name: "Lumière Candle",
    category: "Lifestyle",
    price: 24,
    image: "/images/lumiere-candle.jpg",
    gallery: ["/images/lumiere-candle.jpg", "/images/lifestyle-detail.jpg"],
    description: "A soft, cocooning blend of fig leaf, cedar and white musk. Poured into a reusable vessel for slow evenings and quieter moments.",
    details: ["Natural coconut-soy wax", "Approximate 40-hour burn time", "Cotton wick", "Reusable glass vessel"],
    colors: [{ name: "Fig & Cedar", hex: "#D9C7A6" }],
    isNew: true,
    bestseller: true,
    inStock: true,
  },
  {
    id: 11,
    slug: "elara-linen-journal",
    name: "Elara Linen Journal",
    category: "Lifestyle",
    price: 22,
    image: "/images/elara-journal.jpg",
    gallery: ["/images/elara-journal.jpg", "/images/lifestyle-detail.jpg"],
    description: "A cloth-bound place for thoughts, lists and lovely ideas. Elara opens flat and is finished with a slim champagne bookmark.",
    details: ["Linen-covered hardback", "192 lined recycled-paper pages", "Satin ribbon bookmark", "A5 size"],
    colors: [{ name: "Natural Linen", hex: "#CFC0A6" }, { name: "Sage", hex: "#8E9681" }],
    isNew: true,
    inStock: true,
  },
  {
    id: 12,
    slug: "mira-watch",
    name: "Mira Watch",
    category: "Accessories",
    price: 58,
    image: "/images/mira-watch.jpg",
    gallery: ["/images/mira-watch.jpg", "/images/accessories-detail.jpg"],
    description: "A slender, softly rounded watch inspired by vintage dress styles. Mira brings quiet polish to the wrist without feeling overstated.",
    details: ["Gold-tone stainless steel case", "Genuine leather strap", "Japanese quartz movement", "Splash resistant"],
    colors: [{ name: "Gold & Tan", hex: "#B08A60" }, { name: "Gold & Black", hex: "#3B3530" }],
    badge: "Bestseller",
    bestseller: true,
    inStock: true,
  },
];

export const collections = [
  { handle: "new-arrivals", title: "New Arrivals", eyebrow: "Just arrived", description: "Fresh pieces to love now and keep for seasons to come." },
  { handle: "best-sellers", title: "Best Sellers", eyebrow: "Most loved", description: "The pieces our community returns to, wear after wear." },
  { handle: "jewellery", title: "Jewellery", eyebrow: "The finishing touch", description: "Everyday pieces with a little extra glow." },
  { handle: "bags", title: "Bags", eyebrow: "Carry beautifully", description: "Considered shapes for busy days and slower weekends." },
  { handle: "sunglasses", title: "Sunglasses", eyebrow: "In a new light", description: "Timeless frames with an effortlessly polished point of view." },
  { handle: "accessories", title: "Fashion Accessories", eyebrow: "Little details", description: "Beautiful extras that make the everyday feel considered." },
  { handle: "lifestyle", title: "Lifestyle", eyebrow: "For slower moments", description: "Thoughtful objects for your home, rituals and routines." },
  { handle: "all", title: "Shop All", eyebrow: "The ALORII edit", description: "Discover every piece in our carefully curated collection." },
] as const;

export type CollectionHandle = (typeof collections)[number]["handle"];

export function getCollection(handle: string) {
  return collections.find((collection) => collection.handle === handle);
}

export function getCollectionProducts(handle: string) {
  if (handle === "new-arrivals") return products.filter((product) => product.isNew);
  if (handle === "best-sellers") return products.filter((product) => product.bestseller);
  if (handle === "all") return products;
  return products.filter((product) => product.category.toLowerCase() === handle);
}

export function getProduct(slug: string) {
  return products.find((product) => product.slug === slug);
}

export function formatPrice(value: number, currency = "GBP") {
  return new Intl.NumberFormat("en-GB", { style: "currency", currency }).format(value);
}
