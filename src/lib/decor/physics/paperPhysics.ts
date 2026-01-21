/**
 * Paper Physics Engine
 * Lightweight 2D physics simulation for floating paper scraps
 * - Wind-based drift with turbulence
 * - Viewport border collisions with bounce
 * - Drag integration with throw momentum
 */

export interface PhysicsBody {
    id: string;
    x: number;
    y: number;
    vx: number;
    vy: number;
    rot: number;
    vrot: number;
    w: number;
    h: number;
    dragging: boolean;
    pinned: boolean;
}

export interface PhysicsConfig {
    // Wind
    windStrength: number;      // Base wind force multiplier (0-1)
    gustInterval: number;      // Seconds between gusts
    gustStrength: number;      // Gust force multiplier
    gustDecay: number;         // How fast gusts decay (per second)

    // Physics
    damping: number;           // Velocity damping per second (0-1)
    rotDamping: number;        // Rotation damping
    restitution: number;       // Bounce factor (0-1)
    maxSpeed: number;          // Max velocity in px/s
    throwScale: number;        // Multiplier for throw velocity

    // Bounds
    padding: number;           // Viewport edge padding
}

const DEFAULT_CONFIG: PhysicsConfig = {
    windStrength: 0.65,
    gustInterval: 2.2,
    gustStrength: 250,
    gustDecay: 1.1,

    damping: 0.96,           // More floaty, slower decay
    rotDamping: 0.97,
    restitution: 0.65,      // Less bouncy, more papery
    maxSpeed: 1000,
    throwScale: 1.5,

    padding: 20,
};

type PositionCallback = (id: string, x: number, y: number, rot: number) => void;
type BatchPositionCallback = (bodies: PhysicsBody[]) => void;

class PaperPhysicsEngine {
    private bodies: Map<string, PhysicsBody> = new Map();
    private config: PhysicsConfig = { ...DEFAULT_CONFIG };
    private enabled: boolean = false;
    private running: boolean = false;
    private frozen: boolean = false;
    private rafId: number | null = null;
    private lastTime: number = 0;

    // Viewport bounds
    private viewportWidth: number = 0;
    private viewportHeight: number = 0;

    // Wind state
    private windTime: number = 0;
    private gustX: number = 0;
    private gustY: number = 0;
    private lastGustTime: number = 0;

    // Position update callbacks
    private onPositionUpdate: PositionCallback | null = null;
    private onBatchUpdate: BatchPositionCallback | null = null;

    // Drag tracking for throw velocity
    private dragHistory: Map<string, Array<{ x: number; y: number; t: number }>> = new Map();

    constructor() {
        this.loop = this.loop.bind(this);
    }

    /**
     * Set the callback for individual position updates
     */
    setPositionCallback(callback: PositionCallback) {
        this.onPositionUpdate = callback;
    }

    /**
     * Set the callback for batched position updates
     */
    setBatchUpdateCallback(callback: BatchPositionCallback) {
        this.onBatchUpdate = callback;
    }

    /**
     * Update viewport bounds
     */
    setViewportBounds(width: number, height: number) {
        this.viewportWidth = width;
        this.viewportHeight = height;
    }

    /**
     * Update physics configuration
     */
    setConfig(partial: Partial<PhysicsConfig>) {
        this.config = { ...this.config, ...partial };
    }

    /**
     * Get current configuration
     */
    getConfig(): PhysicsConfig {
        return { ...this.config };
    }

    /**
     * Register a new physics body
     */
    registerScrap(id: string, x: number, y: number, w: number, h: number, rot: number = 0): PhysicsBody {
        // Avoid re-registering the same ID
        const existing = this.bodies.get(id);
        if (existing) {
            existing.x = x;
            existing.y = y;
            existing.w = w;
            existing.h = h;
            existing.rot = rot;
            return existing;
        }

        const body: PhysicsBody = {
            id,
            x,
            y,
            vx: 0,
            vy: 0,
            rot,
            vrot: 0,
            w: w || 100,
            h: h || 80,
            dragging: false,
            pinned: false,
        };
        this.bodies.set(id, body);
        this.dragHistory.set(id, []);
        return body;
    }

    /**
     * Unregister a physics body
     */
    unregisterScrap(id: string) {
        this.bodies.delete(id);
        this.dragHistory.delete(id);
    }

    /**
     * Update scrap size (for collision bounds)
     */
    setSize(id: string, w: number, h: number) {
        const body = this.bodies.get(id);
        if (body) {
            body.w = Math.max(w, 20);
            body.h = Math.max(h, 20);
        }
    }

