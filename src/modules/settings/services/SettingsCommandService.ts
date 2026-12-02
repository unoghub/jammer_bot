import { singleton } from "tsyringe";

@singleton()
export class SettingsCommandService {
  readonly snakeCaseTranslationMap = new Map<string, string>();
}
