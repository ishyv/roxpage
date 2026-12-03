<script lang="ts">
  import { onMount } from "svelte";
  import gsap from "gsap";
  import { reveal } from "$lib/motion/reveal";
  import { SketchLine, MarginNote } from "$lib/effects";
  import OrnamentStamp from "../assets/OrnamentStamp.svelte";
  import SectionDecor from "$lib/comp/decor/SectionDecor.svelte";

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
    title = undefined,
    loreCards = [],
    class: className = "",
  }: Props = $props();

  let cards = $derived(loreCards);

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

  // svelte-ignore state_referenced_locally
  let openChapter = $state<number | null>(className === 'folio-lore' ? 0 : null);
  let chapterEls = $state<HTMLElement[]>([]);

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

<section id="lore" class="lore-section {className}" style="view-transition-name: section-lore">
  <!-- Section decor background layer -->
  {#if className !== 'folio-lore'}<SectionDecor variant="lore" />{/if}

  <div class="lore-container">
    <div class="lore-header" use:reveal={{ delay: 100 }}>
      <h2 class="lore-title font-serif">
        {#if title}{title}{:else}The <s>Reading</s> Corner{/if}
        <SketchLine mode="underline" delay={200} color="var(--color-ink-muted)" />
      </h2>
      <p class="lore-subtitle font-sans">If you think about it hard enough reading it's also a form of drawing.</p>
    </div>

    <!-- Sketchbook tabs layout: tabs on left, content on right -->
    <div class="sketchbook-layout" use:reveal={{ delay: 200, y: 15 }}>
      <!-- Vertical tabs on the left -->
      <div class="chapter-tabs" data-cursor-tool role="tablist" aria-label="Story chapters">
        {#each chapters as chapter, i (chapter.key)}
          <button
            id="chapter-tab-{i}"
            class="chapter-tab"
            class:active={openChapter === i}
            style="--tab-color: {chapter.theme.color}"
            onclick={() => toggleChapter(i)}
            onkeydown={(e) => handleKeydown(e, i)}
            role="tab"
            aria-selected={openChapter === i}
            aria-controls="chapter-panel-{i}"
            use:reveal={{ delay: 300 + (i * 80), x: -15 }}
          >
            <span class="tab-number font-serif">{chapter.number}</span>
            <span class="tab-title font-sans">{chapter.title}</span>
          </button>
        {/each}
      </div>

      <!-- Content panel on the right -->
      <div class="chapter-panels">
        {#each chapters as chapter, i (chapter.key)}
          <div
            id="chapter-panel-{i}"
            class="chapter-panel"
            class:active={openChapter === i}
            style="--chapter-accent: {chapter.theme.color}; --chapter-bg: {chapter.theme.bgTint}"
            bind:this={chapterEls[i]}
            role="tabpanel"
            aria-labelledby="chapter-tab-{i}"
          >
            <!-- Paper texture -->
            <div class="panel-paper">
              <div class="paper-lines" aria-hidden="true"></div>
              <div class="paper-margin" aria-hidden="true"></div>
              
              <!-- Chapter flourish decoration -->
              <div class="chapter-flourish" aria-hidden="true">
                {#if chapter.theme.flourish === 'seal'}
                  <svg viewBox="0 0 60 60" class="flourish-svg">
                    <circle cx="30" cy="30" r="25" fill="currentColor" opacity="0.08" />
                    <path d="M30 12 L48 30 L30 48 L12 30 Z" fill="none" stroke="currentColor" stroke-width="1.5" opacity="0.15" />
                  </svg>
                {:else if chapter.theme.flourish === 'ink'}
                  <svg viewBox="0 0 60 60" class="flourish-svg">
                    <path d="M10 30 Q25 5 45 25 T55 50" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity="0.1" />
                  </svg>
                {:else if chapter.theme.flourish === 'stamp'}
                  <svg viewBox="0 0 60 60" class="flourish-svg">
                    <rect x="15" y="15" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 2" opacity="0.15" />
                  </svg>
                {:else if chapter.theme.flourish === 'quill'}
                  <svg viewBox="0 0 60 60" class="flourish-svg">
                    <path d="M50 10 C35 10 20 25 10 50" fill="none" stroke="currentColor" stroke-width="2" opacity="0.1" />
                  </svg>
                {/if}
              </div>

              <div class="panel-content">
                <div class="content-header">
                  <span class="chapter-label font-serif">Chapter {chapter.number}</span>
                  <h3 class="chapter-name font-serif">{chapter.title}</h3>
                </div>
                
                <p class="chapter-text font-sans">{chapter.content}</p>
                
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
          </div>
        {/each}

        <!-- Empty state when no chapter selected -->
        {#if openChapter === null}
          <div class="empty-panel">
            <div class="empty-content font-sans">
              <span class="empty-icon">📖</span>
              <p>Select a chapter tab to begin reading...</p>
            </div>
          </div>
        {/if}
      </div>
      
      <!-- Scribble margin note -->
      <MarginNote text="(definitely not lore dumping)" position="bottom-right" delay={500} />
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
    overflow: hidden;
  }

  .lore-container {
    max-width: 900px;
    margin: 0 auto;
    width: 100%;
    position: relative;
  }

  .lore-header {
    text-align: center;
    margin-bottom: 1.5rem;
  }

  .lore-title {
    font-size: clamp(1.6rem, 5vw, 1.875rem);
    font-weight: 600;
    color: var(--color-ink);
    margin: 0 0 0.5rem 0;
    position: relative;
    display: inline-block;
  }

  .lore-subtitle {
    font-size: 0.8rem;
    color: var(--color-ink-muted);
    margin: 0;
    font-style: italic;
  }

  /* Sketchbook layout: tabs + content side by side */
  .sketchbook-layout {
    display: flex;
    flex-direction: column;
    gap: 0;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 4px;
    box-shadow: var(--shadow-panel);
    overflow: hidden;
    min-height: 320px;
  }

  @media (min-width: 768px) {
    .sketchbook-layout {
      flex-direction: row;
    }
  }

  /* Vertical tabs on the left */
  .chapter-tabs {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    background: var(--color-paper-dark);
    border-bottom: 1px solid var(--color-border);
  }

  @media (min-width: 768px) {
    .chapter-tabs {
      flex-direction: column;
      flex-wrap: nowrap;
      width: 160px;
      flex-shrink: 0;
      border-bottom: none;
      border-right: 1px solid var(--color-border);
    }
  }

  .chapter-tab {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
    padding: 0.75rem 1rem;
    background: transparent;
    border: none;
    border-right: 3px solid transparent;
    cursor: pointer;
    text-align: left;
    transition: all var(--transition-smooth);
    position: relative;
  }

  @media (min-width: 768px) {
    .chapter-tab {
      flex: none;
      padding: 1rem 1.25rem;
      border-right: none;
      border-left: 3px solid transparent;
    }
  }

  .chapter-tab::after {
    content: '';
    position: absolute;
    right: -3px;
    top: 50%;
    transform: translateY(-50%);
    width: 8px;
    height: 0;
    background: var(--tab-color);
    border-radius: 4px 0 0 4px;
    transition: height var(--transition-smooth);
    opacity: 0;
  }

  @media (min-width: 768px) {
    .chapter-tab::after {
      right: auto;
      left: -3px;
      border-radius: 0 4px 4px 0;
    }
  }

  .chapter-tab:hover {
    background: var(--color-paper);
  }

  .chapter-tab:hover::after {
    height: 20px;
    opacity: 0.3;
  }

  .chapter-tab.active {
    background: var(--color-paper);
    border-color: var(--tab-color);
  }

  .chapter-tab.active::after {
    height: 60%;
    opacity: 0.8;
  }

  .chapter-tab:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: -2px;
  }

  .tab-number {
    font-size: 0.6rem;
    font-weight: 600;
    color: var(--tab-color);
    letter-spacing: 0.05em;
    opacity: 0.8;
  }

  .tab-title {
    font-size: 0.8rem;
    font-weight: 500;
    color: var(--color-ink);
    line-height: 1.2;
  }

  .chapter-tab.active .tab-title {
    color: var(--tab-color);
  }

  /* Content panels */
  .chapter-panels {
    flex: 1;
    position: relative;
    min-height: 250px;
  }

  .chapter-panel {
    position: absolute;
    inset: 0;
    opacity: 0;
    visibility: hidden;
    transform: translateX(10px);
    transition: all var(--transition-smooth);
  }

  .chapter-panel.active {
    opacity: 1;
    visibility: visible;
    transform: translateX(0);
  }

  .panel-paper {
    height: 100%;
    position: relative;
    padding: 1.5rem;
  }

  /* Ruled lines on panel */
  .paper-lines {
    position: absolute;
    inset: 0;
    background-image: repeating-linear-gradient(
      to bottom,
      transparent 0px,
      transparent 27px,
      var(--color-rule-blue-soft) 27px,
      var(--color-rule-blue-soft) 28px
    );
    background-size: 100% 28px;
    opacity: 0.3;
    pointer-events: none;
  }

  .paper-margin {
    position: absolute;
    left: 2.5rem;
    top: 0;
    bottom: 0;
    width: 1px;
    background: var(--color-margin-red-soft);
    opacity: 0.35;
    pointer-events: none;
  }

  .chapter-flourish {
    position: absolute;
    top: 1rem;
    right: 1rem;
    width: 50px;
    height: 50px;
    pointer-events: none;
    color: var(--chapter-accent);
    z-index: 0;
  }

  .flourish-svg {
    width: 100%;
    height: 100%;
  }

  .panel-content {
    position: relative;
    z-index: 1;
    padding-left: 1rem;
  }

  @media (min-width: 768px) {
    .panel-content {
      padding-left: 2rem;
    }
  }

  .content-header {
    margin-bottom: 1rem;
  }

  .chapter-label {
    display: block;
    font-size: 0.65rem;
    font-weight: 600;
    color: var(--chapter-accent);
    letter-spacing: 0.1em;
    text-transform: uppercase;
    margin-bottom: 0.25rem;
  }

  .chapter-name {
    font-size: 1.5rem;
    font-weight: 600;
    color: var(--color-ink);
    margin: 0;
  }

  .chapter-text {
    font-size: 0.95rem;
    line-height: 1.7;
    color: var(--color-ink-soft);
    margin: 0 0 1.5rem 0;
    max-width: 500px;
  }

  /* Empty state */
  .empty-panel {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .empty-content {
    text-align: center;
    color: var(--color-ink-muted);
  }

  .empty-icon {
    font-size: 2rem;
    display: block;
    margin-bottom: 0.5rem;
    opacity: 0.5;
  }

  .empty-content p {
    margin: 0;
    font-size: 0.85rem;
    font-style: italic;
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

  .lore-section:global(.folio-lore) { padding: 0 !important; background: transparent; }
  .lore-section:global(.folio-lore) :is(.lore-header, .sketchbook-layout, .chapter-tab) { opacity: 1 !important; transform: none !important; }
  .lore-section:global(.folio-lore) .lore-container { width: 100%; max-width: none; margin: 0; padding: 0; }
  .lore-section:global(.folio-lore) .lore-header { text-align: left; margin-bottom: 1.7rem; }
  .lore-section:global(.folio-lore) .lore-title { font: 400 clamp(2rem, 5vw, 3.8rem)/0.94 var(--rox-font-display, ETBook, Georgia, serif); color: var(--rox-ink, #151d2b); }
  .lore-section:global(.folio-lore) .lore-subtitle { margin: 0.55rem 0 0; color: var(--rox-ink-soft, #414f66); }
  .lore-section:global(.folio-lore) .sketchbook-layout { align-items: start; gap: clamp(1rem, 4vw, 3.2rem); min-height: 0; }
  .lore-section:global(.folio-lore) .chapter-tabs { gap: 0; }
  .lore-section:global(.folio-lore) .chapter-tab {
    color: var(--rox-ink, #151d2b); border: 0; border-block-start: 1px solid rgba(59, 150, 221, 0.28); border-radius: 0;
    min-height: 52px; margin: 0; padding: 0.65rem 0.85rem; background: transparent; box-shadow: none;
  }
  .lore-section:global(.folio-lore) .chapter-tab::after { display: none; }
  .lore-section:global(.folio-lore) .tab-number { color: var(--rox-margin, #d84348); font-weight: 700; }
  .lore-section:global(.folio-lore) .chapter-tab.active { color: var(--rox-ivory-text, #f5ede0); background: var(--rox-night-raised, #141d2e); border-left: 3px solid var(--rox-lamp, #ebbd6b); }
  .lore-section:global(.folio-lore) .chapter-tab.active .tab-number { color: var(--rox-lamp, #ebbd6b); }
  .lore-section:global(.folio-lore) .chapter-tab.active .tab-title { color: var(--rox-ivory-text, #f5ede0); }
  .lore-section:global(.folio-lore) .chapter-tab:focus-visible { outline-color: var(--rox-cerulean, #1968c8); }
  .lore-section:global(.folio-lore) .panel-paper, .lore-section:global(.folio-lore) .empty-panel {
    border: 1px solid rgba(21, 29, 43, 0.14); border-radius: 0; background: #fcfaf3; box-shadow: 0 14px 32px rgba(21, 29, 43, 0.07);
  }
  .lore-section:global(.folio-lore) :is(.paper-lines, .paper-margin, .chapter-flourish) { display: none; }
  .lore-section:global(.folio-lore) .panel-content { padding: clamp(1.35rem, 4.5vw, 3.2rem); }
  .lore-section:global(.folio-lore) .chapter-text {
    max-width: 65ch; width: auto; color: var(--rox-ink, #151d2b); font: 400 clamp(1.12rem, 1.9vw, 1.32rem)/1.62 var(--rox-font-display, ETBook, Georgia, serif);
    overflow-wrap: anywhere;
  }
  .lore-section:global(.folio-lore) .sketchbook-layout { background: transparent; border: 0; border-radius: 0; box-shadow: none; overflow: visible; }
  .lore-section:global(.folio-lore) .chapter-tabs { background: transparent; border: 0; width: clamp(9rem, 17vw, 14rem); }
  .lore-section:global(.folio-lore) .chapter-panels { align-self: stretch; min-width: 0; }
  .lore-section:global(.folio-lore) .chapter-panel { display: none; position: static; opacity: 1; transform: none; transition: none; }
  .lore-section:global(.folio-lore) .chapter-panel.active { display: block; }
  .lore-section:global(.folio-lore) .chapter-panel .panel-paper { box-sizing: border-box; height: auto; min-height: 250px; padding: 0; }
  @media (max-width: 767px) {
    .lore-section:global(.folio-lore) .chapter-tabs { width: 100%; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
</style>