    /**
     * Set scrap position (e.g., from drag)
     */
    setPosition(id: string, x: number, y: number) {
        const body = this.bodies.get(id);
        if (body) {
            // Track position history for throw calculation
            if (body.dragging) {
                const history = this.dragHistory.get(id);
                if (history) {
                    history.push({ x, y, t: performance.now() });
                    // Keep only last 6 points
                    while (history.length > 6) {
                        history.shift();
                    }
                }
            }
            body.x = x;
            body.y = y;
        }
    }

    /**
     * Set dragging state
     */
    setDragging(id: string, dragging: boolean) {
        const body = this.bodies.get(id);
        if (!body) return;

        if (dragging) {
            // Starting drag - reset history
            body.dragging = true;
            body.vx = 0;
            body.vy = 0;
            this.dragHistory.set(id, [{ x: body.x, y: body.y, t: performance.now() }]);
        } else {
            // Ending drag - calculate throw velocity
            body.dragging = false;
            const history = this.dragHistory.get(id);

            if (history && history.length >= 2) {
                const start = history[0];
                const end = history[history.length - 1];
                const dt = (end.t - start.t) / 1000; // Convert to seconds

                if (dt > 0.01) { // Avoid division by tiny dt
                    let ivx = ((end.x - start.x) / dt) * this.config.throwScale;
                    let ivy = ((end.y - start.y) / dt) * this.config.throwScale;

                    // Clamp to max speed
                    const speed = Math.sqrt(ivx * ivx + ivy * ivy);
                    if (speed > this.config.maxSpeed) {
                        const scale = this.config.maxSpeed / speed;
                        ivx *= scale;
                        ivy *= scale;
                    }

                    body.vx = ivx;
                    body.vy = ivy;
                    // Add a bit of rotation based on throw
                    body.vrot += (ivx * 0.005) * (Math.random() - 0.5);
                }
            }

            this.dragHistory.set(id, []);
        }
    }

    /**
     * Apply an impulse to a scrap
     */
    applyImpulse(id: string, ivx: number, ivy: number) {
        const body = this.bodies.get(id);
        if (body && !body.dragging && !body.pinned) {
            body.vx += ivx;
            body.vy += ivy;
            // Clamp
            const speed = Math.sqrt(body.vx * body.vx + body.vy * body.vy);
            if (speed > this.config.maxSpeed) {
                const scale = this.config.maxSpeed / speed;
                body.vx *= scale;
                body.vy *= scale;
            }
        }
    }

    /**
     * Apply impulse to all scraps (nudge)
     */
    nudgeAll(strength: number = 1) {
        const angle = Math.random() * Math.PI * 2;
        const force = 300 * strength;
        const baseIvx = Math.cos(angle) * force;
        const baseIvy = Math.sin(angle) * force;

        this.bodies.forEach((body) => {
            if (!body.dragging && !body.pinned) {
                // Add some randomness per scrap
                const randomFactor = 0.5 + Math.random() * 0.5;
                this.applyImpulse(body.id, baseIvx * randomFactor, baseIvy * randomFactor);
                body.vrot += (Math.random() - 0.5) * 0.5;
            }
        });
    }

    /**
     * Freeze all scraps (stop all motion)
     */
    freezeAll() {
        this.frozen = true;
        this.bodies.forEach((body) => {
            body.vx = 0;
            body.vy = 0;
            body.vrot = 0;
        });
        this.gustX = 0;
        this.gustY = 0;
    }

    /**
     * Set frozen state explicitly
     */
    setFrozen(frozen: boolean) {
        this.frozen = frozen;
        if (frozen) {
            this.bodies.forEach((body) => {
                body.vx = 0;
                body.vy = 0;
                body.vrot = 0;
            });
        }
    }

    /**
     * Enable/disable the physics simulation
     */
    setEnabled(enabled: boolean) {
        this.enabled = enabled;
        if (enabled && !this.running) {
            this.start();
        } else if (!enabled && this.running) {
            this.stop();
        }
    }

    /**
     * Check if physics is enabled
     */
    isEnabled(): boolean {
        return this.enabled;
    }

    /**
     * Start the physics simulation
     */
    start() {
        if (this.running) return;
        this.running = true;
        this.lastTime = performance.now();
        // Don't reset windTime or lastGustTime to avoid jumpy behavior
        this.rafId = requestAnimationFrame(this.loop);
    }

