import "../styles/Contact.css";
import { useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Mail, Phone, Send } from "lucide-react";
import "../styles/Contact.css";

const Contact = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    alert("Contact form UI is ready. Backend connection is still required.");
  };

  return (
    <main className="contact-page">
      <section className="contact-hero">
        <span>GET IN TOUCH</span>
        <h1>Let's Start a <strong>Conversation.</strong></h1>
        <p>We would love to hear about your ideas and upcoming projects.</p>
      </section>

      <section className="contact-content">
        <div className="contact-information">
          <span>CONTACT NIVAASA</span>
          <h2>Let's Connect</h2>
          <p>Reach out to discuss your construction, design or consultancy needs.</p>

          <div className="contact-detail">
            <MapPin />
            <div><strong>Location</strong><p>Nepal</p></div>
          </div>
          <div className="contact-detail">
            <Phone />
            <div><strong>Phone</strong><p>Contact details to be updated</p></div>
          </div>
          <div className="contact-detail">
            <Mail />
            <div><strong>Email</strong><p>Email address to be updated</p></div>
          </div>
        </div>

        <motion.form
          className="contact-form"
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2>Send Us a Message</h2>

          <label>Your Name</label>
          <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Enter your name" />

          <label>Email Address</label>
          <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Enter your email" />

          <label>Subject</label>
          <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="What is this about?" />

          <label>Message</label>
          <textarea required rows="5" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us about your project..." />

          <button type="submit">Send Message <Send size={17} /></button>
        </motion.form>
      </section>
    </main>
  );
};

export default Contact;
