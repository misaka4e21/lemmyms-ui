import { afterEach, describe, expect, it, vi } from "vitest";

import { lemmyApi } from "./api";
import { isAudio, isVideo, uploadImage } from "./media";

describe("media upload", () => {
  afterEach(() => vi.restoreAllMocks());

  it("uploads the selected image through the Lemmy image endpoint", async () => {
    const file = new File(["image"], "post.png", { type: "image/png" });
    const upload = vi.spyOn(lemmyApi, "uploadImage").mockResolvedValue({
      state: "success",
      data: {
        image_url: "https://media.example/post.png",
        filename: "post.png",
      },
    } as never);
    await expect(uploadImage(file)).resolves.toBe(
      "https://media.example/post.png",
    );
    expect(upload).toHaveBeenCalledWith({ image: file });
  });

  it("surfaces image upload failures", async () => {
    vi.spyOn(lemmyApi, "uploadImage").mockResolvedValue({
      state: "failed",
      err: new Error("Upload rejected"),
    } as never);
    await expect(uploadImage(new File(["image"], "post.png"))).rejects.toThrow(
      "Upload rejected",
    );
  });

  it("recognizes direct video and audio links with query strings", () => {
    expect(isVideo("https://cdn.example/video.webm?token=abc")).toBe(true);
    expect(isAudio("//cdn.example/audio.mp3#track")).toBe(true);
    expect(isVideo("https://cdn.example/image.png")).toBe(false);
  });
});
