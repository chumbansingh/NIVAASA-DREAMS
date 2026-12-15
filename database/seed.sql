-- Sample data for development. Run once after schema.sql.

INSERT INTO services (title, description, icon) VALUES
('Architectural Design Consulting', 'Expert guidance on building layouts, structural planning and design that fits your land, budget and lifestyle.', 'design'),
('Construction Management', 'Planning, scheduling and on-site supervision to keep your project on time and on budget.', 'management'),
('Cost Estimation and Budgeting', 'Accurate material and labour estimates so you know the full cost before you build.', 'estimate'),
('Structural and Site Inspection', 'Independent inspection of construction quality, safety and compliance with building codes.', 'inspection'),
('Renovation and Remodeling Advice', 'Practical advice for upgrading or extending existing buildings.', 'renovation');

INSERT INTO projects (title, description, location, category, status, client_name) VALUES
('Sample Residential House', 'Sample project description. Replace with real project details.', 'Biratnagar', 'Residential', 'completed', 'Sample Client'),
('Sample Commercial Complex', 'Sample project description. Replace with real project details.', 'Itahari', 'Commercial', 'ongoing', 'Sample Client'),
('Sample Apartment Building', 'Sample project description. Replace with real project details.', 'Kathmandu', 'Residential', 'upcoming', 'Sample Client');