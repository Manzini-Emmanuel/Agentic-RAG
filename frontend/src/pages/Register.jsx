import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle2, ShieldCheck, AlertCircle } from 'lucide-react';
import axios from 'axios';
import AuthLayout from '../components/AuthLayout';
import { Spinner } from '@/components/ui/spinner';
import { labelClass, inputClass, primaryButtonClass, linkClass } from '../components/authStyles';

const PasswordField = ({ id, label, value, onChange, show, onToggle, autoComplete }) => (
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
                required
                className={`${inputClass} pr-11`}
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
    </div>
);

const Register = () => {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [role, setRole] = useState('staff');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        if (password.length < 6) {
            setError('Password must be at least 6 characters.');
            return;
        }

        setIsLoading(true);

        try {
            await axios.post('http://localhost:8000/api/auth/register/', {
                username,
                email,
                role,
                password
            });
            setIsSuccess(true);
        } catch (err) {
            console.error('Registration error:', err);
            setError(
                err.response?.data?.detail ||
                err.response?.data?.message ||
                'Failed to register. Please check your information and try again.'
            );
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

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label htmlFor="username" className={labelClass}>
                                Username
                            </label>
                            <input
                                type="text"
                                id="username"
                                autoComplete="username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                                className={inputClass}
                            />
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
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className={inputClass}
                            />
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
                                onChange={(e) => setPassword(e.target.value)}
                                show={showPassword}
                                onToggle={() => setShowPassword(!showPassword)}
                                autoComplete="new-password"
                            />
                            <p className="mt-1.5 text-xs text-white/50">At least 6 characters.</p>
                        </div>

                        <PasswordField
                            id="confirm-password"
                            label="Confirm password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            show={showConfirmPassword}
                            onToggle={() => setShowConfirmPassword(!showConfirmPassword)}
                            autoComplete="new-password"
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
