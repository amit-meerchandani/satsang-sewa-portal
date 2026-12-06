import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

/**
 * Extracts Cloudinary public_id from a secure_url so old photos can be deleted on replacement.
 * Example URL: https://res.cloudinary.com/<cloud>/image/upload/v123456/satsang-sewadars/abc.jpg
 * Extracted public_id: satsang-sewadars/abc
 */
export function extractCloudinaryPublicId(url?: string | null): string | null {
  if (!url || !url.includes('res.cloudinary.com')) return null;
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z0-9]+$/);
  return match ? match[1] : null;
}

export default cloudinary;