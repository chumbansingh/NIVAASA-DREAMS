import { Component } from 'react';
import { ActionLink, PageState } from './UI.jsx';

// React.lazy caches a rejected import; an explicit full reload is the reliable retry.
export default class RouteErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <PageState title="This page could not be displayed" description="Reload to try again, or return to the home page. If you were submitting a request, check its status before repeating it." action={<div className="nd-actions nd-recovery-actions"><button type="button" className="nd-button" onClick={() => window.location.reload()}>Reload page</button><ActionLink to="/" variant="outline">Return home</ActionLink></div>} />;
  }
}
