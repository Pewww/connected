import { createApp } from "./app";
import type { Env } from "./env";

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    return createApp(env).fetch(request, env, ctx);
  }
} satisfies ExportedHandler<Env>;
