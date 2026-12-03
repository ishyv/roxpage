<!--
  SchedulePlanner.svelte
  
  Full-featured open-planner spread for the standalone /schedule page.
  Two-page layout: Mon-Wed (left) | Thu-Sun (right)
  With brush-stroke underlines, sparse accents, and planner typography.
-->
<script lang="ts">
  import { reveal } from '$lib/motion/reveal';
  import BrushStroke from './BrushStroke.svelte';
  import WeekNav from './WeekNav.svelte';
  import ScheduleLegendTag from '$lib/comp/rox-page/sections/ScheduleLegendTag.svelte';
  import { downloadIcs, type WeekScheduleData } from '$lib/ics/build-week-ics';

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

  interface AdjacentWeek {
    id: string;
    weekStartISO: string;
  }

  interface Props {
    weekStartISO?: string;
    schedule?: ScheduleDay[];
    approxSpawnText?: string;
    accuracyRate?: number;
    timezone?: string;
    categories?: ScheduleCategory[];
    updatedAtISO?: string;
    prevWeek?: AdjacentWeek | null;
    nextWeek?: AdjacentWeek | null;
    class?: string;
  }

  const DEFAULT_DAY_TITLE = 'TBA';

  let {
    weekStartISO = '',
    schedule = [
      { dayLabel: 'Monday', dateLabel: '—', slots: [{ title: DEFAULT_DAY_TITLE, time: '', type: 'off' }] },
      { dayLabel: 'Tuesday', dateLabel: '—', slots: [{ title: DEFAULT_DAY_TITLE, time: '', type: 'off' }] },
      { dayLabel: 'Wednesday', dateLabel: '—', slots: [{ title: DEFAULT_DAY_TITLE, time: '', type: 'off' }] },
      { dayLabel: 'Thursday', dateLabel: '—', slots: [{ title: DEFAULT_DAY_TITLE, time: '', type: 'off' }] },
      { dayLabel: 'Friday', dateLabel: '—', slots: [{ title: DEFAULT_DAY_TITLE, time: '', type: 'off' }] },
      { dayLabel: 'Saturday', dateLabel: '—', slots: [{ title: DEFAULT_DAY_TITLE, time: '', type: 'off' }] },
      { dayLabel: 'Sunday', dateLabel: '—', slots: [{ title: DEFAULT_DAY_TITLE, time: '', type: 'off' }] },
    ],
    approxSpawnText = '',
    accuracyRate,
    timezone = 'GMT+8',
    categories = [],
    updatedAtISO = '',
    prevWeek = null,
    nextWeek = null,
    class: className = '',
  }: Props = $props();

  // Brush stroke palette — derived from category colors, max 5
  const FALLBACK_STROKE_COLORS = [
    '#E07B67', '#9B8BB8', '#6B9BD2', '#81C784', '#FFB74D'
  ];

  const strokeColors = $derived.by(() => {
    const usedColors = categories
      .filter(c => c.key !== 'off')
      .sort((a, b) => a.order - b.order)
      .map(c => c.color)
      .slice(0, 5);
    return usedColors.length >= 2 ? usedColors : FALLBACK_STROKE_COLORS;
  });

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

  function getCategoryName(type: string | undefined): string {
    if (!type || type === 'off') return '';
    const category = categoriesByKey[type];
    return category?.name ?? type;
  }

  const accuracyPercent = $derived(accuracyRate == null ? null : Math.round(accuracyRate * 100));

  // Split schedule into left (Mon-Wed) and right (Thu-Sun) pages
  const leftPageDays = $derived(schedule.slice(0, 3));
  const rightPageDays = $derived(schedule.slice(3, 7));

  // Week label
  const weekLabel = $derived.by(() => {
    if (!weekStartISO) return 'Weekly Planner';
    const [y, m, d] = weekStartISO.split('-').map(Number);
    const start = new Date(Date.UTC(y, m - 1, d));
    const end = new Date(Date.UTC(y, m - 1, d + 6));
    const fmt = (dt: Date) => dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
    return `${fmt(start)} — ${fmt(end)}`;
  });

  // ICS download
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

  // Last updated label
  const updatedLabel = $derived.by(() => {
    if (!updatedAtISO) return '';
    const d = new Date(updatedAtISO);
    if (!Number.isFinite(d.getTime())) return '';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  });
