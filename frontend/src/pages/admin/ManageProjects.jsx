
import React, { useState } from "react";

const ManageProjects = () => {
  const [projects, setProjects] = useState([
    {
      id: 1,
      name: "Modern Residential Villa",
      location: "Kathmandu, Nepal",
      status: "Completed",
    },
    {
      id: 2,
      name: "Commercial Building",
      location: "Lalitpur, Nepal",
      status: "Ongoing",
    },
  ]);

  const deleteProject = (id) => {
    setProjects((previous) =>
      previous.filter((project) => project.id !== id)
    );
  };

  return (
    <div className="admin-page">
      <h1>Manage Projects</h1>
      <p>View and manage Nivaasa Dreams projects.</p>

      <div className="admin-table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Project Name</th>
              <th>Location</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {projects.map((project) => (
              <tr key={project.id}>
                <td>{project.name}</td>
                <td>{project.location}</td>
                <td>{project.status}</td>
                <td>
                  <button
                    onClick={() => deleteProject(project.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ManageProjects;
