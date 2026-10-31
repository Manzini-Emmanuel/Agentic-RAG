
import { MessageSquareText, Database, FileText } from 'lucide-react';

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
    <div className="flex min-h-screen w-full bg-[#191A1A] text-white">
        <main className="flex-1 flex flex-col justify-center items-center px-6 sm:px-12 lg:px-20 py-12">
            <div className={`w-full ${maxWidth}`}>
                <div className="flex items-center justify-center gap-3 mb-8">
                    <div
                        className="w-8 h-8 rounded-md bg-white text-black flex items-center justify-center font-bold text-xl"
                        aria-hidden="true"
                    >
                        *
                    </div>
                    <span className="text-xl font-medium tracking-wide">SME Agent</span>
                </div>
                {children}
            </div>
        </main>

        <aside className="hidden md:flex md:w-[42%] bg-[#202222] border-l border-[#2D2F2F] items-center px-12 lg:px-16">
            <div className="max-w-md">
                <h2 className="font-serif text-4xl tracking-tight leading-tight mb-3">
                    Ask your business questions.
                </h2>
                <p className="text-white/60 mb-10 leading-relaxed">
                    One place to query company documents and live data, with the sources shown.
                </p>
                <ul className="space-y-6">
                    {highlights.map(({ icon: Icon, title, text }) => (
                        <li key={title} className="flex gap-4">
                            <div className="shrink-0 w-9 h-9 rounded-lg bg-[#2B2D2D] border border-[#3D3F3F] flex items-center justify-center text-white/80">
                                <Icon className="w-4 h-4" aria-hidden="true" />
                            </div>
                            <div>
                                <p className="font-medium text-white">{title}</p>
                                <p className="text-sm text-white/60 leading-relaxed">{text}</p>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </aside>
    </div>
);

export default AuthLayout;
