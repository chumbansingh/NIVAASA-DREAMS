
import { motion } from "framer-motion";
import { Building2 } from "lucide-react";

const Loading = ({ message = "Preparing something beautiful..." }) => {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center bg-[#faf9f6]">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
        className="w-16 h-16 rounded-full border-4 border-amber-200 border-t-amber-600 flex items-center justify-center"
      >
        <Building2 className="text-amber-600" size={25} />
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="mt-6 text-gray-600 text-sm tracking-wide"
      >
        {message}
      </motion.p>

      <div className="flex gap-2 mt-4">
        {[0, 1, 2].map((item) => (
          <motion.span
            key={item}
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{
              duration: 1,
              repeat: Infinity,
              delay: item * 0.2,
            }}
            className="w-2 h-2 rounded-full bg-amber-600"
          />
        ))}
      </div>
    </div>
  );
};

export default Loading;
