
import { FaCalendarCheck, FaRobot, FaShieldAlt, FaHome } from "react-icons/fa";

const items = [
  { icon: FaCalendarCheck, title: "Simple booking", desc: "Book home services in a few steps" },
  { icon: FaRobot, title: "AI assistance", desc: "Smart help when you need it" },
  { icon: FaShieldAlt, title: "Trust-focused", desc: "A platform built around your peace of mind" },
  { icon: FaHome, title: "All in one place", desc: "Manage your home service needs together" },
];

export default function Stats() {
  return (
    <section className="border-y border-[#E8E2D8] bg-white py-12">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-5 sm:px-8 lg:grid-cols-4">
        {items.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F3E5DB] text-[#B9673D]">
              <Icon />
            </div>
            <div>
              <h3 className="font-extrabold text-[#292D29]">{title}</h3>
              <p className="mt-1 text-sm leading-5 text-[#85867F]">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
