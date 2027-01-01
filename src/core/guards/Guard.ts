import type { ButtonContext } from "../buttons/ButtonContext.ts";
import type { CommandContext } from "../commands/CommandContext.ts";
import type { GuardResult } from "./GuardResult.ts";

export type AnyContext = CommandContext | ButtonContext;

export interface Guard<TData = void> {
  check(context: AnyContext): Promise<GuardResult<TData>>;
}

export type AnyGuard = {
  check(
    context: AnyContext,
  ):
    | { allowed: false; message?: string }
    | { allowed: true; data?: unknown }
    | Promise<{ allowed: false; message?: string } | { allowed: true; data?: unknown }>;
};

export type GuardClass<G extends AnyGuard = AnyGuard> = abstract new (...args: any[]) => G;
export type GuardData<G extends AnyGuard> =
  Extract<Awaited<ReturnType<G["check"]>>, { allowed: true }> extends { data: infer D }
    ? D
    : undefined;
