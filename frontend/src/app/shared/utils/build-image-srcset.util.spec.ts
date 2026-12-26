import { describe, it, expect } from 'vitest';
import { environment } from '../../../environments/environment';
import { buildImageSrcset } from './build-image-srcset.util';

const UPLOADED = `${environment.supabaseUrl}/storage/v1/object/public/images/a b.png`;

describe('buildImageSrcset', () => {
  it('lists resized versions of an uploaded image', () => {
    const srcset = buildImageSrcset(UPLOADED, '/optimizer');
    expect(srcset).toContain(`/optimizer?url=${encodeURIComponent(UPLOADED)}&w=640&q=75 640w`);
  });

  it('returns null for images hosted elsewhere', () => {
    expect(buildImageSrcset('https://example.com/a.png', '/optimizer')).toBeNull();
  });

  it('returns null when no optimizer is configured', () => {
    expect(buildImageSrcset(UPLOADED, '')).toBeNull();
  });
});
