import type { jamSettings } from "../database/schema";

export type JamSettingKey = Exclude<keyof typeof jamSettings.$inferSelect, "guild">;
