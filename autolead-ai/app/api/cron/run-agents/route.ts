import { runAutonomousCycle } from "@/agents";
import { isStoreLockError } from "@/lib/store";

export async function GET(request: Request) {
  return run(request);
}

export async function POST(request: Request) {
  return run(request);
}

async function run(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (process.env.NODE_ENV === "production" && !secret) {
    return Response.json({ error: "CRON_SECRET must be configured before enabling scheduled runs." }, { status: 503 });
  }
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized cron request." }, { status: 401 });
  }
  try {
    const idempotencyKey = `vercel-cron:${new Date().toISOString().slice(0, 10)}`;
    return Response.json({ ok: true, ...(await runAutonomousCycle({ notifyAdspirer: true, idempotencyKey })) });
  } catch (error) {
    if (isStoreLockError(error)) return Response.json({ error: "Another autonomous cycle is already running." }, { status: 409, headers: { "Retry-After": "30" } });
    console.error("Scheduled agent cycle failed:", error);
    return Response.json({ error: "Scheduled agent cycle failed." }, { status: 500 });
  }
}