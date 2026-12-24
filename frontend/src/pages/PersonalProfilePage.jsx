import { useAuth } from '../context/useAuth.js';
import { dashboardPath } from '../context/roleRoutes.js';
import { PageIntro } from '../components/BusinessUI.jsx';
import { ActionLink } from '../components/UI.jsx';
import PersonalProfile from '../components/PersonalProfile.jsx';
export default function PersonalProfilePage(){const {user}=useAuth();return <main className="nd-business nd-portal"><PageIntro eyebrow="YOUR ACCOUNT" title="My profile" description="Manage your personal information and account security."><div className="nd-actions"><ActionLink to={dashboardPath(user.role)} variant="white">Back to workspace</ActionLink></div></PageIntro><section className="nd-container nd-portal-content nd-personal-page"><PersonalProfile/></section></main>;}
