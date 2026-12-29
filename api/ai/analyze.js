function extractJsonBlock(text = "") {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const payload = req.body || {};
  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
  const openaiKey = (process.env.OPENAI_API_KEY || "").trim();

  if (!geminiKey && !openaiKey) {
    res.status(200).json({
      aiEnhanced: false,
      engine: "Career OS Analyzer",
      analyzedAt: new Date().toISOString(),
    });
    return;
  }

  const prompt = [
    "You are Career OS AI, an objective career readiness analyst.",
    "Analyze ONLY the real connected profile data below. Do NOT invent degrees, GPAs, companies, or projects that are missing.",
    "Return strictly a valid JSON object with keys:",
    "summary (string, 2 sentences max),",
    "technicalStrengths (string[], max 4),",
    "areasForImprovement (string[], max 4),",
    "recommendedRoles (string[], max 3),",
    "missingSkills (string[], max 5),",
    "recommendedActions ({ title, skill, time, reason }[], max 4),",
    "learningPriorities (string[], max 3).",
    "",
    `DATA: ${JSON.stringify(payload)}`,
  ].join("\n");

  try {
    if (geminiKey) {
      const apiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        }
      );
      if (apiRes.ok) {
        const json = await apiRes.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const analysis = extractJsonBlock(text);
        res.status(200).json({
          aiEnhanced: true,
          engine: "Gemini AI",
          analyzedAt: new Date().toISOString(),
          analysis,
        });
        return;
      }
    }

    if (openaiKey) {
      const apiRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
        }),
      });
      if (apiRes.ok) {
        const json = await apiRes.json();
        const text = json?.choices?.[0]?.message?.content || "";
        const analysis = extractJsonBlock(text);
        res.status(200).json({
          aiEnhanced: true,
          engine: "OpenAI",
          analyzedAt: new Date().toISOString(),
          analysis,
        });
        return;
      }
    }
  } catch {
    // Graceful fallback to deterministic analyzer on client
  }

  res.status(200).json({
    aiEnhanced: false,
    engine: "Career OS Analyzer",
    analyzedAt: new Date().toISOString(),
  });
}
