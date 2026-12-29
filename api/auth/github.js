import crypto from "node:crypto";

function getBaseUrl(req) {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "career-os-1.vercel.app";
  return `${proto}://${host}`;
}

export default function handler(req, res) {
  const clientId = (process.env.GITHUB_CLIENT_ID || "").trim();
  const baseUrl = getBaseUrl(req);

  if (!clientId) {
    res.writeHead(302, {
      Location: `${baseUrl}/student?tab=profiles&github_error=not_configured`,
    });
    res.end();
    return;
  }

  const state = crypto.randomBytes(24).toString("hex");
  const redirectUri = `${baseUrl}/api/auth/github/callback`;
  const isSecure = baseUrl.startsWith("https://");

  const cookieParts = [
    `gh_oauth_state=${state}`,
    "HttpOnly",
    "Path=/api/auth/github",
    "Max-Age=600",
    "SameSite=Lax",
  ];
  if (isSecure) {
    cookieParts.push("Secure");
  }

  const authorizeUrl = new URL("https://github.com/login/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", clientId);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("scope", "read:user public_repo");
  authorizeUrl.searchParams.set("state", state);

  res.setHeader("Set-Cookie", cookieParts.join("; "));
  res.writeHead(302, { Location: authorizeUrl.toString() });
  res.end();
}
