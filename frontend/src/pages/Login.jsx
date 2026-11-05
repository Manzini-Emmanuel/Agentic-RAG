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
    const [isPendingApproval, setIsPendingApproval] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsPendingApproval(false);
        setIsLoading(true);

        try {
            await login(identifier, password);
            navigate('/');
        } catch (err) {
            console.error('Login error:', err);
            const errorDetail =
                err.response?.data?.detail ||
                err.response?.data?.message ||
                'Invalid credentials. Please verify your email/username and password.';

            if (errorDetail.toLowerCase().includes('pending administrator approval') || err.response?.status === 403) {
                setIsPendingApproval(true);
            }
            setError(errorDetail);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <AuthLayout>
            <div className="text-center mb-8">
                <h1 className="text-3xl font-semibold tracking-tight mb-2">Welcome back</h1>
                <p className="text-sm text-white/60">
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
                        <p className="mt-0.5 text-white/70 leading-relaxed">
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

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label htmlFor="identifier" className={labelClass}>
                        Email or username
                    </label>
                    <input
                        type="text"
                        id="identifier"
                        autoComplete="username"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        required
                        className={inputClass}
                    />
                </div>

                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="password" className="text-sm font-medium text-white/80">
                            Password
                        </label>
                        <button
                            type="button"
                            onClick={() =>
                                alert('Please contact your system administrator to reset your credentials.')
                            }
                            className={`${linkClass} text-sm cursor-pointer`}
                        >
                            Forgot password?
                        </button>
                    </div>
                    <div className="relative">
                        <input
                            type={showPassword ? 'text' : 'password'}
                            id="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className={`${inputClass} pr-11`}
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
                </div>

                <div className="pt-2">
                    <button type="submit" disabled={isLoading} className={primaryButtonClass}>
                        {isLoading ? (
                            <span className="flex items-center justify-center gap-2">
                                <Spinner data-icon="inline-start" className="text-black" />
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
