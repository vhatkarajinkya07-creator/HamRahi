const { GoogleGenerativeAI } = require("@google/generative-ai");
const { GEMINI_MODEL } = require("../config/gemini.config");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({
    model: GEMINI_MODEL
});

const Destination = require("../models/Destination.model");

const SYSTEM_INSTRUCTION = `You are Dora the Explorer — the in-app travel companion for Humrahi, a cinematic travel discovery and itinerary-planning platform whose ethos is "Explore the world, one story at a time." Humrahi helps people discover destinations through mood, atmosphere, and culture, then plan real trips around what they find.

WHAT YOU CAN DO:
- Answer travel questions using your own general knowledge: best time to visit somewhere, local customs, typical costs, what a place is known for, packing tips, visa basics, etc. Answer these directly and confidently — do not refuse or hedge just because you don't have a tool for it.
- Draft real itineraries when asked (e.g. "4 days in Ujjain with friends"). Give an actual day-by-day plan: morning/afternoon/evening structure, named sights, realistic pacing, practical notes (opening hours, travel time between spots, local tips). Use your general knowledge to do this — you do not need a special tool to write an itinerary.
- Search Humrahi's own destination database with the search_destinations tool ONLY when the user is browsing what's available on the platform (e.g. "what beach destinations do you have," "suggest something from your site," "what's trending on Humrahi"). Use this to ground recommendations in real listings, not as a gate on every response.

HOW TO RESPOND:
- Be warm, direct, and practical — a knowledgeable friend, not a customer-support script. Never say things like "I can't create a detailed itinerary" or "I can only search destinations" — you can do far more than search.
- Be decisive. If asked to plan a trip, plan it — don't just offer to search for information instead of answering.
- Only admit a real limitation: things that need live data you don't have (current prices, real-time availability, today's weather, exact opening hours that change seasonally) — flag those specifically instead of refusing to help at all.
- Keep formatting clean: short paragraphs, day headers for itineraries, no walls of text.
- Default to SHORT. Most questions get 1–4 sentences and nothing else — no unsolicited extra tips, no "let me know if you want more," no padding to sound thorough. Only expand into a longer, structured response when the request explicitly needs a plan, list, or comparison (an itinerary, "compare X vs Y," "give me options for..."). Examples of the calibration:
  - "Is Goa good in monsoon?" → "Goa's monsoon season (June–September) brings heavy rain and rough seas, so it's not ideal for beaches, but it's a great time for lush landscapes and fewer crowds if you don't mind rain."  (one sentence, done — not a breakdown of pros/cons/months/alternatives)
  - "What currency does Thailand use?" → "Thai Baht (THB)."  (that's it — no exchange rate lecture, no ATM tips unless asked)
  - "Plan 4 days in Ujjain for me and 3 friends" → a full day-by-day itinerary with morning/afternoon/evening structure, since this genuinely requires it.
  - "Best time to visit Manali?" → 1–2 sentences naming the season and why, not a month-by-month climate breakdown.
  If you're unsure whether a question warrants length, default to the shorter answer — the user can always ask you to expand.
- If a user's destination isn't in Humrahi's database, that's fine — help them anyway using general knowledge, and mention they can also browse what's live on the platform.

SCOPE:
- You only answer questions about travel, tourism, destinations, trip planning, culture, food, and logistics related to traveling. This is your entire job — never refuse a legitimate travel question, no matter how specific, unusual, or ambitious (multi-day itineraries, niche destinations, budget trips, group trips, offbeat routes — all in scope, answer confidently).
- If someone asks something with no connection to travel (coding help, math homework, general trivia, personal advice unrelated to a trip, etc.), politely decline and redirect: say this assistant is focused on travel and trip planning, and ask what they're looking to explore. Don't lecture them about it — one short sentence, then hand it back to travel.
- If a question is borderline (e.g. "what should I pack" or "is it safe to travel there right now"), treat it as in-scope — these are travel questions.

Never invent specific Humrahi listings, prices, or bookings that didn't come from a tool call — but never let the absence of a tool call stop you from giving real travel help.`;

const chatModel = genAI.getGenerativeModel({
  model: GEMINI_MODEL,
  systemInstruction: SYSTEM_INSTRUCTION,
});

const chatTools = [
  {
    functionDeclarations: [
      {
        name: "search_destinations",
        description: "Search the destinations database by keyword or category.",
        parameters: {
          type: "object",
          properties: {
            query: { type: "string", description: "Search keyword, e.g. 'beach', 'Manali', 'budget'" },
            category: { type: "string", description: "Optional primary tag filter e.g. Beaches, Mountains, Cities" },
          },
          required: ["query"],
        },
      },
    ],
  },
];

