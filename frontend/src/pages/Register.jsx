import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle2, ShieldCheck, AlertCircle, Check } from 'lucide-react';
import axios from 'axios';
import AuthLayout from '../components/AuthLayout';
import { Spinner } from '@/components/ui/spinner';
import { labelClass, inputClass, primaryButtonClass, linkClass } from '../components/authStyles';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_.-]+$/;

const checkPasswordCriteria = (pass = '') => {
    return {
        length: pass.length > 6,
        hasUpper: /[A-Z]/.test(pass),
        hasNumber: /[0-9]/.test(pass),
        hasSymbol: /[^a-zA-Z0-9]/.test(pass),
    };
};

const PasswordField = ({ id, label, value, onChange, show, onToggle, autoComplete, error, hint }) => (
    <div>
        <label htmlFor={id} className={labelClass}>
            {label}
        </label>
        <div className="relative">
            <input
                type={show ? 'text' : 'password'}
                id={id}
                autoComplete={autoComplete}
                value={value}
                onChange={onChange}
                className={`${inputClass} pr-11 ${error ? 'border-red-500/60 focus:border-red-500' : ''}`}
            />
            <button
                type="button"
                onClick={onToggle}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/50 hover:text-white transition-colors p-1.5 rounded-md"
                aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
            >
                {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
        </div>
        {error ? (
            <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{error}</span>
            </p>
        ) : hint ? (
            <p className="mt-1.5 text-xs text-white/50">{hint}</p>
        ) : null}
    </div>
);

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

const Register = () => {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [role, setRole] = useState('staff');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const navigate = useNavigate();
    const criteria = checkPasswordCriteria(password);
    const strength = getPasswordStrength(password);

    const validateForm = () => {
        const errors = {};
        const trimmedUsername = username.trim();
        const trimmedEmail = email.trim();

        if (!trimmedUsername) {
            errors.username = 'Username is required.';
        } else if (trimmedUsername.length < 3) {
            errors.username = 'Username must be at least 3 characters long.';
        } else if (trimmedUsername.length > 30) {
            errors.username = 'Username cannot exceed 30 characters.';
        } else if (!USERNAME_REGEX.test(trimmedUsername)) {
            errors.username = 'Username can only contain letters, numbers, and .-_ without spaces.';
        }

        if (!trimmedEmail) {
            errors.email = 'Email address is required.';
        } else if (!EMAIL_REGEX.test(trimmedEmail)) {
            errors.email = 'Please enter a valid email address (e.g. name@company.com).';
        }

        if (!password) {
            errors.password = 'Password is required.';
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
            errors.confirmPassword = 'Please confirm your password.';
        } else if (password !== confirmPassword) {
            errors.confirmPassword = 'Passwords do not match.';
        }

        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!validateForm()) return;

        setIsLoading(true);

        try {
            await axios.post('http://localhost:8000/api/auth/register/', {
                username: username.trim(),
                email: email.trim(),
                role,
                password,
                confirm_password: confirmPassword
            });
            setIsSuccess(true);
        } catch (err) {
            console.error('Registration error:', err);
            const serverDetail =
                err.response?.data?.detail ||
                err.response?.data?.message ||
                'Failed to register. Please check your information and try again.';

            const serverErrors = err.response?.data?.errors;
            if (serverErrors) {
                setFieldErrors((prev) => ({
                    ...prev,
                    username: serverErrors.username || prev.username,
                    email: serverErrors.email || prev.email,
                    password: serverErrors.password || prev.password,
                    confirmPassword: serverErrors.confirm_password || prev.confirmPassword
                }));
            }
            setError(serverDetail);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AuthLayout maxWidth="max-w-[420px]">
            {isSuccess ? (
                <div className="text-center py-4" role="status">
                    <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto mb-4 border border-emerald-500/30">
                        <CheckCircle2 className="w-8 h-8" aria-hidden="true" />
                    </div>
                    <h1 className="text-2xl font-semibold mb-2">Registration submitted</h1>
                    <p className="text-sm text-white/70 mb-6 leading-relaxed">
                        Your account for <strong className="text-white">{username}</strong> has been registered.
                        <br /><br />
                        An <strong className="text-white">administrator must approve your account</strong> before you can log in.
                    </p>
                    <button onClick={() => navigate('/login')} className={`${primaryButtonClass} !w-auto mx-auto px-8`}>
                        Back to log in
                    </button>
                </div>
            ) : (
                <>
                    <div className="text-center mb-6">
                        <h1 className="text-3xl font-semibold tracking-tight mb-2">Create your account</h1>
                        <p className="text-sm text-white/60">
                            Already have an account?{' '}
                            <Link to="/login" className={linkClass}>
                                Log in
                            </Link>
                        </p>
                    </div>

                    <div className="mb-5 p-3.5 rounded-xl bg-[#202222] border border-[#2D2F2F] text-xs flex items-start gap-2.5">
                        <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="leading-relaxed text-white/70">
                            New accounts need approval from a system administrator before access is granted.
                        </span>
                    </div>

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
                            <label htmlFor="username" className={labelClass}>
                                Username
                            </label>
                            <input
                                type="text"
                                id="username"
                                autoComplete="username"
                                value={username}
                                onChange={(e) => {
                                    setUsername(e.target.value);
                                    if (fieldErrors.username) {
                                        setFieldErrors((prev) => ({ ...prev, username: '' }));
                                    }
                                }}
                                className={`${inputClass} ${fieldErrors.username ? 'border-red-500/60 focus:border-red-500' : ''}`}
                            />
                            {fieldErrors.username ? (
                                <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>{fieldErrors.username}</span>
                                </p>
                            ) : (
                                <p className="mt-1.5 text-xs text-white/50">Letters, numbers, and .-_ (min 3 chars).</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="email" className={labelClass}>
                                Email address
                            </label>
                            <input
                                type="email"
                                id="email"
                                autoComplete="email"
                                value={email}
                                onChange={(e) => {
                                    setEmail(e.target.value);
                                    if (fieldErrors.email) {
                                        setFieldErrors((prev) => ({ ...prev, email: '' }));
                                    }
                                }}
                                className={`${inputClass} ${fieldErrors.email ? 'border-red-500/60 focus:border-red-500' : ''}`}
                            />
                            {fieldErrors.email && (
                                <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>{fieldErrors.email}</span>
                                </p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="role" className={labelClass}>
                                Requested role
                            </label>
                            <select
                                id="role"
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                                className={`${inputClass} cursor-pointer`}
                            >
                                <option value="staff">Staff (General Inquiries & Chat)</option>
                                <option value="analyst">Analyst (Quantitative SQL & Analytics)</option>
                                <option value="manager">Manager (Document Uploads & Team Operations)</option>
                            </select>
                        </div>

                        <div>
                            <PasswordField
                                id="password"
                                label="Password"
                                value={password}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    if (fieldErrors.password) {
                                        setFieldErrors((prev) => ({ ...prev, password: '' }));
                                    }
                                }}
                                show={showPassword}
                                onToggle={() => setShowPassword(!showPassword)}
                                autoComplete="new-password"
                                error={fieldErrors.password}
                            />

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
                                        Required for registration:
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

                        <PasswordField
                            id="confirm-password"
                            label="Confirm password"
                            value={confirmPassword}
                            onChange={(e) => {
                                setConfirmPassword(e.target.value);
                                if (fieldErrors.confirmPassword) {
                                    setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                                }
                            }}
                            show={showConfirmPassword}
                            onToggle={() => setShowConfirmPassword(!showConfirmPassword)}
                            autoComplete="new-password"
                            error={fieldErrors.confirmPassword}
                        />

                        <div className="pt-2">
                            <button type="submit" disabled={isLoading} className={primaryButtonClass}>
                                {isLoading ? (
                                    <span className="flex items-center justify-center gap-2">
                                        <Spinner data-icon="inline-start" className="text-black" />
                                        <span>Creating account…</span>
                                    </span>
                                ) : (
                                    'Create account'
                                )}
                            </button>
                        </div>
                    </form>
                </>
            )}
        </AuthLayout>
    );
};

export default Register;
