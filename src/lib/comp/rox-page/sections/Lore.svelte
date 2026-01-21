<script lang="ts">
  import { onMount } from "svelte";
  import gsap from "gsap";
  import { reveal } from "$lib/motion/reveal";
  import OrnamentStamp from "../assets/OrnamentStamp.svelte";

  // Fixed chapter themes (never editable)
  const CHAPTER_THEMES = {
    prologue: { number: "I", color: "#D4918C", bgTint: "rgba(212, 145, 140, 0.05)", flourish: 'seal' as const },
    interlude: { number: "II", color: "#4A5A6A", bgTint: "rgba(74, 90, 106, 0.05)", flourish: 'ink' as const },
    bygones: { number: "III", color: "#C9A857", bgTint: "rgba(201, 168, 87, 0.05)", flourish: 'stamp' as const },
    epilogue: { number: "IV", color: "#4A4068", bgTint: "rgba(74, 64, 104, 0.05)", flourish: 'quill' as const },
  };

  type LoreKey = keyof typeof CHAPTER_THEMES;

  interface LoreCard {
    key: LoreKey;
    title: string;
    content: string;
  }

  interface Props {
    title?: string;
    loreCards?: LoreCard[];
    class?: string;
  }

  let {
    title = "The Reading Corner",
    loreCards = [],
    class: className = "",
  }: Props = $props();

  // Local state so edits can update UI immediately without a page reload
  let cards = $state<LoreCard[]>([]);

  // Keep local state in sync when parent provides new data (e.g. navigation)
  $effect(() => {
    cards = loreCards;
  });

  // Merge DB cards with fixed themes
  let chapters = $derived(
    (['prologue', 'interlude', 'bygones', 'epilogue'] as LoreKey[]).map(key => {
      const card = cards.find(c => c.key === key);
      const theme = CHAPTER_THEMES[key];
      return {
        key,
        number: theme.number,
        title: card?.title || key.charAt(0).toUpperCase() + key.slice(1),
        content: card?.content || "Yet to be written...",
        theme: { color: theme.color, bgTint: theme.bgTint, flourish: theme.flourish }
      };
    })
  );

  let openChapter = $state<number | null>(null);
  let chapterEls: HTMLElement[] = [];

  // Edit modal state
  let editModalOpen = $state(false);
  let editingKey = $state<LoreKey | null>(null);
  let editTitle = $state("");
  let editContent = $state("");
  let editLoading = $state(false);
  let editError = $state<string | null>(null);
  let editRetryAfter = $state<number | null>(null);

  function toggleChapter(index: number) {
    const wasOpen = openChapter === index;
    openChapter = wasOpen ? null : index;

    if (!wasOpen && chapterEls[index]) {
      const content = chapterEls[index].querySelector(".chapter-content");
      if (content) {
        const prefersReducedMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        if (!prefersReducedMotion) {
          gsap.fromTo(
            content,
            { opacity: 0, y: -10 },
            { opacity: 1, y: 0, duration: 0.3, ease: "power2.out" },
          );
        }
      }
    }
  }

  function handleKeydown(e: KeyboardEvent, index: number) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleChapter(index);
    }
  }

  function openEditModal(chapter: typeof chapters[number]) {
    editingKey = chapter.key;
    editTitle = chapter.title;
    editContent = chapter.content;
    editError = null;
    editRetryAfter = null;
    editModalOpen = true;
  }

  function closeEditModal() {
    editModalOpen = false;
    editingKey = null;
    editTitle = "";
    editContent = "";
    editError = null;
    editRetryAfter = null;
  }

  async function submitEdit() {
    if (!editingKey || editLoading) return;

    editLoading = true;
    editError = null;
    editRetryAfter = null;

    try {
      const res = await fetch(`/api/lore/${editingKey}/edit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: editTitle, content: editContent })
      });

      const data = await res.json();

      if (!res.ok) {
        editError = data.error || 'Failed to save changes';
        if (data.retryAfterSeconds) {
          editRetryAfter = data.retryAfterSeconds;
        }
        return;
      }

      // Update local state with new card data
      const existingIndex = cards.findIndex(c => c.key === editingKey);
      if (existingIndex >= 0) {
        cards = cards.map((c) => (c.key === editingKey ? data.card : c));
      } else {
        cards = [...cards, data.card];
      }

      closeEditModal();
    } catch (err) {
      editError = 'Network error. Please try again.';
    } finally {
      editLoading = false;
    }
  }

  function handleModalKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      closeEditModal();
    }
  }
</script>

<section id="lore" class="lore-section {className} relative overflow-hidden">
  <OrnamentStamp id="lore-ornament-tl" position="top-left" motif="asterism" scale={1.2} opacity={0.06} offsetY="5%" offsetX="2%" />
  <OrnamentStamp id="lore-ornament-cl" position="center-left" variant="stamp" motif="fleuron" scale={1.4} opacity={0.04} offsetX="0.5%" />

  <div class="lore-container relative z-10">
    <h2 class="lore-title font-serif" use:reveal>{title}</h2>
    <p class="lore-subtitle font-sans" use:reveal={{ delay: 200 }}>Unfold the chapters of her story...</p>

    <div class="chapters-list">
      {#each chapters as chapter, i}
        <article
          class="chapter-item theme-{chapter.theme.flourish} paper-surface depth-1 paper-tilt"
          class:open={openChapter === i}
          class:depth-2={openChapter === i}
          style="--chapter-accent: {chapter.theme.color}; --chapter-bg: {chapter.theme.bgTint}"
          bind:this={chapterEls[i]}
          use:reveal={{ delay: 300 + (i * 100), x: -10 }}
        >
          <!-- SVG Flourishes -->
          <div class="chapter-flourish" aria-hidden="true">
            {#if chapter.theme.flourish === 'seal'}
              <svg viewBox="0 0 100 100" class="flourish-svg seal">
                <circle cx="50" cy="50" r="40" fill="currentColor" opacity="0.1" />
                <path d="M50 20 L80 50 L50 80 L20 50 Z" fill="none" stroke="currentColor" stroke-width="2" />
                <circle cx="50" cy="50" r="15" fill="none" stroke="currentColor" stroke-width="1" />
              </svg>
            {:else}
            {#if chapter.theme.flourish === 'ink'}
              <svg viewBox="0 0 100 100" class="flourish-svg ink">
                <path d="M20 50 Q40 10 70 40 T90 80" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity="0.08" />
                <circle cx="30" cy="30" r="5" fill="currentColor" opacity="0.1" />
                <circle cx="70" cy="70" r="8" fill="currentColor" opacity="0.05" />
              </svg>
            {:else}
            {#if chapter.theme.flourish === 'stamp'}
              <svg viewBox="0 0 100 100" class="flourish-svg stamp">
                <rect x="25" y="25" width="50" height="50" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="4 2" />
                <path d="M40 40 L60 60 M60 40 L40 60" stroke="currentColor" stroke-width="2" />
              </svg>
            {:else}
            {#if chapter.theme.flourish === 'quill'}
              <svg viewBox="0 0 100 100" class="flourish-svg quill">
                <path d="M80 20 C60 20 40 40 20 80 L25 85 C45 45 65 25 80 20" fill="currentColor" opacity="0.1" />
                <path d="M20 80 L25 85" stroke="currentColor" stroke-width="2" />
              </svg>
            {/if}{/if}{/if}{/if}
          </div>

          <button
            class="chapter-header"
            onclick={() => toggleChapter(i)}
            onkeydown={(e) => handleKeydown(e, i)}
            aria-expanded={openChapter === i}
            aria-controls="chapter-content-{i}"
          >
            <span class="chapter-number font-serif"
              >Chapter {chapter.number}</span
            >
            <span class="chapter-title font-serif">{chapter.title}</span>
            <div class="ink-draw-line"></div>
            <span class="chapter-toggle" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </span>
          </button>

          <div
            id="chapter-content-{i}"
            class="chapter-content"
            role="region"
            aria-labelledby="chapter-header-{i}"
          >
            <div class="content-inner">
              <p class="font-sans">{chapter.content}</p>
              <button 
                class="edit-chapter-btn"
                onclick={() => openEditModal(chapter)}
                aria-label="Edit {chapter.title}"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
                <span>Inscribe</span>
              </button>
            </div>
          </div>
        </article>
      {/each}
    </div>
  </div>
</section>

<!-- Edit Modal -->
{#if editModalOpen}
  <div 
    class="edit-modal-backdrop"
    onclick={(e) => {
      if (e.target === e.currentTarget) closeEditModal();
    }}
    onkeydown={handleModalKeydown}
    role="dialog"
    aria-modal="true"
    aria-labelledby="edit-modal-title"
    tabindex="-1"
  >
    <div class="edit-modal paper-surface depth-2" role="document">
      <header class="edit-modal-header">
        <h3 id="edit-modal-title" class="font-serif">Revise the Chapter</h3>
        <button class="edit-modal-close" onclick={closeEditModal} aria-label="Close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </header>

      <div class="edit-modal-body">
        {#if editError}
          <div class="edit-error">
            <p>{editError}</p>
            {#if editRetryAfter}
              <p class="retry-hint">Try again in {editRetryAfter} seconds</p>
            {/if}
          </div>
        {/if}

        <label class="edit-field">
          <span class="edit-label font-serif">Title</span>
          <input 
            type="text" 
            bind:value={editTitle}
            maxlength="80"
            class="edit-input"
            placeholder="Chapter title..."
          />
          <span class="edit-hint">{editTitle.length}/80</span>
        </label>

        <label class="edit-field">
          <span class="edit-label font-serif">Content</span>
          <textarea 
            bind:value={editContent}
            maxlength="2000"
            rows="8"
            class="edit-textarea"
            placeholder="Write your story..."
          ></textarea>
          <span class="edit-hint">{editContent.length}/2000</span>
        </label>
      </div>

      <footer class="edit-modal-footer">
        <button class="edit-btn-cancel" onclick={closeEditModal} disabled={editLoading}>
          Discard
        </button>
        <button class="edit-btn-submit" onclick={submitEdit} disabled={editLoading || !editTitle.trim() || !editContent.trim()}>
          {editLoading ? 'Saving...' : 'Commit Changes'}
        </button>
      </footer>
    </div>
  </div>
{/if}

<style>
  .lore-section {
    padding: 4rem 1rem;
    background: var(--color-paper-edge);
    position: relative;
  }

  /* Notebook ruled lines in background */
  .lore-section::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image:
      repeating-linear-gradient(
        to bottom,
        transparent 0px,
        transparent 27px,
        var(--color-rule-blue-soft) 27px,
        var(--color-rule-blue-soft) 28px
      );
    background-size: 100% 28px;
    opacity: 0.25;
    pointer-events: none;
  }

  .lore-container {
    max-width: 700px;
    margin: 0 auto;
    width: 100%;
    position: relative;
    z-index: 1;
  }

  .lore-title {
    font-size: clamp(1.6rem, 5vw, 1.875rem);
    font-weight: 600;
    color: var(--color-ink);
    text-align: center;
    margin: 0 0 0.5rem 0;
  }

  .lore-subtitle {
    font-size: 0.8rem;
    color: var(--color-ink-muted);
    text-align: center;
    margin: 0 0 2rem 0;
    font-style: italic;
  }

  .chapters-list {
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
  }

  .chapter-item {
    position: relative;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 3px;
    overflow: hidden;
    transition: all var(--transition-smooth);
  }

  @media (max-width: 768px) {
    .chapter-item {
      background: var(--color-paper-glass);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
    }
  }

  .chapter-item:hover {
    box-shadow: var(--shadow-page);
    transform: translateY(-1px);
  }

  .chapter-item.open {
    box-shadow: var(--shadow-page-hover);
    border-color: var(--chapter-accent);
  }

  .chapter-flourish {
    position: absolute;
    top: -15px;
    right: -15px;
    width: clamp(50px, 12vw, 80px);
    height: clamp(50px, 12vw, 80px);
    pointer-events: none;
    color: var(--chapter-accent);
    z-index: 0;
    opacity: 0.4;
  }

  .flourish-svg {
    width: 100%;
    height: 100%;
  }

  /* Tab-like styling for chapters */
  .theme-seal { border-radius: 3px; border-left: 3px solid var(--chapter-accent); }
  .theme-ink { border-radius: 3px; border-left: 3px solid var(--chapter-accent); }
  .theme-stamp { border-radius: 3px; border: 1px dashed var(--color-border); border-left: 3px solid var(--chapter-accent); }
  .theme-quill { border-radius: 3px; border-left: 3px solid var(--chapter-accent); }

  .chapter-header {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 1.25rem 1rem;
    background: transparent;
    border: none;
    cursor: pointer;
    text-align: left;
    transition: background var(--transition-smooth);
    position: relative;
    z-index: 1;
  }

  .chapter-header:hover {
    background: rgba(0, 0, 0, 0.02);
  }

  .chapter-header:focus-visible {
    outline: 2px solid var(--color-sky-blue);
    outline-offset: -2px;
  }

  .chapter-number {
    font-size: 0.65rem;
    font-weight: 600;
    color: var(--chapter-accent);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    min-width: 64px;
    padding: 2px 6px;
    background: rgba(255, 255, 255, 0.6);
    border-radius: 99px;
    border: 1px solid var(--chapter-accent);
    text-align: center;
    flex-shrink: 0;
  }

  .chapter-title {
    flex: 1;
    font-size: clamp(1rem, 4vw, 1.25rem);
    font-weight: 500;
    color: var(--color-text);
    line-height: 1.2;
  }

  .chapter-item.open .chapter-title {
    color: var(--color-ink-blue);
  }

  .chapter-toggle {
    width: 20px;
    height: 20px;
    color: var(--chapter-accent);
    transition: transform var(--transition-smooth);
    flex-shrink: 0;
  }

  .chapter-toggle svg {
    width: 100%;
    height: 100%;
  }

  .chapter-item.open .chapter-toggle {
    transform: rotate(180deg);
  }

  .chapter-content {
    display: grid;
    grid-template-rows: 0fr;
    transition: grid-template-rows var(--transition-smooth);
    position: relative;
    z-index: 1;
  }

  .chapter-item.open .chapter-content {
    grid-template-rows: 1fr;
  }

  .content-inner {
    overflow: hidden;
  }

  .content-inner p {
    padding: 0 1rem 1.5rem;
    margin: 0;
    font-size: 1rem;
    line-height: 1.7;
    color: var(--color-text);
    border-top: 1px dashed var(--chapter-accent);
    padding-top: 1.25rem;
    opacity: 0.9;
  }

  /* Page turning visual hint */
  .chapter-item.open::before {
    content: "";
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 3px;
    background: var(--chapter-accent);
  }

  @media (min-width: 640px) {
    .chapter-header {
      padding: 1.5rem;
      gap: 1.5rem;
    }

    .chapter-number {
      font-size: 0.7rem;
      min-width: 80px;
      padding: 2px 8px;
    }

    .content-inner p {
      padding: 0 1.5rem 2rem;
      padding-top: 1.5rem;
    }
  }

  /* Ink Draw Animation */
  .ink-draw-line {
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 1px;
    background: var(--chapter-accent);
    transform: scaleX(0);
    transform-origin: left;
    transition: transform 1.2s var(--motion-ease-ink, cubic-bezier(0.4, 0, 0.2, 1));
    z-index: 2;
  }

  .chapter-item:global(.reveal-active) .ink-draw-line {
    transform: scaleX(1);
  }

  /* Edit Button */
  .edit-chapter-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    margin-top: 1rem;
    padding: 0.375rem 0.75rem;
    font-size: 0.75rem;
    font-family: var(--font-serif);
    color: var(--color-text-muted);
    background: transparent;
    border: 1px dashed var(--color-border);
    border-radius: 2px;
    cursor: pointer;
    transition: all var(--transition-smooth);
  }

  .edit-chapter-btn svg {
    width: 14px;
    height: 14px;
  }

  .edit-chapter-btn:hover {
    color: var(--color-ink-blue);
    border-color: var(--color-ink-blue);
    background: rgba(43, 92, 255, 0.03);
  }

  /* Edit Modal */
  .edit-modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.4);
    backdrop-filter: blur(2px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 1rem;
  }

  .edit-modal {
    width: 100%;
    max-width: 500px;
    max-height: 90vh;
    overflow-y: auto;
    background: var(--color-paper);
    border: 1px solid var(--color-paper-edge);
    border-radius: 4px;
  }

  .edit-modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 1rem 1.25rem;
    border-bottom: 1px solid var(--color-border);
  }

  .edit-modal-header h3 {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 600;
    color: var(--color-text);
  }

  .edit-modal-close {
    width: 28px;
    height: 28px;
    padding: 4px;
    background: transparent;
    border: none;
    color: var(--color-text-muted);
    cursor: pointer;
    border-radius: 2px;
    transition: all var(--transition-smooth);
  }

  .edit-modal-close:hover {
    background: var(--color-paper-dark);
    color: var(--color-text);
  }

  .edit-modal-body {
    padding: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .edit-error {
    padding: 0.75rem 1rem;
    background: #fef2f2;
    border: 1px solid #fecaca;
    border-radius: 4px;
    color: #b91c1c;
    font-size: 0.875rem;
  }

  .edit-error p {
    margin: 0;
  }

  .retry-hint {
    margin-top: 0.25rem;
    font-size: 0.75rem;
    opacity: 0.8;
  }

  .edit-field {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  .edit-label {
    font-size: 0.8rem;
    font-weight: 500;
    color: var(--color-text);
  }

  .edit-input,
  .edit-textarea {
    padding: 0.625rem 0.75rem;
    font-size: 0.9rem;
    font-family: inherit;
    color: var(--color-text);
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 2px;
    transition: border-color var(--transition-smooth);
  }

  .edit-input:focus,
  .edit-textarea:focus {
    outline: none;
    border-color: var(--color-ink-blue);
  }

  .edit-textarea {
    resize: vertical;
    min-height: 120px;
    line-height: 1.6;
  }

  .edit-hint {
    font-size: 0.7rem;
    color: var(--color-text-muted);
    text-align: right;
  }

  .edit-modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 0.625rem;
    padding: 1rem 1.25rem;
    border-top: 1px solid var(--color-border);
    background: var(--color-paper-dark);
  }

  .edit-btn-cancel,
  .edit-btn-submit {
    padding: 0.5rem 1rem;
    font-size: 0.8rem;
    font-family: var(--font-serif);
    border-radius: 2px;
    cursor: pointer;
    transition: all var(--transition-smooth);
  }

  .edit-btn-cancel {
    background: transparent;
    border: 1px solid var(--color-border);
    color: var(--color-text-muted);
  }

  .edit-btn-cancel:hover:not(:disabled) {
    background: var(--color-paper);
    color: var(--color-text);
  }

  .edit-btn-submit {
    background: var(--color-ink-blue);
    border: 1px solid var(--color-ink-blue);
    color: white;
  }

  .edit-btn-submit:hover:not(:disabled) {
    background: #1e4bcc;
  }

  .edit-btn-submit:disabled,
  .edit-btn-cancel:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
