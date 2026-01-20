<script lang="ts">
  interface Props {
    vtuberName?: string;
    version?: string;
    credits?: string;
    class?: string;
  }

  let {
    vtuberName = "Rox",
    version = "v1.0.0",
    credits = "Hyvnt",
    class: className = "",
  }: Props = $props();

  const currentYear = new Date().getFullYear();
</script>

<footer class="library-footer {className}">
  <div class="footer-container">
    <div class="library-card">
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

      <div class="card-stamp">
        <span>ACTIVE</span>
      </div>
    </div>

    <div class="footer-links">
      <span class="footer-divider">•</span>
      <a href="#hero" class="footer-link font-sans ink-underline">Back to Top</a
      >
      <span class="footer-divider">•</span>
      <!-- <a href="#" class="footer-link font-sans ink-underline">Terms</a> -->
      <!-- <a href="#" class="footer-link font-sans ink-underline">Privacy</a> -->
    </div>

    <p class="footer-copyright font-sans">
      © {currentYear}
      {credits}. All stories reserved.
    </p>
  </div>
</footer>

<style>
  .library-footer {
    padding: 4rem 1.5rem 2rem;
    background: var(--color-paper);
    border-top: 1px solid var(--color-border);
  }

  .footer-container {
    max-width: 500px;
    margin: 0 auto;
    text-align: center;
  }

  .library-card {
    position: relative;
    background: var(--color-paper-edge);
    border: 1px solid var(--color-border);
    border-radius: 2px;
    padding: 1.5rem;
    margin-bottom: 2rem;
    text-align: left;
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
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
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
  }

  .card-stamp {
    position: absolute;
    bottom: 1rem;
    right: 1rem;
    width: 50px;
    height: 50px;
    border: 2px solid var(--color-leather);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    transform: rotate(-20deg);
    opacity: 0.3;
  }

  .card-stamp span {
    font-family: var(--font-family-sans);
    font-size: 0.4rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: var(--color-leather);
  }

  .footer-links {
    display: flex;
    justify-content: center;
    gap: 0.75rem;
    margin-bottom: 1.5rem;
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
  }
</style>
