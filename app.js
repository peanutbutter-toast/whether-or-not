// weather codes

const descriptionCodes = {
	"0": "Clear sky",
	"1": "Mainly clear",
	"2": "Partly cloudy",
	"3": "Overcast",
	"45": "Fog",
	"48": "Depositing rime fog",
	"51": "Light drizzle",
	"53": "Moderate drizzle",
	"55": "Dense drizzle",
	"56": "Light freezing drizzle",
	"57": "Dense freezing drizzle",
	"61": "Slight rain",
	"63": "Moderate rain",
	"65": "Heavy rain",
	"66": "Light freezing rain",
	"67": "Heavy freezing rain",
	"71": "Slight snowfall",
	"73": "Moderate snowfall",
	"75": "Heavy snowfall",
	"77": "Snow grains",
	"80": "Slight rain showers",
	"81": "Moderate rain showers",
	"82": "Violent rain showers",
	"85": "Slight snow showers",
	"86": "Heavy snow showers",
	"95": "Thunderstorm",
	"96": "Thunderstorm with slight hail",
	"97": "Heavy thunderstorm",
	"99": "Thunderstorm with heavy hail"
}


// html elements
const input = document.getElementById("city"); // input field
const submit = document.getElementById("submit"); // button


// popup
const output = document.getElementById("output"); // output dialog
const city1 = document.getElementById("city1"); 
const countryEl = document.getElementById("country");
const degreesEl = document.getElementById("degrees");
const temperatureEl = document.getElementById("temperature");
const descriptOutput = document.getElementById("description");
const answer = document.getElementById("answer");
const closePopup = document.getElementById("close"); // close dialog button

// questions 
const umbrella = document.getElementById("umbrella");
const sunglasses = document.getElementById("sunglasses");

// Keep the active timeline available for cleanup when the dialog is closed.
let contentTl = gsap.timeline();
let latestRequest = 0;

// check which button is clicked
let isUmbrella = false;
let isSunglasses = false;
umbrella.addEventListener("click", () => 
  {if(umbrella.checked){
  isUmbrella = true;
}else{
  isUmbrella = false;
}})

sunglasses.addEventListener("click", () => 
{if(sunglasses.checked){
  isSunglasses = true;
} else{
  isSunglasses = false;
}});

async function getCoordinates(cityInput){
    // get the coordinates of the city first based on inserting the input in the link
    const geoURL = `https://geocoding-api.open-meteo.com/v1/search?name=${cityInput}&count=10&language=en&format=json`;
    const geoRes = await fetch(geoURL);
    if(!geoRes.ok){
        throw new Error(`Failed geocoding: ${geoRes.status}`);
    }
    const geoData = await geoRes.json();
    if (!geoData.results || geoData.results.length === 0) return null; // if the city is not found 
    // get the first item in the list of objects that matches the input
    const location = geoData.results[0];
    // get the coordinates, name, and country to use when calling the weather function
  

    const {name, country, latitude, longitude} = location;

    // call getWeather based on the latitude and longitude extracted 
    const weather = await getWeather(latitude, longitude);

    return {name, country, ...weather};

}

// getting the weather based on coordinates