    /**
     * Stop the physics simulation
     */
    stop() {
        this.running = false;
        if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }

    /**
     * Main physics loop
     */
    private loop(currentTime: number) {
        if (!this.running || !this.enabled) {
            this.rafId = null;
            return;
        }

        const dt = Math.min((currentTime - this.lastTime) / 1000, 0.05); // Cap dt at 50ms
        this.lastTime = currentTime;
        this.windTime += dt;

        // Update gust
        this.updateGust(dt);

        const bodyArray = Array.from(this.bodies.values());

        // Update each body
        if (!this.frozen) {
            bodyArray.forEach((body) => {
                if (!body.dragging && !body.pinned) {
                    this.updateBody(body, dt);
                }
            });

            // Resolve scrap-to-scrap collisions
            this.resolveAllCollisions(bodyArray);
        }

        // Notify batch update
        if (this.onBatchUpdate) {
            this.onBatchUpdate(bodyArray);
        }

        this.rafId = requestAnimationFrame(this.loop);
    }

    /**
     * Update gust state
     */
    private updateGust(dt: number) {
        // Trigger new gust periodically
        if (this.windTime - this.lastGustTime > this.config.gustInterval) {
            this.lastGustTime = this.windTime;
            const angle = Math.random() * Math.PI * 2;
            this.gustX = Math.cos(angle) * this.config.gustStrength;
            this.gustY = Math.sin(angle) * this.config.gustStrength;
        }

        // Decay gust
        const decay = Math.pow(0.5, dt * this.config.gustDecay);
        this.gustX *= decay;
        this.gustY *= decay;
    }

    /**
     * Calculate wind force at a position
     */
    private calculateWind(x: number, y: number): { wx: number; wy: number } {
        const t = this.windTime;
        const strength = this.config.windStrength * 120; // Increased base multiplier

        // Smooth oscillating wind field
        const wx = strength * (
            Math.sin(t * 0.5) * 0.7 +
            Math.sin((t + y * 0.002) * 0.3) * 0.3
        ) + this.gustX;

        const wy = strength * (
            Math.cos(t * 0.4) * 0.6 +
            Math.sin((t + x * 0.002) * 0.2) * 0.4
        ) + this.gustY;

        return { wx, wy };
    }

    /**
     * Update a single physics body
     */
    private updateBody(body: PhysicsBody, dt: number) {
        const { wx, wy } = this.calculateWind(body.x, body.y);

        // Apply wind as acceleration
        body.vx += wx * dt;
        body.vy += wy * dt;

        // Add rotation noise based on movement
        const speed = Math.sqrt(body.vx * body.vx + body.vy * body.vy);
        body.vrot += (Math.random() - 0.5) * 0.1 * (speed / 100) * this.config.windStrength;

        // Apply damping
        const dampFactor = Math.pow(this.config.damping, dt * 60);
        body.vx *= dampFactor;
        body.vy *= dampFactor;
        body.vrot *= Math.pow(this.config.rotDamping, dt * 60);

        // Clamp velocity
        if (speed > this.config.maxSpeed) {
            const scale = this.config.maxSpeed / speed;
            body.vx *= scale;
            body.vy *= scale;
        }

        // Integrate position
        body.x += body.vx * dt;
        body.y += body.vy * dt;
        body.rot += body.vrot * dt;

        // Clamp rotation to avoid crazy spinning
        body.rot = body.rot % (Math.PI * 2);
        if (Math.abs(body.vrot) > 3) {
            body.vrot = Math.sign(body.vrot) * 3;
        }

        // Border collisions
        this.handleBorderCollision(body);
    }

    /**
     * Resolve collisions between all scraps
     */
    private resolveAllCollisions(bodies: PhysicsBody[]) {
        for (let i = 0; i < bodies.length; i++) {
            for (let j = i + 1; j < bodies.length; j++) {
                this.handleScrapCollision(bodies[i], bodies[j]);
            }
        }
    }

