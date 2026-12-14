import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle2, AlertCircle, Lock, ArrowLeft, Check } from 'lucide-react';
import axios from 'axios';
import AuthLayout from '../components/AuthLayout';
import { Spinner } from '@/components/ui/spinner';
import { labelClass, inputClass, primaryButtonClass, linkClass } from '../components/authStyles';

const checkPasswordCriteria = (pass = '') => {
    return {
        length: pass.length > 6,
        hasUpper: /[A-Z]/.test(pass),
        hasNumber: /[0-9]/.test(pass),
        hasSymbol: /[^a-zA-Z0-9]/.test(pass),
    };
};

const getPasswordStrength = (pass) => {
    if (!pass) return { score: 0, label: '', color: 'bg-white/10', isValid: false };

    const criteria = checkPasswordCriteria(pass);
    const passedCount = Object.values(criteria).filter(Boolean).length;
    const isValid = passedCount === 4;

    if (!isValid) {
        if (passedCount <= 2) return { score: 1, label: 'Weak', color: 'bg-red-500', isValid: false };
        return { score: 2, label: 'Weak', color: 'bg-amber-500', isValid: false };
    }

    if (pass.length >= 10) return { score: 4, label: 'Strong', color: 'bg-emerald-400', isValid: true };
    return { score: 3, label: 'Good', color: 'bg-blue-400', isValid: true };
};

