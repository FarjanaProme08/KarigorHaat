/**
 * Image Prompt Builder for AI Design Studio
 * Converts design intent into detailed image generation prompts
 */

import { getProductTemplate, hexToColorName } from "@/lib/design-utils";
import type { ImageGenerationRequest } from "@/types/ai-design-studio.types";

/**
 * Build a detailed prompt for image generation
 * Incorporates product context, colors, and cultural details
 */
export function buildImagePrompt(request: ImageGenerationRequest): string {
    const { productType, designDescription, colors, style } = request;
    const template = getProductTemplate(productType);

    // Base prompt structure
    let prompt = "";

    // Product-specific context
    if (template) {
        switch (productType) {
            case "nakshi-kantha":
                prompt = `A beautiful traditional Bengali Nakshi Kantha (নকশি কাঁথা), an embroidered quilt featuring intricate hand-stitched patterns. `;
                break;
            case "jamdani-saree":
                prompt = `An elegant traditional Bengali Jamdani saree (জামদানি শাড়ি), a fine muslin textile with intricate woven motifs. `;
                break;
            case "shokher-hari":
                prompt = `A decorative Bengali Shokher Hari (শখের হাড়ি), a traditional painted terracotta pot with vibrant folk art designs. `;
                break;
            default:
                prompt = `A traditional Bengali handicraft product. `;
        }
    }

    // Add color specifications
    if (colors) {
        const colorParts: string[] = [];

        if (colors.base) {
            const baseName = hexToColorName(colors.base, "en") || colors.base;
            colorParts.push(`${baseName} base/background`);
        }

        if (colors.stitching) {
            const stitchName = hexToColorName(colors.stitching, "en") || colors.stitching;
            colorParts.push(`${stitchName} embroidery/design elements`);
        }

        if (colors.border) {
            const borderName = hexToColorName(colors.border, "en") || colors.border;
            colorParts.push(`${borderName} border/trim`);
        }

        if (colorParts.length > 0) {
            prompt += `The design features ${colorParts.join(", ")}. `;
        }
    }

    // Add user's design description
    if (designDescription) {
        prompt += `${designDescription}. `;
    }

    // Add style specifications
    const styleGuide = style || "traditional Bengali folk art";
    prompt += `Style: ${styleGuide}. `;

    // Quality and detail specifications
    prompt += `High quality, detailed craftsmanship, authentic Bengali cultural elements, professional product photography, studio lighting, white background, sharp focus.`;

    return prompt;
}

/**
 * Extract colors from design action changes
 */
export function extractColorsFromChanges(
    changes: { layer: string; property: string; value: string | number }[]
): { base?: string; stitching?: string; border?: string } {
    const colors: { base?: string; stitching?: string; border?: string } = {};

    changes.forEach((change) => {
        if (change.property === "fill" && typeof change.value === "string") {
            switch (change.layer) {
                case "base":
                    colors.base = change.value;
                    break;
                case "stitching":
                    colors.stitching = change.value;
                    break;
                case "border":
                    colors.border = change.value;
                    break;
            }
        }
    });

    return colors;
}

/**
 * Generate a seed for consistent image regeneration
 */
export function generateSeed(): number {
    return Math.floor(Math.random() * 2147483647);
}