async function getWeather(latitude, longitude){
    // hourly weather
    const URL = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=weather_code&hourly=temperature_2m,cloud_cover,weather_code,uv_index,precipitation_probability`;
    const weatherResponse = await fetch(URL);
    if(!weatherResponse.ok){
        throw new Error(`Failed to get data: ${weatherResponse.status}`);
    }
    const weatherData = await weatherResponse.json();
    // get the data from the object - degrees, description
    const {temperature_2m:degrees, weather_code, cloud_cover, uv_index, precipitation_probability:rain} = weatherData.hourly;
    // return first index because each field is an array
    return {
    temp: degrees[0],
    weatherCode: weather_code[0],
    cloudCover: cloud_cover[0],
    uvIndex: uv_index[0],
    rain: rain[0]
    };
};

// updating the ui 
async function updateOutput(cityInput){ 
  const requestId = ++latestRequest;
  contentTl.revert();
  contentTl = gsap.timeline();
  // for error message if city not found
  const noCityEl = document.getElementById("noCity");
  if (noCityEl) noCityEl.textContent = ""; // clear the no city element if it already has text within it

  let data;
  try {
    data = await getCoordinates(cityInput);
  } catch(error) {
    if (requestId !== latestRequest) return;
    console.error(error);
    if (noCityEl) noCityEl.textContent = "Could not load location or weather data. Please try again.";
    return;
  }
  if (requestId !== latestRequest) return;

  if (!data){
    if (noCityEl) noCityEl.textContent = "city not found.";
    return;

  }
  answer.innerHTML = "";
    // destructure object returned by getCoordinates
    const {name, country, temp, weatherCode, cloudCover, uvIndex, rain} = data;
    // get description from descriptionCode object matching the weatherCode
    const description = descriptionCodes[weatherCode];


  if (isUmbrella) {
    if (rain >= 40) {
      answer.innerHTML += `Yes, bring an umbrella! The probability of rain is ${rain}%.<br>`;
    } else if (rain >= 30) {
      answer.innerHTML += `Maybe bring an umbrella. The probability of rain is ${rain}%.<br>`;
    } else {
      answer.innerHTML += `No need to bring an umbrella. The probability of rain is ${rain}%.<br>`;
    }
  }
  if (isSunglasses) {
    if (cloudCover < 70 || uvIndex >= 3) {
      answer.innerHTML += `Yes, bring sunglasses! (unless it's nighttime), and be sure to wear sunscreen as well. Cloud cover is ${cloudCover}% and the UV index is ${uvIndex}. <b>It is recommended to wear sunglasses if the cloud cover is less than 70% or if the UV index is 3 or higher.</b><br>`;
    } else {
      answer.innerHTML += `Sunglasses are probably not needed. Cloud cover is ${cloudCover}% and the UV index is ${uvIndex}. <b>It is recommended to wear sunglasses if the cloud cover is less than 70% or if the UV index is 3 or higher.</b><br>`;
    }
  }
    descriptOutput.textContent = description;

    if (!output.open) output.showModal();
    dialogTl.restart();

    const targetTemp = Math.round(temp);


    contentTl.from(city1, {
      opacity: 0,
       duration: 1,
      }, "-=0.1");

    contentTl.to(city1, {
      duration: 0.7,
      scrambleText: {
        text: name,
        chars: "lowercase",
        speed: 0.3
      }
    });

    contentTl.from(countryEl, {
      opacity: 0,
       duration: 1,
      }, "-=0.1");

    contentTl.to(countryEl, {
      duration: 0.5,
      scrambleText: {
        text: country,
        chars: "lowercase",
        speed: 0.3
      }
    });
    contentTl.from(degreesEl, {
      opacity: 0,
      duration: 0.8, 
     }, "-=0.1");


    const counter = { val: 0 };
    contentTl.to(counter, {
      val: targetTemp,
      duration: 0.45,
      ease: "power1.out",
      snap: { val: 1 }, // Snaps to whole numbers
      onUpdate: () => {
      temperatureEl.textContent = counter.val;
      }
     });

    contentTl.from(descriptOutput, {
      opacity: 0,
      duration: 0.8, 
    }, "-=0.1");

    if (isUmbrella || isSunglasses){
      contentTl.from("#answer", {
      opacity: 0,
      duration: 0.8,
      }, "-=0.1");

    }

}
// animations for opening the dialog smoothly
gsap.registerPlugin(SplitText, ScrambleTextPlugin);
const dialogTl = gsap.timeline({
  paused: true,
});

dialogTl.fromTo("dialog", {
  y: -60,
  rotationX: -75,
  opacity: 0,

},
{ y: 0,
  opacity: 1, 
  rotationX: 0,
  duration: 1.6,
  ease: "power3.out"
})



submit.addEventListener("click",  (e) => {
    e.preventDefault();
    const cityInput = input.value.trim();
    if(!cityInput){
      input.focus();
      return;
    }
    updateOutput(cityInput);

});

closePopup.addEventListener("click", () => {
  latestRequest++;
  contentTl.revert(); // kills the animation and restore properties to values before animation started
  contentTl = gsap.timeline();
  dialogTl.pause(0);

  output.close();
  // resetting the elements so the old city elements are not repeated for new 
  temperatureEl.textContent = "0";
  city1.textContent = "city";
  countryEl.textContent = "country";
  descriptOutput.textContent = "";
  answer.innerHTML = "";
});

// intro page animations
document.fonts.ready.then(() => {
  const introTl = gsap.timeline();

let whether = SplitText.create("#whether", {type: "chars"});
let orNot = SplitText.create("#orNot", {type: "chars"});

introTl.from(whether.chars, {
  duration: 1,
  y: -100, 
  autoAlpha: 0,
  stagger: 0.05
});

introTl.from(orNot.chars, {
  duration: 1,
  y: 100,
  autoAlpha: 0,
  stagger: 0.05
})


introTl.fromTo("#orNot", 
{
  rotation: -10,
  duration: 0.3,
  ease: "back.out(1.7)"
},

{rotation: 10,
  duration: 0.3,
  ease: "power2.out",
}, "-=0.1");

introTl.to("#orNot", {
  rotation: 0,
  duration: 0.6,
  ease: "back.out(1.7)"
}, "-=0.1");




introTl.from("#inputArea", {
  opacity: 0,
  duration: 1,
}, "-=0.1");


introTl.from("#questions", {
  opacity: 0,
  duration: 1,
}, "-=0.1");

})








