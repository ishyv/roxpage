/**
 * Shared types for the Paper Tray system
 */

// Paper shape variants
export type ShapeVariant =
    | 'torn_top'
    | 'torn_side'
    | 'ripped_corner'
    | 'crumple_fold'
    | 'notebook_rip'
    | 'angled_cut'
    | 'wavy_edge'
    | 'double_tear';

// Tint presets
export type TintPreset =
    | 'paper'
    | 'yellow'
    | 'pink'
    | 'blue'
    | 'green'
    | 'orange'
    | 'warm';

// Decoration types
export type DecorationType = 'none' | 'tape' | 'paperclip' | 'crease';

// Scrap data interface
export interface ScrapData {
    id: string;
    variant: ShapeVariant;
    tint: TintPreset;
    text: string;
    x: number;
    y: number;
    rotation: number;
    zIndex: number;
    decoration: DecorationType;
    showRules: boolean;
    vx?: number;
    vy?: number;
}

// Scrap template interface
export interface ScrapTemplate {
    id: string;
    variant: ShapeVariant;
    tint: TintPreset;
    decoration: DecorationType;
    showRules: boolean;
    label: string;
}
