export const PRODUCT_LOCAL_IMAGES = {
  pottery: "/images/products/pottery-terracotta.jpg",
  jamdani: "/images/products/jamdani-handloom.jpg",
  bamboo: "/images/products/bamboo-cane.jpg",
  kantha: "/images/products/nakshi-kantha.jpg",
  wood: "/images/products/wood-carving.svg",
  brass: "/images/products/brass-metalwork.svg",
  jute: "/images/products/jute-leather.svg",
  rickshaw: "/images/products/rickshaw-art.svg",
} as const;

export const SERVICE_LOCAL_IMAGES: Record<string, string> = {
  "textiles-weaving": "/images/services/textiles-weaving.jpg",
  "pottery-ceramics": "/images/services/pottery-ceramics.jpg",
  "embroidery-needlework": "/images/services/embroidery-needlework.jpg",
  "woodcraft-furniture": "/images/services/woodcraft-furniture.svg",
  "jewelry-accessories": "/images/services/jewelry-accessories.svg",
  "leather-jute-craft": "/images/services/leather-jute-craft.svg",
  "painting-art": "/images/services/painting-art.svg",
  "digital-design-services": "/images/services/digital-design-services.svg",
};

export const ARTISAN_COVER_IMAGES = {
  rafiqul: "/images/artisans/pottery-cover.jpg",
  shamima: "/images/artisans/jamdani-cover.jpg",
  kamrul: "/images/artisans/bamboo-cover.jpg",
  kantha: "/images/artisans/kantha-cover.jpg",
  terracotta: "/images/artisans/terracotta-cover.jpg",
} as const;

export const ARTISAN_COVER_LIST = [
  ARTISAN_COVER_IMAGES.rafiqul,
  ARTISAN_COVER_IMAGES.shamima,
  ARTISAN_COVER_IMAGES.kamrul,
  ARTISAN_COVER_IMAGES.kantha,
  ARTISAN_COVER_IMAGES.terracotta,
] as const;

export function resolveArtisanCover(
  url?: string | null,
  category?: string,
  nameOrHeadline?: string,
  fallbackIndex = 0,
): string {
  if (!isInvalidOrPlaceholderImageUrl(url)) {
    return url!.trim();
  }
  const haystack = `${category || ""} ${nameOrHeadline || ""}`.toLowerCase();
  if (
    haystack.includes("bamboo") ||
    haystack.includes("cane") ||
    haystack.includes("kamrul") ||
    haystack.includes("sylhet bet")
  ) {
    return ARTISAN_COVER_IMAGES.kamrul;
  }
  if (
    haystack.includes("jamdani") ||
    haystack.includes("handloom") ||
    haystack.includes("tant") ||
    haystack.includes("shamima")
  ) {
    return ARTISAN_COVER_IMAGES.shamima;
  }
  if (
    haystack.includes("nakshi") ||
    haystack.includes("kantha") ||
    haystack.includes("embroid") ||
    haystack.includes("farjana")
  ) {
    return ARTISAN_COVER_IMAGES.kantha;
  }
  if (
    haystack.includes("pottery") ||
    haystack.includes("terracotta") ||
    haystack.includes("clay") ||
    haystack.includes("rafiqul") ||
    haystack.includes("matir chhoa")
  ) {
    return ARTISAN_COVER_IMAGES.rafiqul;
  }
  return ARTISAN_COVER_LIST[fallbackIndex % ARTISAN_COVER_LIST.length];
}

const BROKEN_IMAGE_HOSTS = [
  "example.com",
  "placehold.co",
  "via.placeholder.com",
  "dummyimage.com",
  "/placeholder.jpg",
];

export function isInvalidOrPlaceholderImageUrl(url?: string | null): boolean {
  if (!url || typeof url !== "string") return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  return BROKEN_IMAGE_HOSTS.some((host) => trimmed.toLowerCase().includes(host));
}

