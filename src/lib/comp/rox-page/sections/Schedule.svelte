<script lang="ts">
  import { reveal } from "$lib/motion/reveal";
  import { SketchLine, MarginNote } from "$lib/effects";
  import ScheduleLegendTag from "./ScheduleLegendTag.svelte";
  import SectionDecor from "$lib/comp/decor/SectionDecor.svelte";
  import { downloadIcs, type WeekScheduleData } from "$lib/ics/build-week-ics";

  interface StreamSlot {
    title: string;
    time?: string;
    type?: string;
  }

  interface ScheduleDay {
    dow?: number;
    dayLabel: string;
    dateLabel?: string;
    slots: StreamSlot[];
  }

  interface ScheduleCategory {
    key: string;
    name: string;
    color: string;
    order: number;
  }

  interface Props {
    title?: string;
    weekStartISO?: string;
    schedule?: ScheduleDay[];
    approxSpawnText?: string;
    accuracyRate?: number;
    timezone?: string;
    categories?: ScheduleCategory[];
    class?: string;
  }

  const DEFAULT_DAY_TITLE = "TBA"
  
  let {
    title = "Weekly Planner",
    weekStartISO = "",
    schedule = [
      { dayLabel: "Monday", dateLabel: "—", slots: [{ title: DEFAULT_DAY_TITLE, time: "", type: "off" }] },
      { dayLabel: "Tuesday", dateLabel: "—", slots: [{ title: DEFAULT_DAY_TITLE, time: "", type: "off" }] },
      { dayLabel: "Wednesday", dateLabel: "—", slots: [{ title: DEFAULT_DAY_TITLE, time: "", type: "off" }] },
      { dayLabel: "Thursday", dateLabel: "—", slots: [{ title: DEFAULT_DAY_TITLE, time: "", type: "off" }] },
      { dayLabel: "Friday", dateLabel: "—", slots: [{ title: DEFAULT_DAY_TITLE, time: "", type: "off" }] },
      { dayLabel: "Saturday", dateLabel: "—", slots: [{ title: DEFAULT_DAY_TITLE, time: "", type: "off" }] },
      { dayLabel: "Sunday", dateLabel: "—", slots: [{ title: DEFAULT_DAY_TITLE, time: "", type: "off" }] },
    ],
    approxSpawnText = "Mon / Wed / Thu · Around 9PM GMT+8",
    accuracyRate = 0.69,
    timezone = "GMT+8",
    categories = [],
    class: className = "",
  }: Props = $props();

  const categoriesByKey = $derived.by(() => {
    const map: Record<string, ScheduleCategory> = {};
    for (const cat of categories) {
      map[cat.key] = cat;
    }
    return map;
  });

  const usedCategoryKeys = $derived.by(() => {
    const keys = new Set<string>();
    for (const day of schedule) {
      for (const slot of day.slots) {
        if (slot.type && slot.type !== 'off') {
          keys.add(slot.type);
        }
      }
    }
    return keys;
  });

  const legendCategories = $derived.by(() => {
    return categories
      .filter(cat => usedCategoryKeys.has(cat.key))
      .sort((a, b) => a.order - b.order);
  });

  function getCategoryColor(type: string | undefined): string {
    if (!type) return 'var(--color-warm-gray)';
    const category = categoriesByKey[type];
    return category?.color ?? 'var(--color-warm-gray)';
  }

  const accuracyPercent = $derived(Math.round((accuracyRate ?? 0.75) * 100));

  // Split schedule into left (Mon-Wed) and right (Thu-Sun) pages
  const leftPageDays = $derived(schedule.slice(0, 3));
  const rightPageDays = $derived(schedule.slice(3, 7));

  // Check if we have valid schedule data for ICS download
  const canDownloadIcs = $derived(Boolean(weekStartISO && schedule.length > 0));

  function handleAddToCalendar() {
    if (!canDownloadIcs) return;
    
    const weekData: WeekScheduleData = {
      weekStartISO,
      timezone,
      approxSpawnText,
      days: schedule.map((day, i) => ({
        ...day,
        dow: day.dow ?? i
      }))
    };
    
    downloadIcs(weekData);
  }
