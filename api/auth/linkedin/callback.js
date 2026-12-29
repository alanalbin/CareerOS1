function getBaseUrl(req) {
  const proto = req.headers["x-forwarded-proto"] || "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host || "career-os-1.vercel.app";
  return `${proto}://${host}`;
}

function parseCookies(header = "") {
  const out = {};
  header.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  });
  return out;
}

function redirectError(res, baseUrl, code) {
  res.setHeader(
    "Set-Cookie",
    "li_oauth_state=; HttpOnly; Path=/api/auth/linkedin; Max-Age=0; SameSite=Lax"
  );
  res.writeHead(302, {
    Location: `${baseUrl}/student?tab=profiles&linkedin_error=${encodeURIComponent(code)}`,
  });
  res.end();
}

export default async function handler(req, res) {
  const baseUrl = getBaseUrl(req);
  const clientId = (process.env.LINKEDIN_CLIENT_ID || "").trim();
  const clientSecret = (process.env.LINKEDIN_CLIENT_SECRET || "").trim();

  if (!clientId || !clientSecret) {
    redirectError(res, baseUrl, "not_configured");
    return;
  }

  const reqUrl = new URL(req.url || "/", baseUrl);
  const code = reqUrl.searchParams.get("code");
  const state = reqUrl.searchParams.get("state");
  const oauthError = reqUrl.searchParams.get("error");

  if (oauthError) {
    redirectError(
      res,
      baseUrl,
      oauthError === "user_cancelled_login" || oauthError === "user_cancelled_authorize"
        ? "cancelled"
        : "oauth_denied"
    );
    return;
  }

  const cookies = parseCookies(req.headers.cookie || "");
  if (!code || !state || !cookies.li_oauth_state || state !== cookies.li_oauth_state) {
    redirectError(res, baseUrl, "invalid_state");
    return;
  }

  try {
    const form = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: `${baseUrl}/api/auth/linkedin/callback`,
      client_id: clientId,
      client_secret: clientSecret,
    });

    const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });

    const tokenData = await tokenRes.json();
    const accessToken = tokenData?.access_token;
    if (!accessToken) {
      redirectError(res, baseUrl, "token_exchange_failed");
      return;
    }

    const userRes = await fetch("https://api.linkedin.com/v2/userinfo", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!userRes.ok) {
      redirectError(res, baseUrl, "profile_fetch_failed");
      return;
    }

    const liUser = await userRes.json();
    const fullName =
      liUser.name ||
      [liUser.given_name, liUser.family_name].filter(Boolean).join(" ").trim() ||
      liUser.email ||
      "LinkedIn Member";

    const profile = {
      id: liUser.sub || "",
      username: liUser.email || fullName,
      profileUrl: "",
      verified: true,
      connectedAt: new Date().toISOString(),
      data: {
        name: fullName,
        email: liUser.email || "",
        emailVerified: Boolean(liUser.email_verified),
        avatar_url: liUser.picture || "",
        headline: liUser.email ? `Verified via LinkedIn (${liUser.email})` : "Verified via LinkedIn",
        skills: [],
      },
    };

    const encoded = Buffer.from(JSON.stringify(profile), "utf8").toString("base64url");

    res.setHeader(
      "Set-Cookie",
      "li_oauth_state=; HttpOnly; Path=/api/auth/linkedin; Max-Age=0; SameSite=Lax"
    );
    res.writeHead(302, {
      Location: `${baseUrl}/student?tab=profiles#li=${encoded}`,
    });
    res.end();
  } catch {
    redirectError(res, baseUrl, "server_error");
  }
}
