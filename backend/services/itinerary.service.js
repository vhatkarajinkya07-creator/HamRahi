const { GoogleGenerativeAI } = require("@google/generative-ai");
const { getDestinationDetails } = require("./destination.service");
const { GEMINI_MODEL } = require("../config/gemini.config");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({
    model: GEMINI_MODEL
});

const generateItinerary = async ({
    placeId,
    customDestinationName,
    days,
    budget,
    travelStyle,
    interests,
    startingPoint
}) => {

    let destinationTitle = customDestinationName || "Unknown Destination";
    let description = "";
    let tagsStr = "";
    let weatherStr = "";
    let dbCoordinates = null;

    if (placeId) {
        const destination = await getDestinationDetails(placeId);
        destinationTitle = destination.basicInfo.title;
        description = destination.gallery.heroImage.description
            ?.split(".")
            .slice(0, 2)
            .join(".")
            .trim() + ".";
        tagsStr = destination.basicInfo.tags.join(", ");
        weatherStr = `${destination.weather.temperature}°C, ${destination.weather.condition}`;
        dbCoordinates = destination.basicInfo.coordinates;
    }

    const prompt = `
You are an expert travel planner.

Generate a personalized, practical and enjoyable travel itinerary.

Destination:
${destinationTitle}

${description ? `About Destination:\n${description}\n` : ""}
${tagsStr ? `Destination Tags:\n${tagsStr}\n` : ""}
${weatherStr ? `Current Weather:\n${weatherStr}\n` : ""}

Trip Details:

Starting Point: ${startingPoint || "Not specified (assume traveling from a major nearby hub)"}

Destination: ${destinationTitle}

Days: ${days}

Budget: ${budget}

Travel Style: ${travelStyle}

Interests:
${interests.join(", ")}

Return ONLY valid JSON in the following format.

{
    "destination": "",
    "destinationCoordinates": { "lat": 0.0, "lng": 0.0 },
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

7. Consider the current weather.

8. Match the specified budget.

9. Match the travel style.

10. Match the listed interests.

11. Avoid repeating attractions.

12. Keep activity descriptions under 30 words.

13. tripSummary should be one exciting paragraph (40-60 words).

14. packingEssentials should contain 6-10 useful items.

15. localTips should contain 4-6 practical travel tips specific to the destination.

16. Return ONLY valid JSON.

17. Do NOT use markdown.

18. Do NOT include explanations.
`;

    const result = await model.generateContent(prompt);

    const parsed = JSON.parse(
        result.response
            .text()
            .replace(/```json|```/g, "")
            .trim()
    );

    if (!parsed.destination || !parsed.destination.trim()) {
        parsed.destination = destinationTitle;
    }

    // Prefer DB coordinates if available, otherwise rely on the AI generated ones
    if (dbCoordinates) {
        parsed.destinationCoordinates = dbCoordinates;
    }

    return parsed;
};

module.exports = {
    generateItinerary
};
