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
    "gh_oauth_state=; HttpOnly; Path=/api/auth/github; Max-Age=0; SameSite=Lax"
  );
  res.writeHead(302, {
    Location: `${baseUrl}/student?tab=profiles&github_error=${encodeURIComponent(code)}`,
  });
  res.end();
}

export default async function handler(req, res) {
  const baseUrl = getBaseUrl(req);
  const clientId = (process.env.GITHUB_CLIENT_ID || "").trim();
  const clientSecret = (process.env.GITHUB_CLIENT_SECRET || "").trim();

  if (!clientId || !clientSecret) {
    redirectError(res, baseUrl, "not_configured");
    return;
  }

  const reqUrl = new URL(req.url || "/", baseUrl);
  const code = reqUrl.searchParams.get("code");
  const state = reqUrl.searchParams.get("state");
  const oauthError = reqUrl.searchParams.get("error");

  if (oauthError) {
    redirectError(res, baseUrl, oauthError === "access_denied" ? "cancelled" : "oauth_denied");
    return;
  }

  const cookies = parseCookies(req.headers.cookie || "");
  if (!code || !state || !cookies.gh_oauth_state || state !== cookies.gh_oauth_state) {
    redirectError(res, baseUrl, "invalid_state");
    return;
  }

  try {
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: `${baseUrl}/api/auth/github/callback`,
      }),
    });

    const tokenData = await tokenRes.json();
    const accessToken = tokenData?.access_token;
    if (!accessToken) {
      redirectError(res, baseUrl, "token_exchange_failed");
      return;
    }

    const ghHeaders = {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${accessToken}`,
      "User-Agent": "Career-OS-Platform",
    };

    const userRes = await fetch("https://api.github.com/user", { headers: ghHeaders });
    if (!userRes.ok) {
      redirectError(res, baseUrl, "profile_fetch_failed");
      return;
    }
    const ghUser = await userRes.json();

    const reposRes = await fetch(
      "https://api.github.com/user/repos?visibility=public&sort=updated&per_page=30",
      { headers: ghHeaders }
    );
    const rawRepos = reposRes.ok ? await reposRes.json() : [];

    const langCounts = {};
    const repos = Array.isArray(rawRepos)
      ? rawRepos
          .filter((r) => !r.private)
          .slice(0, 12)
          .map((r) => {
            if (r.language) {
              langCounts[r.language] = (langCounts[r.language] || 0) + 1;
            }
            return {
              name: r.name,
              description: r.description || "",
              language: r.language || "Other",
              stargazers_count: r.stargazers_count ?? 0,
              forks_count: r.forks_count ?? 0,
              html_url: r.html_url,
            };
          })
      : [];

    const topLanguages = Object.keys(langCounts)
      .sort((a, b) => langCounts[b] - langCounts[a])
      .slice(0, 6);

    const profile = {
      id: ghUser.id,
      username: ghUser.login,
      profileUrl: ghUser.html_url || `https://github.com/${ghUser.login}`,
      verified: true,
      connectedAt: new Date().toISOString(),
      data: {
        name: ghUser.name || ghUser.login,
        bio: ghUser.bio || "",
        avatar_url: ghUser.avatar_url || "",
        public_repos: ghUser.public_repos ?? repos.length,
        followers: ghUser.followers ?? 0,
        following: ghUser.following ?? 0,
        topLanguages,
        repos,
      },
    };

    const encoded = Buffer.from(JSON.stringify(profile), "utf8").toString("base64url");

    res.setHeader(
      "Set-Cookie",
      "gh_oauth_state=; HttpOnly; Path=/api/auth/github; Max-Age=0; SameSite=Lax"
    );
    res.writeHead(302, {
      Location: `${baseUrl}/student?tab=profiles#gh=${encoded}`,
    });
    res.end();
  } catch {
    redirectError(res, baseUrl, "server_error");
  }
}
