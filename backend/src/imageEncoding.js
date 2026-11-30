import sharp from 'sharp';

export const photoWidths = [160, 320, 480, 720, 1080];
export const uploadVariantPrefix = '/api/uploads/responsive-v1';

export function encodePhoto(source, width) {
  return sharp(source, { limitInputPixels: 24_000_000 })
    .autoOrient()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });
}
