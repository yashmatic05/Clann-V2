import React from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { reportCrash } from "@/lib/crash-reporting";

export default class AppErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    reportCrash("render");
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
        <div role="alert" className="max-w-md text-center space-y-4">
          <h1 className="t-h2">Something went wrong</h1>
          <p className="t-body text-ink-muted">Please reload the page or return home.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={() => window.location.reload()}>Reload page</Button>
            <a href="/" className={buttonVariants({ variant: "secondary" })}>Back to home</a>
          </div>
        </div>
      </main>
    );
  }
}