</script>

<section id="schedule" class="schedule-section {className}" style="view-transition-name: section-schedule">
  <!-- Section decor background layer -->
  {#if className !== 'folio-schedule'}<SectionDecor variant="schedule" />{/if}

  <div class="schedule-container">
    <!-- Planner header -->
    <div class="planner-header" use:reveal={{ delay: 100 }}>
      <h2 class="planner-title font-serif">
        <a href="#schedule" class="section-anchor" aria-label="Link to {title}">¶</a>
        {title}
        <SketchLine mode="underline" delay={200} color="var(--color-ink-muted)" />
      </h2>
      <div class="planner-meta font-sans">
        <span class="meta-badge">{approxSpawnText}</span>
        <span class="meta-accuracy">{accuracyPercent}% accuracy</span>
      </div>
    </div>

    <!-- Planner spread: two-page layout -->
    <div class="planner-spread-wrapper">
      <div class="planner-spread" use:reveal={{ delay: 200, y: 15 }}>
        <!-- Spine/binding decoration -->
        <div class="planner-spine" aria-hidden="true">
          <div class="spine-rings">
            {#each Array(5) as _}
              <div class="spine-ring"></div>
            {/each}
          </div>
        </div>

        <!-- Left page: Mon-Wed -->
        <div class="planner-page page-left">
          <div class="page-ruled-lines" aria-hidden="true"></div>
          <div class="page-margin" aria-hidden="true"></div>
          
          <div class="page-days">
            {#each leftPageDays as day, i}
              <div 
                class="day-row" 
                class:off={day.slots[0]?.type === "off"}
                class:stream-day={day.slots[0]?.type !== "off"}
                use:reveal={{ delay: 300 + (i * 100), x: -10 }}
              >
                <div class="day-marker" style="--marker-color: {getCategoryColor(day.slots[0]?.type)}"></div>
                <div class="day-info">
                  <span class="day-label font-serif">{day.dayLabel}</span>
                  <span class="day-date font-sans">{day.dateLabel ?? '—'}</span>
                </div>
                <div class="day-content">
                  {#each day.slots as slot}
                    {#if slot.type === "off"}
                      <span class="slot-off font-sans">{slot.title}</span>
                    {:else}
                      <div class="slot-active">
                        <span class="slot-time font-sans">{slot.time}</span>
                        <span class="slot-title font-sans">{slot.title}</span>
                      </div>
                    {/if}
                  {/each}
                </div>
              </div>
            {/each}
          </div>
          
          <!-- Scribble margin note -->
          <MarginNote text="sleep schedule: 404" position="bottom-left" delay={600} />
        </div>

        <!-- Right page: Thu-Sun -->
        <div class="planner-page page-right">
          <div class="page-ruled-lines" aria-hidden="true"></div>
          <div class="page-margin" aria-hidden="true"></div>
          
          <div class="page-days">
            {#each rightPageDays as day, i}
              <div 
                class="day-row" 
                class:off={day.slots[0]?.type === "off"}
                class:stream-day={day.slots[0]?.type !== "off"}
                use:reveal={{ delay: 400 + (i * 100), x: 10 }}
              >
                <div class="day-marker" style="--marker-color: {getCategoryColor(day.slots[0]?.type)}"></div>
                <div class="day-info">
                  <span class="day-label font-serif">{day.dayLabel}</span>
                  <span class="day-date font-sans">{day.dateLabel ?? '—'}</span>
                </div>
                <div class="day-content">
                  {#each day.slots as slot}
                    {#if slot.type === "off"}
                      <span class="slot-off font-sans">{slot.title}</span>
                    {:else}
                      <div class="slot-active">
                        <span class="slot-time font-sans">{slot.time}</span>
                        <span class="slot-title font-sans">{slot.title}</span>
                      </div>
                    {/if}
                  {/each}
                </div>
              </div>
            {/each}
          </div>

          <!-- Handwritten annotation -->
          <div class="handwritten-note font-serif" use:reveal={{ delay: 800, rotate: -2 }}>
            * Times approximate
          </div>
        </div>
      </div>

      <!-- Add to Calendar bookmark tab (desktop & mobile) -->
      {#if canDownloadIcs}
        <button
          class="calendar-tab"
          onclick={handleAddToCalendar}
          aria-label="Add schedule to calendar"
          title="Download .ics file"
        >
          <span class="calendar-tab-icon" aria-hidden="true">📅</span>
          <span class="calendar-tab-text font-sans">Add to calendar</span>
        </button>
      {/if}
    </div>

    <!-- Legend -->
    <div class="schedule-legend" use:reveal={{ delay: 700 }}>
      {#each legendCategories as category}
        <ScheduleLegendTag 
          categoryKey={category.key}
          name={category.name}
          color={category.color}
        />
      {/each}
    </div>

    <!-- Link to full schedule page -->
    <div class="schedule-cta" use:reveal={{ delay: 800, y: 6 }}>
      <a
        href="/schedule"
        class="open-planner-link font-sans"
        data-sveltekit-preload-code="hover"
        data-sveltekit-preload-data="hover"
      >
        <span>Open full planner</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M5 12h14M12 5l7 7-7 7"/>
        </svg>
      </a>
    </div>
  </div>
</section>

<style>
  .schedule-section {
    padding: 4rem 1rem;
    background: var(--color-paper-warm);
    position: relative;
    overflow: hidden;
  }

  .schedule-container {
    max-width: 1000px;
    margin: 0 auto;
    position: relative;
  }

  /* Planner header */
  .planner-header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-end;
    gap: 1rem;
    margin-bottom: 1.5rem;
  }

  .planner-title {
    font-size: 2.2rem;
    font-weight: 600;
    color: var(--color-ink);
    margin: 0;
    position: relative;
    display: inline-block;
  }

  .planner-title::after {
    content: '';
    position: absolute;
    bottom: 2px;
    left: -4px;
    right: -4px;
    height: 8px;
    background: var(--color-postit-yellow);
    opacity: 0.4;
    z-index: -1;
    border-radius: 2px;
  }

  .planner-meta {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 0.25rem;
  }

  .meta-badge {
    font-size: 0.7rem;
    color: var(--color-ink-muted);
    letter-spacing: 0.05em;
  }

  .meta-accuracy {
    font-size: 0.6rem;
    color: var(--color-ink-faint);
  }

  /* Planner spread - two pages side by side */
  .planner-spread {
    display: flex;
    flex-direction: column;
    gap: 0;
    position: relative;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 4px;
    box-shadow: var(--shadow-panel);
    overflow: hidden;
  }

  @media (min-width: 768px) {
    .planner-spread {
      flex-direction: row;
    }
  }

  /* Spine/binding in center */
  .planner-spine {
    display: none;
    position: absolute;
    left: 50%;
    top: 0;
    bottom: 0;
    width: 24px;
    transform: translateX(-50%);
    background: linear-gradient(90deg, 
      var(--color-paper-edge) 0%, 
      var(--color-paper-dark) 30%,
      var(--color-paper-dark) 70%,
      var(--color-paper-edge) 100%
    );
    z-index: 5;
    border-left: 1px solid var(--color-border);
    border-right: 1px solid var(--color-border);
  }

  @media (min-width: 768px) {
    .planner-spine {
      display: block;
    }
  }

  .spine-rings {
    display: flex;
    flex-direction: column;
    justify-content: space-evenly;
    height: 100%;
    padding: 1.5rem 0;
    align-items: center;
  }

  .spine-ring {
    width: 14px;
    height: 14px;
    border: 2px solid var(--color-ink-muted);
    border-radius: 50%;
    background: var(--color-paper);
    opacity: 0.4;
  }

  /* Individual pages */
  .planner-page {
    flex: 1;
    position: relative;
    padding: 1.5rem;
    min-height: 280px;
  }

  @media (min-width: 768px) {
    .page-left {
      padding-right: 2rem;
    }
    .page-right {
      padding-left: 2rem;
    }
  }

  /* Ruled lines background */
  .page-ruled-lines {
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
    opacity: 0.4;
    pointer-events: none;
  }

  /* Margin line */
  .page-margin {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1px;
    background: var(--color-margin-red-soft);
    opacity: 0.4;
    pointer-events: none;
  }

  .page-left .page-margin {
    left: 3rem;
  }

  .page-right .page-margin {
    left: 2.5rem;
  }

  /* Day rows */
  .page-days {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .day-row {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 0.625rem 0;
    border-bottom: 1px dashed var(--color-border);
    transition: all var(--transition-smooth);
  }

  .day-row:last-child {
    border-bottom: none;
  }

  .day-row.off {
    opacity: 0.5;
  }

  .day-row.stream-day {
    background: linear-gradient(
      90deg,
      color-mix(in oklab, var(--color-note-bg) 12%, transparent) 0%,
      transparent 50%
    );
    margin: 0 -0.5rem;
    padding: 0.625rem 0.5rem;
    border-radius: 2px;
  }

  .day-marker {
    width: 4px;
    height: 100%;
    min-height: 32px;
    background: var(--marker-color, var(--color-border));
    border-radius: 2px;
    flex-shrink: 0;
  }

  .day-info {
    min-width: 80px;
    flex-shrink: 0;
  }

  .day-label {
    display: block;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--color-ink);
  }

  .day-date {
    display: block;
    font-size: 0.6rem;
    color: var(--color-ink-muted);
  }

  .day-content {
    flex: 1;
  }

  .slot-off {
    font-size: 0.75rem;
    color: var(--color-ink-faint);
    font-style: italic;
  }

  .slot-active {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .slot-time {
    font-size: 0.65rem;
    font-weight: 600;
    color: var(--color-ink-muted);
    letter-spacing: 0.02em;
  }

  .slot-title {
    font-size: 0.8rem;
    color: var(--color-ink);
    line-height: 1.4;
  }

  /* Handwritten note annotation */
  .handwritten-note {
    position: absolute;
    bottom: 1rem;
    right: 1.5rem;
    font-size: 0.75rem;
    font-style: italic;
    color: var(--color-ink-muted);
    opacity: 0.6;
    transform: rotate(-2deg);
  }

  /* Legend */
  .schedule-legend {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.625rem;
    margin-top: 1.5rem;
    padding-top: 1rem;
  }

  /* CTA link to full schedule page */
  .schedule-cta {
    display: flex;
    justify-content: center;
    margin-top: 1.25rem;
  }

  .open-planner-link {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 1.25rem;
    font-size: 0.8rem;
    font-weight: 500;
    color: var(--color-ink-muted);
    text-decoration: none;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-soft);
    background: var(--color-paper);
    transition: all var(--transition-smooth);
    letter-spacing: 0.02em;
  }

  .open-planner-link svg {
    width: 14px;
    height: 14px;
    transition: transform var(--transition-smooth);
  }

  .open-planner-link:hover {
    color: var(--color-ink);
    background: var(--color-paper-edge);
    border-color: var(--color-ink-muted);
    box-shadow: var(--shadow-page);
  }

  .open-planner-link:hover svg {
    transform: translateX(3px);
  }

  /* Responsive */
  @media (max-width: 768px) {
    .planner-page {
      padding: 1rem;
      min-height: auto;
    }

    .page-left {
      border-bottom: 2px solid var(--color-border);
    }

    .page-left .page-margin,
    .page-right .page-margin {
      left: 2rem;
    }

    .day-info {
      min-width: 70px;
    }

    .handwritten-note {
      position: relative;
      bottom: auto;
      right: auto;
      margin-top: 1rem;
      text-align: right;
    }
  }

  @media (min-width: 1024px) {
    .schedule-section {
      padding: 5rem 2rem;
    }

    .planner-page {
      padding: 2rem;
    }

    .page-left {
      padding-right: 2.5rem;
    }

    .page-right {
      padding-left: 2.5rem;
    }
  }

  /* Planner spread wrapper - positions the calendar tab */
  .planner-spread-wrapper {
    position: relative;
  }

  /* Unified Calendar Bookmark Tab (Desktop & Mobile) */
  .calendar-tab {
    position: absolute;
    right: 1rem;
    bottom: -38px;
    
    /* Bookmark-style accent background */
    padding: 0.5rem 0.875rem;
    background: linear-gradient(
      to bottom,
      var(--color-note-bg),
      var(--color-note-bg-strong)
    );
    border: 1px solid var(--color-note-border);
    border-top: none;
    border-radius: 0 0 6px 6px;
    
    /* Subtle paper shadow with accent glow */
    box-shadow: 
      0 2px 4px rgba(0, 0, 0, 0.08),
      inset 0 1px 2px rgba(255, 255, 255, 0.5),
      inset 0 -1px 1px rgba(0, 0, 0, 0.05);
    
    cursor: pointer;
    transition: 
      transform 0.2s ease,
      box-shadow 0.2s ease,
      background 0.15s ease;
    
    z-index: 10;
    
    /* Horizontal layout */
    display: inline-flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    gap: 0.375rem;
  }

  .calendar-tab:hover {
    transform: translateY(3px);
    background: linear-gradient(
      to bottom,
      var(--color-note-bg-hover),
      var(--color-note-bg-hover-strong)
    );
    box-shadow: 
      0 4px 8px rgba(0, 0, 0, 0.12),
      inset 0 1px 2px rgba(255, 255, 255, 0.6),
      inset 0 -1px 1px rgba(0, 0, 0, 0.05);
  }

  .calendar-tab:focus-visible {
    outline: 2px solid var(--color-note-focus);
    outline-offset: 2px;
  }

  .calendar-tab:active {
    transform: translateY(1px);
    box-shadow: 
      0 1px 3px rgba(0, 0, 0, 0.1),
      inset 0 1px 2px rgba(255, 255, 255, 0.4),
      inset 0 -1px 1px rgba(0, 0, 0, 0.08);
  }

  .calendar-tab-text {
    font-size: 1.2rem;
    font-weight: 600;
    color: var(--color-note-text);
    letter-spacing: 0.02em;
    margin-left: 0.375rem;
  }

  .calendar-tab-icon {
    display: inline;
    font-size: 0.9rem;
    filter: grayscale(0.2) brightness(0.9);
  }

  /* Mobile adjustments */
  @media (max-width: 767px) {
    .calendar-tab {
      right: 0.75rem;
      bottom: -36px;
      padding: 0.4rem 0.75rem;
      font-size: 0.65rem;
    }

    .calendar-tab-text {
      font-size: 0.65rem;
    }

    .calendar-tab-icon {
      font-size: 0.85rem;
    }
  }

  /* Desktop refinements */
  @media (min-width: 1024px) {
    .calendar-tab {
      right: 1.5rem;
      padding: 0.625rem 1rem;
    }

    .calendar-tab-text {
      font-size: 0.75rem;
    }

    .calendar-tab-icon {
      font-size: 1rem;
    }
  }

  .schedule-section:global(.folio-schedule) { padding: 0 !important; }
  .schedule-section:global(.folio-schedule) .schedule-container { width: 100%; max-width: none; margin: 0; padding: 0; }
  .schedule-section:global(.folio-schedule) .planner-header { text-align: left; }
  .schedule-section:global(.folio-schedule) .planner-title { color: #151c30; font: 400 clamp(2.35rem, 5.4vw, 4.1rem)/1 ETBook, Georgia, serif; }
  .schedule-section:global(.folio-schedule) .planner-title::after { display: none; }
  .schedule-section:global(.folio-schedule) .planner-spread { background: #151c30; border-radius: 0; box-shadow: none; }
  .schedule-section:global(.folio-schedule) .planner-page { background: #faf3e6; border-radius: 0; box-shadow: none; min-width: 0; }
  .schedule-section:global(.folio-schedule) :is(.planner-spine, .page-ruled-lines, .page-margin) { display: none; }
  .schedule-section:global(.folio-schedule) .day-row { border-block-start: 1px solid #564b4947; }
  .schedule-section:global(.folio-schedule) :is(.meta-badge, .meta-accuracy, .slot-off, .day-date) { color: #564b49; }
  .schedule-section:global(.folio-schedule) .slot-title { overflow-wrap: anywhere; }
</style>
