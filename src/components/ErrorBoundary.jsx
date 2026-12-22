import { Component } from 'react';
import PropTypes from 'prop-types';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('PumpFlix runtime error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#15161B] text-[#F5F5F5] flex items-center justify-center px-6">
          <div className="max-w-md w-full rounded-2xl bg-[#1C1E26] border border-white/[0.08] p-8 text-center shadow-2xl">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-[#5FCB87]/15 border border-[#5FCB87]/35 flex items-center justify-center text-[#5FCB87] text-xl font-black">
              !
            </div>
            <h1 className="text-xl font-bold mb-2">Something went wrong</h1>
            <p className="text-sm text-[#969696] mb-6">
              An unexpected error occurred while rendering this page. You can reload or return to Home.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleGoHome}
                className="px-5 py-2.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-xs font-semibold transition-colors"
              >
                Go Home
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="px-5 py-2.5 rounded-full bg-[#5FCB87] hover:bg-[#84EFAB] text-[#15161B] text-xs font-bold transition-colors"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

ErrorBoundary.propTypes = {
  children: PropTypes.node.isRequired,
};
