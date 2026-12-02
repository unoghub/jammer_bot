import { singleton } from "tsyringe";
import type { JamSettingKey } from "./types";
import { BotSetting } from "./BotSetting";
import { DatabaseService } from "../database/DatabaseService";
import { getTableColumns } from "drizzle-orm";
import { jamSettings } from "../database/schema";

@singleton()
export class SettingsService {
  public readonly settings = new Map<JamSettingKey, BotSetting>();

  constructor(private readonly db: DatabaseService) {
    const columns = Object.keys(getTableColumns(jamSettings)) as Array<
      keyof typeof jamSettings.$inferSelect
    >;

    for (const key of columns) {
      if (key === "guild") continue;
      this.settings.set(key, new BotSetting(key, this.db));
    }
  }

  get(key: JamSettingKey): BotSetting | null {
    return this.settings.get(key) ?? null;
  }
}
