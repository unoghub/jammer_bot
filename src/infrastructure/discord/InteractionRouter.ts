import { injectable } from "tsyringe";
import type { Interaction } from "discord.js";
import { CommandHandler } from "../../core/commands/CommandHandler.ts";
import { ButtonHandler } from "../../core/buttons/ButtonHandler.ts";

@injectable()
export class InteractionRouter {
  constructor(
    private readonly commands: CommandHandler,
    private readonly buttons: ButtonHandler,
  ) {}

  async route(interaction: Interaction): Promise<void> {
    if (interaction.isChatInputCommand()) await this.commands.handle(interaction);
    else if (interaction.isAutocomplete()) await this.commands.autocomplete(interaction);
    else if (interaction.isButton()) await this.buttons.handle(interaction);
  }
}
