import { EventEmitter } from "node:events";
import type { Client, Role } from "discord.js";
import { singleton } from "tsyringe";

type AppEvents = {
  roleDeleted: [role: Role];
  botReady: [client: Client];
};

@singleton()
export class AppEventBus {
  private readonly emitter = new EventEmitter();

  emit<K extends keyof AppEvents>(event: K, ...args: AppEvents[K]): void {
    this.emitter.emit(event, ...args);
  }

  on<K extends keyof AppEvents>(event: K, listener: (...args: AppEvents[K]) => void): () => void {
    this.emitter.on(event, listener);
    return () => this.emitter.off(event, listener);
  }

  once<K extends keyof AppEvents>(event: K, listener: (...args: AppEvents[K]) => void): () => void {
    this.emitter.once(event, listener);
    return () => this.emitter.off(event, listener);
  }
}
