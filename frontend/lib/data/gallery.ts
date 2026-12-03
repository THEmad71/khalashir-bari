export interface GalleryPhoto {
  id: string;
  src: string;
  title: string;
  date: string;
}

// Add real organization photos here.
// Keep the newest photos at the top.

export const GALLERY_PHOTOS: readonly GalleryPhoto[] = [
  // Example:
  //
  {
  id: "photo-001",
  src: "/images/gallery/photo-001.webp",
  title: "মসজিদের সামনে দানবাক্স স্থাপন",
  date: "2026-12-01",
 },
   {
  id: "photo-002",
  src: "/images/gallery/photo-002.webp",
  title: "মসজিদের সামনে দানবাক্স স্থাপন",
  date: "2026-12-01",
 },
   {
  id: "photo-003",
  src: "/images/gallery/photo-003.webp",
  title: "মসজিদের সামনে দানবাক্স স্থাপন",
  date: "2026-12-01",
 },
];
