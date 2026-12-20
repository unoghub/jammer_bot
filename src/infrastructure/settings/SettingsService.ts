import { singleton } from "tsyringe";
import type { JamSettingKey } from "./types";
import { BotSetting } from "./BotSetting";
import { DatabaseService } from "../database/DatabaseService";
import { getTableColumns } from "drizzle-orm";
import { jamSettings } from "../database/schema";
import { DiscordClient } from "../discord/DiscordClient";

@singleton()
export class SettingsService {
  public readonly settings = new Map<JamSettingKey, BotSetting>();

  constructor(db: DatabaseService, client: DiscordClient) {
    const columns = Object.keys(getTableColumns(jamSettings)) as Array<
      keyof typeof jamSettings.$inferSelect
    >;

    for (const key of columns) {
      if (key === "guild") continue;
      this.settings.set(key, new BotSetting(key, client.client.guilds, db));
    }
  }

  get(key: JamSettingKey): BotSetting {
    const setting = this.settings.get(key);
    if (!setting) {
      throw new Error(`Setting ${key} does not exist`);
    }
    return setting;
  }
}
