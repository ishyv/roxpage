/**
 * Clipboard utilities with toast feedback
 */
import { toast } from '$lib/comp/ui/Toast.svelte';

/**
 * Copy text to clipboard with feedback toast
 */
export async function copyToClipboard(
	text: string,
	options: {
		successMessage?: string;
		errorMessage?: string;
	} = {}
): Promise<boolean> {
	const { successMessage = 'Copied to clipboard', errorMessage = 'Failed to copy' } = options;

	try {
		if (navigator.clipboard && window.isSecureContext) {
			await navigator.clipboard.writeText(text);
			toast.success(successMessage);
			return true;
		} else {
			// Fallback for older browsers/non-secure contexts
			const textarea = document.createElement('textarea');
			textarea.value = text;
			textarea.style.cssText = 'position: fixed; left: -9999px; opacity: 0;';
			document.body.appendChild(textarea);
			textarea.select();
			
			const success = document.execCommand('copy');
			document.body.removeChild(textarea);
			
			if (success) {
				toast.success(successMessage);
				return true;
			} else {
				toast.error(errorMessage);
				return false;
			}
		}
	} catch (err) {
		toast.error(errorMessage);
		return false;
	}
}

/**
 * Copy current page URL with feedback
 */
export async function copyPageUrl(customMessage?: string): Promise<boolean> {
	return copyToClipboard(window.location.href, {
		successMessage: customMessage || 'Link copied to clipboard',
		errorMessage: 'Failed to copy link'
	});
}

/**
 * Svelte action for copy-on-click
 * Usage: <button use:copyOnClick={'text to copy'}>
 */
export function copyOnClick(
	node: HTMLElement,
	params: string | { text: string; successMessage?: string; errorMessage?: string }
) {
	const text = typeof params === 'string' ? params : params.text;
	const options = typeof params === 'string' ? {} : params;

	const handleClick = async () => {
		await copyToClipboard(text, options);
	};

	node.addEventListener('click', handleClick);

	return {
		update(newParams: typeof params) {
			// Re-create with new params if needed
		},
		destroy() {
			node.removeEventListener('click', handleClick);
		}
	};
}
