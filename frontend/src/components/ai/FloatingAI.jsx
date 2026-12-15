
import { useEffect, useState } from "react";
import ChatWindow from "./ChatWindow";

export default function FloatingAI() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    function openAssistant() {
      setIsOpen(true);
    }

    window.addEventListener("open-homeai-assistant", openAssistant);

    return () => {
      window.removeEventListener("open-homeai-assistant", openAssistant);
    };
  }, []);

  return (
    <>
      {isOpen && (
        <ChatWindow onClose={() => setIsOpen(false)} />
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Close HomeAI assistant" : "Open HomeAI assistant"}
        aria-expanded={isOpen}
        className="fixed bottom-6 right-6 z-50 flex h-16 w-16 items-center justify-center rounded-full bg-[#C66A3D] text-3xl text-white shadow-xl transition hover:scale-105 hover:bg-[#AD5732] focus:outline-none focus:ring-4 focus:ring-orange-300"
      >
        {isOpen ? "×" : "✦"}
      </button>
    </>
  );
}
