
import { Link } from "react-router-dom";
import { UserRound, Settings, CalendarDays, ClipboardList, LogIn } from "lucide-react";

const Profile = () => {
  return (
    <main style={{ background: "#faf9f6", minHeight: "75vh", padding: "80px 8%" }}>
      <div style={{ maxWidth: 900, margin: "auto" }}>
        <span style={{ color: "#b18a4b", letterSpacing: 3 }}>MY ACCOUNT</span>
        <h1 style={{ fontFamily: "Georgia,serif", fontSize: 48 }}>Your Profile</h1>

        <div style={{ background: "white", padding: 35, marginTop: 35, display: "flex", gap: 25, alignItems: "center" }}>
          <UserRound size={55} color="#b18a4b" />
          <div>
            <h2>Welcome to Nivaasa Dreams</h2>
            <p style={{ color: "#777" }}>Sign in to view and manage your account.</p>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 20, marginTop: 25 }}>
          {[
            [CalendarDays, "My Appointments", "View your consultation appointments."],
            [ClipboardList, "My Requests", "Track your project enquiries."],
            [Settings, "Account Settings", "Manage your account details."],
          ].map(([Icon, title, description]) => (
            <div key={title} style={{ background: "white", padding: 25 }}>
              <Icon color="#b18a4b" size={28} />
              <h3>{title}</h3>
              <p style={{ color: "#777", lineHeight: 1.7 }}>{description}</p>
            </div>
          ))}
        </div>

        <Link to="/login" style={{ display: "inline-flex", gap: 10, marginTop: 30, background: "#252d28", color: "white", padding: 15 }}>
          <LogIn size={18} /> Sign In
        </Link>
      </div>
    </main>
  );
};

export default Profile;
