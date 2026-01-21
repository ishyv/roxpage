<script lang="ts">
  import { reveal } from "$lib/motion/reveal";
  import OrnamentStamp from "../assets/OrnamentStamp.svelte";
  import ScheduleLegendTag from "./ScheduleLegendTag.svelte";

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
    schedule?: ScheduleDay[];
    approxSpawnText?: string;
    accuracyRate?: number;
    timezone?: string;
    categories?: ScheduleCategory[];
    class?: string;
  }

  let {
    title = "Mostly-Accurate Schedule",
    schedule = [
      { dayLabel: "Monday", dateLabel: "—", slots: [{ title: "Chat Brainwash + Bad Games", time: "9:00 PM-ish", type: "chaos" }] },
      { dayLabel: "Tuesday", dateLabel: "—", slots: [{ title: "Buffering IRL", time: "", type: "off" }] },
      { dayLabel: "Wednesday", dateLabel: "—", slots: [{ title: "BL/Anime Art Crimes", time: "9:00 PM-ish", type: "art" }] },
      { dayLabel: "Thursday", dateLabel: "—", slots: [{ title: "Lore? Maybe. Snacks? Yes.", time: "9:00 PM-ish", type: "yap" }] },
      { dayLabel: "Friday", dateLabel: "—", slots: [{ title: "Patch Notes + Recovery", time: "", type: "off" }] },
      { dayLabel: "Saturday", dateLabel: "—", slots: [{ title: "Side Quest Roulette", time: "", type: "off" }] },
      { dayLabel: "Sunday", dateLabel: "—", slots: [{ title: "Cult Meeting Adjourned", time: "", type: "off" }] },
    ],
    approxSpawnText = "Mon / Wed / Thu · Around 9PM GMT+8",
    accuracyRate = 0.75,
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

  function getCategoryName(type: string | undefined): string {
    if (!type) return 'Unknown';
    const category = categoriesByKey[type];
    if (category) return category.name;
    return type.charAt(0).toUpperCase() + type.slice(1);
  }

  const accuracyPercent = $derived(Math.round((accuracyRate ?? 0.75) * 100));
</script>

<section id="schedule" class="schedule-section {className} relative overflow-hidden">
  <OrnamentStamp id="sched-ornament-tl" position="top-left" motif="laurel" scale={1.4} opacity={0.06} offsetY="2%" offsetX="2%" />
  <OrnamentStamp id="sched-ornament-br" position="bottom-right" variant="stamp" motif="vintageSeal" scale={1.2} opacity={0.05} offsetY="5%" offsetX="5%" />

  <div class="schedule-container relative z-10">
    <div class="schedule-header">
      <h2 class="schedule-title font-serif" use:reveal>{title}</h2>
      <div class="due-date-label font-sans" use:reveal={{ delay: 200 }}>
        <span>Approx. Spawn Times</span>
        <span class="timezone">{approxSpawnText}</span>
        <span class="timezone">{accuracyPercent}% accuracy rate</span>
      </div>
    </div>

    <div class="schedule-wrapper" use:reveal={{ delay: 300, y: 0, duration: 1000 }}>
      <div class="schedule-timeline"></div>
      <div class="schedule-grid">
        {#each schedule as day, i}
          <div 
            class="day-card paper-surface depth-1 paper-tilt" 
            class:off={day.slots[0]?.type === "off"}
            use:reveal={{ delay: 400 + (i * 80), x: i % 2 === 0 ? -6 : 6, y: 10 }}
          >
            <div class="day-header">
              <span class="day-name font-serif">{day.dayLabel}</span>
              <span class="day-date font-sans">{day.dateLabel ?? '—'}</span>
            </div>

            <div class="day-slots">
              {#each day.slots as slot}
                <div
                  class="slot-item"
                  style="--slot-color: {getCategoryColor(slot.type)}"
                >
                  {#if slot.type === "off"}
                    <span class="slot-off font-sans">{slot.title}</span>
                  {:else}
                    <span class="slot-time font-sans">{slot.time}</span>
                    <span class="slot-title font-sans">{slot.title}</span>
                  {/if}
                </div>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    </div>

    <!-- Legend -->
    <div class="schedule-legend" use:reveal={{ delay: 600 }}>
      {#each legendCategories as category}
        <ScheduleLegendTag 
          categoryKey={category.key}
          name={category.name}
          color={category.color}
        />
      {/each}
    </div>
  </div>
</section>

<style>
  .schedule-section {
    padding: 4rem 1.5rem;
    background: var(--color-paper-warm);
    position: relative;
  }

  /* Subtle screentone pattern in background */
  .schedule-section::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image: radial-gradient(circle, var(--color-ink) 0.5px, transparent 0.5px);
    background-size: 8px 8px;
    opacity: 0.02;
    pointer-events: none;
  }

  .schedule-container {
    max-width: 1000px;
    margin: 0 auto;
    position: relative;
  }

  .schedule-wrapper {
    position: relative;
  }

  .schedule-timeline {
    position: absolute;
    left: 50%;
    top: 0;
    bottom: 0;
    width: 1px;
    background: var(--color-rule-blue);
    transform: scaleY(0);
    transform-origin: top;
    transition: transform 1.5s var(--motion-ease-premium, cubic-bezier(0.2, 0.8, 0.2, 1));
    z-index: 0;
    display: none;
    opacity: 0.5;
  }

  .schedule-wrapper:global(.reveal-active) .schedule-timeline {
    transform: scaleY(1);
  }

  @media (min-width: 1024px) {
    .schedule-timeline {
      display: block;
    }
  }

  .schedule-header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-end;
    gap: 1rem;
    margin-bottom: 2rem;
  }

  .schedule-title {
    font-size: 1.75rem;
    font-weight: 600;
    color: var(--color-ink);
    margin: 0;
    position: relative;
    display: inline-block;
  }

  /* Marker highlight on title */
  .schedule-title::after {
    content: '';
    position: absolute;
    bottom: 2px;
    left: -4px;
    right: -4px;
    height: 8px;
    background: var(--color-postit-yellow);
    opacity: 0.5;
    z-index: -1;
    border-radius: 2px;
  }

  .due-date-label {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    font-size: 0.7rem;
    color: var(--color-ink-muted);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    padding: 6px 10px;
    background: var(--color-paper);
    border: 1px dashed var(--color-border);
    border-radius: 2px;
  }

  .timezone {
    font-size: 0.6rem;
    opacity: 0.8;
  }

  .schedule-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.875rem;
  }

  @media (min-width: 640px) {
    .schedule-grid {
      grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
    }
  }

  .day-card {
    background: var(--color-paper);
    border: 1px solid var(--color-border);
    border-radius: 3px;
    padding: 1rem;
    transition: all var(--transition-smooth);
    display: flex;
    flex-direction: column;
    height: 100%;
    position: relative;
  }

  /* Top edge highlight */
  .day-card::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 1px;
    background: rgba(255, 255, 255, 0.8);
  }

  @media (max-width: 768px) {
    .day-card {
      background: var(--color-paper-glass);
      backdrop-filter: blur(4px);
      -webkit-backdrop-filter: blur(4px);
    }
  }

  .day-card:hover:not(.off) {
    box-shadow: var(--shadow-page-hover);
    transform: translateY(-2px);
  }

  .day-card.off {
    opacity: 0.5;
    background: var(--color-paper-edge);
  }

  .day-header {
    display: flex;
    flex-direction: column;
    margin-bottom: 0.625rem;
    padding-bottom: 0.5rem;
    border-bottom: 1px solid var(--color-border);
  }

  .day-name {
    font-size: 1rem;
    font-weight: 600;
    color: var(--color-ink);
  }

  .day-date {
    font-size: 0.6rem;
    color: var(--color-ink-muted);
    letter-spacing: 0.02em;
  }

  .day-slots {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .slot-item {
    display: flex;
    flex-direction: column;
    padding-left: 0.625rem;
    border-left: 3px solid var(--slot-color, var(--color-accent-coral));
    border-radius: 0 2px 2px 0;
    background: linear-gradient(to right, rgba(0,0,0,0.01), transparent 20%);
  }

  .slot-time {
    font-size: 0.6rem;
    font-weight: 600;
    color: var(--color-ink-muted);
    letter-spacing: 0.02em;
  }

  .slot-title {
    font-size: 0.8rem;
    color: var(--color-ink);
    line-height: 1.4;
    font-weight: 500;
  }

  .slot-off {
    font-size: 0.75rem;
    color: var(--color-ink-faint);
    font-style: italic;
  }

  .schedule-legend {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.625rem;
    margin-top: 1.5rem;
    padding-top: 1.25rem;
    border-top: 1px dashed var(--color-border);
  }

  @media (max-width: 480px) {
    .schedule-legend {
      gap: 0.5rem;
    }
  }

  @media (min-width: 1024px) {
    .schedule-grid {
      grid-template-columns: repeat(7, 1fr);
    }
  }
</style>