    /**
     * Handle collision between two scraps
     */
    private handleScrapCollision(bodyA: PhysicsBody, bodyB: PhysicsBody) {
        // Find centers
        const cxA = bodyA.x + bodyA.w / 2;
        const cyA = bodyA.y + bodyA.h / 2;
        const cxB = bodyB.x + bodyB.w / 2;
        const cyB = bodyB.y + bodyB.h / 2;

        const dx = cxB - cxA;
        const dy = cyB - cyA;
        const distance = Math.sqrt(dx * dx + dy * dy);

        // Use an average "radius" for circular bounce, but slightly reduced to feel tighter
        const radiusA = (bodyA.w + bodyA.h) / 4.2;
        const radiusB = (bodyB.w + bodyB.h) / 4.2;
        const minDistance = radiusA + radiusB;

        if (distance < minDistance && distance > 1) {
            const nx = dx / distance;
            const ny = dy / distance;

            // Separate them
            const overlap = minDistance - distance;

            if (bodyA.dragging) {
                bodyB.x += nx * overlap;
                bodyB.y += ny * overlap;
            } else if (bodyB.dragging) {
                bodyA.x -= nx * overlap;
                bodyA.y -= ny * overlap;
            } else {
                bodyA.x -= nx * overlap * 0.5;
                bodyA.y -= ny * overlap * 0.5;
                bodyB.x += nx * overlap * 0.5;
                bodyB.y += ny * overlap * 0.5;
            }

            // Relative velocity
            const rV = {
                x: bodyB.vx - bodyA.vx,
                y: bodyB.vy - bodyA.vy
            };

            // Velocity along normal
            const velNormal = rV.x * nx + rV.y * ny;

            // Only resolve if velocities are towards each other
            if (velNormal < 0) {
                const restitution = this.config.restitution;
                const j = -(1 + restitution) * velNormal;
                const impulse = j / 2;

                if (!bodyA.dragging) {
                    bodyA.vx -= impulse * nx;
                    bodyA.vy -= impulse * ny;
                    // Add rotational impulse based on off-center hit (approximated)
                    const tx = -ny;
                    const ty = nx;
                    const tangentVel = rV.x * tx + rV.y * ty;
                    bodyA.vrot -= tangentVel * 0.01 + (Math.random() - 0.5) * 0.1;
                }
                if (!bodyB.dragging) {
                    bodyB.vx += impulse * nx;
                    bodyB.vy += impulse * ny;
                    const tx = -ny;
                    const ty = nx;
                    const tangentVel = rV.x * tx + rV.y * ty;
                    bodyB.vrot += tangentVel * 0.01 + (Math.random() - 0.5) * 0.1;
                }
            }
        }
    }

    /**
     * Handle viewport border collisions
     */
    private handleBorderCollision(body: PhysicsBody) {
        const pad = this.config.padding;
        const minX = pad;
        const minY = pad;
        const maxX = this.viewportWidth - body.w - pad;
        const maxY = this.viewportHeight - body.h - pad;

        // Skip if viewport not set
        if (this.viewportWidth <= 0 || this.viewportHeight <= 0) return;

        const restitution = this.config.restitution;

        // Left border
        if (body.x < minX) {
            body.x = minX;
            body.vx = Math.abs(body.vx) * restitution;
            body.vrot += (Math.random() - 0.5) * 0.05;
        }

        // Right border
        if (body.x > maxX) {
            body.x = maxX;
            body.vx = -Math.abs(body.vx) * restitution;
            body.vrot += (Math.random() - 0.5) * 0.05;
        }

        // Top border
        if (body.y < minY) {
            body.y = minY;
            body.vy = Math.abs(body.vy) * restitution;
            body.vrot += (Math.random() - 0.5) * 0.05;
        }

        // Bottom border
        if (body.y > maxY) {
            body.y = maxY;
            body.vy = -Math.abs(body.vy) * restitution;
            body.vrot += (Math.random() - 0.5) * 0.05;
        }
    }

    /**
     * Get body by ID
     */
    getBody(id: string): PhysicsBody | undefined {
        return this.bodies.get(id);
    }

    /**
     * Get all bodies
     */
    getAllBodies(): PhysicsBody[] {
        return Array.from(this.bodies.values());
    }

    /**
     * Clear all bodies
     */
    clear() {
        this.bodies.clear();
        this.dragHistory.clear();
    }

    /**
     * Destroy the engine
     */
    destroy() {
        this.stop();
        this.clear();
        this.onPositionUpdate = null;
        this.onBatchUpdate = null;
    }
}

// Singleton instance
let engineInstance: PaperPhysicsEngine | null = null;

export function getPaperPhysics(): PaperPhysicsEngine {
    if (!engineInstance) {
        engineInstance = new PaperPhysicsEngine();
    }
    return engineInstance;
}

export function destroyPaperPhysics() {
    if (engineInstance) {
        engineInstance.destroy();
        engineInstance = null;
    }
}

export type { PaperPhysicsEngine };
