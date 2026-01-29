<script lang="ts">
	import { APP_VERSION } from "$lib";
  import { reveal } from "$lib/motion/reveal";

  interface Props {
    vtuberName?: string;
    version?: string;
    credits?: string;
    class?: string;
  }

  let {
    vtuberName = "Rox",
    credits = "Hyvn't",
    class: className = "",
  }: Props = $props();

  const currentYear = new Date().getFullYear();
</script>

<footer class="library-footer {className}">
  <div class="footer-container" use:reveal={{ y: 0, duration: 1000 }}>
    <div class="ornament-draw"></div>
    
    <div class="library-card paper-surface depth-1 paper-tilt" use:reveal={{ delay: 200, y: 15 }}>
      <div class="card-top">
        <span class="card-label font-sans">IDENTITY CARD</span>
        <span class="card-number font-sans">#001</span>
      </div>

      <div class="card-content">
        <div class="double-row">
          <div class="card-row">
            <span class="field-label font-sans">Name</span>
            <span class="field-value font-serif">{vtuberName}</span>
          </div>
          <div class="card-row">
            <span class="field-label font-sans">Lastname</span>
            <span class="field-value font-serif">Paper Scissors</span>
          </div>
        </div>
        <div class="card-row">
          <span class="field-label font-sans">Version</span>
          <span class="field-value font-sans">{APP_VERSION}</span>
        </div>
        <div class="card-row">
          <span class="field-label font-sans">Issued By</span>
          <span class="field-value font-sans">{credits}</span>
        </div>
        <div class="card-row">
          <span class="field-label font-sans">Year</span>
          <span class="field-value font-sans">{currentYear}</span>
        </div>
      </div>

      <div class="card-stamp" use:reveal={{ delay: 800, scale: 1.2, rotate: -20, duration: 400 }}>
        <span>ACTIVE</span>
      </div>
    </div>

    <div class="footer-links" use:reveal={{ delay: 400 }}>
      <span class="footer-divider">•</span>
      <a href="#hero" class="footer-link font-sans ink-underline">Back to Top</a
      >
      <span class="footer-divider">•</span>
    </div>

    <p class="footer-copyright font-sans" use:reveal={{ delay: 500 }}>
      © {currentYear}
      {credits}. All stories reserved.
    </p>
  </div>
</footer>

<style>
  .library-footer {
    padding: 3rem 1rem 2rem;
    background: var(--color-paper);
    border-top: 1px dashed var(--color-border);
    position: relative;
  }

  .footer-container {
    max-width: 480px;
    margin: 0 auto;
    width: 100%;
    text-align: center;
    position: relative;
    padding-top: 1.5rem;
  }

  /* Decorative doodle line */
  .ornament-draw {
    position: absolute;
    top: 0;
    left: 15%;
    right: 15%;
    height: 8px;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 10'%3E%3Cpath d='M0 5 Q50 2 100 5 T200 5' stroke='%23E5E7EB' stroke-width='1.5' fill='none'/%3E%3C/svg%3E") no-repeat center;
    background-size: 100% 100%;
    transform: scaleX(0);
    transition: transform 1s var(--motion-ease-premium, cubic-bezier(0.2, 0.8, 0.2, 1));
  }

  .footer-container:global(.reveal-active) .ornament-draw {
    transform: scaleX(1);
  }

  .library-card {
    position: relative;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 3px;
    padding: 1rem;
    margin-bottom: 1.5rem;
    text-align: left;
    width: 100%;
    box-sizing: border-box;
    box-shadow: var(--shadow-page);
  }

  /* Tape on corner */
  .library-card::before {
    content: '';
    position: absolute;
    top: -5px;
    right: 20%;
    width: 36px;
    height: 14px;
    background: linear-gradient(135deg, rgba(255,255,255,0.6) 0%, rgba(245,243,239,0.8) 50%, rgba(255,255,255,0.5) 100%);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
    transform: rotate(2deg);
    z-index: 5;
  }

  .card-top {
    display: flex;
    justify-content: space-between;
    margin-bottom: 0.75rem;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid var(--color-ink);
  }

  .card-label {
    font-size: 0.6rem;
    font-weight: 700;
    letter-spacing: 0.15em;
    color: var(--color-ink);
  }

  .card-number {
    font-size: 0.6rem;
    color: var(--color-ink-muted);
  }

  .card-content {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  .double-row {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  @media (min-width: 400px) {
    .double-row {
      flex-direction: row;
      justify-content: space-between;
      align-items: center;
    }
  }

  .card-row {
    display: flex;
    align-items: baseline;
    gap: 0.5rem;
  }

  .field-label {
    font-size: 0.6rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--color-ink-muted);
    min-width: 55px;
  }

  .field-value {
    font-size: 0.8rem;
    color: var(--color-ink);
    word-break: break-word;
  }

  .card-stamp {
    position: absolute;
    bottom: 0.625rem;
    right: 0.625rem;
    width: 40px;
    height: 40px;
    border: 2px solid var(--color-accent-coral);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    transform: rotate(-15deg);
    opacity: 0.5;
    pointer-events: none;
  }

  .card-stamp span {
    font-family: var(--font-family-sans);
    font-size: 0.3rem;
    font-weight: 700;
    letter-spacing: 0.03em;
    color: var(--color-accent-coral);
  }

  .footer-links {
    display: flex;
    justify-content: center;
    gap: 0.625rem;
    margin-bottom: 1.25rem;
    flex-wrap: wrap;
  }

  .footer-link {
    font-size: 0.7rem;
    color: var(--color-ink-soft);
    text-decoration: none;
    transition: color var(--transition-smooth);
  }

  .footer-link:hover {
    color: var(--color-accent-coral);
  }

  .footer-link:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  .footer-divider {
    color: var(--color-ink-muted);
    font-size: 0.5rem;
    opacity: 0.5;
  }

  .footer-copyright {
    font-size: 0.7rem;
    color: var(--color-ink-muted);
    margin: 0;
    line-height: 1.5;
  }

  @media (min-width: 640px) {
    .library-footer {
      padding: 3.5rem 1.5rem 2rem;
    }

    .library-card {
      padding: 1.25rem;
    }

    .card-stamp {
      width: 44px;
      height: 44px;
      bottom: 0.75rem;
      right: 0.75rem;
    }
  }
</style>
