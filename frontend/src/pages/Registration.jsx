
import { useState } from "react";
import { Link } from "react-router-dom";
import { UserRoundPlus, ArrowUpRight } from "lucide-react";
import { motion } from "framer-motion";

const Registration = () => {
  const [form, setForm] = useState({
    name: "", email: "", phone: "", password: "", confirmPassword: "",
  });

  const update = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submit = (e) => {
    e.preventDefault();

    if (form.password !== form.confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    alert("Registration UI is ready. Connect it to your backend before using.");
  };

  return (
    <main style={{ minHeight: "80vh", background: "#efeee8", display: "grid", placeItems: "center", padding: 25 }}>
      <motion.form onSubmit={submit}
        initial={{ opacity: 0, y: 25 }} animate={{ opacity: 1, y: 0 }}
        style={{ background: "white", padding: 40, width: "100%", maxWidth: 480, display: "grid", gap: 14 }}>
        <UserRoundPlus size={36} color="#b18a4b" />
        <span style={{ color: "#b18a4b", letterSpacing: 3 }}>JOIN NIVAASA</span>
        <h1 style={{ fontFamily: "Georgia,serif" }}>Create Account</h1>
        <p>Register to connect with our team.</p>

        {[
          ["name", "Full Name", "text"],
          ["email", "Email Address", "email"],
          ["phone", "Phone Number", "tel"],
          ["password", "Password", "password"],
          ["confirmPassword", "Confirm Password", "password"],
        ].map(([name, label, type]) => (
          <label key={name} style={{ display: "grid", gap: 7 }}>
            {label}
            <input name={name} type={type} required value={form[name]}
              onChange={update} placeholder={label}
              style={inputStyle} />
          </label>
        ))}

        <button type="submit" style={buttonStyle}>
          Create Account <ArrowUpRight size={17} />
        </button>

        <p>Already registered? <Link to="/login">Sign In</Link></p>
      </motion.form>
    </main>
  );
};

const inputStyle = { padding: 13, border: "1px solid #e5e2da", background: "#faf9f6" };
const buttonStyle = { padding: 16, background: "#b18a4b", color: "white", border: 0, cursor: "pointer" };

export default Registration;
