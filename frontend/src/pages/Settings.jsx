
import { Link } from "react-router-dom";
import { FaLock, FaShieldAlt, FaUserCog, FaSignOutAlt, FaArrowLeft } from "react-icons/fa";
import { useAuth } from "../context/AuthContext";

export default function Settings() {
    const { logout } = useAuth();

    const sections = [
        {
            title: "Account Information",
            description: "Manage your personal profile information.",
            icon: <FaUserCog />,
            link: "/profile"
        },
        {
            title: "Login & Security",
            description: "Manage your password and account security.",
            icon: <FaLock />,
            link: "/forgot-password"
        },
        {
            title: "Privacy Settings",
            description: "Review your account privacy information.",
            icon: <FaShieldAlt />,
            link: "/profile"
        }
    ];

    return (
        <div className="min-h-screen bg-slate-50 px-4 py-10">
            <div className="mx-auto max-w-4xl">
                <Link to="/profile" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-blue-600">
                    <FaArrowLeft /> Back to My Account
                </Link>

                <h1 className="text-3xl font-bold text-slate-900">
                    Settings & Privacy
                </h1>
                <p className="mb-8 mt-2 text-slate-500">
                    Manage your HomeAI account preferences and security.
                </p>

                <div className="space-y-4">
                    {sections.map((section, index) => (
                        <Link
                            key={index}
                            to={section.link}
                            className="flex items-center gap-5 rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-blue-300 hover:shadow-md"
                        >
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-xl text-blue-600">
                                {section.icon}
                            </div>

                            <div className="flex-1">
                                <h2 className="font-bold text-slate-900">
                                    {section.title}
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    {section.description}
                                </p>
                            </div>

                            <span className="text-xl text-slate-400">›</span>
                        </Link>
                    ))}
                </div>

                <button
                    onClick={logout}
                    className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-5 py-4 font-semibold text-red-600 hover:bg-red-100"
                >
                    <FaSignOutAlt /> Logout
                </button>
            </div>
        </div>
    );
}
