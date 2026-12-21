import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
  getCloudinarySettings,
  isCloudinaryImageUrl,
} from "../../src/lib/cloudinary-settings.mjs";
const mocks = vi.hoisted(() => ({
  config: vi.fn(),
  destroy: vi.fn(async () => ({ result: "ok" })),
  fail: false,
  bytes: 0,
}));
vi.mock("cloudinary", () => ({
  v2: {
    config: mocks.config,
    uploader: {
      destroy: mocks.destroy,
      upload_stream: (
        options: { public_id: string },
        done: (error: Error | null, result?: object) => void,
      ) => ({
        end: (buffer: Buffer) => {
          mocks.bytes = buffer.length;
          done(mocks.fail ? new Error("provider error") : null, {
            secure_url: `https://res.cloudinary.com/campus-test/image/upload/v1/${options.public_id}.webp`,
          });
        },
      }),
    },
  },
}));
import {
  uploadCloudImage,
  removeCloudImage,
} from "../../src/lib/cloudinary-upload.mjs";

describe("server-only Cloudinary settings", () => {
  it("keeps local storage available without credentials", () =>
    expect(getCloudinarySettings({})).toBeNull());
  it("reads the provider's credential URL", () =>
    expect(
      getCloudinarySettings({
        CLOUDINARY_URL: "cloudinary://123:private-secret@campus-test",
      }),
    ).toEqual({
      cloud_name: "campus-test",
      api_key: "123",
      api_secret: "private-secret",
    }));
  it("rejects partial configuration", () =>
    expect(() =>
      getCloudinarySettings({ CLOUDINARY_CLOUD_NAME: "campus-test" }),
    ).toThrow());
  it("does not echo a malformed secret URL into its error", () => {
    try {
      getCloudinarySettings({ CLOUDINARY_URL: "https://secret-in-this-value" });
    } catch (error) {
      expect((error as Error).message).not.toContain("secret-in-this-value");
    }
  });
  it.each([
    "http://res.cloudinary.com/campus-test/image/upload/a.webp",
    "https://res.cloudinary.com/another-account/image/upload/a.webp",
    "https://res.cloudinary.com.bad.test/campus-test/image/upload/a.webp",
    "https://res.cloudinary.com/campus-test/raw/upload/a.html",
    "https://res.cloudinary.com/campus-test/image/upload/a.webp?fetch=bad",
  ])("rejects unapproved image URL %s", (value) =>
    expect(isCloudinaryImageUrl(value, "campus-test")).toBe(false),
  );
  it("permits only the configured cloud's HTTPS image path", () =>
    expect(
      isCloudinaryImageUrl(
        "https://res.cloudinary.com/campus-test/image/upload/v1/campusmart/products/test.webp",
        "campus-test",
      ),
    ).toBe(true));
});

describe("signed SDK upload integration with a mocked provider", () => {
  afterEach(() => vi.unstubAllEnvs());
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.stubEnv("CLOUDINARY_URL", "cloudinary://123:private-secret@campus-test");
    mocks.fail = false;
    mocks.bytes = 0;
    vi.clearAllMocks();
  });
  it("passes bytes through the SDK and returns a public delivery URL", async () => {
    const result = await uploadCloudImage(
      Buffer.from("example"),
      "campusmart/products/test-image",
    );
    expect(mocks.bytes).toBe(7);
    expect(result.url).toBe(
      "https://res.cloudinary.com/campus-test/image/upload/v1/campusmart/products/test-image.webp",
    );
    expect(result).not.toHaveProperty("api_secret");
  });
  it("reports upload failure instead of falling back to temporary disk", async () => {
    mocks.fail = true;
    await expect(
      uploadCloudImage(Buffer.from("x"), "campusmart/products/test-image"),
    ).rejects.toThrow("Cloudinary upload failed");
  });
  it("prevents cleanup of arbitrary cloud assets", async () => {
    await expect(removeCloudImage("another-project/image")).rejects.toThrow();
    expect(mocks.destroy).not.toHaveBeenCalled();
  });
});
