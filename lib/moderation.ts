import Anthropic from "@anthropic-ai/sdk";

export type ModerationDecision = "allow" | "review" | "block";

export type Moderation = {
  decision: ModerationDecision;
  reason: string;
};

const reviewFallback: Moderation = {
  decision: "review",
  reason: "This update needs a closer look.",
};

const moderationSystem = `You moderate short progress updates for a goals community. Reply with JSON only, no markdown, in this exact shape:
{"decision":"allow","reason":"a short kind sentence"}

decision is one of "allow", "review", or "block".

Rules:
- block harassment, hate, spam, ads, and any update that contains a link.
- allow people who say they are struggling, discouraged, or do not know what to do. That is welcome, not a reason to review or block.
- allow a plain personal goal or a short progress note, even when it is broad, such as being more responsible or doing well so far.
- review only when the words are not a goal or an update at all, such as random letters.
- reason must be kind. Never shame the author.`;

export function containsLink(text: string) {
  return /https?:\/\/|www\./i.test(text);
}

export async function moderateUpdate(text: string): Promise<Moderation> {
  const apiKey = process.env.CLAUDE_API_KEY;
  if (!apiKey) return reviewFallback;

  try {
    const client = new Anthropic({
      apiKey,
      timeout: 10_000,
      maxRetries: 0,
    });
    const message = await client.messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 150,
      system: moderationSystem,
      messages: [{ role: "user", content: text }],
    });
    const raw = message.content
      .filter((block) => block.type === "text")
      .map((block) => block.text)
      .join("\n");
    return parseModeration(raw) ?? reviewFallback;
  } catch {
    return reviewFallback;
  }
}

function parseModeration(text: string): Moderation | null {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced?.[1]?.trim() || trimmed;

  try {
    const value = JSON.parse(raw) as { decision?: unknown; reason?: unknown };
    if (
      value.decision !== "allow" &&
      value.decision !== "review" &&
      value.decision !== "block"
    ) {
      return null;
    }
    if (typeof value.reason !== "string" || !value.reason.trim()) return null;
    return { decision: value.decision, reason: value.reason.trim() };
  } catch {
    return null;
  }
}
