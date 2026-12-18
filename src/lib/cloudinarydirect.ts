// lib/cloudinarydirect.ts
import { v2 as cloudinary } from "cloudinary";

// Support both naming conventions for API Secret
const apiSecret =
  process.env.CLOUDINARY_API_SECRET || process.env.CLOUDINARY_APISECRET;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: apiSecret,
});

export default cloudinary;
