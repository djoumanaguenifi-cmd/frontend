import React, { useState } from "react";
import axios from "axios";
import { CHATBOT_TRANSLATE } from "../config";

export default function Chat() {
  const [text, setText] = useState("");
  const [target, setTarget] = useState("fr");
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const send = async (e) => {
    e.preventDefault();
    setReply("");
    setError("");
    setLoading(true);
    try {
      const res = await axios.post(CHATBOT_TRANSLATE, { text, target });
      const data = res.data || {};
      // Adapter selon la réponse réelle de ton service
      const out = data.translated || data.result || data.reply || JSON.stringify(data);
      setReply(out);
    } catch (err) {
      setError(err.response?.data || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h2>Chatbot Translate</h2>
      <form onSubmit={send} className="mb-3">
        <div className="mb-2">
          <label>Text</label>
          <textarea
            className="form-control"
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
        <div className="mb-2">
          <label>Target language</label>
          <input
            className="form-control"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="e.g. fr, en, ar"
          />
        </div>
        <button type="submit" className="btn btn-primary">
          {loading ? "Sending…" : "Translate"}
        </button>
      </form>

      {error && <div className="text-danger">Error: {error}</div>}
      {reply && (
        <div className="alert alert-success">
          <strong>Reply:</strong> {reply}
        </div>
      )}
    </div>
  );
}