const ResetPassword = () => {
    const [searchParams] = useSearchParams();
    const uid = searchParams.get('uid') || '';
    const token = searchParams.get('token') || '';

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [isCheckingToken, setIsCheckingToken] = useState(true);
    const [isTokenValid, setIsTokenValid] = useState(false);
    const [tokenError, setTokenError] = useState('');
    const [username, setUsername] = useState('');

    const [formError, setFormError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const navigate = useNavigate();
    const criteria = checkPasswordCriteria(password);
    const strength = getPasswordStrength(password);

    // Verify token validity on load
    useEffect(() => {
        if (!uid || !token) {
            setIsCheckingToken(false);
            setIsTokenValid(false);
            setTokenError('The password reset link is missing required parameters.');
            return;
        }

        const verifyToken = async () => {
            try {
                const res = await axios.get('http://localhost:8000/api/auth/verify-reset-token/', {
                    params: { uid, token }
                });
                setIsTokenValid(true);
                setUsername(res.data?.username || '');
            } catch (err) {
                console.error('Token verification error:', err);
                setIsTokenValid(false);
                setTokenError(
                    err.response?.data?.detail ||
                    'This password reset link is invalid or has expired. Please request a new one.'
                );
            } finally {
                setIsCheckingToken(false);
            }
        };

        verifyToken();
    }, [uid, token]);

    const validateForm = () => {
        const errors = {};
        if (!password) {
            errors.password = 'New password is required.';
        } else {
            const passCrit = checkPasswordCriteria(password);
            const missing = [];
            if (!passCrit.length) missing.push('more than 6 characters');
            if (!passCrit.hasUpper) missing.push('at least 1 uppercase letter (A-Z)');
            if (!passCrit.hasNumber) missing.push('at least 1 number (0-9)');
            if (!passCrit.hasSymbol) missing.push('at least 1 symbol (e.g. !@#$%^&*)');

            if (missing.length > 0) {
                errors.password = `Weak password. Must include ${missing.join(', ')}.`;
            }
        }

        if (!confirmPassword) {
            errors.confirmPassword = 'Please confirm your new password.';
        } else if (password !== confirmPassword) {
            errors.confirmPassword = 'Passwords do not match.';
        }

        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError('');

        if (!validateForm()) return;

        setIsSubmitting(true);
        try {
            await axios.post('http://localhost:8000/api/auth/reset-password/', {
                uid,
                token,
                password,
                confirm_password: confirmPassword
            });
            setIsSuccess(true);
        } catch (err) {
            console.error('Password reset error:', err);
            const serverDetail = err.response?.data?.detail;
            const serverErrors = err.response?.data?.errors;

            if (serverErrors) {
                setFieldErrors(serverErrors);
            }
            setFormError(serverDetail || 'Failed to reset password. Please try again or request a new reset link.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AuthLayout maxWidth="max-w-[420px]">
            {isCheckingToken ? (
                <div className="text-center py-10" role="status">
                    <Spinner size="lg" className="text-blue-400 mx-auto mb-4" />
                    <p className="text-sm text-white/70">Verifying your reset link…</p>
                </div>
            ) : !isTokenValid ? (
                <div className="text-center py-4" role="alert">
                    <div className="w-14 h-14 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center mx-auto mb-4 border border-red-500/30">
                        <AlertCircle className="w-8 h-8" aria-hidden="true" />
                    </div>
                    <h1 className="text-2xl font-semibold mb-2">Reset link invalid</h1>
                    <p className="text-sm text-white/70 mb-6 leading-relaxed">
                        {tokenError}
                    </p>
                    <div className="space-y-3">
                        <Link
                            to="/forgot-password"
                            className={`${primaryButtonClass} !w-auto mx-auto px-6 inline-flex items-center gap-2`}
                        >
                            Request a new link
                        </Link>
                        <div>
                            <Link to="/login" className={`${linkClass} text-sm inline-flex items-center gap-1.5`}>
                                <ArrowLeft className="w-3.5 h-3.5" /> Back to log in
                            </Link>
                        </div>
                    </div>
                </div>
            ) : isSuccess ? (
                <div className="text-center py-4" role="status">
                    <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto mb-4 border border-emerald-500/30">
                        <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
                    </div>
                    <h1 className="text-2xl font-semibold mb-2">Password reset complete</h1>
                    <p className="text-sm text-white/70 mb-6 leading-relaxed">
                        Your password has been successfully updated. You can now use your new credentials to sign in.
                    </p>
                    <button
                        onClick={() => navigate('/login')}
                        className={`${primaryButtonClass} !w-auto mx-auto px-8`}
                    >
                        Sign in now →
                    </button>
                </div>
            ) : (
                <>
                    <div className="text-center mb-6">
                        <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center mx-auto mb-3 border border-blue-500/20">
                            <Lock className="w-6 h-6" aria-hidden="true" />
                        </div>
                        <h1 className="text-3xl font-semibold tracking-tight mb-2">Set new password</h1>
                        <p className="text-sm text-white/60">
                            {username ? (
                                <span>Resetting password for <strong className="text-white">{username}</strong></span>
                            ) : (
                                'Create a secure new password for your account'
                            )}
                        </p>
                    </div>

                    {formError && (
                        <div
                            role="alert"
                            className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2"
                        >
                            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                            <span>{formError}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} noValidate className="space-y-4">
                        <div>
                            <label htmlFor="new-password" className={labelClass}>
                                New password
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    id="new-password"
                                    autoComplete="new-password"
                                    value={password}
                                    onChange={(e) => {
                                        setPassword(e.target.value);
                                        if (fieldErrors.password) {
                                            setFieldErrors((prev) => ({ ...prev, password: '' }));
                                        }
                                    }}
                                    className={`${inputClass} pr-11 ${fieldErrors.password ? 'border-red-500/60 focus:border-red-500' : ''}`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors p-1.5 rounded-md"
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                            {fieldErrors.password && (
                                <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>{fieldErrors.password}</span>
                                </p>
                            )}

                            {/* Strength meter and Interactive requirements checklist */}
                            <div className="mt-2.5 space-y-2">
                                {password && (
                                    <div className="space-y-1">
                                        <div className="flex items-center justify-between text-[11px] text-white/60">
                                            <span>Password strength</span>
                                            <span className={`font-semibold ${strength.isValid ? 'text-emerald-400' : 'text-amber-400'}`}>
                                                {strength.label}
                                            </span>
                                        </div>
                                        <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden flex gap-1">
                                            {[1, 2, 3, 4].map((step) => (
                                                <div
                                                    key={step}
                                                    className={`h-full flex-1 transition-all duration-300 ${
                                                        strength.score >= step ? strength.color : 'bg-transparent'
                                                    }`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div className="p-3 rounded-xl bg-[#1d1f1f] border border-[#2D2F2F] text-xs space-y-1.5">
                                    <p className="text-white/60 font-medium mb-1.5 text-[11px] uppercase tracking-wider">
                                        Password requirements:
                                    </p>
                                    <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
                                        <div className={`flex items-center gap-1.5 text-[11px] transition-colors ${
                                            criteria.length ? 'text-emerald-400 font-medium' : 'text-white/40'
                                        }`}>
                                            {criteria.length ? (
                                                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                            ) : (
                                                <div className="w-1.5 h-1.5 rounded-full bg-white/20 mx-1 shrink-0" />
                                            )}
                                            <span>&gt; 6 characters</span>
                                        </div>
                                        <div className={`flex items-center gap-1.5 text-[11px] transition-colors ${
                                            criteria.hasUpper ? 'text-emerald-400 font-medium' : 'text-white/40'
                                        }`}>
                                            {criteria.hasUpper ? (
                                                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                            ) : (
                                                <div className="w-1.5 h-1.5 rounded-full bg-white/20 mx-1 shrink-0" />
                                            )}
                                            <span>1 uppercase (A-Z)</span>
                                        </div>
                                        <div className={`flex items-center gap-1.5 text-[11px] transition-colors ${
                                            criteria.hasNumber ? 'text-emerald-400 font-medium' : 'text-white/40'
                                        }`}>
                                            {criteria.hasNumber ? (
                                                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                            ) : (
                                                <div className="w-1.5 h-1.5 rounded-full bg-white/20 mx-1 shrink-0" />
                                            )}
                                            <span>1 number (0-9)</span>
                                        </div>
                                        <div className={`flex items-center gap-1.5 text-[11px] transition-colors ${
                                            criteria.hasSymbol ? 'text-emerald-400 font-medium' : 'text-white/40'
                                        }`}>
                                            {criteria.hasSymbol ? (
                                                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                            ) : (
                                                <div className="w-1.5 h-1.5 rounded-full bg-white/20 mx-1 shrink-0" />
                                            )}
                                            <span>1 symbol (!@#$)</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div>
                            <label htmlFor="confirm-new-password" className={labelClass}>
                                Confirm new password
                            </label>
                            <div className="relative">
                                <input
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    id="confirm-new-password"
                                    autoComplete="new-password"
                                    value={confirmPassword}
                                    onChange={(e) => {
                                        setConfirmPassword(e.target.value);
                                        if (fieldErrors.confirmPassword) {
                                            setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                                        }
                                    }}
                                    className={`${inputClass} pr-11 ${fieldErrors.confirmPassword ? 'border-red-500/60 focus:border-red-500' : ''}`}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors p-1.5 rounded-md"
                                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                            {fieldErrors.confirmPassword && (
                                <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>{fieldErrors.confirmPassword}</span>
                                </p>
                            )}
                        </div>

                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className={primaryButtonClass}
                            >
                                {isSubmitting ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <Spinner data-icon="inline-start" className="text-black" />
                                        <span>Updating password…</span>
                                    </span>
                                ) : (
                                    'Update password'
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

export default ResetPassword;