export function getFallbackProductImage(
  category?: string,
  title?: string,
): string {
  const haystack = `${category || ""} ${title || ""}`.toLowerCase();

  if (
    haystack.includes("pottery") ||
    haystack.includes("terracotta") ||
    haystack.includes("clay") ||
    haystack.includes("ceramic")
  ) {
    return PRODUCT_LOCAL_IMAGES.pottery;
  }
  if (
    haystack.includes("jamdani") ||
    haystack.includes("handloom") ||
    haystack.includes("saree") ||
    haystack.includes("silk") ||
    haystack.includes("muslin") ||
    haystack.includes("weaving") ||
    haystack.includes("textile")
  ) {
    return PRODUCT_LOCAL_IMAGES.jamdani;
  }
  if (
    haystack.includes("bamboo") ||
    haystack.includes("cane") ||
    haystack.includes("rattan") ||
    haystack.includes("pati") ||
    haystack.includes("basket")
  ) {
    return PRODUCT_LOCAL_IMAGES.bamboo;
  }
  if (
    haystack.includes("kantha") ||
    haystack.includes("embroid") ||
    haystack.includes("quilt")
  ) {
    return PRODUCT_LOCAL_IMAGES.kantha;
  }
  if (haystack.includes("wood") || haystack.includes("carv")) {
    return PRODUCT_LOCAL_IMAGES.wood;
  }
  if (
    haystack.includes("brass") ||
    haystack.includes("metal") ||
    haystack.includes("copper") ||
    haystack.includes("jewelry")
  ) {
    return PRODUCT_LOCAL_IMAGES.brass;
  }
  if (
    haystack.includes("jute") ||
    haystack.includes("leather") ||
    haystack.includes("bag") ||
    haystack.includes("tote")
  ) {
    return PRODUCT_LOCAL_IMAGES.jute;
  }
  if (
    haystack.includes("rickshaw") ||
    haystack.includes("paint") ||
    haystack.includes("art") ||
    haystack.includes("alpana")
  ) {
    return PRODUCT_LOCAL_IMAGES.rickshaw;
  }

  return PRODUCT_LOCAL_IMAGES.pottery;
}

export function resolveProductImage(
  url?: string | null,
  category?: string,
  title?: string,
): string {
  if (isInvalidOrPlaceholderImageUrl(url)) {
    return getFallbackProductImage(category, title);
  }
  return url!.trim();
}

export function getFallbackServiceImage(
  slug?: string,
  name?: string,
): string {
  if (slug && SERVICE_LOCAL_IMAGES[slug]) {
    return SERVICE_LOCAL_IMAGES[slug];
  }

  const haystack = `${slug || ""} ${name || ""}`.toLowerCase();

  if (
    haystack.includes("textile") ||
    haystack.includes("weaving") ||
    haystack.includes("jamdani") ||
    haystack.includes("saree")
  ) {
    return SERVICE_LOCAL_IMAGES["textiles-weaving"];
  }
  if (
    haystack.includes("pottery") ||
    haystack.includes("ceramic") ||
    haystack.includes("terracotta") ||
    haystack.includes("clay")
  ) {
    return SERVICE_LOCAL_IMAGES["pottery-ceramics"];
  }
  if (
    haystack.includes("embroid") ||
    haystack.includes("needle") ||
    haystack.includes("kantha") ||
    haystack.includes("stitch")
  ) {
    return SERVICE_LOCAL_IMAGES["embroidery-needlework"];
  }
  if (
    haystack.includes("wood") ||
    haystack.includes("furniture") ||
    haystack.includes("bamboo") ||
    haystack.includes("cane")
  ) {
    return SERVICE_LOCAL_IMAGES["woodcraft-furniture"];
  }
  if (haystack.includes("jewelry") || haystack.includes("accessor")) {
    return SERVICE_LOCAL_IMAGES["jewelry-accessories"];
  }
  if (haystack.includes("leather") || haystack.includes("jute")) {
    return SERVICE_LOCAL_IMAGES["leather-jute-craft"];
  }
  if (
    haystack.includes("paint") ||
    haystack.includes("rickshaw") ||
    haystack.includes("art")
  ) {
    return SERVICE_LOCAL_IMAGES["painting-art"];
  }
  if (
    haystack.includes("digital") ||
    haystack.includes("design") ||
    haystack.includes("logo")
  ) {
    return SERVICE_LOCAL_IMAGES["digital-design-services"];
  }

  return SERVICE_LOCAL_IMAGES["textiles-weaving"];
}

export function resolveServiceImage(
  url?: string | null,
  slug?: string,
  name?: string,
): string {
  if (isInvalidOrPlaceholderImageUrl(url)) {
    return getFallbackServiceImage(slug, name);
  }
  return url!.trim();
}
