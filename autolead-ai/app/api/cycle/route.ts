import { runAutonomousCycle } from "@/agents";
import { isStoreLockError } from "@/lib/store";

export async function POST(request: Request) {
  const suppliedKey = request.headers.get("idempotency-key")?.trim();
  if (suppliedKey && !/^[a-zA-Z0-9:_-]{1,150}$/.test(suppliedKey)) {
    return Response.json({ error: "Invalid idempotency key." }, { status: 400 });
  }
  try {
    return Response.json(await runAutonomousCycle({ idempotencyKey: suppliedKey ?? `manual:${crypto.randomUUID()}` }));
  } catch (error) {
    if (isStoreLockError(error)) return Response.json({ error: "An autonomous cycle is already running." }, { status: 409, headers: { "Retry-After": "30" } });
    console.error("Autonomous cycle failed:", error);
    return Response.json({ error: "The autonomous cycle did not finish." }, { status: 503 });
  }
}