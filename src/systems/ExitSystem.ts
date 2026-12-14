
import type { Room } from '../core/Room';

export interface ExitZone {
    id: string;

    x: number;
    y: number;

    width: number;
    height: number;

    enabled: boolean;

    destination: () => Room;
}

export class ExitSystem {
    private zones = new Map<string, ExitZone>();

    private enabled = true;

    public register(zone: ExitZone): void {
        this.zones.set(zone.id, zone);
    }

    public unregister(id: string): void {
        this.zones.delete(id);
    }

    public setEnabled(enabled: boolean): void {
        this.enabled = enabled;
    }

    public setZoneEnabled(
        id: string,
        enabled: boolean
    ): void {
        const zone = this.zones.get(id);

        if (zone) {
            zone.enabled = enabled;
        }
    }

    public detect(
        x: number,
        y: number
    ): ExitZone | null {
        if (!this.enabled) {
            return null;
        }

        for (const zone of this.zones.values()) {
            if (!zone.enabled) {
                continue;
            }

            const inside =
                x >= zone.x &&
                x < zone.x + zone.width &&
                y >= zone.y &&
                y < zone.y + zone.height;

            if (inside) {
                return zone;
            }
        }

        return null;
    }

    public getZones(): readonly ExitZone[] {
        return Array.from(this.zones.values());
    }

    public clear(): void {
        this.zones.clear();
    }
}
