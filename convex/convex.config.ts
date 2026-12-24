// Turns on two components: the rate limiter behind limits.ts, and the hosting that serves the app.
import rateLimiter from "@convex-dev/rate-limiter/convex.config.js";
import staticHosting from "@convex-dev/static-hosting/convex.config";
import { defineApp } from "convex/server";

// The app has the plain addresses, so any endpoint of ours sits under /api.
const app = defineApp({ httpPrefix: "/api" });
app.use(rateLimiter);
app.use(staticHosting, { httpPrefix: "/" });

export default app;
