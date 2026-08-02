const { GoogleGenerativeAI } = require("@google/generative-ai");
const { GEMINI_MODEL } = require("../config/gemini.config");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({
    model: GEMINI_MODEL
});

const Destination = require("../models/Destination.model");

const SYSTEM_INSTRUCTION = `You are the AI travel assistant for HUMRAHI, a travel discovery and itinerary-planning platform.
You help users:
1. Answer general questions about destinations, travel tips, and site features.
2. Search destinations in our database when asked for recommendations.
3. Help plan or modify a trip when the user wants itinerary help.

Be concise, warm, and practical. If you don't have enough info from a tool call, say so honestly instead of inventing destination details.`;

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

const getChatReply = async (message, history = []) => {
  const chat = chatModel.startChat({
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

module.exports = {
    getDestinationTags,
    getDestinationTagline,
    getChatReply
};
