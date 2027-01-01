// The site's own API routes, mounted by worker.mjs before its static assets.
// POST /api/_site/contact stores a contact-form message; POST /api/_site/events
// keeps the measurement kit's first-party browser events in aggregate.
const SERVER_ONLY = new Set([
  "purchase", "refund", "paid_task", "checkout_started", "checkout_completed",
  "checkout_expired", "payment_failed", "checkout_error",
]);
const MAX_BODY = 16 * 1024;

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra },
  });
}

async function readJson(request) {
  const text = await request.text();
  if (text.length > MAX_BODY) return null;
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" ? value : null;
  } catch {
    return null;
  }
}

const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

function validEmail(value) {
  return typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

/** A simple fixed-window limit per visitor: at most `limit` hits in `windowMs`. */
function allow(bucket, key, limit, windowMs) {
  const now = Date.now();
  const state = bucket.get(key) ?? { count: 0, since: now };
  if (now - state.since > windowMs) { state.count = 0; state.since = now; }
  state.count += 1;
  bucket.set(key, state);
  return state.count <= limit;
}

const contactBucket = new Map();
const eventBucket = new Map();

export async function handleSiteApi(request, env, pathname) {
  if (request.method !== "POST") {
    return json({ ok: false, error: "method_not_allowed" }, 405, { Allow: "POST" });
  }

  if (pathname === "/api/_site/contact") {
    const visitor = request.headers.get("x-shipsite-qa-visit")
      ?? (request.headers.get("cf-connecting-ip") || "local");
    const isPreview = env.SHIPSITE_ENVIRONMENT !== "production";
    if (!allow(contactBucket, visitor, isPreview ? 60 : 5, 10 * 60 * 1000)) {
      return json({ ok: false, error: "rate_limited" }, 429);
    }
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "bad_request" }, 400);
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 200) : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 8000) : "";
    if (!validEmail(email) || message.length < 2) return json({ ok: false, error: "invalid" }, 400);
    if (!env.DB) return json({ ok: false, error: "not_stored" }, 503);
    const id = "msg_" + hex(crypto.getRandomValues(new Uint8Array(8)));
    const path = typeof body.path === "string" ? body.path.slice(0, 200) : "/contact/";
    const payload = JSON.stringify({ name, email, message });
    try {
      await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
        .bind(id, path, payload, new Date().toISOString()).run();
    } catch (error) {
      console.error("contact-store-failed:", error?.message);
      return json({ ok: false, error: "not_stored" }, 503);
    }
    return json({ ok: true, id });
  }

  if (pathname === "/api/_site/events") {
    const visitor = request.headers.get("x-shipsite-qa-visit")
      ?? (request.headers.get("cf-connecting-ip") || "local");
    if (!allow(eventBucket, visitor, 600, 10 * 60 * 1000)) {
      return json({ ok: false, error: "rate_limited" }, 429);
    }
    const body = await readJson(request);
    if (!body || typeof body.name !== "string" || !/^[a-z0-9_]{1,64}$/.test(body.name)) {
      return json({ ok: false, error: "bad_request" }, 400);
    }
    if (SERVER_ONLY.has(body.name)) return json({ ok: false, error: "server_only" }, 400);
    // Without a bound database the event is accepted and dropped: a visitor's
    // page must never fail on analytics. Stored once DB is bound.
    if (!env.DB) return json({ ok: true, stored: false }, 202);
    const props = body.props && typeof body.props === "object" && !Array.isArray(body.props) ? { ...body.props } : {};
    // Never retain a session id in the aggregate record.
    delete props.sid; delete props.attempt_id; delete props.session_id;
    if (request.headers.get("x-shipsite-probe")) props.probe = 1;
    if (env.SHIPSITE_EVENT_VERSION) props.site_version_id = env.SHIPSITE_EVENT_VERSION;
    const id = "evt_" + hex(crypto.getRandomValues(new Uint8Array(8)));
    const path = typeof body.path === "string" ? body.path.slice(0, 200) : "/";
    try {
      await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(id, body.name, path, JSON.stringify(props), new Date().toISOString()).run();
    } catch (error) {
      // A store that cannot take the record must never fail the visitor's page: the
      // event is dropped and the answer says so.
      console.error("event-store-failed:", error?.message);
      return json({ ok: true, stored: false }, 202);
    }
    return json({ ok: true, stored: true }, 202);
  }

  return null;
}
