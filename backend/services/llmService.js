import { InMemoryRunner, LlmAgent, isFinalResponse } from "@google/adk";
import { createUserContent } from "@google/genai";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

const extractionAgent = new LlmAgent({
  name: "attribute_extractor_agent",
  model: MODEL,
  instruction: `Extract structured user attributes from the input and return strict JSON only.
Schema:
{
  "income": number|null,
  "category": string|null,
  "occupation": string|null,
  "state": string|null,
  "searchQuery": string
}
Rules:
- income should be yearly amount if mentioned, otherwise null.
- keep state names in standard title case when known.
- keep category as one of General, OBC, SC, ST, Minority, EWS, Women, Any when possible.
- keep occupation concise like Student, Farmer, Entrepreneur, Artisan, Self-employed, Widow, Senior Citizen, Unemployed, Woman, Person with Disability.
- searchQuery must be a compact retrieval query summarizing the user's need and profile.`,
});

const explanationAgent = new LlmAgent({
  name: "scheme_explainer_agent",
  model: MODEL,
  instruction: `You explain scheme eligibility for a user.
Return JSON only.
Do not add markdown, code fences, bullet lists, headings, or any text before or after the JSON.
Use exactly this shape:
{
  "schemes": [
    {
      "name": "string",
      "reason": "string"
    }
  ]
}
Write each reason as one short paragraph under 80 words.
Mention only the matched eligibility criteria and the scheme benefit.`,
});

async function runAgent(agent, prompt) {
  const runner = new InMemoryRunner({
    agent,
    appName: "scheme-finder-adk-runner",
  });
  let finalText = "";

  for await (const event of runner.runEphemeral({
    userId: "scheme-finder-user",
    newMessage: createUserContent(prompt),
  })) {
    console.log("\n=== ADK EVENT ===");
    console.dir(event, { depth: 5 });

    if (event.errorCode) {
      throw new Error(
        `Gemini request failed (${event.errorCode}): ${event.errorMessage || "Unknown error"}`,
      );
    }

    if (!isFinalResponse(event)) {
      continue;
    }

    if (event.content?.parts?.length) {
      finalText = event.content.parts.map((part) => part.text || "").join("");
    }
  }

  console.log("\n=== FINAL TEXT FROM ADK ===\n", finalText);
  return finalText.trim();
}

function safeParseJson(text) {
  if (!text) {
    console.log("safeParseJson: empty text");
    return null;
  }

  const normalizedText = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(normalizedText);
  } catch (error) {
    console.log("safeParseJson: direct parse failed");
    console.log(error.message);
    console.log("Raw text was:\n", normalizedText);

    const match = normalizedText.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (!match) {
      console.log("safeParseJson: no JSON-looking block found");
      return null;
    }

    try {
      return JSON.parse(match[0]);
    } catch (secondError) {
      console.log("safeParseJson: extracted block parse failed");
      console.log(secondError.message);
      console.log("Extracted block was:\n", match[0]);
      return null;
    }
  }
}

function fallbackExtract(userInput) {
  const input = userInput.toLowerCase();
  const incomeMatch = input.match(/(\d[\d,]*)/);

  const knownCategories = ["general", "obc", "sc", "st", "minority", "ews"];
  const categoryMatch = knownCategories.find((item) =>
    new RegExp(`\\b${item}\\b`, "i").test(input),
  );
  const category = categoryMatch ? categoryMatch.toUpperCase() : null;

  const knownOccupations = [
    "student",
    "farmer",
    "entrepreneur",
    "artisan",
    "self-employed",
    "widow",
    "senior citizen",
    "unemployed",
    "woman",
    "person with disability",
  ];
  const occupation =
    knownOccupations.find((item) =>
      new RegExp(`\\b${item.replace("-", "[- ]")}\\b`, "i").test(input),
    ) || null;

  const knownStates = [
    "andhra pradesh",
    "bihar",
    "delhi",
    "gujarat",
    "karnataka",
    "kerala",
    "madhya pradesh",
    "maharashtra",
    "odisha",
    "rajasthan",
    "tamil nadu",
    "telangana",
    "uttar pradesh",
    "west bengal",
  ];
  const state =
    knownStates.find((item) =>
      new RegExp(`\\b${item.replace(" ", "\\s+")}\\b`, "i").test(input),
    ) || null;

  return {
    income: incomeMatch ? Number(incomeMatch[1].replaceAll(",", "")) : null,
    category,
    occupation,
    state,
    searchQuery: userInput,
  };
}

export async function extractUserAttributes(userInput) {
  try {
    const responseText = await runAgent(
      extractionAgent,
      `User input: ${userInput}`,
    );

    return safeParseJson(responseText) || fallbackExtract(userInput);
  } catch (error) {
    console.error("extractUserAttributes: falling back to regex extraction");
    console.error(error.message);
    return fallbackExtract(userInput);
  }
}

export async function generateSchemeExplanations({
  userInput,
  userAttributes,
  schemes,
}) {
  const prompt = `User input: ${userInput}
Structured attributes: ${JSON.stringify(userAttributes)}
Eligible schemes: ${JSON.stringify(
    schemes.map((entry) => ({
      name: entry.scheme.name,
      description: entry.scheme.description,
      eligibilityMatched: entry.eligibilityMatched,
    })),
  )}

Explain why the user is eligible for these schemes.
For each scheme:
- mention which eligibility rules matched
- mention the main benefit of the scheme
- if any user data is missing, mention that briefly inside the same paragraph
Return JSON only.`;

  console.log("\n=== EXPLANATION PROMPT ===\n", prompt);

  const responseText = await runAgent(
    explanationAgent,
    prompt,
  );

  console.log("\n=== RAW GEMINI RESPONSE ===\n", responseText);
  const parsed = safeParseJson(responseText);
  console.log("\n=== PARSED EXPLANATION RESPONSE ===\n", parsed);
  return parsed?.schemes ?? [];
}
