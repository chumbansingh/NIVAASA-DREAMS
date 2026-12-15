
const ManageUsers = () => {
  return (
    <main style={page}>
      <span style={gold}>ADMIN MANAGEMENT</span>
      <h1>Manage Users</h1>
      <p>View and manage registered website users.</p>

      <div style={panel}>
        <input placeholder="Search users..." style={search} />
        <table style={table}>
          <thead>
            <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th></tr>
          </thead>
          <tbody>
            <tr><td colSpan="4" style={{ textAlign: "center", padding: 35 }}>No user records loaded. Connect the users API to display data.</td></tr>
          </tbody>
        </table>
      </div>
    </main>
  );
};

const page = { padding: "70px 8%", minHeight: "75vh", background: "#faf9f6" };
const gold = { color: "#b18a4b", letterSpacing: 3 };
const panel = { background: "white", padding: 25, marginTop: 30, overflowX: "auto" };
const search = { padding: 13, width: "100%", maxWidth: 350, marginBottom: 25, border: "1px solid #ddd" };
const table = { width: "100%", borderCollapse: "collapse", textAlign: "left" };

export default ManageUsers;