</script>

<div class="schedule-planner {className}">
  <!-- Header with week navigation -->
  <div class="planner-header" use:reveal={{ delay: 100 }}>
    <div class="header-top">
      <div class="header-title-group">
        <h2 class="planner-title font-serif">Weekly Planner</h2>
        {#if approxSpawnText}
          <span class="spawn-text font-sans">{approxSpawnText}</span>
        {/if}
      </div>
      <div class="header-meta font-sans">
        <span class="meta-tz">{timezone}</span>
        {#if accuracyPercent !== null}
          <span class="meta-sep" aria-hidden="true">·</span>
          <span class="meta-accuracy">{accuracyPercent}% accuracy</span>
        {/if}
      </div>
    </div>

    <WeekNav
      {weekLabel}
      {prevWeek}
      {nextWeek}
    />
  </div>

  <!-- Planner spread -->
  <div class="planner-spread-wrapper">
    <div class="planner-spread" use:reveal={{ delay: 200, y: 12 }}>

      <!-- Center spine with ring binding -->
      <div class="planner-spine" aria-hidden="true">
        <div class="spine-shadow-left"></div>
        <div class="spine-gutter"></div>
        <div class="spine-rings">
          {#each Array(6) as _, i (i)}
            <div class="spine-ring"></div>
          {/each}
        </div>
        <div class="spine-shadow-right"></div>
      </div>

      <!-- Left page: Mon-Wed -->
      <div class="planner-page page-left">
        <div class="page-texture page-texture-left" aria-hidden="true"></div>
        <div class="page-ruled-lines" aria-hidden="true"></div>
        <div class="page-margin-line" aria-hidden="true"></div>

        <!-- Washi tape accent -->
        <div class="washi-accent washi-left" aria-hidden="true"></div>

        <div class="page-days">
          {#each leftPageDays as day, i (day.dayLabel)}
            {@const isOff = day.slots.every(s => s.type === 'off')}
            <div
              class="day-entry"
              class:off={isOff}
              use:reveal={{ delay: 300 + (i * 80), x: -8 }}
            >
              <div class="day-header">
                <span class="day-label font-serif">{day.dayLabel}</span>
                {#if day.dateLabel && day.dateLabel !== '—'}
                  <span class="day-date font-sans">{day.dateLabel}</span>
                {/if}
                <div class="brush-underline">
                  <BrushStroke
                    color={isOff ? 'var(--color-ink-faint)' : strokeColors[i % strokeColors.length]}
                    seed={i * 31}
                    opacity={isOff ? 0.18 : 0.55}
                    height={8}
                  />
                </div>
              </div>

              <div class="day-slots">
                {#each day.slots as slot, slotIndex (slotIndex)}
                  {#if slot.type === 'off'}
                    <div class="slot slot-off">
                      <span class="slot-off-text font-sans">{slot.title}</span>
                    </div>
                  {:else}
                    <div class="slot slot-active">
                      <div class="slot-marker" style="background: {getCategoryColor(slot.type)};"></div>
                      <div class="slot-info">
                        <span class="slot-title font-sans">{slot.title}</span>
                        <div class="slot-meta">
                          {#if slot.time}
                            <span class="slot-time-pill font-sans">{slot.time}</span>
                          {/if}
                          {#if slot.type && slot.type !== 'off'}
                            <span
                              class="slot-type-stamp font-sans"
                              style:color={className === 'folio-planner' ? undefined : getCategoryColor(slot.type)}
                            >{getCategoryName(slot.type)}</span>
                          {/if}
                        </div>
                      </div>
                    </div>
                  {/if}
                {/each}
              </div>
            </div>
          {/each}
        </div>

        <!-- Page curl -->
        <div class="page-curl page-curl-left" aria-hidden="true"></div>
      </div>

      <!-- Right page: Thu-Sun -->
      <div class="planner-page page-right">
        <div class="page-texture page-texture-right" aria-hidden="true"></div>
        <div class="page-ruled-lines" aria-hidden="true"></div>
        <div class="page-margin-line" aria-hidden="true"></div>

        <div class="page-days">
          {#each rightPageDays as day, i (day.dayLabel)}
            {@const dayIndex = i + 3}
            {@const isOff = day.slots.every(s => s.type === 'off')}
            <div
              class="day-entry"
              class:off={isOff}
              use:reveal={{ delay: 380 + (i * 80), x: 8 }}
            >
              <div class="day-header">
                <span class="day-label font-serif">{day.dayLabel}</span>
                {#if day.dateLabel && day.dateLabel !== '—'}
                  <span class="day-date font-sans">{day.dateLabel}</span>
                {/if}
                <div class="brush-underline">
                  <BrushStroke
                    color={isOff ? 'var(--color-ink-faint)' : strokeColors[dayIndex % strokeColors.length]}
                    seed={dayIndex * 31}
                    opacity={isOff ? 0.18 : 0.55}
                    height={8}
                  />
                </div>
              </div>

              <div class="day-slots">
                {#each day.slots as slot, slotIndex (slotIndex)}
                  {#if slot.type === 'off'}
                    <div class="slot slot-off">
                      <span class="slot-off-text font-sans">{slot.title}</span>
                    </div>
                  {:else}
                    <div class="slot slot-active">
                      <div class="slot-marker" style="background: {getCategoryColor(slot.type)};"></div>
                      <div class="slot-info">
                        <span class="slot-title font-sans">{slot.title}</span>
                        <div class="slot-meta">
                          {#if slot.time}
                            <span class="slot-time-pill font-sans">{slot.time}</span>
                          {/if}
                          {#if slot.type && slot.type !== 'off'}
                            <span
                              class="slot-type-stamp font-sans"
                              style:color={className === 'folio-planner' ? undefined : getCategoryColor(slot.type)}
                            >{getCategoryName(slot.type)}</span>
                          {/if}
                        </div>
                      </div>
                    </div>
                  {/if}
                {/each}
              </div>
            </div>
          {/each}
        </div>

        <!-- Handwritten annotation -->
        <div class="handwritten-note font-serif" use:reveal={{ delay: 700, rotate: -2 }}>
          * times approximate
        </div>

        <!-- Page curl -->
        <div class="page-curl page-curl-right" aria-hidden="true"></div>

        <!-- Color swatches margin doodle -->
        <div class="margin-swatches" aria-hidden="true">
          {#each strokeColors.slice(0, 3) as color, i (i)}
            <div class="swatch-dot" style="background: {color};"></div>
          {/each}
        </div>
      </div>
    </div>

    <!-- Calendar download tab -->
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

  <!-- Legend + footer -->
  <div class="planner-bottom" use:reveal={{ delay: 600 }}>
    {#if legendCategories.length > 0}
      <div class="schedule-legend">
        {#each legendCategories as category (category.key)}
          <ScheduleLegendTag
            categoryKey={category.key}
            name={category.name}
            color={category.color}
          />
        {/each}
      </div>
    {/if}

    {#if updatedLabel}
      <span class="footer-updated font-sans">Last updated {updatedLabel}</span>
    {/if}
  </div>
</div>

<style>
  .schedule-planner {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0;
  }

  /* ========== HEADER ========== */
  .planner-header {
    margin-bottom: 1.5rem;
  }

  .header-top {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-end;
    gap: 0.75rem;
    margin-bottom: 0.5rem;
  }

  .header-title-group {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .planner-title {
    font-size: 2.4rem;
    font-weight: 600;
    color: var(--color-ink);
    margin: 0;
    position: relative;
    line-height: 1.1;
  }

  .planner-title::after {
    content: '';
    position: absolute;
    bottom: 2px;
    left: -4px;
    right: -4px;
    height: 10px;
    background: var(--color-postit-yellow);
    opacity: 0.35;
    z-index: -1;
    border-radius: 2px;
  }

  .spawn-text {
    font-size: 0.7rem;
    color: var(--color-ink-muted);
    letter-spacing: 0.04em;
  }

  .header-meta {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.7rem;
    color: var(--color-ink-muted);
  }

  .meta-sep {
    opacity: 0.4;
  }

  .meta-tz {
    font-weight: 600;
    letter-spacing: 0.04em;
  }

  .meta-accuracy {
    color: var(--color-ink-faint);
  }

  /* ========== PLANNER SPREAD ========== */
  .planner-spread-wrapper {
    position: relative;
  }

  .planner-spread {
    display: flex;
    flex-direction: column;
    position: relative;
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 6px;
    box-shadow:
      0 1px 3px rgba(0, 0, 0, 0.05),
      0 4px 12px rgba(0, 0, 0, 0.06),
      0 12px 32px rgba(0, 0, 0, 0.04);
    overflow: hidden;
  }

  @media (min-width: 768px) {
    .planner-spread {
      flex-direction: row;
      min-height: 520px;
    }
  }

  @media (min-width: 1024px) {
    .planner-spread {
      min-height: 580px;
    }
  }

  /* ========== SPINE / BINDING ========== */
  .planner-spine {
    display: none;
    position: absolute;
    left: 50%;
    top: 0;
    bottom: 0;
    width: 32px;
    transform: translateX(-50%);
    z-index: 5;
    pointer-events: none;
  }

  @media (min-width: 768px) {
    .planner-spine {
      display: block;
    }
  }

  .spine-gutter {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      90deg,
      var(--color-paper-edge) 0%,
      var(--color-paper-dark) 35%,
      var(--color-paper-dark) 65%,
      var(--color-paper-edge) 100%
    );
    border-left: 1px solid var(--color-border);
    border-right: 1px solid var(--color-border);
  }

  .spine-rings {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-evenly;
    align-items: center;
    padding: 2rem 0;
    z-index: 1;
  }

  .spine-ring {
    width: 16px;
    height: 16px;
    border: 2px solid var(--color-ink-muted);
    border-radius: 50%;
    background: var(--color-paper);
    opacity: 0.35;
  }

  .spine-shadow-left {
    position: absolute;
    right: 100%;
    top: 0;
    bottom: 0;
    width: 20px;
    background: linear-gradient(to left, rgba(0, 0, 0, 0.06), transparent);
  }

  .spine-shadow-right {
    position: absolute;
    left: 100%;
    top: 0;
    bottom: 0;
    width: 20px;
    background: linear-gradient(to right, rgba(0, 0, 0, 0.06), transparent);
  }

  /* ========== PAGES ========== */
  .planner-page {
    flex: 1;
    position: relative;
    padding: 1.75rem 1.5rem 1.5rem;
    min-height: 300px;
  }

  /* Subtle texture difference between pages */
  .page-texture {
    position: absolute;
    inset: 0;
    pointer-events: none;
    z-index: 0;
  }

  .page-texture-left {
    background: linear-gradient(
      135deg,
      rgba(255, 255, 255, 0) 0%,
      rgba(0, 0, 0, 0.008) 100%
    );
  }

  .page-texture-right {
    background: linear-gradient(
      225deg,
      rgba(255, 255, 255, 0) 0%,
      rgba(0, 0, 0, 0.005) 100%
    );
  }

  @media (min-width: 768px) {
    .planner-page {
      padding: 2.25rem 2rem 2rem;
    }

    .page-left {
      padding-right: 2.75rem;
    }

    .page-right {
      padding-left: 2.75rem;
    }
  }

  @media (min-width: 1024px) {
    .planner-page {
      padding: 2.5rem 2.5rem 2.25rem;
    }

    .page-left {
      padding-right: 3.5rem;
    }

    .page-right {
      padding-left: 3.5rem;
    }
  }

  /* Page curl effect */
  .page-curl {
    position: absolute;
    bottom: 0;
    width: 50px;
    height: 50px;
    pointer-events: none;
    z-index: 2;
  }

  .page-curl-left {
    left: 0;
    background: linear-gradient(
      315deg,
      transparent 50%,
      rgba(0, 0, 0, 0.025) 50%,
      rgba(0, 0, 0, 0.008) 100%
    );
  }

  .page-curl-right {
    right: 0;
    background: linear-gradient(
      225deg,
      transparent 50%,
      rgba(0, 0, 0, 0.025) 50%,
      rgba(0, 0, 0, 0.008) 100%
    );
  }

  /* Washi tape accent */
  .washi-accent {
    position: absolute;
    z-index: 3;
    pointer-events: none;
  }

  .washi-left {
    top: -3px;
    left: 14px;
    width: 64px;
    height: 18px;
    background: linear-gradient(
      135deg,
      rgba(248, 187, 217, 0.35) 0%,
      rgba(248, 187, 217, 0.2) 50%,
      rgba(248, 187, 217, 0.3) 100%
    );
    border-top: 1px dashed rgba(200, 130, 170, 0.2);
    border-bottom: 1px dashed rgba(200, 130, 170, 0.2);
    transform: rotate(-6deg);
  }

  /* Ruled lines */
  .page-ruled-lines {
    position: absolute;
    inset: 0;
    background-image: repeating-linear-gradient(
      to bottom,
      transparent 0px,
      transparent 31px,
      var(--color-rule-blue-soft) 31px,
      var(--color-rule-blue-soft) 32px
    );
    background-size: 100% 32px;
    opacity: 0.3;
    pointer-events: none;
    z-index: 0;
  }

  /* Margin line */
  .page-margin-line {
    position: absolute;
    top: 0;
    bottom: 0;
    width: 1px;
    background: var(--color-margin-red-soft);
    opacity: 0.4;
    pointer-events: none;
    z-index: 0;
  }

  .page-left .page-margin-line {
    left: 3rem;
  }

  .page-right .page-margin-line {
    left: 2.5rem;
  }

  @media (min-width: 1024px) {
    .page-left .page-margin-line {
      left: 3.5rem;
    }

    .page-right .page-margin-line {
      left: 3rem;
    }
  }

  /* ========== DAY ENTRIES ========== */
  .page-days {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .day-entry {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding-bottom: 0.75rem;
    border-bottom: 1px dashed var(--color-border-soft);
    transition: opacity var(--transition-smooth);
  }

  .day-entry:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  .day-entry.off {
    opacity: 0.45;
  }

  /* ========== DAY HEADER ========== */
  .day-header {
    margin-bottom: 0.5rem;
    position: relative;
  }

  .day-label {
    font-size: 1.35rem;
    font-weight: 600;
    color: var(--color-ink);
    line-height: 1.2;
  }

  .day-date {
    font-size: 0.7rem;
    color: var(--color-ink-muted);
    letter-spacing: 0.03em;
    margin-left: 0.625rem;
    vertical-align: baseline;
  }

  .brush-underline {
    height: 8px;
    margin-top: 2px;
    max-width: 180px;
  }

  @media (min-width: 768px) {
    .day-label {
      font-size: 1.5rem;
    }

    .brush-underline {
      max-width: 220px;
    }
  }

  @media (min-width: 1024px) {
    .day-label {
      font-size: 1.6rem;
    }
  }

  /* ========== SLOTS ========== */
  .day-slots {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding-left: 0.375rem;
    flex: 1;
  }

  .slot {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
  }

  .slot-off-text {
    font-size: 0.85rem;
    color: var(--color-ink-faint);
    font-style: italic;
    padding: 0.25rem 0;
  }

  .slot-active {
    display: flex;
    align-items: flex-start;
    gap: 0.625rem;
    padding: 0.5rem 0.625rem;
    background: linear-gradient(
      90deg,
      color-mix(in oklab, var(--color-note-bg) 15%, transparent) 0%,
      transparent 65%
    );
    border-radius: 4px;
    margin: 0 -0.375rem;
  }

  .slot-marker {
    width: 4px;
    min-height: 28px;
    border-radius: 2px;
    flex-shrink: 0;
    margin-top: 2px;
  }

  .slot-info {
    flex: 1;
    min-width: 0;
  }

  .slot-title {
    font-size: 0.95rem;
    font-weight: 500;
    color: var(--color-ink);
    line-height: 1.4;
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .slot-meta {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    margin-top: 0.25rem;
  }

  .slot-time-pill {
    font-size: 0.7rem;
    font-weight: 600;
    color: var(--color-ink-muted);
    background: var(--color-paper-edge);
    padding: 2px 8px;
    border-radius: 10px;
    letter-spacing: 0.02em;
    white-space: nowrap;
    border: 1px solid var(--color-border-soft);
  }

  .slot-type-stamp {
    font-size: 0.6rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    opacity: 0.7;
  }

  @media (min-width: 768px) {
    .slot-title {
      font-size: 1rem;
    }

    .slot-off-text {
      font-size: 0.9rem;
    }

    .slot-marker {
      min-height: 32px;
    }
  }

  /* ========== HANDWRITTEN NOTE ========== */
  .handwritten-note {
    position: absolute;
    bottom: 1rem;
    right: 1.5rem;
    font-size: 0.8rem;
    font-style: italic;
    color: var(--color-ink-muted);
    opacity: 0.45;
    transform: rotate(-2deg);
    z-index: 2;
  }

  /* ========== MARGIN SWATCHES ========== */
  .margin-swatches {
    position: absolute;
    bottom: 1rem;
    right: 1rem;
    display: flex;
    gap: 4px;
    z-index: 2;
    transform: rotate(-3deg);
    display: none;
  }

  .swatch-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    opacity: 0.2;
  }

  @media (min-width: 1024px) {
    .margin-swatches {
      display: flex;
      bottom: 1.25rem;
      right: 1.25rem;
      gap: 5px;
    }

    .swatch-dot {
      width: 10px;
      height: 10px;
    }

    .handwritten-note {
      bottom: 2.75rem;
      right: 1.75rem;
      font-size: 0.85rem;
    }
  }

  /* ========== BOTTOM: LEGEND + FOOTER ========== */
  .planner-bottom {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 1rem;
    margin-top: 1.75rem;
    padding-top: 0.25rem;
  }

  .schedule-legend {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.625rem;
  }

  .footer-updated {
    font-size: 0.6rem;
    color: var(--color-ink-faint);
    letter-spacing: 0.04em;
  }

  /* ========== CALENDAR TAB ========== */
  .calendar-tab {
    position: absolute;
    right: 1.25rem;
    bottom: -40px;
    padding: 0.5rem 1rem;
    background: linear-gradient(
      to bottom,
      var(--color-note-bg),
      var(--color-note-bg-strong)
    );
    border: 1px solid var(--color-note-border);
    border-top: none;
    border-radius: 0 0 6px 6px;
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
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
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
      inset 0 1px 2px rgba(255, 255, 255, 0.6);
  }

  .calendar-tab:focus-visible {
    outline: 2px solid var(--color-note-focus);
    outline-offset: 2px;
  }

  .calendar-tab-text {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--color-note-text);
    letter-spacing: 0.02em;
  }

  .calendar-tab-icon {
    font-size: 0.9rem;
    filter: grayscale(0.2) brightness(0.9);
  }

  /* ========== RESPONSIVE: MOBILE ========== */
  @media (max-width: 767px) {
    .planner-page {
      padding: 1.5rem 1.25rem;
      min-height: auto;
    }

    .page-left {
      border-bottom: 2px solid var(--color-border);
    }

    .page-left .page-margin-line,
    .page-right .page-margin-line {
      left: 2rem;
    }

    .page-curl,
    .washi-accent {
      display: none;
    }

    .day-entry {
      flex: none;
      padding-bottom: 0.625rem;
    }

    .day-label {
      font-size: 1.2rem;
    }

    .brush-underline {
      max-width: 140px;
    }

    .handwritten-note {
      position: relative;
      bottom: auto;
      right: auto;
      margin-top: 0.75rem;
      text-align: right;
      font-size: 0.75rem;
    }

    .calendar-tab {
      right: 0.75rem;
      bottom: -36px;
      padding: 0.4rem 0.75rem;
    }

    .calendar-tab-text {
      font-size: 0.65rem;
    }

    .planner-title {
      font-size: 1.8rem;
    }
  }

  .schedule-planner:global(.folio-planner) { padding-inline: 0; }
  .schedule-planner:global(.folio-planner) .planner-header { margin-block-end: 1.1rem; }
  .schedule-planner:global(.folio-planner) .planner-title { color: #151c30; }
  .schedule-planner:global(.folio-planner) .planner-title::after { display: none; }
  .schedule-planner:global(.folio-planner) .planner-spread {
    background: #151c30; border: 0; border-radius: 0; box-shadow: none;
  }
  .schedule-planner:global(.folio-planner) .planner-page {
    min-width: 0; color: #151c30; background: #faf3e6; border: 0; border-radius: 0; box-shadow: none;
  }
  .schedule-planner:global(.folio-planner) :is(.planner-spine, .page-texture, .page-margin-line, .page-ruled-lines, .page-curl, .washi-accent, .margin-swatches, .brush-underline) { display: none; }
  .schedule-planner:global(.folio-planner) .day-entry { min-height: auto; padding-block: 0.65rem; border-top: 1px solid #564b4947; }
  .schedule-planner:global(.folio-planner) .day-label { color: #151c30; }
  .schedule-planner:global(.folio-planner) .slot-title { overflow-wrap: anywhere; }
  @media (max-width: 767px) {
    .schedule-planner:global(.folio-planner) .planner-page { padding: 0.55rem 1rem; }
  }
  .schedule-planner:global(.folio-planner) :is(.meta-tz, .meta-accuracy, .spawn-text, .slot-off-text, .slot-time-pill, .slot-type-stamp, .footer-updated, .handwritten-note) { color: #564b49; }
  .schedule-planner:global(.folio-planner) .calendar-tab {
    position: static; min-height: 44px; margin-block-start: 1rem; background: #151c30;
    color: #f0e8d8; border: 1px solid #151c30; border-radius: 0; box-shadow: none; transform: none;
  }
  .schedule-planner:global(.folio-planner) .calendar-tab:hover { background: #f0e8d8; color: #151c30; }
  .schedule-planner:global(.folio-planner) .calendar-tab:focus-visible { outline-color: #151c30; }
  .schedule-planner:global(.folio-planner) .calendar-tab-text { color: inherit; }
  .schedule-planner:global(.folio-planner) .calendar-tab-icon { display: none; }
  .schedule-planner:global(.folio-planner) .footer-updated { font-size: 0.8rem; }
  .schedule-planner:global(.folio-planner) :global(.week-nav-btn) { min-height: 44px; min-width: 44px; justify-content: center; }
  .schedule-planner:global(.folio-planner) :global(.week-nav-spacer) { width: 44px; }
</style>
