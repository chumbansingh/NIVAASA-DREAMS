
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LockKeyhole, Mail, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";

const Login = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });

  const submit = (e) => {
    e.preventDefault();
    alert("Login UI is ready. Connect it to your authentication backend before using.");
  };

  return (
    <main style={authPage}>
      <motion.form onSubmit={submit} style={authCard}
        initial={{ opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }}>
        <LockKeyhole size={35} color="#b18a4b" />
        <span style={goldText}>WELCOME BACK</span>
        <h1>Sign In</h1>
        <p>Access your Nivaasa Dreams account.</p>

        <label>Email Address</label>
        <input type="email" required placeholder="Enter your email"
          value={form.email}
          onChange={e => setForm({ ...form, email: e.target.value })} />

        <label>Password</label>
        <input type="password" required placeholder="Enter your password"
          value={form.password}
          onChange={e => setForm({ ...form, password: e.target.value })} />

        <button type="submit">Sign In <ArrowUpRight size={17} /></button>

        <p>Don't have an account? <Link to="/register">Create Account</Link></p>
        <Link to="/" style={{ color: "#a47d40" }}>Back to Home</Link>
      </motion.form>
    </main>
  );
};

const authPage = {
  minHeight: "75vh", background: "#efeee8", display: "grid",
  placeItems: "center", padding: 30,
};
const authCard = {
  width: "100%", maxWidth: 450, background: "white", padding: 40,
  display: "flex", flexDirection: "column", gap: 15,
  boxShadow: "0 15px 45px #00000010",
};
const goldText = { color: "#b18a4b", letterSpacing: 3, fontSize: 11, marginTop: 12 };

const unusedIcons = Mail;

export default Login;
