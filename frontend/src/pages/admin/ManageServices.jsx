
import { useState } from "react";

const ManageServices = () => {
  const [services, setServices] = useState([
    "Architecture & Planning",
    "Building Construction",
    "Interior Design",
    "Project Management",
  ]);
  const [name, setName] = useState("");

  const addService = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setServices([...services, name.trim()]);
    setName("");
  };

  const removeService = (index) => {
    setServices(services.filter((_, i) => i !== index));
  };

  return (
    <main style={page}>
      <h1>Manage Services</h1>
      <p>Manage the services displayed on your website.</p>

      <form onSubmit={addService} style={panel}>
        <input value={name} onChange={e => setName(e.target.value)}
          placeholder="Enter service name" style={input} required />
        <button style={button}>Add Service</button>
      </form>

      <div style={panel}>
        {services.map((service, index) => (
          <div key={index} style={item}>
            <span>{service}</span>
            <button onClick={() => removeService(index)} style={deleteButton}>Remove</button>
          </div>
        ))}
      </div>
      <p style={{ color: "#888" }}>Temporary browser state only. Database integration is still required.</p>
    </main>
  );
};

const page = { padding: "70px 8%", background: "#faf9f6", minHeight: "75vh" };
const panel = { background: "white", padding: 25, marginTop: 25 };
const input = { padding: 13, border: "1px solid #ddd", marginRight: 10 };
const button = { padding: 13, background: "#b18a4b", color: "white", border: 0, cursor: "pointer" };
const item = { display: "flex", justifyContent: "space-between", padding: 15, borderBottom: "1px solid #eee" };
const deleteButton = { background: "#8b3d32", color: "white", border: 0, padding: "8px 13px", cursor: "pointer" };

export default ManageServices;
