
import { MOTION_DEFAULTS } from './presets';

export interface RevealOptions {
    delay?: number;
    duration?: number;
    y?: number;
    x?: number;
    scale?: number;
    blur?: number;
    rotate?: number;
    once?: boolean;
    threshold?: number;
    rootMargin?: string;
}

export function reveal(node: HTMLElement, options: RevealOptions = {}) {
    const {
        delay = 0,
        duration = 600,
        y = 10,
        x = 0,
        scale = 1,
        blur = 0,
        rotate = 0,
        once = MOTION_DEFAULTS.once,
        threshold = MOTION_DEFAULTS.threshold,
        rootMargin = MOTION_DEFAULTS.rootMargin
    } = options;

    // Reduced motion check
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
        node.style.opacity = '1';
        node.style.transform = 'none';
        return;
    }

    // Initial state
    node.style.opacity = '0';
    node.style.visibility = 'hidden';
    node.style.transform = `translate(${x}px, ${y}px) scale(${scale}) rotate(${rotate}deg)`;
    if (blur > 0) node.style.filter = `blur(${blur}px)`;

    node.style.transition = `
    opacity ${duration}ms var(--motion-ease-premium, cubic-bezier(0.2, 0.8, 0.2, 1)) ${delay}ms,
    transform ${duration}ms var(--motion-ease-premium, cubic-bezier(0.2, 0.8, 0.2, 1)) ${delay}ms,
    filter ${duration}ms var(--motion-ease-premium, cubic-bezier(0.2, 0.8, 0.2, 1)) ${delay}ms
  `;

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    requestAnimationFrame(() => {
                        node.style.opacity = '1';
                        node.style.visibility = 'visible';
                        node.style.transform = 'translate(0, 0) scale(1) rotate(0deg)';
                        node.style.filter = 'blur(0px)';
                        node.classList.add('reveal-active');
                    });
                    if (once) observer.unobserve(node);
                } else if (!once) {
                    node.style.opacity = '0';
                    node.style.visibility = 'hidden';
                    node.style.transform = `translate(${x}px, ${y}px) scale(${scale}) rotate(${rotate}deg)`;
                    if (blur > 0) node.style.filter = `blur(${blur}px)`;
                }
            });
        },
        { threshold, rootMargin }
    );

    observer.observe(node);

    return {
        destroy() {
            observer.disconnect();
        }
    };
}
