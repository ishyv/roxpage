
import { galleryItems } from "$lib/generated/gallery.generated";

export const load = async () => {
    return { galleryItems };
};


// import { readdir } from 'node:fs/promises';
// import { join } from 'node:path';


// export const load = async () => {
//     const galleryPath = 'static/rox_page_assets/gallery';
//     let files: string[] = [];

//     try {
//         // Read directory, filter for images
//         const dirents = await readdir(galleryPath, { withFileTypes: true });
//         files = dirents
//             .filter(dirent => dirent.isFile() && /\.(jpg|jpeg|png|webp)$/i.test(dirent.name))
//             .map(dirent => dirent.name);
//     } catch (e) {
//         console.error('Failed to read gallery directory:', e);
//         return { galleryItems: [] };
//     }

//     const galleryItems = files.map((filename, index) => {
//         // Infer size from prefix
//         let size = 'small';
//         const lowerName = filename.toLowerCase();

//         if (lowerName.startsWith('lg_')) size = 'large';
//         else if (lowerName.startsWith('mdh_')) size = 'medium-h';
//         else if (lowerName.startsWith('mdv_')) size = 'medium-v';
//         else if (lowerName.startsWith('sm_')) size = 'small';

//         // Infer caption from filename (remove prefix and extension)
//         // e.g. mdh_rox_draw.jpg -> rox draw -> Rox Draw
//         let caption = filename.replace(/^(lg_|mdh_|mdv_|sm_)/i, '').replace(/\.[^/.]+$/, '').replace(/_/g, ' ');

//         // Capitalize words
//         caption = caption.replace(/\b\w/g, c => c.toUpperCase());

//         return {
//             id: index,
//             src: `/rox_page_assets/gallery/${filename}`,
//             alt: caption,
//             caption: caption,
//             size: size
//         };
//     });

//     return {
//         galleryItems
//     };
// };
