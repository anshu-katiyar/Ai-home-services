
import { Link, useNavigate } from "react-router-dom";
import { FaArrowLeft, FaHome, FaSearch } from "react-icons/fa";

export default function NotFound() {
    const navigate = useNavigate();

    return (
        <div className="flex min-h-[80vh] items-center justify-center bg-slate-50 px-4 py-16 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-white">
            <div className="w-full max-w-2xl text-center">
                <div className="relative mb-8">
                    <p className="select-none text-[120px] font-black leading-none tracking-tight text-blue-100 dark:text-slate-800 sm:text-[180px]">
                        404
                    </p>
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                            <FaSearch className="text-4xl text-blue-600 dark:text-blue-400" />
                        </div>
                    </div>
                </div>

                <div className="mb-8">
                    <span className="mb-4 inline-block rounded-full bg-blue-50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                        Page Not Found
                    </span>

                    <h1 className="mb-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                        Oops! We lost this page.
                    </h1>

                    <p className="mx-auto max-w-lg text-base leading-7 text-slate-500 dark:text-slate-400">
                        The page you're looking for may have been moved,
                        deleted, or the link might be incorrect.
                        Let's get you back to HomeAI.
                    </p>
                </div>

                <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
                    <Link
                        to="/"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700 sm:w-auto"
                    >
                        <FaHome />
                        Go to Homepage
                    </Link>

                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:w-auto"
                    >
                        <FaArrowLeft />
                        Go Back
                    </button>
                </div>

                <p className="mt-10 text-sm text-slate-400 dark:text-slate-500">
                    Need help?{" "}
                    <Link
                        to="/help-support"
                        className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                        Contact HomeAI Support
                    </Link>
                </p>
            </div>
        </div>
    );
}
