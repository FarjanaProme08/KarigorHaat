import { v2 as cloudinary } from "cloudinary";

// Support both configuration methods
if (process.env.CLOUDINARY_URL) {
    // Method 1: Use CLOUDINARY_URL (format: cloudinary://api_key:api_secret@cloud_name)
    cloudinary.config(process.env.CLOUDINARY_URL);
} else {
    // Method 2: Use individual credentials
    // Support both naming conventions for API Secret
    const apiSecret = process.env.CLOUDINARY_APISECRET || process.env.CLOUDINARY_API_SECRET;

    if (apiSecret) {
        cloudinary.config({
            cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
            api_key: process.env.CLOUDINARY_API_KEY,
            api_secret: apiSecret,
        });
    }
}

export interface CloudinaryUploadResult {
    public_id: string;
    secure_url: string;
    width: number;
    height: number;
    format: string;
    resource_type: string;
    created_at: string;
    bytes: number;
}

export interface ImageUploadOptions {
    folder?: string;
    transformation?: string;
    format?: string;
    quality?: string | number;
}

export async function uploadToCloudinary(
    file: File | Buffer,
    options: ImageUploadOptions = {}
): Promise<CloudinaryUploadResult> {
    const {
        folder = "portfolios",
        format,
        quality,
    } = options;

    try {
        let buffer: Buffer;

        if (file instanceof File) {
            const arrayBuffer = await file.arrayBuffer();
            buffer = Buffer.from(arrayBuffer);
        } else {
            buffer = file;
        }

        return new Promise((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
                {
                    folder,
                    format,
                    quality,
                    resource_type: "image",
                },
                (error, result) => {
                    if (error) {
                        console.error("Cloudinary upload stream error:", error);
                        reject(error);
                    } else {
                        resolve(result as CloudinaryUploadResult);
                    }
                }
            );

            uploadStream.end(buffer);
        });
    } catch (error) {
        console.error("Cloudinary upload error:", error);
        if (!process.env.CLOUDINARY_CLOUD_NAME) {
            console.error("Cloudinary Cloud Name is missing in environment variables.");
        }
        throw new Error("Failed to upload image to Cloudinary");
    }
}

export async function uploadMultipleImages(
    files: File[],
    options: ImageUploadOptions = {}
): Promise<CloudinaryUploadResult[]> {
    const uploadPromises = files.map((file) => uploadToCloudinary(file, options));
    return Promise.all(uploadPromises);
}

export async function deleteFromCloudinary(publicId: string): Promise<void> {
    try {
        await cloudinary.uploader.destroy(publicId);
    } catch (error) {
        console.error("Cloudinary delete error:", error);
        throw new Error("Failed to delete image from Cloudinary");
    }
}

export function getOptimizedImageUrl(
    publicId: string,
    options: {
        width?: number;
        height?: number;
        crop?: string;
        quality?: string | number;
        format?: string;
    } = {}
): string {
    const {
        width,
        height,
        crop = "fill",
        quality = "auto",
        format = "auto",
    } = options;

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || 'dcdj4uba1';

    // Build transformation string manually
    const transformations: string[] = [];

    if (width) transformations.push(`w_${width}`);
    if (height) transformations.push(`h_${height}`);
    if (crop && (width || height)) transformations.push(`c_${crop}`);
    if (quality !== 'auto') transformations.push(`q_${quality}`);
    if (format !== 'auto') transformations.push(`f_${format}`);

    const transformStr = transformations.length > 0 ? transformations.join(',') + '/' : '';

    return `https://res.cloudinary.com/${cloudName}/image/upload/${transformStr}${publicId}`;
}

// Generate thumbnail and medium-sized versions
// Note: Updated to preserve original image quality without any optimization
// Constructing URLs manually to avoid api_secret requirement
export function generateImageVariants(publicId: string) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME || 'dcdj4uba1';

    return {
        original: `https://res.cloudinary.com/${cloudName}/image/upload/${publicId}`,
        thumbnail: `https://res.cloudinary.com/${cloudName}/image/upload/w_300,h_300,c_fill/${publicId}`,
        medium: `https://res.cloudinary.com/${cloudName}/image/upload/${publicId}`,
    };
}
