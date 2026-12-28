import { Component, type ReactNode } from "react";
import { Button } from "@cloudflare/kumo/components/button";

// A tab open across deployments can request a chunk that no longer exists.
// React caches the rejected import. Let the user decide when to reload.
export class LoadBoundary extends Component<{ name: string; children: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="load-error" role="alert">
        <p>Couldn’t load {this.props.name}. Reloading resets the instrument settings.</p>
        <Button onClick={() => window.location.reload()}>Reload page</Button>
      </div>
    );
  }
}
