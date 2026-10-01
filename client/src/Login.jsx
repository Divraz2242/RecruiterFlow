import { useState } from "react";
import axios from "axios";
import { LogIn } from "lucide-react";

const API_BASE = "http://localhost:5000/api";

export default function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/auth/login`, { email, password });
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("user", JSON.stringify(res.data.user));
      onLogin(res.data.user);
    } catch (e) {
      setError(e.response?.data?.error || "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="card login-card" onSubmit={submit}>
        <h1>Full-Time Recruitment</h1>
        <p className="muted">Sign in to access the recruiter dashboard.</p>
        <input placeholder="Email" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
        <input placeholder="Password" type="password" required value={password} onChange={e => setPassword(e.target.value)} />
        {error && <p className="error-text">{error}</p>}
        <button type="submit" className="btn-primary" disabled={loading}>
          <LogIn size={16} /> {loading ? "Signing in..." : "Sign in"}
        </button>
        <p className="muted small">
          No account yet? Ask an admin to create one, or if self-registration
          is enabled in the server .env, use the API's /api/auth/register endpoint.
        </p>
      </form>
    </div>
  );
}
