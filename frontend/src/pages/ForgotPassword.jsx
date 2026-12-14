import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, AlertCircle, CheckCircle2, ArrowLeft, KeyRound } from 'lucide-react';
import axios from 'axios';
import AuthLayout from '../components/AuthLayout';
import { Spinner } from '@/components/ui/spinner';
import { labelClass, inputClass, primaryButtonClass, linkClass } from '../components/authStyles';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [touched, setTouched] = useState(false);

    // Client-side validation
    const validate = (val) => {
        if (!val.trim()) return 'Email address is required.';
        if (!EMAIL_REGEX.test(val.trim())) return 'Please enter a valid email address (e.g. name@company.com).';
        return '';
    };

    const emailError = touched ? validate(email) : '';

    const handleSubmit = async (e) => {
        e.preventDefault();
        setTouched(true);
        const err = validate(email);
        if (err) {
            setError(err);
            return;
        }

        setError('');
        setIsLoading(true);

        try {
            await axios.post('http://localhost:8000/api/auth/forgot-password/', {
                email: email.trim()
            });
            setIsSuccess(true);
        } catch (apiErr) {
            console.error('Forgot password error:', apiErr);
            setError(
                apiErr.response?.data?.detail ||
                apiErr.response?.data?.errors?.email ||
                'Unable to send reset instructions. Please check your connection and try again.'
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AuthLayout maxWidth="max-w-[420px]">
            {isSuccess ? (
                <div className="text-center py-4" role="status">
                    <div className="w-14 h-14 rounded-full bg-blue-500/10 text-blue-400 flex items-center justify-center mx-auto mb-4 border border-blue-500/30">
                        <Mail className="w-7 h-7" aria-hidden="true" />
                    </div>
                    <h1 className="text-2xl font-semibold mb-2">Check your inbox</h1>
                    <p className="text-sm text-white/70 mb-4 leading-relaxed">
                        If an account exists for <strong className="text-white">{email}</strong>, we've sent instructions to reset your password.
                    </p>
                    <div className="mb-6 p-3 rounded-xl bg-[#202222] border border-[#2D2F2F] text-xs text-white/60 leading-relaxed text-left">
                        💡 <strong>Didn't receive the email?</strong> Check your spam folder or verify you entered the correct email address.
                    </div>
                    <div className="space-y-3">
                        <button
                            type="button"
                            onClick={() => {
                                setIsSuccess(false);
                                setTouched(false);
                            }}
                            className="w-full py-2.5 px-4 rounded-xl border border-white/10 text-white/80 hover:bg-white/5 text-sm transition-colors"
                        >
                            Try another email
                        </button>
                        <div>
                            <Link to="/login" className={`${linkClass} text-sm inline-flex items-center gap-1.5`}>
                                <ArrowLeft className="w-3.5 h-3.5" /> Back to log in
                            </Link>
                        </div>
                    </div>
                </div>
            ) : (
                <>
                    <div className="text-center mb-6">
                        <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center mx-auto mb-3 border border-blue-500/20">
                            <KeyRound className="w-6 h-6" aria-hidden="true" />
                        </div>
                        <h1 className="text-3xl font-semibold tracking-tight mb-2">Forgot password?</h1>
                        <p className="text-sm text-white/60">
                            Remember your credentials?{' '}
                            <Link to="/login" className={linkClass}>
                                Log in
                            </Link>
                        </p>
                    </div>

                    <p className="text-sm text-white/70 mb-5 text-center leading-relaxed">
                        Enter your registered email address below and we'll send you a secure link to reset your account password.
                    </p>

                    {error && (
                        <div
                            role="alert"
                            className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2"
                        >
                            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                            <span>{error}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} noValidate className="space-y-4">
                        <div>
                            <label htmlFor="reset-email" className={labelClass}>
                                Email address
                            </label>
                            <input
                                type="email"
                                id="reset-email"
                                autoComplete="email"
                                autoFocus
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    if (error) setError('');
                                }}
                                onBlur={() => setTouched(true)}
                                placeholder="name@company.com"
                                className={`${inputClass} ${emailError ? 'border-red-500/60 focus:border-red-500' : ''}`}
                            />
                            {emailError && (
                                <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>{emailError}</span>
                                </p>
                            )}
                        </div>

                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={isLoading}
                                className={primaryButtonClass}
                            >
                                {isLoading ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <Spinner data-icon="inline-start" className="text-black" />
                                        <span>Sending reset instructions…</span>
                                    </span>
                                ) : (
                                    'Send reset instructions'
                                )}
                            </button>
                        </div>

                        <div className="text-center pt-2">
                            <Link to="/login" className={`${linkClass} text-sm inline-flex items-center gap-1.5`}>
                                <ArrowLeft className="w-3.5 h-3.5" /> Back to log in
                            </Link>
                        </div>
                    </form>
                </>
            )}
        </AuthLayout>
    );
};

export default ForgotPassword;

