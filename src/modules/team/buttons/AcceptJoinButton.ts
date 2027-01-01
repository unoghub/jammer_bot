import { singleton } from "tsyringe";
import { Button } from "../../../core/buttons/Button";
import { ButtonBuilder, ButtonStyle, Guild } from "discord.js";

@singleton()
export class AcceptJoinButton extends Button {
  protected readonly baseData = new ButtonBuilder()
    .setCustomId("accept_join")
    .setLabel("Accept")
    .setStyle(ButtonStyle.Success);

  guild?: Guild;
}
