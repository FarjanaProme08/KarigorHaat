/**
 * Design Utilities for AI-Powered Smart Design Studio
 * Handles color conversion, Bengali language support, and traditional handicraft patterns
 */

// ========================================
// Color Name to Hex Mapping
// ========================================

interface ColorMapping {
    en: string;
    bn: string;
    hex: string;
    traditional?: boolean; // if commonly used in traditional Bengali crafts
}

export const COLORS: ColorMapping[] = [
    // Primary Colors
    { en: "red", bn: "লাল", hex: "#FF0000", traditional: true },
    { en: "blue", bn: "নীল", hex: "#0000FF", traditional: true },
    { en: "green", bn: "সবুজ", hex: "#00FF00", traditional: true },
    { en: "yellow", bn: "হলুদ", hex: "#FFFF00", traditional: true },
    { en: "white", bn: "সাদা", hex: "#FFFFFF", traditional: true },
    { en: "black", bn: "কালো", hex: "#000000", traditional: true },

    // Traditional Bengali Craft Colors
    { en: "golden", bn: "সোনালী", hex: "#FFD700", traditional: true },
    { en: "maroon", bn: "মেরুন", hex: "#800000", traditional: true },
    { en: "deep red", bn: "গাঢ় লাল", hex: "#8B0000", traditional: true },
    { en: "saffron", bn: "গেরুয়া", hex: "#FF9933", traditional: true },
    { en: "crimson", bn: "টকটকে লাল", hex: "#DC143C", traditional: true },
    { en: "navy blue", bn: "নেভি ব্লু", hex: "#000080", traditional: true },
    { en: "sky blue", bn: "আকাশী নীল", hex: "#87CEEB", traditional: false },
    { en: "brown", bn: "বাদামী", hex: "#A52A2A", traditional: true },
    { en: "orange", bn: "কমলা", hex: "#FFA500", traditional: true },
    { en: "purple", bn: "বেগুনী", hex: "#800080", traditional: true },
    { en: "pink", bn: "গোলাপী", hex: "#FFC0CB", traditional: false },
    { en: "cream", bn: "ক্রিম", hex: "#FFFDD0", traditional: true },
    { en: "beige", bn: "বেইজ", hex: "#F5F5DC", traditional: true },
    { en: "terracotta", bn: "পোড়ামাটি রঙ", hex: "#E2725B", traditional: true },

    // Color Modifiers (light/dark)
    { en: "light red", bn: "হালকা লাল", hex: "#FF6666", traditional: false },
    { en: "dark red", bn: "গাঢ় লাল", hex: "#8B0000", traditional: true },
    { en: "light blue", bn: "হালকা নীল", hex: "#ADD8E6", traditional: false },
    { en: "dark blue", bn: "গাঢ় নীল", hex: "#00008B", traditional: true },
    { en: "light green", bn: "হালকা সবুজ", hex: "#90EE90", traditional: false },
    { en: "dark green", bn: "গাঢ় সবুজ", hex: "#006400", traditional: true },
];

/**
 * Convert color name to hex code
 * Supports both English and Bengali names
 */
export function colorNameToHex(
    colorName: string,
    preferTraditional: boolean = false
): string | null {
    const normalized = colorName.toLowerCase().trim();

    // Find exact match
    const color = COLORS.find(
        (c) => c.en.toLowerCase() === normalized || c.bn === colorName
    );

    if (color) return color.hex;

    // Try partial match for multi-word colors
    const partialMatch = COLORS.find(
        (c) =>
            c.en.toLowerCase().includes(normalized) ||
            (c.bn && colorName.includes(c.bn))
    );

    if (partialMatch) {
        // If preferring traditional and multiple matches, prioritize traditional
        if (preferTraditional && partialMatch.traditional) {
            return partialMatch.hex;
        }
        return partialMatch.hex;
    }

    return null;
}

/**
 * Convert hex code to color name
 * Returns name in specified language
 */
export function hexToColorName(
    hex: string,
    language: "en" | "bn" = "en"
): string | null {
    const normalized = hex.toUpperCase();
    const color = COLORS.find((c) => c.hex.toUpperCase() === normalized);
    return color ? (language === "bn" ? color.bn : color.en) : null;
}

/**
 * Get all traditional colors (commonly used in Bengali handicrafts)
 */
export function getTraditionalColors(): ColorMapping[] {
    return COLORS.filter((c) => c.traditional);
}

// ========================================
// Product-Specific Templates
// ========================================

export interface ProductTemplate {
    id: string;
    name: { en: string; bn: string };
    category: "textile" | "terracotta" | "wall-art";
    defaultLayers: {
        base: { fill: string; label: { en: string; bn: string } };
        stitching: { fill: string; label: { en: string; bn: string } };
        border: { fill: string; label: { en: string; bn: string } };
    };
    canvasSize: { width: number; height: number };
    maskShape?: string; // SVG path for clipping
}

