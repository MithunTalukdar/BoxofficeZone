// Loaded exclusively by the synthetic PGlite integration suite.
const randomUUID = () => globalThis.crypto.randomUUID();
if (process.env.BOZ_LOCAL_PGLITE !== "1" || process.env.PAYPAL_ENV !== "sandbox" ||
    !/^postgresql:\/\/postgres@127\.0\.0\.1:\d+\/postgres$/.test(process.env.DATABASE_URL ?? "")) {
  throw new Error("Isolated integration runner required.");
}
const localFetch = globalThis.fetch;
const orders = new Map();
const images = new Map();
const videos = new Map();
globalThis.fetch = async (input, options) => {
  const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
  if (url.hostname === "127.0.0.1") return localFetch(input, options);
  if (url.hostname === "sg.storage.bunnycdn.com") {
    if (options.headers?.AccessKey !== process.env.BUNNY_STORAGE_ACCESS_KEY || options.redirect !== "error" ||
        !/^\/boz-fixture\/projects\/storage-[a-f0-9-]{36}\.webp$/.test(url.pathname)) return new Response(null, { status: 403 });
    if (options.method === "PUT") {
      images.set(url.pathname, options.body);
      return new Response(null, { status: 201 });
    }
    if (options.method === "GET" && images.has(url.pathname)) return new Response(images.get(url.pathname));
    if (options.method === "DELETE" && images.delete(url.pathname)) return new Response(null);
    return new Response(null, { status: 404 });
  }
  if (url.hostname === "video.bunnycdn.com") {
    const root = "/library/8451/videos";
    if (url.pathname === root && options.method === "POST") {
      const guid = randomUUID();
      videos.set(guid, JSON.parse(options.body).title);
      return Response.json({ guid });
    }
    if (url.pathname === "/tusupload") {
      const id = new Headers(options.headers).get("VideoId");
      if (!videos.has(id) || videos.get(id) === "reject") return new Response(null, { status: 503 });
      return new Response(null, { status: 201, headers: { location: "/tusupload/" + id } });
    }
    const id = url.pathname.split("/").at(-1);
    if (!videos.has(id)) return new Response(null, { status: 404 });
    if (options?.method === "DELETE") {
      videos.delete(id);
      return new Response(null, { status: 204 });
    }
    if (videos.get(id) === "offline") return new Response(null, { status: 503 });
    return Response.json({ status: videos.get(id) === "failed" ? 6 : videos.get(id) === "empty" ? 0 : 4 });
  }
  if (url.hostname === "api-m.sandbox.paypal.com") {
    if (url.pathname === "/v1/oauth2/token") return Response.json({ access_token: randomUUID(), expires_in: 300 });
    if (url.pathname === "/v2/checkout/orders") {
      const id = randomUUID();
      orders.set(id, JSON.parse(options.body).purchase_units[0].amount);
      return Response.json({ id });
    }
    const id = url.pathname.split("/")[4];
    if (orders.has(id)) {
      const capture = { status: "COMPLETED", id: "fixture-" + id, amount: orders.get(id) };
      return Response.json({ id, purchase_units: [{ payments: { captures: [capture] } }] });
    }
  }
  if (url.hostname === "api.razorpay.com") {
    if (url.pathname === "/v1/orders") {
      const id = randomUUID();
      orders.set(id, JSON.parse(options.body));
      return Response.json({ id });
    }
    const id = url.pathname.split("/").at(-1);
    const orderId = id.slice(4);
    if (orders.has(orderId)) {
      const order = orders.get(orderId);
      return Response.json({ id, order_id: orderId, amount: order.amount, currency: order.currency,
        amount_refunded: 0, captured: !id.startsWith("bad-"), status: "captured" });
    }
  }
  throw new Error("Outbound request blocked by local integration test");
};
