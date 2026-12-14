import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { FIREBASE_PROJECT_ID, FIRESTORE_DATABASE_ID } from '../firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
    isQuotaError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    const raw = error.message || 'An unexpected error occurred.';
    const isQuotaError = raw.toLowerCase().includes('quota exceeded');
    return {
      hasError: true,
      errorMessage: raw,
      isQuotaError,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '', isQuotaError: false });
  };

  public render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const upgradeUrl = `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true`;

    return (
      <div className="flex min-h-[100dvh] w-full items-center justify-center bg-gradient-to-b from-[#0B132B] to-[#132238] px-4 py-8 text-[#F8FAFC]">
        <div className="frost-panel w-full max-w-lg rounded-3xl p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E63946]/20 text-[#E63946]">
            <AlertTriangle size={28} />
          </div>
          <h1 className="font-display mt-5 text-2xl font-bold text-[#F8FAFC]">
            {this.state.isQuotaError ? 'Firestore Daily Quota Reached' : 'Something Went Wrong'}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#F8FAFC]/75">
            {this.state.isQuotaError
              ? 'The free daily Firestore quota resets at midnight Pacific. You can also upgrade the database plan in the Firebase Console.'
              : 'Team Morrissey Holiday Blast ran into a synchronization error. Try reloading the view.'}
          </p>

          {this.state.isQuotaError && (
            <a
              href={upgradeUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-block text-xs font-semibold text-[#72EFDD] underline underline-offset-4"
            >
              Open Firebase Console Database Settings
            </a>
          )}

          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F4C430] px-5 py-2.5 text-sm font-bold text-[#0B132B]"
            >
              <RotateCcw size={16} />
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }
}
