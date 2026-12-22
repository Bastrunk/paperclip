import { updateState } from "@/lib/store";
import type { ReviewStatus } from "@/lib/types";

const statuses: ReviewStatus[] = ["Paused for Review", "Approved", "Rejected"];

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = await request.json() as { status?: ReviewStatus; headline?: string; primaryText?: string; cta?: string };
  if (body.status && !statuses.includes(body.status)) return Response.json({ error: "Invalid ad status." }, { status: 400 });
  if (body.headline !== undefined && (typeof body.headline !== "string" || !body.headline.trim())) return Response.json({ error: "Headline cannot be empty." }, { status: 400 });
  if (body.primaryText !== undefined && (typeof body.primaryText !== "string" || !body.primaryText.trim())) return Response.json({ error: "Ad copy cannot be empty." }, { status: 400 });

  try {
    const campaign = await updateState((state) => {
      const item = state.campaigns.find((candidate) => candidate.id === id);
      if (!item) return null;
      if (body.status) item.status = body.status;
      if (body.headline !== undefined) item.headline = body.headline.trim();
      if (body.primaryText !== undefined) item.primaryText = body.primaryText.trim();
      if (body.cta !== undefined) item.cta = body.cta.trim();
      return item;
    });
    if (!campaign) return Response.json({ error: "Ad not found." }, { status: 404 });
    return Response.json({ campaign });
  } catch (error) {
    console.error("Campaign update failed:", error);
    return Response.json({ error: "Campaign update failed." }, { status: 503 });
  }
}