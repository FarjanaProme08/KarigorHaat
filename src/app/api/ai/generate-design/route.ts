import { NextRequest } from "next/server";
import { requireAuth, errorResponse, successResponse } from "@/lib/api-utils";
import { buildImagePrompt } from "@/lib/ai-design-studio/prompt-builder";
import type { ImageGenerationRequest } from "@/types/ai-design-studio.types";

/**
 * Pollinations.AI - Free Image Generation API
 * Completely free, no API key required!
 * 
 * URL format: https://image.pollinations.ai/prompt/{encoded_prompt}
 * Optional params: width, height, seed, nologo
 */
const POLLINATIONS_BASE_URL = "https://image.pollinations.ai/prompt";

/**
 * Generate image URL using Pollinations.AI
 */
function generatePollinationsUrl(
    prompt: string,
    options: {
        width?: number;
        height?: number;
        seed?: number;
    } = {}
): string {
    const {
        width = 800,
        height = 800,
        seed,
    } = options;

    // URL encode the prompt
    const encodedPrompt = encodeURIComponent(prompt);

    // Build query parameters
    const params = new URLSearchParams({
        width: width.toString(),
        height: height.toString(),
        nologo: "true",
    });

    // Add optional seed for reproducibility
    if (seed) {
        params.append("seed", seed.toString());
    }

    return `${POLLINATIONS_BASE_URL}/${encodedPrompt}?${params.toString()}`;
}

/**
 * POST /api/ai/generate-design
 * Generate customized product design images using Pollinations.AI
 * This is a FREE API - no API key required!
 */
export async function POST(request: NextRequest) {
    try {
        const session = await requireAuth(request);

        const body: ImageGenerationRequest = await request.json();
        const { productType, designDescription, colors, style } = body;

        // Validate required fields
        if (!productType || !designDescription) {
            return errorResponse(
                "Product type and design description are required",
                400
            );
        }

        // Build the detailed prompt for image generation
        const prompt = buildImagePrompt({
            productType,
            designDescription,
            colors,
            style,
        });

        // Generate unique seed for this request
        const seed = Math.floor(Math.random() * 1000000);

        // Generate the Pollinations.AI image URL
        // The image will be generated when the URL is accessed by the client
        const imageUrl = generatePollinationsUrl(prompt, {
            width: 800,
            height: 800,
            seed,
        });

        return successResponse(
            {
                imageUrl,
                prompt,
                generationId: `gen_${Date.now()}_${seed}`,
                provider: "pollinations.ai",
            },
            "Design image generated successfully"
        );
    } catch (error: any) {
        console.error("Design generation error:", error);

        return errorResponse(
            error.message || "Failed to generate design",
            500
        );
    }
}
