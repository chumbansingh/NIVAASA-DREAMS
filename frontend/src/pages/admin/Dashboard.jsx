
import { Link } from "react-router-dom";
import { Users, Building2, ClipboardList, CalendarDays } from "lucide-react";

const Dashboard = () => {
  const stats = [
    [Users, "Total Users", "0"],
    [Building2, "Projects", "0"],
    [ClipboardList, "Consultations", "0"],
    [CalendarDays, "Appointments", "0"],
  ];

  const links = [
    ["Manage Users", "/admin/users"],
    ["Manage Services", "/admin/services"],
    ["Manage Projects", "/admin/projects"],
    ["Manage Consultations", "/admin/consultations"],
    ["Manage Appointments", "/admin/appointments"],
    ["Manage Messages", "/admin/messages"],
  ];

  return (
    <main style={adminPage}>
      <span style={gold}>ADMINISTRATION</span>
      <h1 style={heading}>Admin Dashboard</h1>
      <p>Welcome to the Nivaasa Dreams management panel.</p>

      <div style={statsGrid}>
        {stats.map(([Icon, title, count]) => (
          <div style={adminCard} key={title}>
            <Icon color="#b18a4b" size={30} />
            <h3>{count}</h3>
            <p>{title}</p>
          </div>
        ))}
      </div>

      <h2 style={heading}>Management</h2>
      <div style={statsGrid}>
        {links.map(([title, path]) => (
          <Link to={path} key={path} style={adminLink}>{title} →</Link>
        ))}
      </div>
    </main>
  );
};

const adminPage = { background: "#faf9f6", minHeight: "80vh", padding: "70px 8%" };
const gold = { color: "#b18a4b", letterSpacing: 3 };
const heading = { fontFamily: "Georgia,serif", fontSize: 38 };
const statsGrid = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 20, margin: "35px 0" };
const adminCard = { background: "white", padding: 25, boxShadow: "0 5px 20px #00000008" };
const adminLink = { padding: 25, background: "#252d28", color: "white", textDecoration: "none" };

export default Dashboard;
