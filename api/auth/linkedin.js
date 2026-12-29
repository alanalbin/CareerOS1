import crypto from "node:crypto";

function getBaseUrl(req) {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "career-os-1.vercel.app";
  return `${proto}://${host}`;
}

export default function handler(req, res) {
  const clientId = (process.env.LINKEDIN_CLIENT_ID || "").trim();
  const baseUrl = getBaseUrl(req);

  if (!clientId) {
    res.writeHead(302, {
      Location: `${baseUrl}/student?tab=profiles&linkedin_error=not_configured`,
    });
    res.end();
    return;
  }

  const state = crypto.randomBytes(24).toString("hex");
  const redirectUri = `${baseUrl}/api/auth/linkedin/callback`;
  const isSecure = baseUrl.startsWith("https://");

  const cookieParts = [
    `li_oauth_state=${state}`,
    "HttpOnly",
    "Path=/api/auth/linkedin",
    "Max-Age=600",
    "SameSite=Lax",
  ];
  if (isSecure) {
    cookieParts.push("Secure");
  }

  const authorizeUrl = new URL("https://www.linkedin.com/oauth/v2/authorization");
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("client_id", clientId);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("scope", "openid profile email");
  authorizeUrl.searchParams.set("state", state);

  res.setHeader("Set-Cookie", cookieParts.join("; "));
  res.writeHead(302, { Location: authorizeUrl.toString() });
  res.end();
}
