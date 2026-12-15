
import {
  FaBolt,
  FaTint,
  FaSnowflake,
  FaBroom,
  FaPaintRoller,
  FaHammer,
  FaBug,
  FaFilter,
  FaArrowRight,
} from "react-icons/fa";

import { Link } from "react-router-dom";

const services = [
  {
    title: "Electrician",
    category: "Electrical",
    desc: "Repairs, wiring & installations",
    icon: FaBolt,
    tone: "bg-[#F6E9DD] text-[#B9673D]",
  },
  {
    title: "Plumber",
    category: "Plumbing",
    desc: "Pipes, taps & water solutions",
    icon: FaTint,
    tone: "bg-[#E5EAE5] text-[#657D6A]",
  },
  {
    title: "AC Repair",
    category: "AC Service",
    desc: "Cooling, servicing & maintenance",
    icon: FaSnowflake,
    tone: "bg-[#E9E9E1] text-[#78836B]",
  },
  {
    title: "Home Cleaning",
    category: "Cleaning",
    desc: "A fresh and spotless home",
    icon: FaBroom,
    tone: "bg-[#F2E6DF] text-[#A85D40]",
  },
  {
    title: "Painting",
    category: "Painting",
    desc: "Give your walls a new life",
    icon: FaPaintRoller,
    tone: "bg-[#E9E5DC] text-[#8A755B]",
  },
  {
    title: "Carpenter",
    category: "Carpenter",
    desc: "Furniture repairs & woodwork",
    icon: FaHammer,
    tone: "bg-[#F3E8D9] text-[#A47745]",
  },
  {
    title: "Pest Control",
    category: "Pest Control",
    desc: "Protect your home with care",
    icon: FaBug,
    tone: "bg-[#E7EAE2] text-[#697B5F]",
  },
  {
    title: "RO Service",
    category: "RO Service",
    desc: "Water purifier care & repair",
    icon: FaFilter,
    tone: "bg-[#E8E9E4] text-[#69796A]",
  },
];

export default function Categories() {
  return (
    <section className="bg-[#F7F4EE] py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">

        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#B65F39]">
              What can we help with?
            </p>

            <h2 className="mt-3 text-3xl font-black tracking-tight text-[#252825] sm:text-4xl">
              Care for every corner
              <span className="text-[#B9673D]">
                {" "}of your home.
              </span>
            </h2>

            <p className="mt-3 max-w-xl leading-7 text-[#777970]">
              Find the right help for everyday fixes, essential repairs
              and the little things that make a house feel like home.
            </p>
          </div>

          <Link
            to="/services"
            className="inline-flex items-center gap-2 font-bold text-[#A65332] transition hover:gap-3"
          >
            Explore all services
            <FaArrowRight className="text-xs" />
          </Link>
        </div>

        <div className="mt-11 grid grid-cols-2 gap-4 md:grid-cols-4">
          {services.map((item, index) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.title}
                to={`/services?category=${encodeURIComponent(item.category)}`}
                className="group relative overflow-hidden rounded-2xl border border-[#E8E2D8] bg-white p-5 transition duration-300 hover:-translate-y-1 hover:border-[#D9B29C] hover:shadow-xl hover:shadow-[#6D5944]/10 sm:p-6"
              >
                <span className="absolute right-4 top-4 text-xs font-bold text-[#C8C2B8]">
                  0{index + 1}
                </span>

                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl ${item.tone} transition duration-300 group-hover:scale-110`}
                >
                  <Icon className="text-lg" />
                </div>

                <h3 className="mt-5 font-extrabold text-[#292D29]">
                  {item.title}
                </h3>

                <p className="mt-2 min-h-10 text-sm leading-5 text-[#85867F]">
                  {item.desc}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-[#F0ECE5] pt-4 text-xs font-bold text-[#A65332]">
                  Explore service
                  <FaArrowRight className="transition group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>

      </div>
    </section>
  );
}
