
import { useNavigate } from "react-router-dom";
import {
  FaArrowRight,
  FaCalendarCheck,
  FaStar,
  FaBolt,
  FaTint,
  FaSnowflake,
  FaBroom,
  FaPaintRoller,
} from "react-icons/fa";

const categoryVisuals = {
  Electrical: {
    icon: FaBolt,
    bg: "from-amber-50 to-orange-100 dark:from-amber-950/40 dark:to-orange-900/30",
    iconBg: "bg-amber-100 dark:bg-amber-900/50",
    iconColor: "text-amber-500",
  },

  Plumbing: {
    icon: FaTint,
    bg: "from-blue-50 to-cyan-100 dark:from-blue-950/40 dark:to-cyan-900/30",
    iconBg: "bg-blue-100 dark:bg-blue-900/50",
    iconColor: "text-blue-500",
  },

  "AC Service": {
    icon: FaSnowflake,
    bg: "from-cyan-50 to-sky-100 dark:from-cyan-950/40 dark:to-sky-900/30",
    iconBg: "bg-cyan-100 dark:bg-cyan-900/50",
    iconColor: "text-cyan-500",
  },

  Cleaning: {
    icon: FaBroom,
    bg: "from-emerald-50 to-green-100 dark:from-emerald-950/40 dark:to-green-900/30",
    iconBg: "bg-emerald-100 dark:bg-emerald-900/50",
    iconColor: "text-emerald-500",
  },

  Painting: {
    icon: FaPaintRoller,
    bg: "from-purple-50 to-fuchsia-100 dark:from-purple-950/40 dark:to-fuchsia-900/30",
    iconBg: "bg-purple-100 dark:bg-purple-900/50",
    iconColor: "text-purple-500",
  },
};

export default function ServiceCard({ service }) {
  const navigate = useNavigate();

  const visual = categoryVisuals[service.category] || {
    icon: FaCalendarCheck,
    bg: "from-slate-50 to-blue-100 dark:from-slate-800 dark:to-blue-950/50",
    iconBg: "bg-blue-100 dark:bg-blue-900/50",
    iconColor: "text-blue-600 dark:text-blue-400",
  };

  const Icon = visual.icon;

  const handleDetails = () => {
    navigate(`/services/${service.id}`);
  };

  const handleBookNow = () => {
    navigate(`/booking/${service.id}`);
  };

  return (
    <article className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-blue-100 hover:shadow-2xl hover:shadow-slate-200/60 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-600 dark:hover:shadow-black/20">

      {/* Visual */}

      <div
        className={`relative flex h-52 items-center justify-center overflow-hidden bg-gradient-to-br ${visual.bg}`}
      >
        <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/40 dark:bg-white/5" />

        <div className="absolute -bottom-12 -left-8 h-36 w-36 rounded-full bg-white/30 dark:bg-white/5" />

        <div
          className={`relative flex h-24 w-24 items-center justify-center rounded-[2rem] ${visual.iconBg} shadow-sm transition duration-500 group-hover:scale-110 group-hover:rotate-3`}
        >
          <Icon className={`text-4xl ${visual.iconColor}`} />
        </div>

        <div className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-blue-600 shadow-sm dark:bg-slate-900/95 dark:text-blue-400">
          {service.category}
        </div>
      </div>

      {/* Content */}

      <div className="p-6">

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {service.name}
            </h2>

            <div className="mt-2 flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
              <FaStar className="text-yellow-400" />

              <span className="font-semibold text-slate-700 dark:text-slate-200">
                4.8
              </span>

              <span>• Trusted service</span>
            </div>
          </div>

          <div className="shrink-0 text-right">
            <p className="text-xs text-slate-400 dark:text-slate-500">
              Starting from
            </p>

            <p className="text-xl font-black text-blue-600 dark:text-blue-400">
              ₹{service.price}
            </p>
          </div>
        </div>

        <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
          {service.description}
        </p>

        {/* Buttons */}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            onClick={handleDetails}
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600 dark:border-slate-700 dark:text-slate-200 dark:hover:border-blue-500 dark:hover:bg-blue-950/40 dark:hover:text-blue-400"
          >
            View Details
          </button>

          <button
            onClick={handleBookNow}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
          >
            <FaCalendarCheck />
            Book Now
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
          <span className="text-slate-400 dark:text-slate-500">
            ✓ Verified professionals
          </span>

          <button
            onClick={handleDetails}
            className="flex items-center gap-1 font-bold text-blue-600 transition hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
          >
            Details
            <FaArrowRight />
          </button>
        </div>
      </div>
    </article>
  );
}
