const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

let ai;
async function getGeminiClient(){
    if(!ai){
        const {GoogleGenAI} = await import("@google/genai");
        ai=new GoogleGenAI({
            apiKey:process.env.GEMINI_API_KEY
        });
    }
    return ai;
}
async function generateWithRetry(gemini, request, maxRetries = 3) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await gemini.models.generateContent(request);
        } catch (error) {
            const temporaryError =
                error.status === 503 || error.status === 429;

            if (!temporaryError || attempt === maxRetries) {
                throw error;
            }

            const delay = attempt * 2000;

            console.log(
                `Gemini error ${error.status}. Retrying in ${delay / 1000} seconds...`
            );

            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }
}

app.use(cors());
app.use(express.json());

app.get("/",(req,res)=>{
    console.log("Get Request Recieved");
    res.send("Travel Planner Backend is Running");
});


app.post("/api/generate-itinerary", async (req, res) => {
    try {
        const { destination, interests, startDate, endDate } = req.body;

        // 1. Validate input
        if (!destination?.trim() || !startDate || !endDate) {
            return res.status(400).json({
                error: "Please provide destination and travel dates."
            });
        }

        if (!process.env.GEMINI_API_KEY) {
            return res.status(500).json({
                error: "Gemini API key is missing."
            });
        }

        // 2. Calculate trip duration
        const start = new Date(`${startDate}T00:00:00Z`);
        const end = new Date(`${endDate}T00:00:00Z`);

        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            return res.status(400).json({
                error: "Invalid travel dates."
            });
        }

        if (end < start) {
            return res.status(400).json({
                error: "End date cannot be before start date."
            });
        }

        const millisecondsPerDay = 1000 * 60 * 60 * 24;

        const totalDays =
            Math.floor((end - start) / millisecondsPerDay) + 1;

        if (totalDays > 14) {
            return res.status(400).json({
                error: "Please select a trip of 14 days or fewer."
            });
        }

        // 3. Prepare interests
        const interestList = Array.isArray(interests)
            ? interests
            : [];

        // 4. Create the Gemini prompt
        const prompt = `
You are an expert travel planner.

Create a personalized ${totalDays}-day travel itinerary.

Destination: ${destination}
Interests: ${interestList.length > 0
    ? interestList.join(", ")
    : "General sightseeing and local experiences"}

Start date: ${startDate}
End date: ${endDate}

Instructions:
- Generate exactly ${totalDays} activities.
- Each activity must correspond to one day.
- Suggest realistic, destination-specific attractions and experiences.
- Consider the user's interests.
- Avoid repeating activities.
- Organize activities in a sensible travel sequence.
- Write clear and useful descriptions.
- Do not invent specific opening hours or guarantee availability.
`;

        // 5. Connect to Gemini
        const gemini = await getGeminiClient();

        // 6. Generate structured JSON
        const response = await gemini.models.generateContent(gemini,{
            model: "gemini-3.8-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseJsonSchema: {
                    type: "OBJECT",
                    properties: {
                        activities: {
                            type: "ARRAY",
                            items: {
                                type: "STRING"
                            }
                        }
                    },
                    required: ["activities"]
                }
            }
        });

        // 7. Parse Gemini response
        const generatedData = JSON.parse(response.text);

        if (
            !Array.isArray(generatedData.activities) ||
            generatedData.activities.length !== totalDays ||
            generatedData.activities.some(
                activity => typeof activity !== "string" || !activity.trim()
            )
        ) {
            throw new Error("Gemini returned an invalid itinerary.");
        }

        // 8. Construct itinerary dates
        const days = generatedData.activities.map((activity, index) => {
            const currentDate = new Date(start);
            currentDate.setUTCDate(start.getUTCDate() + index);

            const formattedDate = currentDate.toLocaleDateString(
                "en-IN",
                {
                    weekday: "long",
                    day: "numeric",
                    month: "short",
                    timeZone: "UTC"
                }
            );

            return {
                title: `Day ${index + 1}`,
                date: formattedDate,
                activity,
                completed: false
            };
        });

        res.json({
            destination: destination.trim(),
            interests: interestList,
            startDate,
            endDate,
            days
        });

    }catch (error) {
    console.error("Gemini itinerary error:", error);

    if (error.status === 503 || error.status === 429) {
        return res.status(503).json({
            error: "Our AI service is temporarily busy. Please try again in a few moments."
        });
    }

    res.status(500).json({
        error: "Unable to generate itinerary. Please try again."
    });
}
});


    
const PORT = 5001;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});