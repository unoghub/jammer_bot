import { inject, injectable } from "tsyringe";
import { ButtonRegistry } from "./ButtonRegistry";
import type { ButtonInteraction } from "discord.js";
import { ButtonContext } from "./ButtonContext";
import { TOKENS } from "../../config/tokens";
import type { Logger } from "../../infrastructure/logger/Logger.ts";
import { GuardRunner } from "../guards/GuardRunner.ts";
import { CooldownManager } from "../cooldowns/CooldownManager.ts";

@injectable()
export class ButtonHandler {
  constructor(
    private readonly registry: ButtonRegistry,
    private readonly guards: GuardRunner,
    private readonly cooldowns: CooldownManager,
    @inject(TOKENS.Logger) private readonly logger: Logger,
  ) {}

  async handle(interaction: ButtonInteraction): Promise<void> {
    if (interaction.customId.startsWith("__")) {
      this.logger.info("Ignoring internal button", { button: interaction.customId });
    }
    try {
      const start = Date.now();
      const context = new ButtonContext(interaction);
      const button = this.registry.get(context.name);
      if (!button) {
        this.logger.error("Unknown button", { button: interaction.customId });
        throw new Error("This button is currently unavailable.");
      }
      const result = await this.guards.run(button.guards ?? [], context);
      if (!result.allowed) throw new Error(result.message ?? "You cannot use this button.");

      const remaining = this.cooldowns.acquire(context.name, context.user.id, button.cooldown ?? 0);
      if (remaining > 0) {
        throw new Error(
          `Please wait ${Math.ceil(remaining / 1000)} second(s) before using this button again.`,
        );
      }
      await button.clicked.emit(context);
      this.logger.info("Button handled", {
        button: context.name,
        userId: context.user.id,
        durationMs: Date.now() - start,
      });
    } catch (error) {
      this.logger.error("Error handling button", {
        button: interaction.customId,
        userId: interaction.user.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
