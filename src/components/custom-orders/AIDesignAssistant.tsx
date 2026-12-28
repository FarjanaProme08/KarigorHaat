"use client";

import { useState } from "react";
import { Sparkles, Loader2, Download, X, Wand2 } from "lucide-react";
import Image from "next/image";

interface GeneratedImage {
  prompt: string;
  url: string;
  timestamp: number;
}

interface AIDesignAssistantProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AIDesignAssistant({
  isOpen,
  onClose,
}: AIDesignAssistantProps) {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError("Please enter a design description");
      return;
    }

    setIsGenerating(true);
    setError(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 180000); // 3 minutes timeout

    try {
      // Encode the prompt for URL
      const encodedPrompt = encodeURIComponent(prompt.trim());
      console.log("Encoded Prompt:", encodedPrompt);

      const imageUrl = `https://image.pollinations.ai/prompt/{"${encodedPrompt}"}`;
      console.log("Image URL:", imageUrl);

      // Fetch the image with proper error handling
      const response = await fetch(imageUrl, {
        method: "GET",
        signal: controller.signal,
        headers: {
          Accept: "image/*",
        },
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(
          `Failed to generate image: ${response.status} ${response.statusText}`
        );
      }

      // Check if the response is actually an image
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.startsWith("image/")) {
        throw new Error(
          "Invalid response: Expected an image but received " + contentType
        );
      }

      console.log("Image generated successfully");

      // Verify the image can be loaded by creating an Image object
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      await new Promise<void>((resolve, reject) => {
        const img = document.createElement("img");
        img.onload = () => {
          URL.revokeObjectURL(objectUrl); // Clean up
          resolve();
        };
        img.onerror = () => {
          URL.revokeObjectURL(objectUrl); // Clean up
          reject(new Error("Failed to load the generated image"));
        };
        img.src = objectUrl;
      });

      // Add to generated images (use the original URL, not the blob URL)
      const newImage: GeneratedImage = {
        prompt: prompt.trim(),
        url: imageUrl,
        timestamp: Date.now(),
      };

      setGeneratedImages((prev) => [newImage, ...prev]);
      setPrompt(""); // Clear the prompt after successful generation
    } catch (err: any) {
      clearTimeout(timeoutId);

      if (err.name === "AbortError") {
        setError(
          "Image generation timed out after 90 seconds. Please try a simpler prompt or try again."
        );
      } else {
        console.error("Image generation error:", err);
        setError(err.message || "Failed to generate image. Please try again.");
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = async (imageUrl: string, prompt: string) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ai-design-${prompt
        .substring(0, 20)
        .replace(/\s+/g, "-")}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download image:", err);
    }
  };

  const removeImage = (timestamp: number) => {
    setGeneratedImages((prev) =>
      prev.filter((img) => img.timestamp !== timestamp)
    );
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="sticky top-0 bg-linear-to-r from-purple-600 to-pink-600 px-6 py-4 flex items-center justify-between rounded-t-2xl">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">
                  AI Design Assistant
                </h2>
                <p className="text-sm text-white/90">
                  Powered by Pollinations AI
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="h-6 w-6 text-white" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Input Section */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="ai-prompt"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Describe your design idea
                </label>
                <textarea
                  id="ai-prompt"
                  value={prompt}
                  onChange={(e) => {
                    setPrompt(e.target.value);
                    setError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && e.ctrlKey && !isGenerating) {
                      handleGenerate();
                    }
                  }}
                  rows={4}
                  className="w-full px-4 py-3 border border-purple-300 rounded-lg bg-white text-black focus:text-black placeholder:text-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all resize-none"
                  placeholder="e.g., A traditional Bengali Nakshi Kantha with colorful floral patterns and geometric designs"
                  disabled={isGenerating}
                />
                <p className="text-xs text-gray-500 mt-1">
                  💡 Tip: Press Ctrl+Enter to generate quickly
                </p>
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {/* Generate Button */}
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating || !prompt.trim()}
                className="w-full px-6 py-3 bg-linear-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-lg hover:from-purple-700 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Generating... (This may take up to 1 minute)
                  </>
                ) : (
                  <>
                    <Wand2 className="h-5 w-5" />
                    Generate Design Preview
                  </>
                )}
              </button>

              {/* Info Banner */}
              {isGenerating && (
                <div className="bg-blue-50 border border-blue-200 text-blue-800 px-4 py-3 rounded-lg text-sm flex items-start gap-2">
                  <Loader2 className="h-5 w-5 animate-spin shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium">Please wait...</p>
                    <p className="text-xs mt-1">
                      The AI is generating your design. This free service may
                      take up to 1 minute. Please be patient.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Generated Images Gallery */}
            {generatedImages.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-3">
                  Generated Designs ({generatedImages.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {generatedImages.map((image) => (
                    <div
                      key={image.timestamp}
                      className="relative group bg-white rounded-lg border-2 border-gray-200 overflow-hidden shadow-md hover:shadow-xl transition-all"
                    >
                      {/* Image */}
                      <div className="relative w-full aspect-square">
                        <Image
                          src={image.url}
                          alt={image.prompt}
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 100vw, 40vw"
                        />
                      </div>

                      {/* Overlay with actions */}
                      <div className="absolute inset-0 bg-linear-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="absolute bottom-0 left-0 right-0 p-4">
                          <p className="text-white text-sm font-medium mb-2 line-clamp-2">
                            {image.prompt}
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleDownload(image.url, image.prompt)
                              }
                              className="flex-1 px-3 py-2 bg-white/90 hover:bg-white text-gray-900 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-1"
                            >
                              <Download className="h-4 w-4" />
                              Download
                            </button>
                            <button
                              type="button"
                              onClick={() => removeImage(image.timestamp)}
                              className="px-3 py-2 bg-red-500/90 hover:bg-red-600 text-white text-sm font-medium rounded-lg transition-colors"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
