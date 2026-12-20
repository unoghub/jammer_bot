import { EventEmitter } from "events";
import { jamSettings } from "../database/schema";
import { settingTypes, type JamSettingKey } from "./types";
import type { DatabaseService } from "../database/DatabaseService";
import { eq } from "drizzle-orm";
import type { SettingType } from "./types";
import type { Guild, GuildManager } from "discord.js";

export interface SettingChangeEvent {
  guild: Guild;
  oldValue: string | null;
  newValue: string | null;
}

export class BotSetting extends EventEmitter {
  constructor(
    public readonly key: JamSettingKey,
    private readonly client: GuildManager,
    private readonly db: DatabaseService,
  ) {
    super();
    this.settingType = settingTypes[key];
  }

  readonly settingType: SettingType;

  async get(guild: Guild, required?: boolean): Promise<string | null> {
    const db = this.db.db;
    const [row] = await db
      .select({ guild: jamSettings.guild, value: jamSettings[this.key] })
      .from(jamSettings)
      .where(eq(jamSettings.guild, guild.id))
      .$withCache();

    if (required && !row) {
      throw new Error(`Setting ${this.key} is required for guild ${guild}`);
    }

    return row?.value ?? null;
  }

  async getAll(): Promise<{ guild: Guild; value: string | null }[]> {
    const db = this.db.db;
    const rows = await db
      .select({ guildId: jamSettings.guild, value: jamSettings[this.key] })
      .from(jamSettings)
      .$withCache();

    const guilds = await Promise.all(
      rows.map(async (row) => {
        const guild = await this.client.client.guilds.fetch(row.guildId).catch(() => null);
        return guild ? { guild, value: row.value } : null;
      }),
    );

    return guilds.filter(
      (guild): guild is { guild: Guild; value: string | null } => guild !== null,
    );
  }

  async set(guild: Guild, newValue: string | null): Promise<void> {
    const db = this.db.db;

    const oldValue = await this.get(guild);
    if (oldValue === newValue) return;

    await db
      .insert(jamSettings)
      .values({ guild: guild.id, [this.key]: newValue })
      .onConflictDoUpdate({
        target: jamSettings.guild,
        set: { [this.key]: newValue },
      });

    this.emit("change", { guild, oldValue, newValue } satisfies SettingChangeEvent);
  }

  onChange(listener: (event: SettingChangeEvent) => void): this {
    return this.on("change", listener);
  }
}
