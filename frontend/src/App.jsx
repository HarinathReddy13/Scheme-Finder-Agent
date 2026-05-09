import { useState } from "react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

const categories = ["General", "OBC", "SC", "ST", "Minority", "EWS"];
const occupations = [
  "Student",
  "Farmer",
  "Entrepreneur",
  "Artisan",
  "Self-employed",
  "Woman",
  "Widow",
  "Senior Citizen",
  "Unemployed",
  "Person with Disability",
];

const sampleStateOptions = [
  "Andhra Pradesh",
  "Karnataka",
  "Madhya Pradesh",
  "Maharashtra",
  "Odisha",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "West Bengal",
];

function App() {
  const [form, setForm] = useState({
    income: "",
    category: "OBC",
    occupation: "Student",
    state: "Telangana",
  });
  const [results, setResults] = useState([]);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function buildUserInput() {
    const incomeText = form.income
      ? `annual income of ${form.income}`
      : "low income";

    return `I am a ${form.occupation} from ${form.state} with ${incomeText} and I belong to ${form.category} category. Suggest relevant government schemes.`;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResults([]);

    try {
      const response = await fetch(`${API_BASE_URL}/get-schemes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userInput: buildUserInput(),
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || "Request failed.");
      }

      setResults(payload.schemes || []);
      setMeta(payload.meta || null);
    } catch (requestError) {
      setError(requestError.message || "Unable to fetch schemes.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="hero-card">
        <div className="hero-copy">
          <p className="eyebrow">Smart Government Scheme Finder Agent</p>
          <h1>Find likely schemes with RAG, not guesswork.</h1>
          <p className="hero-text">
            The app embeds a scheme dataset, retrieves the top matches, filters
            them through a deterministic rule engine, and then asks Gemini to
            explain the final results.
          </p>
        </div>

        <form className="input-panel" onSubmit={handleSubmit}>
          <label>
            Income
            <input
              name="income"
              type="number"
              min="0"
              placeholder="180000"
              value={form.income}
              onChange={handleChange}
            />
          </label>

          <label>
            Category
            <select name="category" value={form.category} onChange={handleChange}>
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label>
            Occupation
            <select
              name="occupation"
              value={form.occupation}
              onChange={handleChange}
            >
              {occupations.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label>
            State
            <select name="state" value={form.state} onChange={handleChange}>
              {sampleStateOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <button type="submit" disabled={loading}>
            {loading ? "Searching..." : "Get Schemes"}
          </button>
        </form>
      </section>

      <section className="results-panel">
        <div className="results-header">
          <h2>Results</h2>
          {meta?.userAttributes ? (
            <p>
              Parsed profile: {meta.userAttributes.occupation || "Unknown"} in{" "}
              {meta.userAttributes.state || "Unknown state"}
            </p>
          ) : null}
        </div>

        {error ? <div className="message error">{error}</div> : null}
        {!error && !loading && results.length === 0 ? (
          <div className="message muted">
            Submit the form to retrieve relevant schemes.
          </div>
        ) : null}

        <div className="results-grid">
          {results.map((scheme) => (
            <article key={scheme.name} className="scheme-card">
              <div className="scheme-head">
                <h3>{scheme.name}</h3>
              </div>
              <p>{scheme.reason}</p>
              <div className="tag-row">
                {scheme.eligibilityMatched.map((item) => (
                  <span key={item} className="tag">
                    {item}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default App;
