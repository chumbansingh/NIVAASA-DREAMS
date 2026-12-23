import { checkedPhone, checkedEmail } from './businessApi.js';
import { ApiError } from './api.js';
export function profilePayload(values) {
  const full_name = values.full_name.trim();
  if (!full_name || full_name.length > 100) throw new ApiError('Enter your full name (maximum 100 characters).',400);
  return { full_name, phone: checkedPhone(values.phone), gender: values.gender || null,
    bio: values.bio.trim() || null, location: values.location.trim() || null, profile_photo: values.profile_photo || null };
}
export function emailPayload(email, current_password) {
  return { email: checkedEmail(email), current_password };
}
// Convert uploaded raster photographs to a small, bounded JPEG; never upload the original.
export async function prepareProfilePhoto(file) {
  if (!file || !['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error('Choose a JPEG, PNG or WebP image up to 5 MB.');
  const image = await createImageBitmap(file);
  try {
    if (!image.width || !image.height || image.width * image.height > 25000000) throw new Error('Choose a smaller image (maximum 25 megapixels).');
    const size = Math.min(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Image processing is not supported in this browser.');
    context.fillStyle = '#fff'; context.fillRect(0,0,256,256);
    context.drawImage(image, (image.width-size)/2, (image.height-size)/2, size,size,0,0,256,256);
    for (const quality of [0.85,0.72,0.55,0.4]) {
      const result = canvas.toDataURL('image/jpeg',quality);
      if (result.startsWith('data:image/jpeg;base64,') && result.length <= 60023) return result;
    }
    throw new Error('Image could not be compressed. Choose a simpler photograph.');
  } finally { image.close(); }
}
