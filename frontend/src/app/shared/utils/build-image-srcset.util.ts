import { environment } from '../../../environments/environment';
import { IMAGE_OPTIMIZER } from '@shared/config/image.constants';

/**
 * Builds a `srcset` of resized versions of an uploaded image, or null when the image is hosted
 * elsewhere or no optimizer is available (local development).
 */
export function buildImageSrcset(
  src: string,
  optimizerPath: string = environment.imageOptimizerPath,
): string | null {
  if (!optimizerPath || !src.startsWith(environment.supabaseUrl)) return null;
  const url = encodeURIComponent(src);
  return IMAGE_OPTIMIZER.widths
    .map((width) => `${optimizerPath}?url=${url}&w=${width}&q=${IMAGE_OPTIMIZER.quality} ${width}w`)
    .join(', ');
}
