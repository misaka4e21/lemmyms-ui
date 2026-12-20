import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../services/confirmation", () => ({
  confirmWithVarlet: vi.fn(),
}));

vi.mock("../../services/installationAdmin", async importOriginal => {
  const actual =
    await importOriginal<typeof import("../../services/installationAdmin")>();
  return {
    ...actual,
    listInstallationMediaDeletionQueue: vi.fn(),
    retryInstallationMediaDeletion: vi.fn(),
  };
});

import InstallationMediaPanel from "./InstallationMediaPanel.vue";
import {
  buttonByText,
  cleanupApp,
  emitVarletValue,
  mountInstallationComponent,
} from "./test-helpers";
import { confirmWithVarlet } from "../../services/confirmation";
import {
  listInstallationMediaDeletionQueue,
  retryInstallationMediaDeletion,
  type InstallationMediaDeletionView,
} from "../../services/installationAdmin";

function media(
  id: number,
  overrides: Partial<InstallationMediaDeletionView> = {},
): InstallationMediaDeletionView {
  return {
    media_id: id,
    alias: `alias-${id}.png`,
    content_hash: `hash-${id}`,
    size_bytes: 1234,
    width: 640,
    height: 480,
    content_type: "image/png",
    queued_at: "2026-02-01T00:00:00Z",
    attempts: 2,
    last_attempt_at: "2026-02-02T00:00:00Z",
    last_error: "storage failed",
    ...overrides,
  };
}

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  vi.mocked(confirmWithVarlet).mockReset();
  vi.mocked(listInstallationMediaDeletionQueue).mockReset();
  vi.mocked(retryInstallationMediaDeletion).mockReset();
});

