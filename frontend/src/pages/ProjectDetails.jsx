import { useCallback, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { business } from '../services/businessApi.js';
import { useRemote } from '../hooks/useRemote.js';
import { PageIntro, RemoteState, RecordImage, Status } from '../components/BusinessUI.jsx';
import { applyPageMetadata, projectPageMetadata } from '../services/pageMetadata.js';
import { ActionLink } from '../components/UI.jsx';
export default function ProjectDetails() {
  const { id } = useParams();
  const resource = useRemote(useCallback(options => business.project(id, options), [id]));
  const project = resource.data;
  const errorStatus = resource.error?.status;
  useEffect(() => {
    if (project || errorStatus === 404 || errorStatus === 400) applyPageMetadata(document, projectPageMetadata(project, errorStatus));
  }, [project, errorStatus]);
  return <main className="nd-business"><PageIntro eyebrow="PROJECT PORTFOLIO" title={project?.title || 'Project details'} description={project?.location || 'Explore the project information.'} /><section className="nd-container nd-section"><RemoteState resource={resource}><div className="nd-detail-grid"><RecordImage src={project?.cover_image} alt={project?.title || 'Project'} /><div><Status value={project?.status} /><h2>Project overview</h2><p className="nd-preserve">{project?.description || 'Detailed description not yet available.'}</p><dl><dt>Category</dt><dd>{project?.category || 'Not specified'}</dd><dt>Start date</dt><dd>{project?.start_date || 'Not specified'}</dd><dt>Completion date</dt><dd>{project?.completion_date || 'Not specified'}</dd></dl></div></div>{project?.images?.length > 0 && <><h2 className="nd-gallery-title">Project gallery</h2><div className="nd-gallery">{project.images.map((src,i)=><RecordImage key={`${src}-${i}`} src={src} alt={`${project.title} — image ${i+1}`} />)}</div></>}</RemoteState><div className="nd-actions nd-gallery-title"><ActionLink to="/projects" variant="outline">Back to projects</ActionLink><ActionLink to="/consultation">Discuss your project</ActionLink></div></section></main>;
}
