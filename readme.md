# openEuler Scheduler Visualization Tool

##  Project Structure
- **frontend/** — React + Vite app 
- **backend/** — Go server 
- **containers/** — openEuler tracing environment setup scripts  

## Running Frontend

Use ```npm install``` and ```npm run dev``` to install node modules and run the React app on the frontend.

## Running Backend

The backend can be ran with ```go run .``` assuming a suitable Go installation exists on your device.

## Running openEuler

The openEuler OS can be ran in a Docker container by simpkly calling the ```./setup.sh``` script.

Alternatively call ```./cyclicSetup.sh``` for a version of the container that supports latency tests. 