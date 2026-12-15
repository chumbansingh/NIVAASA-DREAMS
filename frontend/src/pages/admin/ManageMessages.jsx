
import { useState } from "react";

const ManageMessages = () => {
  const [messages] = useState([]);

  return (
    <main style={page}>
      <h1>Manage Messages</h1>
      <p>View enquiries and messages submitted through the contact page.</p>

      <div style={panel}>
        <input placeholder="Search messages..." style={search} />

        {messages.length === 0 ? (
          <div style={{ textAlign: "center", padding: 45 }}>
            <h3>No messages available</h3>
            <p>Messages will appear here after the contact form is connected to the backend.</p>
          </div>
        ) : (
          messages.map(message => (
            <div key={message.id}>
              {message.name} — {message.email}
            </div>
          ))
        )}
      </div>
    </main>
  );
};

const page = { padding: "70px 8%", background: "#faf9f6", minHeight: "75vh" };
const panel = { background: "white", padding: 25, marginTop: 30 };
const search = { padding: 13, width: "100%", maxWidth: 350, border: "1px solid #ddd" };

export default ManageMessages;
