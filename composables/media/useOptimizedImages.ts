import type { ImageModifiers } from "@nuxt/image";

/**
 * Composable for generating optimized image URLs using Nuxt Image
 * Provides helper functions for different image use cases
 */
export const useOptimizedImages = () => {
  const img = useImage();

  /**
   * Generate optimized URL for gallery images
   */
  const getGalleryImageUrl = (src: string, width?: number, height?: number) => {
    return img(src, { width, height }, { preset: "gallery" });
  };

  /**
   * Generate optimized URL for logo images
   */
  const getLogoImageUrl = (src: string, width?: number, height?: number) => {
    return img(src, { width, height }, { preset: "logo" });
  };

  /**
   * Generate optimized URL for icon images
   */
  const getIconImageUrl = (src: string, width?: number, height?: number) => {
    return img(src, { width, height }, { preset: "icon" });
  };

  /**
   * Generate optimized URL for thumbnail images
   */
  const getThumbnailImageUrl = (
    src: string,
    width?: number,
    height?: number,
  ) => {
    return img(src, { width, height }, { preset: "thumbnail" });
  };

  /**
   * Generate responsive srcset for images
   */
  const getResponsiveSrcset = (
    src: string,
    sizes: string,
    modifiers?: ImageModifiers,
  ) => {
    return img.getSizes(src, {
      sizes,
      preset: "gallery",
      modifiers,
    });
  };

  /**
   * Generate placeholder image URL
   */
  const getPlaceholderUrl = (src: string, width = 50, height = 50) => {
    return img(src, {
      width,
      height,
      quality: 50,
      blur: 5,
      format: "webp",
    });
  };

  return {
    img,
    getGalleryImageUrl,
    getLogoImageUrl,
    getIconImageUrl,
    getThumbnailImageUrl,
    getResponsiveSrcset,
    getPlaceholderUrl,
  };
};
