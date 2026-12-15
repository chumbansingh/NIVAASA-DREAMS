

import { useState } from "react";
import { motion } from "framer-motion";
import { ClipboardCheck, Send } from "lucide-react";

const Consultation = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    projectType: "",
    budget: "",
    date: "",
    details: "",
  });

  const update = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    alert("Consultation form UI is ready. Backend connection is still required.");
  };

  return (
    <main style={{ background: "#faf9f6", minHeight: "100vh", paddingBottom: 90 }}>
      <section style={{ background: "#252d28", color: "white", padding: "100px 8%", textAlign: "center" }}>
        <ClipboardCheck size={38} color="#d2ad70" />
        <span style={{ display: "block", color: "#d2ad70", letterSpacing: 3, marginTop: 20 }}>LET'S PLAN TOGETHER</span>
        <h1 style={{ fontFamily: "Georgia, serif", fontSize: "clamp(38px, 5vw, 62px)" }}>Book a Consultation</h1>
        <p style={{ color: "#d4d8d0" }}>Tell us about your project and what you have in mind.</p>
      </section>

      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ background: "white", maxWidth: 850, margin: "-25px auto 0", position: "relative", padding: "45px", boxShadow: "0 15px 50px #00000012", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 20 }}
      >
        {[
          ["name", "Full Name", "text"],
          ["email", "Email Address", "email"],
          ["phone", "Phone Number", "tel"],
        ].map(([name, label, type]) => (
          <label key={name} style={{ display: "grid", gap: 9, color: "#555" }}>
            {label}
            <input name={name} type={type} required value={form[name]} onChange={update} style={fieldStyle} />
          </label>
        ))}

        <label style={{ display: "grid", gap: 9, color: "#555" }}>
          Project Type
          <select name="projectType" required value={form.projectType} onChange={update} style={fieldStyle}>
            <option value="">Select project type</option>
            <option>Residential Construction</option>
            <option>Commercial Construction</option>
            <option>Architecture & Planning</option>
            <option>Interior Design</option>
            <option>Consultancy</option>
            <option>Other</option>
          </select>
        </label>

        <label style={{ display: "grid", gap: 9, color: "#555" }}>
          Estimated Budget
          <select name="budget" value={form.budget} onChange={update} style={fieldStyle}>
            <option value="">Select budget range</option>
            <option>Below NPR 10 Lakhs</option>
            <option>NPR 10–30 Lakhs</option>
            <option>NPR 30–50 Lakhs</option>
            <option>NPR 50 Lakhs–1 Crore</option>
            <option>Above NPR 1 Crore</option>
            <option>Not Decided</option>
          </select>
        </label>

        <label style={{ display: "grid", gap: 9, color: "#555" }}>
          Preferred Date
          <input type="date" name="date" value={form.date} onChange={update} style={fieldStyle} />
        </label>

        <label style={{ gridColumn: "1 / -1", display: "grid", gap: 9, color: "#555" }}>
          Project Details
          <textarea name="details" rows="5" value={form.details} onChange={update} placeholder="Describe your project..." style={fieldStyle} />
        </label>

        <button type="submit" style={{ gridColumn: "1 / -1", background: "#b18a4b", color: "white", border: 0, padding: 17, cursor: "pointer" }}>
          Submit Consultation Request <Send size={17} />
        </button>
      </motion.form>
    </main>
  );
};

const fieldStyle = {
  width: "100%",
  padding: "14px",
  border: "1px solid #e5e2da",
  background: "#faf9f6",
  outlineColor: "#b18a4b",
  font: "inherit",
};

export default Consultation;
