
import {
  FaUserShield,
  FaRobot,
  FaClock,
  FaWallet,
} from "react-icons/fa";

const features = [
  {
    icon: FaUserShield,
    title: "Trust comes first",
    desc: "A service experience designed with customer confidence and safety in mind.",
  },
  {
    icon: FaRobot,
    title: "Smarter assistance",
    desc: "AI-powered assistance helps you understand your home service needs.",
  },
  {
    icon: FaClock,
    title: "Convenient booking",
    desc: "Find services and manage your bookings from one place.",
  },
  {
    icon: FaWallet,
    title: "Clear service details",
    desc: "See service information and pricing before placing a booking.",
  },
];

export default function WhyChooseUs() {
  return (
    <section className="bg-[#EEEAE1] py-20 transition-colors dark:bg-slate-950 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#B65F39] dark:text-blue-400">
            The HomeAI difference
          </p>

          <h2 className="mt-3 text-3xl font-black tracking-tight text-[#252825] dark:text-white sm:text-4xl">
            A smarter way to care for home.
          </h2>

          <p className="mt-4 leading-7 text-[#777970] dark:text-slate-400">
            Less hassle in finding help. More confidence in managing your home.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, desc }, index) => (
            <article
              key={title}
              className="rounded-2xl border border-[#E2DACE] bg-[#F9F7F2] p-7 transition duration-300 hover:-translate-y-1 hover:shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0DED2] text-xl text-[#AE5B38] dark:bg-slate-800 dark:text-blue-400">
                <Icon />
              </div>

              <p className="mt-7 text-xs font-bold tracking-widest text-[#B7A99A] dark:text-slate-500">
                0{index + 1}
              </p>

              <h3 className="mt-2 text-lg font-extrabold text-[#292D29] dark:text-white">
                {title}
              </h3>

              <p className="mt-3 text-sm leading-6 text-[#777970] dark:text-slate-400">
                {desc}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
