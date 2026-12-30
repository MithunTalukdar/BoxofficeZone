import assert from "node:assert/strict";
import test from "node:test";
import { projectMediaLink } from "../src/lib/project-media-link";
import { projectBodySchema } from "../src/lib/project-mapper";

test("reject unsafe media at input and on project creation", () => {
  for (const link of ["javascript:void(0)", "data:text/plain,no", "//example.invalid", "https://a:b@example.invalid",
    "<iframe></iframe>", "https://example.invalid/<b>", "https://example.invalid/\nurl", "https://"]) {
    assert.equal(projectMediaLink(link), null);
    for (const field of ["mainProjectUrl", "trailerUrl"]) {
      assert.equal(projectBodySchema.safeParse({ title: "Test", [field]: link }).success, false);
    }
  }
  const parsed = projectBodySchema.parse({ title: "Test", trailerUrl: " https://example.invalid/show ", mainProjectUrl: "" });
  assert.equal(parsed.trailerUrl, "https://example.invalid/show");
});

test("only provider hosts and recognized paths become frames", () => {
  for (const link of ["https://vimeo.com.example.invalid/123", "https://example.invalid/vimeo.com/123",
    "https://example.invalid/?url=https://youtu.be/abcdefghijk", "https://youtube.com:8080/watch?v=abcdefghijk",
    "https://notwistia.com/medias/fake", "https://www.youtube.com/shorts/invalid", "https://vimeo.com/settings"]) {
    assert.equal(projectMediaLink(link)?.kind, "external");
    assert.equal(projectMediaLink(link)?.src, "");
  }
});

test("private Vimeo suffix, query and timestamp survive conversion", () => {
  for (const link of ["https://vimeo.com/123/demoHash#t=2s", "https://player.vimeo.com/video/123?h=demoHash#t=2s"]) {
    assert.equal(projectMediaLink(link)?.src, "https://player.vimeo.com/video/123?h=demoHash#t=2s");
    assert.equal(projectMediaLink(link)?.href, link);
  }
});

test("YouTube and Wistia normalize sharing links without copying unrelated parameters", () => {
  for (const link of ["https://youtu.be/abcdefghijk?t=7s", "https://www.youtube.com/watch?v=abcdefghijk&start=7&extra=1",
    "https://m.youtube.com/shorts/abcdefghijk?t=7"]) {
    assert.equal(projectMediaLink(link)?.src, "https://www.youtube.com/embed/abcdefghijk?start=7");
  }
  assert.equal(projectMediaLink("https://studio.wistia.com/medias/bozdemo123")?.src, "https://fast.wistia.net/embed/iframe/bozdemo123");
});

test("audio links distinguish players from provider pages", () => {
  const original = "https://soundcloud.com/demo/sample/private?part=1&part=2";
  const src = new URL(projectMediaLink(original)!.src);
  assert.equal(src.hostname, "w.soundcloud.com");
  assert.equal(src.searchParams.get("url"), original);
  assert.equal(projectMediaLink("https://audiomack.com/demo/song/fixture")?.src, "https://audiomack.com/embed/song/demo/fixture");
  assert.equal(projectMediaLink("https://bandcamp.com/EmbeddedPlayer/track=123/")?.kind, "frame");
  assert.equal(projectMediaLink("https://demo.bandcamp.com/track/fixture")?.kind, "external");
});

test("document links preserve viewer keys and avoid unknown viewer services", () => {
  assert.equal(projectMediaLink("https://drive.google.com/file/d/demo_1/view?resourcekey=a-b")?.src,
    "https://drive.google.com/file/d/demo_1/preview?resourcekey=a-b");
  assert.equal(projectMediaLink("https://onedrive.live.com/embed?resid=fixture")?.kind, "frame");
  for (const link of ["https://1drv.ms/demo", "https://www.dropbox.com/s/demo.mp4?dl=0", "https://example.invalid/private.pdf"]) {
    assert.equal(projectMediaLink(link)?.src, "");
    assert.equal(projectMediaLink(link)?.href, link);
  }
});

test("direct files and server-signed player URLs preserve their exact query", () => {
  for (const [extension, kind] of [["MP4", "video"], ["m4a", "audio"], ["png", "image"]]) {
    const link = "https://example.invalid/fixture." + extension + "?x=1&y=2";
    assert.equal(projectMediaLink(link)?.kind, kind);
    assert.equal(projectMediaLink(link)?.src, link);
  }
  const player = "https://player.mediadelivery.net/embed/1/00000000-0000-0000-0000-000000000000?test=fixture";
  assert.equal(projectMediaLink(player)?.src, player);
  assert.equal(projectMediaLink(player)?.provider, "BoxOfficeZone");
});
