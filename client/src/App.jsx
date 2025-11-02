import "./index.css";
import "primereact/resources/themes/lara-light-blue/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";

import { Knob } from "primereact/knob";
import { Tooltip } from "primereact/tooltip";
import { useEffect, useState } from "react";
import FunctionGraph from "./function_graph";
import axios from "axios";

function App() {
  document.body.style.overflow = "hidden";
  const [temp, setTemp] = useState([]);

  useEffect(() => {
    const interval = setInterval(async () => {
      const res = await axios.get("http://localhost:8080/cpu");

      console.log(res.data);
      setTemp(res.data.cores);
    }, 500);
    return () => clearInterval(interval);
  }, []);


  return (
    <div className="dashboard-root">
      <header className="dashboard-header">openEuler Resource Visualizer</header>

      <div className="app-container">
        <div className="instrument-panel" id="list-root">
          <div className="instrument-panel" id="list-container">
            {temp.map((value, i) => {
              const id = `core-box-${i}`;
              return (
                <div className="instrument" key={i}>
                  <Tooltip
                    target={`#${id}`}
                    content={`Core ${i + 1}\nTemp: ${!value.temperature ? "Unknown" : value.temperature + "°C"}\nUsage: ${Math.round(value.usage)}%`}
                    position="right"
                  />

                  <div id={id} className="instrument-hit">
                    <Knob
                      value={value.usage}
                      size={70}
                      valueColor="#58a6ff"
                      rangeColor="#30363d"
                      textColor="#c9d1d9"
                      valueTemplate={`${Math.round(value.usage)}%`}
                      disabled
                    />
                    <span className="instrument-label">Core {i + 1}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="function-graph-wrapper">
          <FunctionGraph />
        </div>
      </div>
    </div>
  );
}

export default App;
