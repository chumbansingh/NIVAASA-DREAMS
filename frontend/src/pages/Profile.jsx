import { useAuth } from '../context/useAuth.js';
import { ActionLink, SectionHeading } from '../components/UI.jsx';

export default function Profile() {
  const { user } = useAuth();
  return <main className="nd-section nd-container nd-workspace"><SectionHeading eyebrow="CLIENT WORKSPACE" title={`Welcome, ${user.full_name}.`} description="Your account is connected. Consultation and appointment management will be enabled in the next frontend phase." /><div className="nd-expertise-card"><h3>Account details</h3><p>{user.email}</p><p>Role: Client</p><ActionLink to="/">Return to homepage</ActionLink></div></main>;
}