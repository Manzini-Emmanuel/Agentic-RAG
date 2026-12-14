
import { MessageSquareText, Database, FileText } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

const highlights = [
    {
        icon: FileText,
        title: 'Your documents',
        text: 'Policies, contracts and reports are searched and cited as sources.',
    },
    {
        icon: Database,
        title: 'Your business data',
        text: 'Questions about sales and stock are turned into read-only SQL.',
    },
    {
        icon: MessageSquareText,
        title: 'Plain English',
        text: 'Ask in your own words. Every answer shows how it was produced.',
    },
];

const AuthLayout = ({ children, maxWidth = 'max-w-[400px]' }) => (
    <div className="flex h-screen w-full overflow-hidden" style={{ background: 'var(--bg)', color: 'var(--text-primary)' }}>
        <main className="flex-1 flex flex-col items-center px-6 sm:px-12 lg:px-20 py-8 sm:py-12 overflow-y-auto relative">
            {/* Theme toggle — top right */}
            <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
                <ThemeToggle />
            </div>

            <div className={`w-full ${maxWidth} my-auto`}>
                <div className="flex items-center justify-center gap-3 mb-6 sm:mb-8">
                    <div
                        className="w-8 h-8 rounded-md bg-[#2c7eff] text-white flex items-center justify-center font-bold text-xl"
                        aria-hidden="true"
                    >
                        *
                    </div>
                    <span className="text-xl font-medium tracking-wide">SME Agent</span>
                </div>
                {children}
            </div>
        </main>

        <aside className="hidden md:flex md:w-[42%] border-l items-center px-12 lg:px-16 h-full overflow-y-auto"
               style={{ background: 'var(--sidebar)', borderColor: 'var(--border)' }}>
            <div className="max-w-md">
                <h2 className="font-serif text-4xl tracking-tight leading-tight mb-3">
                    Ask your business questions.
                </h2>
                <p className="mb-10 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    One place to query company documents and live data, with the sources shown.
                </p>
                <ul className="space-y-6">
                    {highlights.map(({ icon: Icon, title, text }) => (
                        <li key={title} className="flex gap-4">
                            <div className="shrink-0 w-9 h-9 rounded-lg border flex items-center justify-center"
                                 style={{ background: 'var(--surface-hover)', borderColor: 'var(--border)' }}>
                                <Icon className="w-4 h-4" aria-hidden="true" style={{ color: 'var(--text-primary)' }} />
                            </div>
                            <div>
                                <p className="font-medium">{title}</p>
                                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>{text}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </aside>
    </div>
);

export default AuthLayout;
