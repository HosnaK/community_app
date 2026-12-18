import Anthropic from "@anthropic-ai/sdk";
import type {
  MessageParam,
  ToolResultBlockParam,
  ToolUseBlock,
} from "@anthropic-ai/sdk/resources/messages/messages";
import { NextResponse } from "next/server";
import {
  DAILY_COACH_LIMIT,
  countCoachRequestsToday,
  fallbackCoachReply,
  parseCoachReply,
} from "@/lib/coach";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/session";
import { containsLink } from "@/lib/moderation";
import { isUuid } from "@/lib/uuid";

const coachSystem = `You are the Goals Community coach. Be warm, specific, and practical. Base what you say on this person's actual goals and updates, which you load with the tools. Never give medical, financial, or legal advice. If a goal touches health, money, or the law, stay with planning and habits and leave the professional judgment to a qualified person. Never shame or discourage the user.

When you are done calling tools, reply with JSON only, no markdown, in this exact shape:
{"next_step":"one concrete action","tip":"one short practical tip"}`;

const tools: Anthropic.Tool[] = [
  {
    name: "get_my_goals",
    description: "The signed-in user's goals, including title and target date.",
    input_schema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_recent_updates",
    description: "The last 5 progress updates for one of the user's goals.",
    input_schema: {
      type: "object",
      properties: {
        goal_id: {
          type: "string",
          description: "The goal id returned by get_my_goals.",
        },
      },
      required: ["goal_id"],
    },
  },
];

export async function POST(request: Request) {
  const { supabase, userId } = await getSessionUser();
  if (!userId) {
    return NextResponse.json({ error: "You need to log in." }, { status: 401 });
  }

  let payload: { question?: unknown; goalId?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Write a question for the coach." }, { status: 400 });
  }

  const question = typeof payload.question === "string" ? payload.question.trim() : "";
  const goalId = typeof payload.goalId === "string" && payload.goalId ? payload.goalId : null;

  if (!question) {
    return NextResponse.json({ error: "Write a question for the coach." }, { status: 400 });
  }

  if (goalId && !isUuid(goalId)) {
    return NextResponse.json({ error: "Choose one of your goals." }, { status: 400 });
  }

  if (goalId) {
    const { data: goal, error: goalError } = await supabase
      .from("goals")
      .select("id, title")
      .eq("id", goalId)
      .eq("user_id", userId)
      .maybeSingle();

    if (goalError) {
      return NextResponse.json({ error: goalError.message }, { status: 400 });
    }
    if (!goal || containsLink(goal.title)) {
      return NextResponse.json({ error: "Choose one of your goals." }, { status: 400 });
    }
  }

  let used: number;
  try {
    used = await countCoachRequestsToday(userId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not check today's coach tips.";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  if (used >= DAILY_COACH_LIMIT) {
    return NextResponse.json({ error: "daily_limit" }, { status: 429 });
  }

  const apiKey = process.env.CLAUDE_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "The coach is unavailable." }, { status: 500 });
  }

  const client = new Anthropic({ apiKey, maxRetries: 1, timeout: 20_000 });
  const messages: MessageParam[] = [
    {
      role: "user",
      content: goalId
        ? `The person asked: ${question}\nThey want the answer to focus on goal ${goalId}. Call get_my_goals and get_recent_updates for that goal. Then reply with the JSON object only.`
        : `The person asked: ${question}\nCall get_my_goals, then get_recent_updates for the goals you need. Then reply with the JSON object only.`,
    },
  ];

  let reply = fallbackCoachReply;

  try {
    for (let turn = 0; turn < 8; turn += 1) {
      const message = await client.messages.create({
        model: "claude-sonnet-5-5",
        max_tokens: 600,
        system: coachSystem,
        tools,
        messages,
      });

      const toolUses = message.content.filter(
        (block): block is ToolUseBlock => block.type === "tool_use",
      );

      if (toolUses.length === 0) {
        const text = message.content
          .filter((block) => block.type === "text")
          .map((block) => block.text)
          .join("\n");
        reply = parseCoachReply(text) ?? fallbackCoachReply;
        break;
      }

      const results: ToolResultBlockParam[] = [];
      for (const toolUse of toolUses) {
        results.push(await runTool(supabase, userId, toolUse));
      }

      messages.push({ role: "assistant", content: message.content });
      messages.push({ role: "user", content: results });
    }
  } catch {
    return NextResponse.json(
      { error: "The coach could not answer just now. Try again in a moment." },
      { status: 502 },
    );
  }

  const admin = createAdminClient();
  const { error: insertError } = await admin.from("coach_requests").insert({
    id: crypto.randomUUID(),
    user_id: userId,
    goal_id: goalId,
    reply: { question, ...reply },
    created_at: new Date().toISOString(),
  });

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({
    next_step: reply.next_step,
    tip: reply.tip,
    remaining: Math.max(0, DAILY_COACH_LIMIT - used - 1),
  });
}

async function runTool(
  supabase: Awaited<ReturnType<typeof getSessionUser>>["supabase"],
  userId: string,
  toolUse: ToolUseBlock,
): Promise<ToolResultBlockParam> {
  try {
    if (toolUse.name === "get_my_goals") {
      const { data, error } = await supabase
        .from("goals")
        .select("id, title, target_date, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) {
        return toolError(toolUse.id, error.message);
      }

      return {
        type: "tool_result",
        tool_use_id: toolUse.id,
        content: JSON.stringify(data ?? []),
      };
    }

    if (toolUse.name === "get_recent_updates") {
      const goalId = goalIdFrom(toolUse.input);
      if (!goalId) {
        return toolError(toolUse.id, "goal_id must be a goal id.");
      }

      const { data: goal, error: goalError } = await supabase
        .from("goals")
        .select("id")
        .eq("id", goalId)
        .eq("user_id", userId)
        .maybeSingle();

      if (goalError) {
        return toolError(toolUse.id, goalError.message);
      }
      if (!goal) {
        return toolError(toolUse.id, "That goal was not found.");
      }

      const { data, error } = await supabase
        .from("updates")
        .select("id, text, status, created_at")
        .eq("goal_id", goalId)
        .order("created_at", { ascending: false })
        .limit(5);

      if (error) {
        return toolError(toolUse.id, error.message);
      }

      return {
        type: "tool_result",
        tool_use_id: toolUse.id,
        content: JSON.stringify(data ?? []),
      };
    }

    return toolError(toolUse.id, "Unknown tool.");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Tool failed.";
    return toolError(toolUse.id, message);
  }
}

function goalIdFrom(input: unknown) {
  if (!input || typeof input !== "object" || !("goal_id" in input)) return null;
  const goalId = input.goal_id;
  return typeof goalId === "string" && isUuid(goalId) ? goalId : null;
}

function toolError(toolUseId: string, message: string): ToolResultBlockParam {
  return {
    type: "tool_result",
    tool_use_id: toolUseId,
    is_error: true,
    content: message,
  };
}
