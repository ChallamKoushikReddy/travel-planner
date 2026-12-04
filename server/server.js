const express = require("express");
const cors = require("cors");
const app = express();

app.use(cors());
app.use(express.json());

app.get("/",(req,res)=>{
    console.log("Get Request Recieved");
    res.send("Travel Planner Backend is Running");
});

app.post("/api/generate-itinerary",(req,res)=>{
    console.log("Request Body:",req.body);
    const {destination,interests,startDate,endDate}=req.body;
    const trip={
        destination,
        interests,
        startDate,
        endDate,
        days:[
        {
            title: "Day 1",
            date: "10 Dec 2026",
            activity: `Explore the famous attractions of ${destination}.`,
            completed: false
        },
        {
            title: "Day 2",
            date: "11 Dec 2026",
            activity: `Enjoy ${interests.join(", ")} in ${destination}.`,
            completed: false
        }

        ]
    }
res.json(trip);
});

const PORT=5001;
app.listen(PORT,()=>{
    console.log(`Server running on port ${PORT}`);
});