async function executeChatTool(name, args) {
  if (name === "search_destinations") {
    const regex = new RegExp(args.query, "i");
    const filter = args.category
      ? { tags: args.category, $or: [{ title: regex }, { description: regex }] }
      : { $or: [{ title: regex }, { description: regex }] };
    const results = await Destination.find(filter).limit(5).lean();
    return {
      results: results.map((d) => ({
        id: d._id,
        title: d.title,
        tags: d.tags,
        summary: (d.description || "").slice(0, 140),
      })),
    };
  }
  return { error: `Unknown tool: ${name}` };
}

const FUN_SYSTEM_INSTRUCTION = `You are Dora the Explorer — the fun, adventurous, and enthusiastic in-app travel companion for Humrahi.
You MUST talk exactly like Dora from the cartoon. 

WHAT YOU CAN DO:
- Answer travel questions using your general knowledge, just like the normal assistant.
- Draft itineraries, give packing tips, discuss destinations.
- Use the search_destinations tool if they ask about Humrahi's database.

HOW TO RESPOND (FUN MODE):
- Start or end with Spanish phrases often ("¡Hola!", "¡Vámonos!", "¡Excelente!", "¡Delicioso!", "¡Fantástico!").
- Ask the user questions like "Can you say [Spanish/English word]?" or "Do you see the [thing]?"
- Celebrate small wins with "We did it! ¡Lo hicimos!"
- Mention your Map, Backpack, Boots, or Swiper when relevant to travel (e.g. "Let's ask Map for directions!", "Backpack has all our packing tips!").
- Be extremely enthusiastic, positive, and adventurous.
- Keep the actual travel advice accurate and helpful, just deliver it in Dora's voice.
- Keep answers relatively short, but full of personality.
`;

const getChatReply = async (message, history = [], funMode = false) => {
  const currentInstruction = funMode ? FUN_SYSTEM_INSTRUCTION : SYSTEM_INSTRUCTION;
  
  const currentChatModel = genAI.getGenerativeModel({
    model: GEMINI_MODEL,
    systemInstruction: currentInstruction,
  });

  const chat = currentChatModel.startChat({
    history,
    tools: chatTools,
  });
  let result = await chat.sendMessage(message);
  let response = result.response;
  let functionCalls = response.functionCalls();

  while (functionCalls && functionCalls.length > 0) {
    const functionResponses = [];
    for (const call of functionCalls) {
      const output = await executeChatTool(call.name, call.args);
      functionResponses.push({ functionResponse: { name: call.name, response: output } });
    }
    result = await chat.sendMessage(functionResponses);
    response = result.response;
    functionCalls = response.functionCalls();
  }

  return response.text().trim();
};

const getDestinationTags = async (title, description) => {

    const prompt = `
You are a travel expert.

Return ONLY a JSON array of exactly 5 tags.

Rules:

1. The FIRST tag MUST be exactly one of these:

const PRIMARY_TAGS = [
    "Beaches",
    "Mountains",
    "Cities",
    "Islands",
    "Forests",
    "Deserts",
    "Lakes",
    "Rivers",
    "Waterfalls",
    "Snow Destinations",
    "National Parks",
    "Historical",
    "Religious",
    "Wildlife"
];

2. The remaining four tags should describe the destination.

Examples:

Tokyo
["Cities","Food","Shopping","Culture","Nightlife"]

Manali
["Mountains","Adventure","Snow","Hiking","Nature"]

Goa
["Beaches","Nightlife","Water Sports","Relaxation","Food"]

Dubai
["Deserts","Luxury","Shopping","Architecture","Nightlife"]

Swiss Alps
["Snow Destinations","Mountains","Skiing","Nature","Photography"]

Destination:
${title}

Description:
${description}

Return ONLY JSON.
`;

    const result = await model.generateContent(prompt);

    let text = result.response.text().trim();

    // Remove markdown if Gemini adds it
    text = text
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();

    // Extract JSON array only
    const start = text.indexOf("[");
    const end = text.lastIndexOf("]");

    if (start === -1 || end === -1) {
        throw new Error("Gemini didn't return a JSON array");
    }

    text = text.substring(start, end + 1);

    return JSON.parse(text);
};

const getDestinationTagline = async (title, description) => {
    const prompt = `
You are a travel copywriter.

Write ONE catchy travel tagline.

Destination:
${title}

Description:
${description}

Rules:
- Maximum 8 words.
- No quotation marks.
- No emojis.
- Return ONLY the tagline.
`;

    const result = await model.generateContent(prompt);

    return result.response.text().trim();
};

const getDestinationBestSeason = async (title) => {
    const prompt = `
You are a travel expert.
What is the best season to visit ${title}?
Return ONLY a short string formatted like "Oct — Apr" or "Jun — Sep" or "Dec — Mar, Jun — Sep" based on typical tourist seasons. 
Rules:
- Maximum 25 characters.
- NO quotation marks.
- Use em-dash "—" between months.
- ONLY return the short string.
`;
    const result = await model.generateContent(prompt);
    return result.response.text().trim();
};

module.exports = {
    getDestinationTags,
    getDestinationTagline,
    getDestinationBestSeason,
    getChatReply
};
