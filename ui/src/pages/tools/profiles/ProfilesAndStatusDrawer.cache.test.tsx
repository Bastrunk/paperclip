// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider, focusManager } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { queryKeys } from "@/lib/queryKeys";
import { useProfileIndexData, useProfilesData } from "./useProfilesData";
import { StatusCardDetailDrawer } from "@/pages/StatusCards/StatusCardDetailDrawer";
import type { StatusCardView } from "@/pages/StatusCards/types";

const mockToolsApi = vi.hoisted(() => ({
  listProfiles: vi.fn(),
  listProfileSummaries: vi.fn(),
  listApplications: vi.fn(),
  listConnections: vi.fn(),
  listCatalog: vi.fn(),
}));
const mockAgentsApi = vi.hoisted(() => ({ list: vi.fn() }));
const mockProjectsApi = vi.hoisted(() => ({ list: vi.fn() }));
const mockRoutinesApi = vi.hoisted(() => ({ list: vi.fn() }));
const mockStatusCardsApi = vi.hoisted(() => ({
  updates: vi.fn(),
  summaryRevisions: vi.fn(),
  dryRun: vi.fn(),
  refresh: vi.fn(),
  recompile: vi.fn(),
  patch: vi.fn(),
}));

vi.mock("@/api/tools", () => ({ toolsApi: mockToolsApi }));
vi.mock("@/api/agents", () => ({ agentsApi: mockAgentsApi }));
vi.mock("@/api/projects", () => ({ projectsApi: mockProjectsApi }));
vi.mock("@/api/routines", () => ({ routinesApi: mockRoutinesApi }));
vi.mock("@/api/statusCards", () => ({ statusCardsApi: mockStatusCardsApi }));
vi.mock("@/components/useSummaryDraftStream", () => ({ useSummaryDraftStream: () => ({ draft: null }) }));
vi.mock("@/pages/StatusCards/SummarizerAgentSelect", () => ({ SummarizerAgentSelect: () => null }));

vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);

