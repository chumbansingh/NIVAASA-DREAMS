
const ManageAppointments = () => {
  return (
    <main style={page}>
      <h1>Manage Appointments</h1>
      <p>View and organize client consultation appointments.</p>

      <div style={panel}>
        <table style={table}>
          <thead>
            <tr>
              <th>Client</th>
              <th>Appointment Date</th>
              <th>Project</th>
              <th>Contact</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan="5" style={{ textAlign: "center", padding: 35 }}>
                No appointment records loaded. Connect the appointments API to display data.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
};

const page = { padding: "70px 8%", background: "#faf9f6", minHeight: "75vh" };
const panel = { background: "white", padding: 25, marginTop: 30, overflowX: "auto" };
const table = { width: "100%", borderCollapse: "collapse", textAlign: "left" };

export default ManageAppointments;
