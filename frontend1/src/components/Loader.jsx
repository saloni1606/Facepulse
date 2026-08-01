import React from 'react';
import { motion } from 'framer-motion';

const Loader = ({ 
  fullScreen = false, 
  text = 'Loading...', 
  size = 48, 
  color = '#3B82F6' 
}) => {
  const containerVariants = {
    animate: {
      transition: {
        staggerChildren: 0.2
      }
    }
  };

  const circleVariants = {
    initial: { scale: 0.6, opacity: 0.2 },
    animate: {
      scale: [0.6, 1.2, 0.6],
      opacity: [0.2, 1, 0.2],
      transition: {
        duration: 1.5,
        repeat: Infinity,
        ease: "easeInOut"
      }
    }
  };

  const loaderContent = (
    <div className="flex flex-col items-center justify-center p-6 text-center">
      <motion.div 
        variants={containerVariants}
        initial="initial"
        animate="animate"
        className="relative flex items-center justify-center"
        style={{ width: size * 2.5, height: size * 2.5 }}
      >
        {/* Outer glowing pulsing circle */}
        <motion.div 
          className="absolute rounded-full border-2 opacity-25"
          style={{ 
            width: size * 2, 
            height: size * 2, 
            borderColor: color,
            boxShadow: `0 0 15px ${color}40`
          }}
          animate={{
            scale: [1, 1.3, 1],
            opacity: [0.1, 0.4, 0.1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut"
          }}
        />

        {/* Concentric spinning indicators */}
        <motion.div 
          className="absolute rounded-full border-t-2 border-r-2 border-transparent"
          style={{ 
            width: size * 1.5, 
            height: size * 1.5, 
            borderTopColor: color, 
            borderRightColor: color 
          }}
          animate={{ rotate: 360 }}
          transition={{
            duration: 1,
            repeat: Infinity,
            ease: "linear"
          }}
        />

        <motion.div 
          className="absolute rounded-full border-b-2 border-l-2 border-transparent"
          style={{ 
            width: size, 
            height: size, 
            borderBottomColor: color, 
            borderLeftColor: color,
            opacity: 0.7
          }}
          animate={{ rotate: -360 }}
          transition={{
            duration: 1.2,
            repeat: Infinity,
            ease: "linear"
          }}
        />

        {/* Center glowing dot */}
        <motion.div 
          variants={circleVariants}
          className="w-3.5 h-3.5 rounded-full"
          style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}` }}
        />
      </motion.div>

      {text && (
        <motion.p 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-4 text-sm font-medium text-gray-300 tracking-wide animate-pulse"
        >
          {text}
        </motion.p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0B1120]/80 backdrop-blur-md">
        <div className="glass rounded-2xl border border-white/5 p-4 shadow-2xl">
          {loaderContent}
        </div>
      </div>
    );
  }

  return loaderContent;
};

export default Loader;