describe("media deletion queue panel", () => {
  it("loads metadata and cursor pages while ignoring stale responses", async () => {
    const first = media(1, {
      storage_key: "secret-key",
    } as Partial<InstallationMediaDeletionView>);
    const stale = media(2, { alias: "stale-alias.png" });
    const current = media(3, {
      alias: "current-alias.png",
      last_attempt_at: null,
      last_error: null,
      attempts: 0,
    });
    let resolveStale!: (value: {
      items: InstallationMediaDeletionView[];
    }) => void;
    vi.mocked(listInstallationMediaDeletionQueue)
      .mockResolvedValueOnce({
        items: [first],
        next_page: "cursor-2",
      })
      .mockReturnValueOnce(
        new Promise(resolve => {
          resolveStale = resolve;
        }),
      )
      .mockResolvedValueOnce({ items: [current] });
    const { app, host, router } = await mountInstallationComponent(
      InstallationMediaPanel,
    );

    await vi.waitFor(() => expect(host.textContent).toContain("alias-1.png"));
    expect(host.textContent).toContain("Media ID: 1");
    expect(host.textContent).toContain("image/png");
    expect(host.textContent).toContain("640×480");
    expect(host.textContent).toContain("1234 bytes");
    expect(host.textContent).toContain("Hash: hash-1");
    expect(host.textContent).toContain("Attempts: 2");
    expect(host.textContent).toContain("Last error: storage failed");
    expect(host.textContent).not.toContain("secret-key");
    expect(listInstallationMediaDeletionQueue).toHaveBeenCalledWith({
      page_cursor: undefined,
      limit: 20,
    });

    const nextButton = () =>
      host.querySelector<HTMLButtonElement>('button[aria-label="Next"]');
    nextButton()?.click();
    await vi.waitFor(() =>
      expect(listInstallationMediaDeletionQueue).toHaveBeenCalledWith({
        page_cursor: "cursor-2",
        limit: 20,
      }),
    );
    nextButton()?.click();
    await vi.waitFor(() =>
      expect(host.textContent).toContain("current-alias.png"),
    );
    expect(host.textContent).toContain("Never attempted");
    resolveStale({ items: [stale] });
    await Promise.resolve();
    await Promise.resolve();
    expect(host.textContent).not.toContain("stale-alias.png");
    expect(host.textContent).toContain("current-alias.png");
    cleanupApp(app, router);
  });

  it("requires confirmation and retain selection after a failed selected retry", async () => {
    vi.mocked(listInstallationMediaDeletionQueue)
      .mockResolvedValueOnce({ items: [media(1), media(2)] })
      .mockResolvedValueOnce({ items: [] });
    vi.mocked(retryInstallationMediaDeletion)
      .mockRejectedValueOnce(new Error("retry failed"))
      .mockResolvedValueOnce({
        attempted: 1,
        deleted: 1,
        failed: 0,
        remaining: 0,
      });
    vi.mocked(confirmWithVarlet)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(true);
    const { app, host, router } = await mountInstallationComponent(
      InstallationMediaPanel,
    );
    await vi.waitFor(() => expect(host.textContent).toContain("alias-1.png"));

    await emitVarletValue(
      host,
      '.installation-list-item[data-media-id="1"] .var-checkbox',
      true,
    );
    const retrySelected = () => buttonByText(host, "Retry selected (1)");
    expect(retrySelected()?.disabled).toBe(false);

    retrySelected()?.click();
    await vi.waitFor(() => expect(confirmWithVarlet).toHaveBeenCalledOnce());
    expect(retryInstallationMediaDeletion).not.toHaveBeenCalled();

    retrySelected()?.click();
    await vi.waitFor(() =>
      expect(retryInstallationMediaDeletion).toHaveBeenCalledWith({
        media_ids: [1],
      }),
    );
    await vi.waitFor(() =>
      expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "retry failed",
      ),
    );
    expect(retrySelected()?.disabled).toBe(false);
    expect(host.textContent).toContain("alias-1.png");

    retrySelected()?.click();
    await vi.waitFor(() =>
      expect(retryInstallationMediaDeletion).toHaveBeenCalledTimes(2),
    );
    await vi.waitFor(() =>
      expect(host.textContent).toContain(
        "Attempted: 1, deleted: 1, failed: 0, remaining: 0.",
      ),
    );
    expect(host.textContent).toContain("No pending media deletions.");
    expect(buttonByText(host, "Retry selected (0)")?.disabled).toBe(true);
    cleanupApp(app, router);
  });

  it("retries all pending media after confirmation and refreshes the queue", async () => {
    vi.mocked(listInstallationMediaDeletionQueue)
      .mockResolvedValueOnce({ items: [media(1)] })
      .mockResolvedValueOnce({ items: [media(4)] });
    vi.mocked(retryInstallationMediaDeletion).mockResolvedValue({
      attempted: 2,
      deleted: 1,
      failed: 1,
      remaining: 1,
    });
    vi.mocked(confirmWithVarlet)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    const { app, host, router } = await mountInstallationComponent(
      InstallationMediaPanel,
    );
    await vi.waitFor(() => expect(host.textContent).toContain("alias-1.png"));

    buttonByText(host, "Retry all pending")?.click();
    await vi.waitFor(() => expect(confirmWithVarlet).toHaveBeenCalledOnce());
    expect(retryInstallationMediaDeletion).not.toHaveBeenCalled();

    buttonByText(host, "Retry all pending")?.click();
    await vi.waitFor(() =>
      expect(retryInstallationMediaDeletion).toHaveBeenCalledWith({}),
    );
    await vi.waitFor(() => expect(host.textContent).toContain("alias-4.png"));
    expect(host.textContent).toContain(
      "Attempted: 2, deleted: 1, failed: 1, remaining: 1.",
    );
    cleanupApp(app, router);
  });

  it("shows loading, empty, and error states", async () => {
    let resolveQueue!: (value: {
      items: InstallationMediaDeletionView[];
    }) => void;
    vi.mocked(listInstallationMediaDeletionQueue).mockReturnValue(
      new Promise(resolve => {
        resolveQueue = resolve;
      }),
    );
    let mounted = await mountInstallationComponent(InstallationMediaPanel);
    expect(mounted.host.textContent).toContain("Loading media deletion queue");
    resolveQueue({ items: [] });
    await vi.waitFor(() =>
      expect(mounted.host.textContent).toContain("No pending media deletions."),
    );
    cleanupApp(mounted.app, mounted.router);

    vi.mocked(listInstallationMediaDeletionQueue).mockRejectedValue(
      new Error("queue failed"),
    );
    mounted = await mountInstallationComponent(InstallationMediaPanel);
    await vi.waitFor(() =>
      expect(
        mounted.host.querySelector('[role="alert"]')?.textContent,
      ).toContain("queue failed"),
    );
    cleanupApp(mounted.app, mounted.router);
  });
});
