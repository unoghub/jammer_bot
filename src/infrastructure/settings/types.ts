import type { jamSettings } from "../database/schema";

export type JamSettingKey = Exclude<keyof typeof jamSettings.$inferSelect, "guild">;

export type SettingType = "role" | "channel.category";

export const settingTypes = {
  participantRole: "role",
  maintainerRole: "role",
  teamCategory: "channel.category",
} as const satisfies Record<JamSettingKey, SettingType>;
