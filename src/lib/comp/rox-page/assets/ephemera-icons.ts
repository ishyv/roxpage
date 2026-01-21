/**
 * Literature-themed SVG motifs for the background ephemera layer.
 * All paths are normalized to a 24x24 viewBox.
 * TODO: add more art/drawing/paints motifs to this collection we going for cute/funny aesthetics
*/

export const EPHEMERA_MOTIFS = {
     bookmark: `<path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" fill="currentColor" stroke="none"/>`,
     openBook: `<path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2zM22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
     quill: `<path d="M20.24 12.24a6 6 0 00-8.49-8.49L5 10.5V19h8.5zM16 8l-6 6M9 18h1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
     paperclip: `<path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
     nib: `<path d="M12 2L9 8l1 4 2 2 2-2 1-4-3-6zM12 22v-8M9 22h6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
     fleuron: `<path d="M12 3c1.5 0 3 2 3 4.5S13.5 12 12 12s-3-2-3-4.5S10.5 3 12 3zM12 12c-1.5 0-3 2-3 4.5s1.5 4.5 3 4.5 3-2 3-4.5-1.5-4.5-3-4.5zM9 12c0-1.5-2-3-4.5-3S0 10.5 0 12s2 3 4.5 3 4.5-1.5 4.5-3zM15 12c0-1.5 2-3 4.5-3s4.5 1.5 4.5 3-2 3-4.5 3-4.5-1.5-4.5-3z" fill="currentColor" stroke="none" opacity="0.8"/>`,
     ribbon: `<path d="M4 15V9c0-2.21 1.79-4 4-4h8c2.21 0 4 1.79 4 4v6M12 5V2M12 12v3" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>`,
     seal: `<circle cx="12" cy="12" r="8" fill="currentColor" opacity="0.4"/>
         <path d="M12 7l1 4 4 1-4 1-1 4-1-4-4-1 4-1z" fill="white" opacity="0.6"/>`,
     tab: `<path d="M4 4h10l2 4v12H4z" fill="currentColor" stroke="none"/>`,
     inkDrop: `<path d="M12 2C9 5 7 8 7 11c0 2.76 2.24 5 5 5s5-2.24 5-5c0-3-2-6-5-9z" fill="currentColor" stroke="none"/>`,
     bracket: `<path d="M8 4H5v16h3M16 4h3v16h-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
     spine: `<rect x="8" y="4" width="8" height="16" rx="1" fill="none" stroke="currentColor" stroke-width="1.2"/>
          <path d="M10 8h4M10 12h4M10 16h4" stroke="currentColor" stroke-width="1"/>`
};

export type MotifKey = keyof typeof EPHEMERA_MOTIFS;
