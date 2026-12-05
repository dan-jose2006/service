import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface LiquidGlassIntroProps {
  isOpen: boolean;
  onComplete: () => void;
}

export const LiquidGlassIntro: React.FC<LiquidGlassIntroProps> = ({ isOpen, onComplete }) => {
  useEffect(() => {
    if (!isOpen) return;
    const timer = setTimeout(() => {
      onComplete();
    }, 2400);
    return () => clearTimeout(timer);
  }, [isOpen, onComplete]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="apple-liquid-glass-intro"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{
            opacity: 0,
            scale: 1.06,
            backdropFilter: 'blur(0px)',
          }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#000000]/85 backdrop-blur-[42px] saturate-[200%] overflow-hidden select-none p-4"
        >
          {/* Living Aurora Light Orbs Behind the Glass */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            <div className="animate-aurora-a absolute -top-24 -left-16 w-[440px] h-[440px] rounded-full bg-[#0071e3]/25 blur-[110px]" />
            <div className="animate-aurora-b absolute top-1/4 -right-20 w-[420px] h-[420px] rounded-full bg-[#34c759]/25 blur-[110px]" />
            <div className="animate-aurora-a absolute -bottom-28 left-1/3 w-[460px] h-[460px] rounded-full bg-[#5e5ce6]/25 blur-[110px]" />
          </div>

          {/* Centerpiece visionOS Liquid Glass Monolith */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background:
                'linear-gradient(135deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.04) 100%)',
              backdropFilter: 'blur(36px) saturate(210%)',
              WebkitBackdropFilter: 'blur(36px) saturate(210%)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              boxShadow:
                'inset 0 1.5px 1px rgba(255, 255, 255, 0.6), inset 0 -1px 1px rgba(255, 255, 255, 0.14), 0 32px 80px -16px rgba(0, 0, 0, 0.7)',
            }}
            className="relative max-w-3xl w-[92%] rounded-[36px] p-8 md:p-12 flex flex-col items-center text-center"
          >
            {/* Top Dynamic Island Capsule Pill */}
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12, duration: 0.45 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#1d1d1f]/80 backdrop-blur-xl border border-white/20 shadow-lg mb-7"
            >
              <span className="relative flex w-2 h-2">
                <span className="absolute inline-flex w-full h-full rounded-full bg-[#34c759] opacity-75 animate-ping" />
                <span className="relative inline-flex w-2 h-2 rounded-full bg-[#34c759] shadow-[0_0_8px_#34c759]" />
              </span>
              <span className="text-[11px] sm:text-[12px] font-medium uppercase tracking-[0.08em] text-white/90">
                RICEGUARD AI · YOLOv8s-50K ENGINE READY
              </span>
            </motion.div>

            {/* 3D Animated Liquid Glass Squircle Emblem */}
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="animate-emblem-float mb-6"
            >
              <div
                style={{
                  background:
                    'linear-gradient(145deg, rgba(255,255,255,0.26) 0%, rgba(52,199,89,0.22) 55%, rgba(0,113,227,0.28) 100%)',
                  boxShadow:
                    'inset 0 1.5px 1px rgba(255,255,255,0.72), 0 18px 40px -8px rgba(0, 113, 227, 0.38)',
                }}
                className="w-[84px] h-[84px] rounded-[24px] border border-white/35 backdrop-blur-2xl flex items-center justify-center relative"
              >
                <svg className="w-11 h-11 text-white drop-shadow-[0_2px_10px_rgba(52,199,89,0.6)]" viewBox="0 0 36 36" fill="none">
                  <path d="M6 11V7.5C6 6.67 6.67 6 7.5 6H11" stroke="rgba(255,255,255,0.85)" strokeWidth="2" strokeLinecap="round" />
                  <path d="M25 6H28.5C29.33 6 30 6.67 30 7.5V11" stroke="rgba(255,255,255,0.85)" strokeWidth="2" strokeLinecap="round" />
                  <path d="M6 25V28.5C6 29.33 6.67 30 7.5 30H11" stroke="rgba(255,255,255,0.85)" strokeWidth="2" strokeLinecap="round" />
                  <path d="M25 30H28.5C29.33 30 30 29.33 30 28.5V25" stroke="rgba(255,255,255,0.85)" strokeWidth="2" strokeLinecap="round" />
                  <path
                    d="M18 10C13.5 10 10.5 13.8 10.5 18.2C10.5 22.4 13.8 25.5 18 25.5C22.2 25.5 25.5 22.4 25.5 18.2C25.5 13.8 22.5 10 18 10ZM18 23V14.5M18 17.5L21 15.2"
                    stroke="#34c759"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </motion.div>

            {/* Apple Tight Display Typography */}
            <motion.h1
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28, duration: 0.5 }}
              className="text-[40px] sm:text-[52px] font-semibold tracking-[-0.03em] leading-[1.06] text-white"
            >
              RiceGuard AI.
              <span className="block bg-gradient-to-r from-white via-[#a7f3d0] to-[#34c759] bg-clip-text text-transparent">
                Precision Agronomy. Spatial Intelligence.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.38, duration: 0.5 }}
              className="mt-4 max-w-2xl text-[16px] sm:text-[18px] text-white/[0.72] leading-[1.47] font-normal"
            >
              Real-time 12-class weed localization, 60 FPS drone video tracking, and autonomous spray zone intelligence—powered by a 50,000-image botanical neural engine.
            </motion.p>

            {/* Live 3-Pill Hardware & Model Telemetry Boot Bar */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.48, duration: 0.5 }}
              className="w-full grid grid-cols-1 sm:grid-cols-3 gap-3 mt-7 text-left"
            >
              {[
                {
                  label: 'NEURAL ARCHITECTURE',
                  value: 'YOLOv8s · 12 Classes',
                  badge: '100% Loaded',
                  barColor: 'from-[#0071e3] to-[#5ac8fa]',
                },
                {
                  label: 'TRAINING CORPUS',
                  value: '50,000 UAV & Field Images',
                  badge: 'mAP@50 89.2%',
                  barColor: 'from-[#34c759] to-[#00A86B]',
                },
                {
                  label: 'INFERENCE LATENCY',
                  value: '< 300ms Hybrid ExG + ONNX',
                  badge: '60 FPS Video HUD',
                  barColor: 'from-[#5e5ce6] to-[#0071e3]',
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl bg-white/[0.08] border border-white/20 p-3.5 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.25)]"
                >
                  <span className="text-[10px] font-semibold tracking-wider uppercase text-white/55 block">
                    {card.label}
                  </span>
                  <span className="text-[12.5px] font-semibold text-white block mt-1 truncate">
                    {card.value}
                  </span>
                  <div className="mt-2.5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div className={`h-full w-full rounded-full bg-gradient-to-r ${card.barColor} animate-boot-fill`} />
                  </div>
                  <span className="text-[10.5px] font-mono tabular-nums text-[#34c759] block mt-1.5 font-medium">
                    {card.badge}
                  </span>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
