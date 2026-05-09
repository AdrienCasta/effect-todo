import { Clock, Context, Effect, Layer } from "effect";

export class AppClock extends Context.Tag("AppClock")<
  AppClock,
  { readonly now: () => Effect.Effect<Date> }
>() {}

export const AppClockLive = Layer.succeed(AppClock, {
  now: () => Clock.currentTimeMillis.pipe(Effect.map((ms) => new Date(ms))),
});
