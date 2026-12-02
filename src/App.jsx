import { useState,useEffect} from "react";
import "./App.css";
function DayCard({title,date,activity,completed,onToggle,onUpdateActivity}){
  const [isEditing,setIsEditing]=useState(false);
  const [draftActivity,setDraftActivity]=useState("");

  function handleStartEditing(){
    setDraftActivity(activity);
    setIsEditing(true);
  }
  function handleSaveActivity(){
    if(!draftActivity.trim()){
      return;
    }
    onUpdateActivity(title,draftActivity.trim());
    setIsEditing(false);
  }
  return(
    <article className={`day-card ${completed?"completed":""}`}>
      <h3>{title}</h3>
      <p>{date}</p>
      {isEditing?(
        <>
          <input
            type="text"
            value={draftActivity}
            onChange={(event)=>
              setDraftActivity(event.target.value)
            }
            />
            <button type="button" onClick ={handleSaveActivity}>
              Save Activity
            </button>

            <button type="button" onClick={()=>
            setIsEditing(false)}>
              Cancel
            </button>
            </>
      ):(
        <>
          <p>{activity}</p>
          <button type="button" onClick={handleStartEditing}>
            Edit Activity
          </button>
        </>
      )}
      <button type="button" onClick={()=>onToggle(title)}>
        {completed?"Completed":"Mark as Completed"}
      </button>
    </article>
  );
}
function formatDate(dateString){
  return new 
  Date(`${dateString}T00:00:00`).toLocaleDateString("en-IN",{
    day:"numeric",
    month:"short",
    year:"numeric",
  });
}
function formatDayDate(startDate,daysToAdd){
  const date = new Date(`${startDate}T00:00:00`);
  date.setDate(date.getDate()+daysToAdd);
  return date.toLocaleDateString("en-IN",{
    weekday:"long",
    day:"numeric",
    month:"short",
  });

}
function getTripLength(startDate, endDate) {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  const millisecondsPerDay = 1000 * 60 * 60 * 24;

  return Math.floor((end - start) / millisecondsPerDay) + 1;
}

