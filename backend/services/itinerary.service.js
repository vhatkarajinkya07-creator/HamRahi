const { GoogleGenerativeAI } = require("@google/generative-ai");
const { getDestinationDetails } = require("./destination.service");
const { GEMINI_MODEL } = require("../config/gemini.config");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({
    model: GEMINI_MODEL
});

const generateItinerary = async ({
    placeId,
    destinationName,
    destinationCoordinates,
    days,
    budget,
    travelStyle,
    interests,
    startingPoint
}) => {

    const destTitle = destinationName || placeId || "Your Destination";

    const prompt = `
You are an expert travel planner.

Generate a personalized, practical and enjoyable travel itinerary.

Destination:
${destTitle}

Trip Details:

Starting Point: ${startingPoint || "Not specified (assume traveling from a major nearby hub)"}

Destination: ${destTitle}

Days: ${days}

Budget: ${budget}

Travel Style: ${travelStyle}

Interests:
${interests.join(", ")}

Return ONLY valid JSON in the following format.

{
    "destination": "",

    "tripSummary": "",

    "estimatedBudget": "",

    "bestTimeToVisit": "",

    "packingEssentials": [],

    "localTips": [],

    "days": [
        {
            "day": "Day 0 (Travel)",

            "title": "",

            "activities": [
                {
                    "time": "Morning",

                    "activity": "",

                    "description": ""
                }
            ]
        }
    ]
}

Rules:

1. Generate exactly ${days} days. The first day can be called "Day 0" or "Day 1 (Arrival)" to account for travel time from the Starting Point.

2. Include 4-6 activities for each full day, and fewer for the travel day.

3. Use only these time slots:
Morning
Late Morning
Afternoon
Evening
Night

4. Arrange activities logically throughout the day.

5. Recommend local food experiences whenever suitable.

6. Suggest transportation whenever helpful.

7. Consider the specified budget, travel style, and interests.

8. Avoid repeating attractions.

9. Keep activity descriptions under 30 words.

10. tripSummary should be one exciting paragraph (40-60 words).

11. packingEssentials should contain 6-10 useful items.

12. localTips should contain 4-6 practical travel tips specific to the destination.

13. Return ONLY valid JSON.

14. Do NOT use markdown.

15. Do NOT include explanations.
`;

    const result = await model.generateContent(prompt);

    const parsed = JSON.parse(
        result.response
            .text()
            .replace(/```json|```/g, "")
            .trim()
    );

    if (!parsed.destination || !parsed.destination.trim()) {
        parsed.destination = destTitle;
    }

    parsed.destinationCoordinates = destinationCoordinates || null;

    return parsed;
};

module.exports = {
    generateItinerary
};
