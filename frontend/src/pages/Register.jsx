import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, CheckCircle2, ShieldCheck, AlertCircle } from 'lucide-react';
import axios from 'axios';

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
        <div className="flex min-h-screen w-full bg-white text-gray-900 overflow-x-hidden">
            {/* Left Column: Register Form */}
            <div className="flex-1 flex flex-col justify-center items-center px-6 sm:px-12 md:px-16 lg:px-24 py-12 bg-white z-10">
                <div className="w-full max-w-[420px]">
                    {/* Brand Logo Badge */}
                    <div className="flex justify-center mb-5">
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

                    {isSuccess ? (
                        /* Success View */
                        <div className="text-center py-6">
                            <div className="w-16 h-16 rounded-full bg-green-50 text-green-600 flex items-center justify-center mx-auto mb-4 border border-green-200">
                                <CheckCircle2 className="w-9 h-9" />
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-2">Registration Submitted!</h2>
                            <p className="text-sm text-gray-600 mb-6 leading-relaxed">
                                Your account for <strong className="text-gray-900">{username}</strong> has been registered successfully.
                                <br /><br />
                                To maintain security, an <strong>administrator must approve your account</strong> before you can log in.
                            </p>
                            <button
                                onClick={() => navigate('/login')}
                                className="py-2.5 px-8 rounded-full bg-[#2563eb] hover:bg-blue-700 text-white font-medium text-sm transition-all shadow-xs cursor-pointer"
                            >
                                Back to Log in
                            </button>
                        </div>
                    ) : (
                        <>
                            {/* Heading & Subtitle */}
                            <div className="text-center mb-6">
                                <h1 className="text-3xl font-bold tracking-tight text-gray-900 mb-2">
                                    Create your account
                                </h1>
                                <p className="text-sm text-gray-500">
                                    Already have an account?{' '}
                                    <Link
                                        to="/login"
                                        className="text-[#2563eb] hover:text-blue-700 font-medium transition-colors hover:underline"
                                    >
                                        Log in
                                    </Link>
                                </p>
                            </div>

                            {/* Role & Admin Approval Notice */}
                            <div className="mb-5 p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/60 text-blue-900 text-xs flex items-start gap-2.5">
                                <ShieldCheck className="w-4 h-4 text-[#2563eb] shrink-0 mt-0.5" />
                                <span className="leading-relaxed">
                                    <strong>Role-Based Access:</strong> Select your role below. New accounts require verification and approval by a system administrator before access is granted.
                                </span>
                            </div>

                            {/* Error Banner */}
                            {error && (
                                <div className="mb-5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs sm:text-sm flex items-center gap-2">
                                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                                    <span>{error}</span>
                                </div>
                            )}

                            {/* Registration Form */}
                            <form onSubmit={handleSubmit} className="space-y-3.5">
                                {/* Username */}
                                <div>
                                    <input
                                        type="text"
                                        placeholder="Username"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        required
                                        className="w-full px-4 py-3 text-sm text-gray-800 placeholder-gray-400 bg-white border border-gray-300 rounded-xl outline-none transition focus:border-[#2563eb] focus:ring-4 focus:ring-blue-50"
                                    />
                                </div>

                                {/* Email address */}
                                <div>
                                    <input
                                        type="email"
                                        placeholder="Email address"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        className="w-full px-4 py-3 text-sm text-gray-800 placeholder-gray-400 bg-white border border-gray-300 rounded-xl outline-none transition focus:border-[#2563eb] focus:ring-4 focus:ring-blue-50"
                                    />
                                </div>

                                {/* Role Selection */}
                                <div>
                                    <label className="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wider">
                                        Requested System Role
                                    </label>
                                    <select
                                        value={role}
                                        onChange={(e) => setRole(e.target.value)}
                                        className="w-full px-4 py-3 text-sm text-gray-800 bg-white border border-gray-300 rounded-xl outline-none transition focus:border-[#2563eb] focus:ring-4 focus:ring-blue-50 cursor-pointer"
                                    >
                                        <option value="staff">Staff (General Inquiries & Chat)</option>
                                        <option value="analyst">Analyst (Quantitative SQL & Analytics)</option>
                                        <option value="manager">Manager (Document Uploads & Team Operations)</option>
                                    </select>
                                </div>

                                {/* Password field */}
                                <div className="relative">
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="Password (min. 6 characters)"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        className="w-full px-4 py-3 pr-11 text-sm text-gray-800 placeholder-gray-400 bg-white border border-gray-300 rounded-xl outline-none transition focus:border-[#2563eb] focus:ring-4 focus:ring-blue-50"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-1"
                                        tabIndex={-1}
                                    >
                                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>

                                {/* Confirm Password field */}
                                <div className="relative">
                                    <input
                                        type={showConfirmPassword ? 'text' : 'password'}
                                        placeholder="Confirm Password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        required
                                        className="w-full px-4 py-3 pr-11 text-sm text-gray-800 placeholder-gray-400 bg-white border border-gray-300 rounded-xl outline-none transition focus:border-[#2563eb] focus:ring-4 focus:ring-blue-50"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-1"
                                        tabIndex={-1}
                                    >
                                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                    </button>
                                </div>

                                {/* Centered Pill Submit Button */}
                                <div className="pt-3 flex justify-center">
                                    <button
                                        type="submit"
                                        disabled={isLoading}
                                        className="w-44 py-2.5 px-6 rounded-full bg-[#2563eb] hover:bg-blue-700 active:scale-98 text-white font-medium text-sm shadow-xs transition-all duration-150 flex items-center justify-center cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
                                    >
                                        {isLoading ? (
                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            'Create account'
                                        )}
                                    </button>
                                </div>
                            </form>
                        </>
                    )}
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
                            id="geometric-fin-grid-register"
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
                    <rect width="100%" height="100%" fill="url(#geometric-fin-grid-register)" />
                </svg>
                <div className="absolute inset-0 bg-gradient-to-t from-[#051124]/40 via-transparent to-[#081830]/20 pointer-events-none" />
            </div>
        </div>
    );
};

export default Register;
