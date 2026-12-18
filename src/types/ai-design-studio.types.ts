/**
 * AI Design Studio Types
 * Type definitions for the AI-powered design customization feature
 */

import type { DesignAction, ProductTemplate } from "@/lib/design-utils";

// ========================================
// Chat Types
// ========================================

export type MessageRole = "user" | "assistant" | "system";

export interface ChatMessage {
    id: string;
    role: MessageRole;
    content: string;
    timestamp: Date;
    designAction?: DesignAction;
    isLoading?: boolean;
    error?: string;
}

export interface ConversationContext {
    role: string;
    message: string;
}

// ========================================
// Design Intent Types
// ========================================

export interface DesignIntent {
    action: "updateLayer" | "uploadDesign" | "clarify" | "updateMultiple" | "generateImage";
    layer?: "base" | "stitching" | "border";
    property?: "fill" | "stroke" | "pattern" | "opacity";
    value?: string | number;
    changes?: LayerChange[];
    message: string;
    clarificationNeeded?: boolean;
    suggestedReplies?: string[];
    imagePrompt?: string;
}

export interface LayerChange {
    layer: "base" | "stitching" | "border";
    property: string;
    value: string | number;
}

// ========================================
// Image Generation Types
// ========================================

export interface GeneratedImage {
    id: string;
    url: string;
    prompt: string;
    productType: string;
    timestamp: Date;
    status: "generating" | "completed" | "failed";
    error?: string;
}

export interface ImageGenerationRequest {
    productType: string;
    designDescription: string;
    colors?: {
        base?: string;
        stitching?: string;
        border?: string;
    };
    style?: string;
}

export interface ImageGenerationResponse {
    success: boolean;
    image?: GeneratedImage;
    error?: string;
}

// ========================================
// Chat State Types
// ========================================

export interface ChatState {
    messages: ChatMessage[];
    isLoading: boolean;
    error: string | null;
    selectedProductId: string;
    conversationHistory: ConversationContext[];
}

// ========================================
// Component Props Types
// ========================================

export interface ProductSelectorProps {
    selectedProductId: string;
    onProductSelect: (productId: string) => void;
    products: ProductTemplate[];
}

export interface AIChatProps {
    messages: ChatMessage[];
    isLoading: boolean;
    onSendMessage: (message: string) => void;
    suggestedCommands?: string[];
}

export interface DesignPreviewProps {
    generatedImages: GeneratedImage[];
    isGenerating: boolean;
    onDownload?: (imageId: string) => void;
    onRegenerate?: () => void;
}

export interface ColorReferenceProps {
    showOnlyTraditional?: boolean;
    onColorSelect?: (hex: string, name: string) => void;
}

// ========================================
// API Response Types
// ========================================

export interface DesignIntentAPIResponse {
    success: boolean;
    data?: {
        action: DesignAction;
        userId: string;
    };
    error?: string;
    message?: string;
}

export interface GenerateDesignAPIResponse {
    success: boolean;
    data?: {
        imageUrl: string;
        prompt: string;
        generationId: string;
    };
    error?: string;
    message?: string;
}
