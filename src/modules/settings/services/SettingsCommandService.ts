import { singleton } from "tsyringe";
import type { BotSetting } from "../../../infrastructure/settings/BotSetting";

@singleton()
export class SettingsCommandService {
  readonly snakeCaseSettingsMap = new Map<string, BotSetting>();
}
