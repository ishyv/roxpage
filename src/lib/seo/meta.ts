export type PageMeta = {
	title: string;
	description: string;
	ogImage: string;
	ogType?: string;
	ogUrl?: string;
	twitterCard?: 'summary_large_image' | 'summary';
};

export const SITE_URL = 'https://roxxannexp.com';

export const DEFAULT_PAGE_META: PageMeta = {
	title: 'Rox | VTuber',
	description: 'Just your everyday Rox.',
	ogImage: `${SITE_URL}/rox_page_assets/main_banner.webp`,
	ogType: 'website',
	twitterCard: 'summary_large_image',
	ogUrl: SITE_URL
};

export function toAbsoluteUrl(value: string, origin: string): string {
	if (/^https?:\/\//i.test(value)) return value;
	return new URL(value, origin).toString();
}
