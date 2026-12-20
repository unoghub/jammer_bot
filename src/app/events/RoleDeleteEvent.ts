import { Events, type Role } from "discord.js";
import { Event } from "../../core/events/Event.ts";
import { injectable } from "tsyringe";
import { AppEventBus } from "../../core/events/AppEventBus.ts";

@injectable()
export class RoleDeleteEvent extends Event<Events.GuildRoleDelete> {
  readonly name = Events.GuildRoleDelete;

  constructor(private readonly appEvents: AppEventBus) {
    super();
  }

  async execute(role: Role): Promise<void> {
    this.appEvents.emit("roleDeleted", role);
  }
}
