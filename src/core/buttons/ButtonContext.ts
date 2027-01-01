import type {
  ButtonInteraction,
  InteractionEditReplyOptions,
  InteractionReplyOptions,
  InteractionUpdateOptions,
  MessagePayload,
} from "discord.js";
import type { AnyGuard, GuardClass, GuardData } from "../guards/Guard";

export class ButtonContext {
  constructor(public readonly interaction: ButtonInteraction) {
    this.buttonId = interaction.customId;
  }

  get user() {
    return this.interaction.user;
  }
  get guild() {
    return this.interaction.guild;
  }
  get member() {
    return this.interaction.member;
  }
  get name() {
    return this.interaction.customId;
  }
  get message() {
    return this.interaction.message;
  }

  async reply(options: string | MessagePayload | InteractionReplyOptions): Promise<void> {
    await this.interaction.reply(options);
  }

  async update(options: string | MessagePayload | InteractionUpdateOptions): Promise<void> {
    await this.interaction.update(options);
  }

  async defer(ephemeral = false): Promise<void> {
    await this.interaction.deferReply({ ephemeral });
  }

  private readonly guardData = new Map<GuardClass, unknown>();

  _setGuardData(guard: AnyGuard, data: unknown) {
    this.guardData.set(guard.constructor as GuardClass, data);
  }

  get<G extends AnyGuard>(guard: GuardClass<G>): GuardData<G> {
    if (!this.guardData.has(guard)) {
      throw new Error(`No data for ${guard.name}. Is it even in this command's guards?`);
    }
    return this.guardData.get(guard) as GuardData<G>;
  }

  public buttonId: string;
}