export const PRODUCT_TEMPLATES: ProductTemplate[] = [
    {
        id: "nakshi-kantha",
        name: { en: "Nakshi Kantha", bn: "নকশি কাঁথা" },
        category: "textile",
        defaultLayers: {
            base: { fill: "#FFFDD0", label: { en: "Fabric Base", bn: "কাপড়ের বেস" } },
            stitching: { fill: "#FF0000", label: { en: "Embroidery/Stitching", bn: "সেলাই" } },
            border: { fill: "#FFD700", label: { en: "Border", bn: "বর্ডার" } },
        },
        canvasSize: { width: 600, height: 600 },
    },
    {
        id: "jamdani-saree",
        name: { en: "Jamdani Saree", bn: "জামদানি শাড়ি" },
        category: "textile",
        defaultLayers: {
            base: { fill: "#FFFFFF", label: { en: "Saree Fabric", bn: "শাড়ির কাপড়" } },
            stitching: { fill: "#FFD700", label: { en: "Jamdani Weave", bn: "জামদানি বুনন" } },
            border: { fill: "#800000", label: { en: "Anchal/Border", bn: "আঁচল" } },
        },
        canvasSize: { width: 800, height: 600 },
    },
    {
        id: "shokher-hari",
        name: { en: "Shokher Hari (Clay Doll)", bn: "শখের হাড়ি" },
        category: "terracotta",
        defaultLayers: {
            base: { fill: "#E2725B", label: { en: "Clay Base", bn: "মাটির বেস" } },
            stitching: { fill: "#FFFF00", label: { en: "Painted Design", bn: "আঁকা ডিজাইন" } },
            border: { fill: "#FF0000", label: { en: "Border/Trim", bn: "বর্ডার" } },
        },
        canvasSize: { width: 500, height: 500 },
    },
];

/**
 * Get product template by ID
 */
export function getProductTemplate(id: string): ProductTemplate | null {
    return PRODUCT_TEMPLATES.find((t) => t.id === id) || null;
}

/**
 * Get all templates for a category
 */
export function getTemplatesByCategory(
    category: "textile" | "terracotta" | "wall-art"
): ProductTemplate[] {
    return PRODUCT_TEMPLATES.filter((t) => t.category === category);
}

// ========================================
// Design Action Types
// ========================================

export interface DesignAction {
    action: "updateLayer" | "uploadDesign" | "clarify" | "updateMultiple";
    layer?: "base" | "stitching" | "border";
    property?: "fill" | "stroke" | "pattern" | "opacity";
    value?: string | number;
    changes?: {
        layer: "base" | "stitching" | "border";
        property: string;
        value: string | number;
    }[];
    message: string; // AI's response to user
    clarificationNeeded?: boolean;
    suggestedReplies?: string[];
}

/**
 * Validate hex color format
 */
export function isValidHexColor(hex: string): boolean {
    return /^#[0-9A-F]{6}$/i.test(hex);
}

/**
 * Adjust color brightness (for "make it lighter/darker" commands)
 */
export function adjustColorBrightness(hex: string, percent: number): string {
    // Convert hex to RGB
    const num = parseInt(hex.replace("#", ""), 16);
    const r = (num >> 16) & 0xff;
    const g = (num >> 8) & 0xff;
    const b = num & 0xff;

    // Adjust brightness
    const adjust = (val: number) => {
        const adjusted = Math.round(val + (255 - val) * (percent / 100));
        return Math.max(0, Math.min(255, adjusted));
    };

    const newR = adjust(r);
    const newG = adjust(g);
    const newB = adjust(b);

    // Convert back to hex
    return `#${((newR << 16) | (newG << 8) | newB).toString(16).padStart(6, "0").toUpperCase()}`;
}

/**
 * Generate human-readable design specification for artisans
 */
export function generateDesignSpec(
    designState: any,
    productTemplate: ProductTemplate
): string {
    const { layers } = designState;

    let spec = `Product: ${productTemplate.name.en} (${productTemplate.name.bn})\n\n`;
    spec += "Design Specifications:\n";
    spec += "======================\n\n";

    layers.forEach((layer: any) => {
        const layerConfig = productTemplate.defaultLayers[layer.name as keyof typeof productTemplate.defaultLayers];
        spec += `${layer.name.toUpperCase()} LAYER:\n`;
        spec += `  Label: ${layerConfig.label.en} (${layerConfig.label.bn})\n`;
        if (layer.fill) {
            const colorName = hexToColorName(layer.fill, "en");
            spec += `  Color: ${layer.fill} ${colorName ? `(${colorName})` : ""}\n`;
        }
        if (layer.stroke) {
            spec += `  Outline Color: ${layer.stroke}\n`;
            spec += `  Outline Width: ${layer.strokeWidth || 1}px\n`;
        }
        if (layer.opacity) {
            spec += `  Opacity: ${Math.round(layer.opacity * 100)}%\n`;
        }
        spec += "\n";
    });

    if (designState.uploadedDesigns && designState.uploadedDesigns.length > 0) {
        spec += "CUSTOM DESIGNS:\n";
        designState.uploadedDesigns.forEach((design: any, index: number) => {
            spec += `  Design ${index + 1}:\n`;
            spec += `    File: ${design.url}\n`;
            spec += `    Position: (${design.position.x}, ${design.position.y})\n`;
            spec += `    Scale: ${Math.round(design.scale * 100)}%\n`;
            spec += `    Rotation: ${design.rotation}°\n\n`;
        });
    }

    return spec;
}
