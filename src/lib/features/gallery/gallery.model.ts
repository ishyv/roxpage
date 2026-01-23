export interface GalleryItem {
  id: number;
  src?: string;
  alt: string;
  caption?: string;
  size?: "small" | "medium-h" | "medium-v" | "large";
}

export interface GalleryPreviewProps {
  items: GalleryItem[];
  maxItems?: number;
  class?: string;
}

export interface GalleryPageProps {
  items: GalleryItem[];
  title?: string;
  class?: string;
}
