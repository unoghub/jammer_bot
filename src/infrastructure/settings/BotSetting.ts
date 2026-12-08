import { EventEmitter } from "events";
import { jamSettings } from "../database/schema";
import { settingTypes, type JamSettingKey } from "./types";
import type { DatabaseService } from "../database/DatabaseService";
import { eq } from "drizzle-orm";
import type { SettingType } from "./types";

export interface SettingChangeEvent {
  oldValue: string | null;
  newValue: string | null;
}

export class BotSetting extends EventEmitter {
  constructor(
    public readonly key: JamSettingKey,
    private readonly db: DatabaseService,
  ) {
    super();
    this.settingType = settingTypes[key];
  }

  readonly settingType: SettingType;

  async get(guildId: string, required?: boolean): Promise<string | null> {
    const db = this.db.db;
    const [row] = await db
      .select({ guild: jamSettings.guild, value: jamSettings[this.key] })
      .from(jamSettings)
      .where(eq(jamSettings.guild, guildId))
      .$withCache();

    if (required && !row) {
      throw new Error(`Setting ${this.key} is required for guild ${guildId}`);
    }

    return row?.value ?? null;
  }

  async set(guildId: string, newValue: string | null): Promise<void> {
    const db = this.db.db;

    const oldValue = await this.get(guildId);
    if (oldValue === newValue) return;

    await db
      .insert(jamSettings)
      .values({ guild: guildId, [this.key]: newValue })
      .onConflictDoUpdate({
        target: jamSettings.guild,
        set: { [this.key]: newValue },
      });

    this.emit("change", { oldValue, newValue } satisfies SettingChangeEvent);
  }

  onChange(listener: (event: SettingChangeEvent) => void): this {
    return this.on("change", listener);
  }
}
