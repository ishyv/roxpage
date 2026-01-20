<script lang="ts">
  import { reveal } from "$lib/motion/reveal";

  interface Props {
    vtuberName?: string;
    version?: string;
    credits?: string;
    class?: string;
  }

  let {
    vtuberName = "Rox",
    version = "v1.0.0",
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
        <span class="card-label font-sans">LIBRARY CARD</span>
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
          <span class="field-value font-sans">{version}</span>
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
    border-top: 1px solid var(--color-border);
  }

  .footer-container {
    max-width: 500px;
    margin: 0 auto;
    width: 100%;
    text-align: center;
    position: relative;
    padding-top: 2rem;
  }

  /* Ornament Draw Effect */
  .ornament-draw {
    position: absolute;
    top: 0;
    left: 10%;
    right: 10%;
    height: 1px;
    background: linear-gradient(90deg, transparent, var(--color-border) 50%, transparent);
    transform: scaleX(0);
    transition: transform 1.2s var(--motion-ease-premium, cubic-bezier(0.2, 0.8, 0.2, 1));
  }

  .footer-container:global(.reveal-active) .ornament-draw {
    transform: scaleX(1);
  }

  .library-card {
    position: relative;
    background: var(--color-paper-edge);
    border: 1px solid var(--color-border);
    border-radius: 2px;
    padding: 1.25rem;
    margin-bottom: 2rem;
    text-align: left;
    width: 100%;
    box-sizing: border-box;
  }

  .card-top {
    display: flex;
    justify-content: space-between;
    margin-bottom: 1rem;
    padding-bottom: 0.75rem;
    border-bottom: 2px solid var(--color-text);
  }

  .card-label {
    font-size: 0.625rem;
    font-weight: 700;
    letter-spacing: 0.2em;
    color: var(--color-text);
  }

  .card-number {
    font-size: 0.625rem;
    color: var(--color-text-muted);
  }

  .card-content {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .double-row {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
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
    font-size: 0.625rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--color-warm-gray);
    min-width: 60px;
  }

  .field-value {
    font-size: 0.875rem;
    color: var(--color-text);
    word-break: break-word;
  }

  .card-stamp {
    position: absolute;
    bottom: 0.75rem;
    right: 0.75rem;
    width: 44px;
    height: 44px;
    border: 2px solid var(--color-leather);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    transform: rotate(-20deg);
    opacity: 0.2;
    pointer-events: none;
  }

  .card-stamp span {
    font-family: var(--font-family-sans);
    font-size: 0.35rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: var(--color-leather);
  }

  .footer-links {
    display: flex;
    justify-content: center;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
    flex-wrap: wrap;
  }

  .footer-link {
    font-size: 0.75rem;
    color: var(--color-text);
    text-decoration: none;
  }

  .footer-link:focus-visible {
    outline: 2px solid var(--color-sky-blue);
    outline-offset: 2px;
  }

  .footer-divider {
    color: var(--color-warm-gray);
  }

  .footer-copyright {
    font-size: 0.75rem;
    color: var(--color-warm-gray);
    margin: 0;
    line-height: 1.5;
  }

  @media (min-width: 640px) {
    .library-footer {
      padding: 4rem 1.5rem 2rem;
    }

    .library-card {
      padding: 1.5rem;
    }

    .card-stamp {
      width: 50px;
      height: 50px;
      bottom: 1rem;
      right: 1rem;
    }
  }
</style>