function App() {
  const [destination, setDestination] = useState("");
  const [interests, setInterests] = useState("");
  const [trip, setTrip] = useState(()=>{
    const savedTrip = localStorage.getItem("current-trip");
    return savedTrip?JSON.parse(savedTrip):null;
  });
  const [savedTrips,setSavedTrips]=useState(()=>{
    const storedTrips = localStorage.getItem("saved-trips");
    return storedTrips?JSON.parse(storedTrips):[];
  });
  const [showSavedTrips,setShowSavedTrips]=useState(false);
  const [error,setError]=useState("");
  const [startDate,setStartDate]=useState("");
  const [endDate,setEndDate]=useState("");

  useEffect(()=>
  {
    if(trip){
      localStorage.setItem("current-trip",JSON.stringify(trip));
      document.title= `Trip to ${trip.destination}`;

    } else{
      localStorage.removeItem("current-trip");
      document.title="Travel Planner";
    }

  },[trip]
  );
  useEffect(()=>{
    localStorage.setItem("saved-trips",JSON.stringify(savedTrips));
  },[savedTrips]);


  function handleSubmit(event) {
    event.preventDefault();

    if (!destination.trim()) {
      setError("Please enter a destination before planning your trip");
      return;
    }
    if(!startDate || !endDate){
      setError("Please select a start and end date");
      return;
    }
    if(endDate<startDate){
      setError("Your end date must be after your start day");
      return;
    }
    const tripLength = getTripLength(startDate,endDate);
    

    setError("");

    const interestList = interests
      .split(",")
      .map((interest) => interest.trim())
      .filter((interest) => interest !== "");
    const selectedDays = Array.from(
      {length:tripLength},
      (_,index)=>{
        const dayNumber = index+1;

        const focus = 
          interestList.length>0
            ?interestList[index%interestList.length]
            :"local experiences";
        let activity;

        if(index===0){
          activity = `Explore the heart of ${destination} and try a local restaurant.`;

        }
        else if(index===tripLength-1){
          activity = `Visit a Landmark,buy speacial things related to that place,and relax final evening.`;

        }else{
          activity=`Spend the day enjoying ${focus} in the ${destination}.`;
        }
        return{
          title:`Day ${dayNumber}`,
          date:formatDayDate(startDate,index),
          activity:activity,
          completed:false,

        };
      }
    );
    setShowSavedTrips(false);
    setTrip({
      destination: destination,
      interests: interestList,
      startDate:startDate,
      endDate: endDate,
      days: selectedDays,
    });
  }
  function handleClearTrip(){
    setTrip(null);
    setDestination("");
    setInterests("");
    setStartDate("");
    setEndDate("");
  }
  function handleSaveTrip(){
    if(!trip){
      return;
    }
  
  const tripToSave = {
    ...trip,
    id:crypto.randomUUID(),
  };
  setSavedTrips((currentTrips)=>[
    ...currentTrips,
    tripToSave,
  ]);
  handleClearTrip();
  setShowSavedTrips(false);
}
function handleShowSavedTrips(){
  handleClearTrip();
  setShowSavedTrips(true);
}
function handleDeleteTrip(id){
  setSavedTrips((currentTrips)=>
    currentTrips.filter((savedTrip)=>savedTrip.id!=id)
  );
}

function handleViewSavedTrip(savedTrip){
  setTrip(savedTrip);
  setShowSavedTrips(false);
}

function handleToggleDay(dayTitle){
  if(!trip){
    return;
  }
  const updatedTrip = {
    ...trip,
    days:trip.days.map((day)=>
      day.title == dayTitle
        ?{...day,completed:!day.completed}
        :day
    ),
  };
  setTrip(updatedTrip);
  if(updatedTrip.id){
    setSavedTrips((currentTrips)=>
      currentTrips.map((savedTrip)=>
      savedTrip.id===updatedTrip.id?updatedTrip:savedTrip)
      );
  }
}
function handleUpdateActivity(dayTitle,newActivity){
  if(!trip){
    return;
  }
  const updatedTrip = {
    ...trip,
    days:trip.days.map((day)=>
      day.title === dayTitle?
        {...day,activity:newActivity}:day
    ),
  };
  setTrip(updatedTrip);
  if(updatedTrip.id){
    setSavedTrips((currentTrips)=>
      currentTrips.map((savedTrip)=>
        savedTrip.id===updatedTrip.id
          ?updatedTrip:savedTrip
      )
    );
  }
}
const completedDays = trip
  ? trip.days.filter((day) => day.completed).length
  : 0;

const totalDays = trip ? trip.days.length : 0;

const progressPercentage = totalDays
  ? (completedDays / totalDays) * 100
  : 0;

  return (
    <main className="page">
      <section className="planner">
        <p className="eyebrow">Your Next Memory</p>
        <h1>Plan your next trip</h1>

        <p className="intro">
          Tell us what you're looking for and we will build an itinerary.
        </p>
        {error && <p className="error-class">{error}</p>}

        <form className="trip-form" onSubmit={handleSubmit}>
          <label>
            Where do you want to go?
            <input
              type="text"
              placeholder="e.g. Tokyo"
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
            />
          </label>
          <label>
            Start date
            <input
              type="date"
              value={startDate}
              onChange = {(event)=> setStartDate(event.target.value)}
            />
          </label>

          <label>
            End date
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange= {(event)=> setEndDate(event.target.value)}
            />
          </label>

          <label>
            What do you like to explore?
            <input
              type="text"
              placeholder="e.g. food, beaches, mountains"
              value={interests}
              onChange={(event) => setInterests(event.target.value)}
            />
          </label>
          <button type="submit">Plan my trip</button>
        </form>
        {savedTrips.length>0 && !showSavedTrips &&(
          <button
            type="button"
            className="show-saved-button"
            onClick={handleShowSavedTrips}>
              Display wishlist
              </button>
        )}

        {trip && (
          <section className="itinerary">
            <h2>Your trip to {trip.destination}</h2>
            <p>
              {formatDate(trip.startDate)} to {formatDate(trip.endDate)}
            </p>

            <p>
              Interests:{" "}
              {trip.interests.length > 0
                ? trip.interests.join(", ")
                : "No interests selected"}
            </p>

            {trip.days.map((day) => (
              <DayCard key={day.title}
                       title={day.title}
                       date={day.date}
                       activity={day.activity}
                       completed={day.completed}
                       onToggle={handleToggleDay}
                       onUpdateActivity={handleUpdateActivity}></DayCard>
            ))}
            <p>
              Progress:{completedDays} of {totalDays} days completed
            </p>
            <div
              className="progress-track"
              role="progressbar"
              aria-valuenow={completedDays}
              aria-valuemin="0"
              aria-valuemax={totalDays}
              >
                <div
                className="progress-fill"
                style={{width:`${progressPercentage}%`}}  >
                
                </div>
              </div>
            <button type="button" className="clear-button" onClick={handleClearTrip}>Plan another Trip</button>
            <button type="button" className="save-button" onClick={handleSaveTrip}> Add to WishList</button>
          </section>
        )}
        {showSavedTrips && savedTrips.length>0 && (
          <section className="saved-trips">
            <h2>Saved Trips</h2>
            {savedTrips.map((savedTrip)=>(
              <article className="saved-trip-card" key={savedTrip.id}>
                <h3>{savedTrip.destination}</h3>
                <p>
                  {formatDate(savedTrip.startDate)} to{" "}
                  {formatDate(savedTrip.endDate)}
                </p>

                <button
                  type="button"
                  className="view-button"
                  onClick={()=>handleViewSavedTrip(savedTrip)}>
                    View Iternary
                  </button>

                <button
                  type="button"
                  className="delete-button"
                  onClick={()=>handleDeleteTrip(savedTrip.id)}
                  >Delete Trip</button>
              </article>
            ))}
          </section>
        )}
      </section>
    </main>
  );
}

export default App;