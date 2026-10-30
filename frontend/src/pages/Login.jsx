import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle, Clock } from 'lucide-react';

const Login = () => {
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);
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
        <div className="flex min-h-screen w-full bg-white text-gray-900 overflow-x-hidden">
            {/* Left Column: Login Form */}
            <div className="flex-1 flex flex-col justify-center items-center px-6 sm:px-12 md:px-16 lg:px-24 py-12 bg-white z-10">
                <div className="w-full max-w-[400px]">
                    {/* Brand Logo Badge */}
                    <div className="flex justify-center mb-6">
                        <div className="w-11 h-11 rounded-full bg-[#e8f1fd] flex items-center justify-center shadow-xs">
                            <svg 
                                className="w-6 h-6 text-[#2563eb]" 
                                viewBox="0 0 24 24" 
                                fill="currentColor"
                            >
                                <path d="M6 4h7a5 5 0 0 1 4.54 7.1A4.5 4.5 0 0 1 14.5 19H12l4 4h-3.2l-3.8-3.8V20H6V4zm3 2.5v4.5h4a2.25 2.25 0 0 0 0-4.5H9zm0 7v3.5h3.5a2.25 2.25 0 0 0 0-4.5H9z" />
                            </svg>
                        </div>
                    </div>

                    {/* Heading & Subtitle */}
                    <div className="text-center mb-8">
                        <h1 className="text-3xl font-bold tracking-tight text-gray-900 mb-2">
                            Welcome back!
                        </h1>
                        <p className="text-sm text-gray-500">
                            Don't have an account yet?{' '}
                            <Link
                                to="/register"
                                className="text-[#2563eb] hover:text-blue-700 font-medium transition-colors hover:underline"
                            >
                                Sign up now
                            </Link>
                        </p>
                    </div>

                    {/* Pending Approval Notice */}
                    {isPendingApproval ? (
                        <div className="mb-5 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm flex items-start gap-2.5">
                            <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                            <div>
                                <p className="font-semibold text-amber-900">Account Pending Approval</p>
                                <p className="mt-0.5 text-amber-700 leading-relaxed">
                                    Your registration has been submitted. A system administrator must review and approve your account before you can log in.
                                </p>
                            </div>
                        </div>
                    ) : error ? (
                        <div className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs sm:text-sm flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                            <span>{error}</span>
                        </div>
                    ) : null}

                    {/* Login Form */}
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Email / Username field */}
                        <div>
                            <input
                                type="text"
                                id="identifier"
                                placeholder="Email address or username"
                                value={identifier}
                                onChange={(e) => setIdentifier(e.target.value)}
                                required
                                className="w-full px-4 py-3.5 text-sm text-gray-800 placeholder-gray-400 bg-white border border-gray-300 rounded-xl outline-none transition focus:border-[#2563eb] focus:ring-4 focus:ring-blue-50"
                            />
                        </div>

                        {/* Password field with Show/Hide toggle */}
                        <div className="relative">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                id="password"
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                className="w-full px-4 py-3.5 pr-11 text-sm text-gray-800 placeholder-gray-400 bg-white border border-gray-300 rounded-xl outline-none transition focus:border-[#2563eb] focus:ring-4 focus:ring-blue-50"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-1"
                                tabIndex={-1}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? (
                                    <EyeOff className="w-4 h-4" />
                                ) : (
                                    <Eye className="w-4 h-4" />
                                )}
                            </button>
                        </div>

                        {/* Remember Me & Forgot Password */}
                        <div className="flex items-center justify-between text-xs sm:text-sm pt-1">
                            <label className="flex items-center gap-2 cursor-pointer select-none text-gray-600">
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    className="w-4 h-4 text-[#2563eb] border-gray-300 rounded focus:ring-blue-500 cursor-pointer"
                                />
                                <span>Remember me</span>
                            </label>
                            <a
                                href="#forgot-password"
                                onClick={(e) => {
                                    e.preventDefault();
                                    alert('Please contact your system administrator to reset your credentials.');
                                }}
                                className="text-[#2563eb] hover:text-blue-700 font-medium hover:underline transition-colors"
                            >
                                Forgot password?
                            </a>
                        </div>

                        {/* Centered Pill Log in Button */}
                        <div className="pt-4 flex justify-center">
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-36 py-2.5 px-6 rounded-full bg-[#2563eb] hover:bg-blue-700 active:scale-98 text-white font-medium text-sm shadow-xs transition-all duration-150 flex items-center justify-center cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                            >
                                {isLoading ? (
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                    'Log in'
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            {/* Right Column: Navy Blue Geometric Pattern Graphic */}
            <div className="hidden md:flex md:w-[48%] lg:w-[48%] bg-[#081830] relative overflow-hidden items-center justify-center select-none">
                <svg
                    className="w-full h-full absolute inset-0"
                    xmlns="http://www.w3.org/2000/svg"
                    preserveAspectRatio="none"
                >
                    <defs>
                        <pattern
                            id="geometric-fin-grid"
                            width="110"
                            height="110"
                            patternUnits="userSpaceOnUse"
                        >
                            <rect width="110" height="110" fill="#081830" />
                            <path
                                d="M 0 110 C 65 106 102 70 110 0 L 110 110 Z"
                                fill="#2563eb"
                            />
                        </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#geometric-fin-grid)" />
                </svg>
                <div className="absolute inset-0 bg-gradient-to-t from-[#051124]/40 via-transparent to-[#081830]/20 pointer-events-none" />
            </div>
        </div>
    );
};

export default Login;
