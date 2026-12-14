import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, Clock } from 'lucide-react';
import AuthLayout from '../components/AuthLayout';
import { Spinner } from '@/components/ui/spinner';
import { labelClass, inputClass, primaryButtonClass, linkClass } from '../components/authStyles';

const Login = () => {
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState({});
    const [isPendingApproval, setIsPendingApproval] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();

    const validateForm = () => {
        const errors = {};
        const trimmedIdentifier = identifier.trim();
        if (!trimmedIdentifier) {
            errors.identifier = 'Please enter your email or username.';
        }
        if (!password) {
            errors.password = 'Please enter your password.';
        }
        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsPendingApproval(false);

        if (!validateForm()) return;

        setIsLoading(true);

        try {
            await login(identifier.trim(), password);
            navigate('/');
        } catch (err) {
            console.error('Login error:', err);
            const serverDetail =
                err.response?.data?.detail ||
                err.response?.data?.message ||
                'Invalid credentials. Please verify your email/username and password.';

            const serverErrors = err.response?.data?.errors;
            if (serverErrors) {
                setFieldErrors({
                    identifier: serverErrors.username || '',
                    password: serverErrors.password || ''
                });
            }

            if (serverDetail.toLowerCase().includes('pending administrator approval') || err.response?.status === 403) {
                setIsPendingApproval(true);
            }
            setError(serverDetail);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AuthLayout>
            <div className="text-center mb-8">
                <h1 className="text-3xl font-semibold tracking-tight mb-2">Welcome back</h1>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                    Don't have an account yet?{' '}
                    <Link to="/register" className={linkClass}>
                        Sign up
                    </Link>
                </p>
            </div>

            {isPendingApproval ? (
                <div
                    role="alert"
                    className="mb-5 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-sm flex items-start gap-2.5"
                >
                    <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                        <p className="font-semibold text-amber-300">Account pending approval</p>
                        <p className="mt-0.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                            Your registration has been submitted. A system administrator must review and approve your account before you can log in.
                        </p>
                    </div>
                </div>
            ) : error ? (
                <div
                    role="alert"
                    className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2"
                >
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                </div>
            ) : null}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div>
                    <label htmlFor="identifier" className={labelClass}>
                        Email or username
                    </label>
                    <input
                        type="text"
                        id="identifier"
                        autoComplete="username"
                        value={identifier}
                        onChange={(e) => {
                            setIdentifier(e.target.value);
                            if (fieldErrors.identifier) {
                                setFieldErrors((prev) => ({ ...prev, identifier: '' }));
                            }
                        }}
                        className={`${inputClass} ${fieldErrors.identifier ? '!border-red-500 focus:!border-red-500 focus:!ring-red-500/20' : ''}`}
                        placeholder="you@company.com or username"
                    />
                    {fieldErrors.identifier && (
                        <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{fieldErrors.identifier}</span>
                        </p>
                    )}
                </div>

                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="password" className={labelClass} style={{ marginBottom: 0 }}>
                            Password
                        </label>
                        <Link
                            to="/forgot-password"
                            className={`${linkClass} text-sm cursor-pointer`}
                        >
                            Forgot password?
                        </Link>
                    </div>
                    <div className="relative mt-1.5">
                        <input
                            type={showPassword ? 'text' : 'password'}
                            id="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => {
                                setPassword(e.target.value);
                                if (fieldErrors.password) {
                                    setFieldErrors((prev) => ({ ...prev, password: '' }));
                                }
                            }}
                            className={`${inputClass} pr-11 ${fieldErrors.password ? '!border-red-500 focus:!border-red-500 focus:!ring-red-500/20' : ''}`}
                            placeholder="••••••••"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 transition-colors p-1.5 rounded-md"
                            style={{ color: 'var(--text-muted)' }}
                            onMouseEnter={e => e.currentTarget.style.color = 'var(--text-primary)'}
                            onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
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
                </div>

                <div className="pt-2">
                    <button type="submit" disabled={isLoading} className={primaryButtonClass}>
                        {isLoading ? (
                            <span className="flex items-center justify-center gap-2">
                                <Spinner data-icon="inline-start" className="text-white" />
                                <span>Logging in…</span>
                            </span>
                        ) : (
                            'Log in'
                        )}
                    </button>
                </div>
            </form>
        </AuthLayout>
    );
};

export default Login;
