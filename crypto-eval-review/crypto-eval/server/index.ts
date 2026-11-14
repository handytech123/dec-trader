import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes, runCryptoProjectsSync } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import {
  setAutoSyncEnabled,
  markAutoSyncRunning,
  markAutoSyncRunOk,
  markAutoSyncRunError
} from "./autoSyncStatus";
import { initializeDurableStorage, persistDurableStorage } from "./durableStorage";
import { startLiquidityScheduler } from "../src/liquidity/scheduler";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

// Health check endpoint for external monitoring
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    service: "cryptoscore",
    time: new Date().toISOString()
  });
});

(async () => {
  await initializeDurableStorage();

  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    console.error('Request error:', err);
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, async () => {
    log(`serving on port ${port}`);
    
    const AUTO_SYNC_INTERVAL_MINUTES = 30;

    async function runAutoSync() {
      markAutoSyncRunning(true);
      try {
        console.log('Auto-sync: starting...');
        const result = await runCryptoProjectsSync(100);
        const now = new Date().toISOString();
        const next = new Date(Date.now() + AUTO_SYNC_INTERVAL_MINUTES * 60 * 1000).toISOString();
        console.log(`Auto-sync complete: ${result.message}`);
        markAutoSyncRunOk({ lastRunAt: now, nextRunAt: next });
      } catch (error: any) {
        const now = new Date().toISOString();
        const next = new Date(Date.now() + AUTO_SYNC_INTERVAL_MINUTES * 60 * 1000).toISOString();
        const msg = error.message || 'Unknown error';
        console.log(`Auto-sync error: ${msg}, will retry next cycle`);
        markAutoSyncRunError({ lastRunAt: now, nextRunAt: next, error: msg });
      }
    }

    setAutoSyncEnabled(true, AUTO_SYNC_INTERVAL_MINUTES);

    setTimeout(() => {
      runAutoSync();
      setInterval(runAutoSync, AUTO_SYNC_INTERVAL_MINUTES * 60 * 1000);
    }, 3000);

    setInterval(() => {
      persistDurableStorage().catch(() => {});
    }, 60_000);

    startLiquidityScheduler();
  });
})();
