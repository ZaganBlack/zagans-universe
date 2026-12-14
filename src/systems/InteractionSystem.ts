
export interface InteractionZone {
    id: string;

    x: number;
    y: number;

    radius: number;

    prompt: string;

    enabled: boolean;

    onInteract: () => void;
}

export class InteractionSystem {
    private zones = new Map<string, InteractionZone>();

    private activeZone: InteractionZone | null = null;

    private enabled = true;

    public register(zone: InteractionZone): void {
        this.zones.set(zone.id, zone);
    }

    public unregister(id: string): void {
        this.zones.delete(id);

        if (this.activeZone?.id === id) {
            this.activeZone = null;
        }
    }

    public setEnabled(enabled: boolean): void {
        this.enabled = enabled;

        if (!enabled) {
            this.activeZone = null;
        }
    }

    public setZoneEnabled(
        id: string,
        enabled: boolean
    ): void {
        const zone = this.zones.get(id);

        if (zone) {
            zone.enabled = enabled;
        }

        if (!enabled && this.activeZone?.id === id) {
            this.activeZone = null;
        }
    }

    public update(x: number, y: number): void {
        this.activeZone = null;

        if (!this.enabled) {
            return;
        }

        let nearestDistance = Infinity;

        for (const zone of this.zones.values()) {
            if (!zone.enabled) {
                continue;
            }

            // Compare squared distances; no square root needed in the frame loop.
            const dx = x - zone.x;
            const dy = y - zone.y;
            const distance = dx * dx + dy * dy;

            if (
                distance <= zone.radius * zone.radius &&
                distance < nearestDistance
            ) {
                nearestDistance = distance;
                this.activeZone = zone;
            }
        }
    }

    public interact(): boolean {
        if (!this.enabled || !this.activeZone?.enabled) {
            return false;
        }

        this.activeZone.onInteract();

        return true;
    }

    public getActiveZone(): InteractionZone | null {
        return this.activeZone;
    }

    public getZones(): readonly InteractionZone[] {
        return Array.from(this.zones.values());
    }

    public clear(): void {
        this.zones.clear();
        this.activeZone = null;
    }
}
