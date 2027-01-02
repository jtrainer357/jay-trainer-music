const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

// Kit custom fields this form fills. Each must exist in Kit (Subscribers >
// custom fields) with exactly this key, or Kit drops the value.
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content"];

// Only trusted shapes reach Kit: "yes" or "no" for the Pittsburgh question, and
// link tags in the site's own format (lower case, digits, hyphens, max 64).
export function cleanFields(body) {
  const fields = {};
  if (body.pittsburgh === "yes" || body.pittsburgh === "no") {
    fields.pittsburgh_area = body.pittsburgh;
  }
  for (const key of UTM_KEYS) {
    const value = typeof body[key] === "string" ? body[key].trim().toLowerCase() : "";
    if (/^[a-z0-9-]{1,64}$/.test(value)) fields[key] = value;
  }
  return fields;
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const { firstName, email, form } = body;

    if (!email) {
      return json({ error: "Email is required" }, 400);
    }

    if (!env.CONVERTKIT_API_KEY || !env.CONVERTKIT_FORM_ID) {
      console.error("Missing ConvertKit configuration");
      return json({ error: "Newsletter service not configured" }, 500);
    }

    // Route to a specific Kit form when requested (e.g. a lead magnet with its own
    // incentive email). No form named = the default newsletter form. A named form
    // that isn't configured is an error, never a silent signup to the wrong list.
    const FORM_MAP = {
      "only-so-far": env.CONVERTKIT_ONLYSOFAR_FORM_ID,
    };
    const formId = form ? FORM_MAP[form] : env.CONVERTKIT_FORM_ID;
    if (!formId) {
      console.error("No Kit form configured for", form);
      return json({ error: "Newsletter service not configured" }, 500);
    }

    const response = await fetch(
      `https://api.convertkit.com/v3/forms/${formId}/subscribe`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          api_key: env.CONVERTKIT_API_KEY,
          email,
          first_name: firstName || "",
          fields: cleanFields(body),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "ConvertKit API error");
    }

    return json({ success: true, message: "Subscribed successfully" });
  } catch (err) {
    console.error("Newsletter subscribe error:", err.message);
    return json({ error: "Failed to subscribe" }, 500);
  }
}

export function onRequest() {
  return json({ error: "Method not allowed" }, 405);
}