async function flushReact(ticks = 6) {
  for (let i = 0; i < ticks; i += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
}

function triggerWindowFocus() {
  act(() => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
}

function ProfilesHarness({ companyId }: { companyId: string }) {
  useProfilesData(companyId);
  return null;
}

function ProfileIndexHarness({ companyId }: { companyId: string }) {
  useProfileIndexData(companyId);
  return null;
}

function makeCard(): StatusCardView {
  return {
    id: "card-1",
    companyId: "company-1",
    title: "Release health",
    titlePinned: true,
    interestPrompt: "Track release blockers",
    agentId: null,
    documentId: "doc-1",
    summaryBody: "All green",
    queries: [{ query: "status:in_progress" }],
    mentionedIssueIds: [],
    queryVersion: 1,
    queryCompiledAt: "2026-01-01T00:00:00.000Z",
    lastGeneratedAt: "2026-01-01T00:00:00.000Z",
    generatingIssueId: null,
    archivedAt: null,
    refreshPolicy: { mode: "manual", dailyTokenCap: null },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  } as unknown as StatusCardView;
}

describe("useProfilesData and StatusCardDetailDrawer cache reuse", () => {
  const roots: Array<{ unmount: () => void }> = [];

  afterEach(() => {
    while (roots.length > 0) act(() => roots.pop()!.unmount());
    document.body.innerHTML = "";
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("reuses warm profiles cache, ignores stale focus, refetches expired revisit, and honors invalidations", async () => {
    let now = 1_700_000_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    mockToolsApi.listProfiles.mockResolvedValue({ profiles: [] });
    mockToolsApi.listProfileSummaries.mockResolvedValue({ profiles: [] });
    mockToolsApi.listApplications.mockResolvedValue({ applications: [] });
    mockToolsApi.listConnections.mockResolvedValue({ connections: [{ id: "conn-1", name: "GitHub" }] });
    mockToolsApi.listCatalog.mockResolvedValue({ catalog: [] });
    mockAgentsApi.list.mockResolvedValue([{ id: "agent-1", name: "Builder" }]);
    mockProjectsApi.list.mockResolvedValue([{ id: "proj-1", name: "Core", archivedAt: null }]);
    mockRoutinesApi.list.mockResolvedValue([{ id: "routine-1", title: "Nightly" }]);

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const root = createRoot(document.createElement("div"));
    roots.push(root);

    const mountProfiles = () => {
      act(() => {
        root.render(
          <QueryClientProvider client={queryClient}>
            <ProfilesHarness companyId="company-1" />
            <ProfileIndexHarness companyId="company-1" />
          </QueryClientProvider>,
        );
      });
    };
    const unmountProfiles = () => {
      act(() => root.render(<QueryClientProvider client={queryClient}>{null}</QueryClientProvider>));
    };

    const expectAllProfileCounts = (count: number) => {
      expect(mockToolsApi.listProfiles).toHaveBeenCalledTimes(count);
      expect(mockToolsApi.listProfileSummaries).toHaveBeenCalledTimes(count);
      expect(mockToolsApi.listApplications).toHaveBeenCalledTimes(count);
      expect(mockToolsApi.listConnections).toHaveBeenCalledTimes(count);
      expect(mockToolsApi.listCatalog).toHaveBeenCalledTimes(count);
      expect(mockAgentsApi.list).toHaveBeenCalledTimes(count);
      expect(mockProjectsApi.list).toHaveBeenCalledTimes(count);
      expect(mockRoutinesApi.list).toHaveBeenCalledTimes(count);
    };

    mountProfiles();
    await flushReact();

    unmountProfiles();
    mountProfiles();
    await flushReact();
    expectAllProfileCounts(1);

    now += 120_000;
    triggerWindowFocus();
    await flushReact();
    expectAllProfileCounts(1);

    unmountProfiles();
    mountProfiles();
    await flushReact();
    expectAllProfileCounts(2);

    await act(async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.tools.profiles("company-1") }),
        queryClient.invalidateQueries({ queryKey: queryKeys.tools.connections("company-1") }),
        queryClient.invalidateQueries({ queryKey: queryKeys.routines.list("company-1") }),
      ]);
    });
    await flushReact();
    expect(mockToolsApi.listProfiles).toHaveBeenCalledTimes(3);
    expect(mockToolsApi.listProfileSummaries).toHaveBeenCalledTimes(3);
    expect(mockToolsApi.listConnections).toHaveBeenCalledTimes(3);
    expect(mockRoutinesApi.list).toHaveBeenCalledTimes(3);
  });

  it("reuses warm drawer cache within 30s focus and reopen, refreshes on stale focus, and honors refresh invalidation", async () => {
    let now = 1_700_000_000_000;
    vi.spyOn(Date, "now").mockImplementation(() => now);
    mockStatusCardsApi.updates.mockResolvedValue([]);
    mockStatusCardsApi.summaryRevisions.mockResolvedValue([]);
    mockStatusCardsApi.dryRun.mockResolvedValue({ queries: [], mentionedIssues: [] });
    mockStatusCardsApi.refresh.mockResolvedValue({ ok: true });

    const card = makeCard();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    roots.push(root);

    const renderDrawer = (open: boolean) => {
      act(() => {
        root.render(
          <QueryClientProvider client={queryClient}>
            <MemoryRouter>
              <StatusCardDetailDrawer card={card} companyId="company-1" open={open} onOpenChange={() => {}} initialTab="watched" />
            </MemoryRouter>
          </QueryClientProvider>,
        );
      });
    };

    renderDrawer(true);
    await flushReact();
    triggerWindowFocus();
    await flushReact();
    renderDrawer(false);
    await flushReact();
    renderDrawer(true);
    await flushReact();
    expect(mockStatusCardsApi.updates).toHaveBeenCalledTimes(1);
    expect(mockStatusCardsApi.summaryRevisions).toHaveBeenCalledTimes(1);
    expect(mockStatusCardsApi.dryRun).toHaveBeenCalledTimes(1);

    now += 35_000;
    triggerWindowFocus();
    await flushReact();
    expect(mockStatusCardsApi.updates).toHaveBeenCalledTimes(2);
    expect(mockStatusCardsApi.summaryRevisions).toHaveBeenCalledTimes(2);
    expect(mockStatusCardsApi.dryRun).toHaveBeenCalledTimes(2);

    const refreshButton = Array.from(document.body.querySelectorAll("button")).find((btn) =>
      btn.textContent?.includes("Refresh"),
    );
    expect(refreshButton).toBeTruthy();
    act(() => refreshButton!.click());
    await flushReact();

    expect(mockStatusCardsApi.refresh).toHaveBeenCalledExactlyOnceWith("card-1");
    expect(mockStatusCardsApi.updates).toHaveBeenCalledTimes(3);
    expect(mockStatusCardsApi.summaryRevisions).toHaveBeenCalledTimes(3);
    expect(mockStatusCardsApi.dryRun).toHaveBeenCalledTimes(3);
  });
});
