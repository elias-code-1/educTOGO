import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  X,
} from 'lucide-react';
import { getAuthErrorMessage, useAuth } from '../contexts/AuthContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const {
    user,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPasswordReset,
    error: authError,
    clearError,
  } = useAuth();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [forgotLoading, setForgotLoading] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const displayedError = localError || authError;

  const resetMessages = () => {
    setLocalError(null);
    setFieldErrors({});
    clearError();
  };

  const handleModeSwitch = (signUpMode: boolean) => {
    setIsSignUp(signUpMode);
    setConfirmPassword('');
    resetMessages();
  };

  const validateForm = (): boolean => {
    const nextErrors: {
      email?: string;
      password?: string;
      confirmPassword?: string;
    } = {};

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      nextErrors.email = "Veuillez saisir votre adresse email.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = "Format d'email invalide.";
    }

    if (!password) {
      nextErrors.password = "Veuillez saisir votre mot de passe.";
    } else if (isSignUp && password.length < 6) {
      nextErrors.password = "Le mot de passe doit contenir au moins 6 caractères.";
    }

    if (isSignUp) {
      if (!confirmPassword) {
        nextErrors.confirmPassword = "Veuillez confirmer votre mot de passe.";
      } else if (password !== confirmPassword) {
        nextErrors.confirmPassword = "Les mots de passe ne correspondent pas.";
      }
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        await signUpWithEmail(email.trim(), password);
      } else {
        await signInWithEmail(email.trim(), password);
      }
    } catch (err) {
      setLocalError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    resetMessages();
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setLocalError(getAuthErrorMessage(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const openForgotModal = () => {
    setForgotEmail(email.trim());
    setForgotError(null);
    setForgotSuccess(null);
    setForgotOpen(true);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    setForgotSuccess(null);

    const trimmedEmail = forgotEmail.trim();
    if (!trimmedEmail) {
      setForgotError("Veuillez saisir votre adresse email.");
      return;
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setForgotError("Format d'email invalide.");
      return;
    }

    setForgotLoading(true);
    try {
      await sendPasswordReset(trimmedEmail);
      setForgotSuccess(
        "Un lien de réinitialisation a été envoyé à votre adresse email. Pensez à vérifier vos spams."
      );
    } catch (err) {
      setForgotError(getAuthErrorMessage(err));
    } finally {
      setForgotLoading(false);
    }
  };

  const busy = loading || googleLoading;

  return (
    <div className="min-h-screen bg-[#F4F6F8] flex flex-col items-center justify-center p-4">
      <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full border border-gray-100">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-[#003366] text-[#FFCC00] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm">
            <BookOpen size={32} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-1">CPLA 1er D</h1>
          <p className="text-gray-500 text-sm">Suivi des révisions</p>
        </div>

        <div className="flex bg-gray-100 p-1 rounded-2xl mb-6">
          <button
            type="button"
            disabled={busy}
            onClick={() => handleModeSwitch(false)}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-colors disabled:opacity-60 ${
              !isSignUp
                ? 'bg-white text-[#003366] shadow-sm'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            Connexion
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleModeSwitch(true)}
            className={`flex-1 py-2.5 text-sm font-semibold rounded-xl transition-colors disabled:opacity-60 ${
              isSignUp
                ? 'bg-white text-[#003366] shadow-sm'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            Créer un compte
          </button>
        </div>

        {displayedError && (
          <div
            role="alert"
            className="mb-5 p-3.5 bg-red-50 text-red-700 text-sm rounded-2xl border border-red-200 flex items-start gap-2.5"
          >
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <p className="flex-1 leading-snug">{displayedError}</p>
            <button
              type="button"
              onClick={resetMessages}
              aria-label="Fermer le message d'erreur"
              className="text-red-400 hover:text-red-600 shrink-0"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <form onSubmit={handleEmailAuth} noValidate className="space-y-4 mb-6">
          <div>
            <label htmlFor="auth-email" className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <div className="relative">
              <Mail
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
              />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (displayedError || fieldErrors.email) {
                    setLocalError(null);
                    clearError();
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.email)}
                className={`w-full pl-10 pr-4 py-3 rounded-xl border focus:ring-2 focus:border-transparent outline-none transition-all ${
                  fieldErrors.email
                    ? 'border-red-400 bg-red-50/40 focus:ring-red-500'
                    : 'border-gray-200 focus:ring-[#003366]'
                }`}
                placeholder="eleve@exemple.com"
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="auth-password" className="block text-sm font-medium text-gray-700">
                Mot de passe
              </label>
              {!isSignUp && (
                <button
                  type="button"
                  onClick={openForgotModal}
                  className="text-xs font-medium text-[#003366] hover:underline"
                >
                  Mot de passe oublié ?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
              />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (displayedError || fieldErrors.password) {
                    setLocalError(null);
                    clearError();
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.password)}
                className={`w-full pl-10 pr-11 py-3 rounded-xl border focus:ring-2 focus:border-transparent outline-none transition-all ${
                  fieldErrors.password
                    ? 'border-red-400 bg-red-50/40 focus:ring-red-500'
                    : 'border-gray-200 focus:ring-[#003366]'
                }`}
                placeholder={isSignUp ? '6 caractères minimum' : '••••••••'}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-red-600 font-medium">{fieldErrors.password}</p>
            )}
          </div>

          {isSignUp && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Confirmer le mot de passe
              </label>
              <div className="relative">
                <Lock
                  size={18}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />
                <input
                  id="auth-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (displayedError || fieldErrors.confirmPassword) {
                      setLocalError(null);
                      clearError();
                      setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  className={`w-full pl-10 pr-11 py-3 rounded-xl border focus:ring-2 focus:border-transparent outline-none transition-all ${
                    fieldErrors.confirmPassword
                      ? 'border-red-400 bg-red-50/40 focus:ring-red-500'
                      : 'border-gray-200 focus:ring-[#003366]'
                  }`}
                  placeholder="Répétez le mot de passe"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                  }
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600 font-medium">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-[#003366] text-white py-3 rounded-xl font-bold hover:bg-[#002850] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{isSignUp ? 'Création...' : 'Connexion...'}</span>
              </>
            ) : (
              <span>{isSignUp ? 'Créer un compte' : 'Se connecter'}</span>
            )}
          </button>
        </form>

        <div className="relative mb-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200" />
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-white text-gray-500">Ou continuer avec</span>
          </div>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleSignIn}
          className="w-full flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 py-2.5 rounded-xl font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          {googleLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-[#003366]" />
              <span>Connexion Google...</span>
            </>
          ) : (
            <>
              <img
                src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                alt="Google"
                className="w-5 h-5"
              />
              <span>Google</span>
            </>
          )}
        </button>
      </div>

      {forgotOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-password-title"
        >
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 bg-blue-50 text-[#003366] rounded-xl flex items-center justify-center">
                <KeyRound size={20} />
              </div>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                aria-label="Fermer"
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <h2 id="forgot-password-title" className="text-lg font-bold text-gray-900 mb-1">
              Mot de passe oublié ?
            </h2>
            <p className="text-sm text-gray-500 mb-4">
              Saisissez votre email pour recevoir un lien de réinitialisation.
            </p>

            {forgotError && (
              <div
                role="alert"
                className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2"
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{forgotError}</span>
              </div>
            )}

            {forgotSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-start gap-2">
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                <span>{forgotSuccess}</span>
              </div>
            )}

            <form onSubmit={handleForgotPassword} noValidate className="space-y-4">
              <input
                type="email"
                autoComplete="email"
                value={forgotEmail}
                onChange={(e) => {
                  setForgotEmail(e.target.value);
                  if (forgotError) setForgotError(null);
                }}
                placeholder="eleve@exemple.com"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-[#003366] focus:border-transparent outline-none transition-all"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="flex-1 py-2.5 px-4 border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
                >
                  Fermer
                </button>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="flex-1 py-2.5 px-4 bg-[#003366] text-white rounded-xl font-bold hover:bg-[#002850] transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {forgotLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Envoyer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
