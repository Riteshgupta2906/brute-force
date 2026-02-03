import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';

const IconOverlay = ({ active, icon, color, onComplete }) => {
  useEffect(() => {
    if (active) {
      const timer = setTimeout(() => {
        if (onComplete) onComplete();
      }, 2000); // Show for 2 seconds

      return () => clearTimeout(timer);
    }
  }, [active, onComplete]);

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.5 }}
          transition={{ duration: 0.5, type: 'spring' }}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'transparent'
          }}
        >
            <div 
                style={{ 
                    color: color || 'white',
                    backgroundColor: 'rgba(0, 0, 0, 0.4)', // Black background with opacity
                    backdropFilter: 'blur(10px)', // Glassy effect
                    padding: '3rem',
                    borderRadius: '2rem',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                }}
            >
                {icon}
            </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default IconOverlay;
