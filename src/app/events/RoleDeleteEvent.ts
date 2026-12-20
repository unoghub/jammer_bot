import { Events, type Role } from "discord.js";
import { Event } from "../../core/events/Event.ts";
import { inject, injectable } from "tsyringe";
import { AppEventBus } from "../../core/events/AppEventBus.ts";
import { TOKENS } from "../../config/tokens.ts";
import type { Logger } from "../../infrastructure/logger/Logger";

@injectable()
export class RoleDeleteEvent extends Event<Events.GuildRoleDelete> {
  readonly name = Events.GuildRoleDelete;

  constructor(
    private readonly appEvents: AppEventBus,
    @inject(TOKENS.Logger) private readonly logger: Logger,
  ) {
    super();
  }

  async execute(role: Role): Promise<void> {
    this.logger.info(
      `Role deleted: ${role.name} (${role.id}) in guild ${role.guild.name} (${role.guild.id})`,
    );
    this.appEvents.emit("roleDeleted", role);
  }
}
