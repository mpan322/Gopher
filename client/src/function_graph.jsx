import { useEffect, useRef, useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import AsyncSelect from "react-select/async";
import "./index.css";
import axios from "axios";
import { Dialog } from "primereact/dialog";
import { Chart } from "primereact/chart";
import { motion } from "framer-motion";

function FunctionGraph() {
  const [selectedFilters, setSelectedFilters] = useState([]);
  const [pids, setPids] = useState([]);
  const [isTracing, setIsTracing] = useState(false);
  const [allFilters, setAllFilters] = useState([]);
  const [loadingJitter, setLoadingJitter] = useState(false);

  const [visible, setVisible] = useState(false);
  const [chartData, setChartData] = useState({});
  const [chartOptions, setChartOptions] = useState({});
  const [jitterSummary, setJitterSummary] = useState(null);

  const [log, setLog] = useState("");
  const ws = useRef(null);
  const isTracingRef = useRef(false);

  useEffect(() => {
    axios
      .get("http://localhost:8080/filters")
      .then((res) => setAllFilters(res.data))
      .catch((err) => console.error("Failed to load filters:", err));
  }, []);

  // keep a ref in sync so onmessage can check current state
  useEffect(() => {
    isTracingRef.current = isTracing;
  }, [isTracing]);

  useEffect(() => {
    ws.current = new WebSocket("ws://localhost:8080/ws");
    ws.current.onopen = () => {
      console.log("WebSocket connected");
    };

    // append logs when tracing is enabled
    ws.current.onmessage = (event) => {
      if (!isTracingRef.current) return;

      setLog((prev) => {
        const entries = prev.split(/(?=<)/).filter(Boolean);
        const newEntries = String(event.data).split(/(?=<)/).filter(Boolean);
        const combined = [...entries, ...newEntries];
        const trimmed = combined.slice(-500);
        return trimmed.join("");
      });
    };

    ws.current.onerror = (err) => {
      console.error("WebSocket error:", err);
    };

    ws.current.onclose = () => {
      console.log("WebSocket disconnected");
    };

    return () => {
      if (ws.current) ws.current.close();
    };
  }, []);

  const loadFilterOptions = (inputValue, callback) => {
    if (inputValue.length < 3) {
      callback([]);
      return;
    }
    setTimeout(() => {
      const filtered = allFilters
        .filter((f) => f.toLowerCase().includes(inputValue.toLowerCase()))
        .map((f) => ({ label: f, value: f }));
      callback(filtered);
    }, 200);
  };

  const removeFilter = (val) =>
    setSelectedFilters(selectedFilters.filter((f) => f.value !== val));

  const startTracing = () => {
    if (!ws.current || ws.current.readyState !== WebSocket.OPEN) {
      console.warn("WebSocket not open.");
      return;
    }
    setLog("");

    const topic = {
      container: "trace-container",
      process_ids: pids.map((pid) => parseInt(pid, 10)).filter(Number.isFinite),
      filters: selectedFilters.map((f) => f.value),
    };
    console.log("Sending topic:", topic);
    ws.current.send(JSON.stringify(topic));
    setIsTracing(true);
  };

  const stopTracing = () => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ stop: true }));
    }
    setIsTracing(false);
  };

  const handleJitterData = (data) => {
    setJitterSummary(data.summary);

    const labels = data.summary.map((item) => `Thread ${item.thread}`);
    const averages = data.summary.map((item) => item.avg);

    setChartData({
      labels,
      datasets: [
        {
          label: "Average Latency (ms)",
          data: averages,
          backgroundColor: "#1f6feb",
          borderColor: "rgba(88, 166, 255, 1)",
          borderWidth: 1,
        },
      ],
    });

    setChartOptions({
      plugins: {
        legend: {
          labels: { color: "#000000" },
        },
      },
      scales: {
        x: {
          ticks: { color: "#000000" }, 
          grid: { color: "rgba(0,0,0,0.05)" },
        },
        y: {
          ticks: { color: "#000000" },
          grid: { color: "rgba(0,0,0,0.1)" },
          beginAtZero: true,
        },
      },
    });

    setVisible(true);
  };

  return (
    <div className="function-graph-container">
      <div className="function-graph-box">
        <div className="function-graph-controls">
          <div className="control-group" style={{ minWidth: "300px", flex: 1 }}>
            <label htmlFor="filterSelect">Function Filters</label>
            <AsyncSelect
              id="filterSelect"
              cacheOptions
              defaultOptions={false}
              loadOptions={loadFilterOptions}
              onChange={(opt) => {
                if (
                  opt &&
                  !selectedFilters.some((f) => f.value === opt.value)
                ) {
                  setSelectedFilters([...selectedFilters, opt]);
                }
              }}
              placeholder="Start typing to search..."
              isMulti={false}
              classNamePrefix="filter-select"
              styles={{
                control: (base) => ({
                  ...base,
                  background: "#161b22",
                  borderColor: "#30363d",
                  borderRadius: 6,
                  fontFamily: "Fira Code, monospace",
                  fontSize: "0.85rem",
                  color: "#c9d1d9",
                  boxShadow: "none",
                  minHeight: "38px",
                  "&:hover": { borderColor: "#58a6ff" },
                }),
                menu: (base) => ({
                  ...base,
                  background: "#0d1117",
                  border: "1px solid #30363d",
                }),
                option: (base, state) => ({
                  ...base,
                  background: state.isFocused ? "#161b22" : "transparent",
                  color: "#c9d1d9",
                  cursor: "pointer",
                }),
                input: (base) => ({ ...base, color: "#c9d1d9" }),
              }}
            />
            <div className="selected-tags">
              {selectedFilters.map((f) => (
                <span key={f.value} className="tag">
                  {f.label}
                  <button onClick={() => removeFilter(f.value)}>×</button>
                </span>
              ))}
            </div>
          </div>

          <div className="control-group" style={{ minWidth: "200px" }}>
            <label htmlFor="pidInput">Process IDs</label>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input
                type="number"
                id="pidInput"
                placeholder="Enter PID..."
                min="1"
                max="999999"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const val = e.currentTarget.value.trim();
                    if (val && !pids.includes(val)) setPids([...pids, val]);
                    e.currentTarget.value = "";
                  }
                }}
              />
              <button
                onClick={(e) => {
                  const input = e.currentTarget.previousSibling;
                  const val = input.value.trim();
                  if (val && !pids.includes(val)) setPids([...pids, val]);
                  input.value = "";
                }}
                style={{
                  background: "#161b22",
                  border: "1px solid #30363d",
                  borderRadius: "6px",
                  color: "#c9d1d9",
                  fontFamily: "Fira Code, monospace",
                  padding: "0.3rem 0.6rem",
                  cursor: "pointer",
                }}
              >
                +
              </button>
            </div>
            <div className="selected-tags">
              {pids.map((pid) => (
                <span key={pid} className="tag">
                  PID {pid}
                  <button
                    onClick={() => setPids(pids.filter((p) => p !== pid))}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div
            className="control-group"
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: "0.5rem",
            }}
          >
            <label style={{ visibility: "hidden" }}>Action</label>

            <button
              className="trace-btn info"
              onClick={async () => {
                setLoadingJitter(true);
                setVisible(true);
                try {
                  const res = await axios.get("http://localhost:8080/jitter");
                  handleJitterData(res.data);
                } catch (err) {
                  console.error("Failed to fetch jitter data:", err);
                } finally {
                  setLoadingJitter(false);
                }
              }}
            >
              Test Latency
            </button>

            <Dialog
              header="Latency Test"
              visible={visible}
              draggable={false}
              style={{ width: "50vw" }}
              onHide={() => setVisible(false)}
            >
              {loadingJitter ? (
                <div
                  style={{
                    height: "300px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#58a6ff",
                    fontFamily: "Fira Code, monospace",
                  }}
                >
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{
                      repeat: Infinity,
                      duration: 1.2,
                      ease: "linear",
                    }}
                    style={{
                      width: 40,
                      height: 40,
                      border: "3px solid #58a6ff",
                      borderTop: "3px solid transparent",
                      borderRadius: "50%",
                      marginBottom: "1rem",
                    }}
                  />
                  <motion.div
                    animate={{ opacity: [0.4, 1, 0.4] }}
                    transition={{
                      repeat: Infinity,
                      duration: 1.5,
                    }}
                  >
                    Running Tests...
                  </motion.div>
                </div>
              ) : (
                <div className="card">
                  <Chart type="bar" data={chartData} options={chartOptions} />
                </div>
              )}
            </Dialog>

            {!isTracing ? (
              <button className="trace-btn start" onClick={startTracing}>
                Start Tracing
              </button>
            ) : (
              <button className="trace-btn stop" onClick={stopTracing}>
                Stop Tracing
              </button>
            )}
          </div>
        </div>

        <div className="function-graph-content">
          <SyntaxHighlighter
            language="text"
            style={oneDark}
            wrapLongLines={true}
            customStyle={{
              fontFamily: "Fira Code, monospace",
              fontSize: "0.9rem",
              background: "transparent",
              whiteSpace: "pre",
              margin: 0,
              padding: 0,
            }}
          >
            {log}
          </SyntaxHighlighter>
        </div>
      </div>
    </div>
  );
}

export default FunctionGraph;
