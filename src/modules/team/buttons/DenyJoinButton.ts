import { singleton } from "tsyringe";
import { Button } from "../../../core/buttons/Button";
import { ButtonBuilder, ButtonStyle } from "discord.js";

@singleton()
export class DenyJoinButton extends Button {
  protected readonly baseData = new ButtonBuilder()
    .setCustomId("deny_join")
    .setLabel("Deny")
    .setStyle(ButtonStyle.Danger);

  constructor() {
    super();
  }
}
