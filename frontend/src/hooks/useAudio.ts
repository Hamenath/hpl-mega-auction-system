'use client';

import { useEffect, useRef } from 'react';
import { useAuction } from '../context/AuctionContext';

export const useAudio = () => {
  const { soundEffect, clearSoundEffect } = useAuction();
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getAudioContext = (): AudioContext => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    // Resume context if suspended (browser security)
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const playSynthesizedSound = (type: string) => {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;

      switch (type) {
        case 'bid': {
          // Quick positive synth beep
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(600, now);
          osc.frequency.exponentialRampToValueAtTime(1200, now + 0.15);

          gain.gain.setValueAtTime(0.15, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(now);
          osc.stop(now + 0.15);
          break;
        }
        case 'sold': {
          // Gavel hammer + success trumpet chime
          // Hammer strike
          const osc1 = ctx.createOscillator();
          const gain1 = ctx.createGain();
          osc1.type = 'triangle';
          osc1.frequency.setValueAtTime(150, now);
          osc1.frequency.linearRampToValueAtTime(50, now + 0.1);
          gain1.gain.setValueAtTime(0.3, now);
          gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          osc1.connect(gain1);
          gain1.connect(ctx.destination);
          osc1.start(now);
          osc1.stop(now + 0.15);

          // Success Chime (0.1s later)
          const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
          notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + 0.1 + idx * 0.08);
            gain.gain.setValueAtTime(0.1, now + 0.1 + idx * 0.08);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3 + idx * 0.08);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + 0.1 + idx * 0.08);
            osc.stop(now + 0.5 + idx * 0.08);
          });
          break;
        }
        case 'unsold': {
          // Sad descending buzzer
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.linearRampToValueAtTime(110, now + 0.6);

          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(now);
          osc.stop(now + 0.6);
          break;
        }
        case 'countdown_warning': {
          // Short, high-frequency tick warning
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1000, now);

          gain.gain.setValueAtTime(0.1, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(now);
          osc.stop(now + 0.08);
          break;
        }
        case 'timer_ended': {
          // Loud triple horn blast
          [0, 0.2, 0.4].forEach((delay) => {
            const osc1 = ctx.createOscillator();
            const osc2 = ctx.createOscillator();
            const gain = ctx.createGain();

            osc1.type = 'sawtooth';
            osc1.frequency.setValueAtTime(180, now + delay);
            osc2.type = 'square';
            osc2.frequency.setValueAtTime(185, now + delay); // slightly detuned

            gain.gain.setValueAtTime(0.15, now + delay);
            gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.18);

            osc1.connect(gain);
            osc2.connect(gain);
            gain.connect(ctx.destination);

            osc1.start(now + delay);
            osc2.start(now + delay);
            osc1.stop(now + delay + 0.18);
            osc2.stop(now + delay + 0.18);
          });
          break;
        }
        case 'reset': {
          // Healing chime
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.exponentialRampToValueAtTime(880, now + 0.4);

          gain.gain.setValueAtTime(0.1, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(now);
          osc.stop(now + 0.4);
          break;
        }
      }
    } catch (err) {
      console.warn('Audio Web API not supported or interaction blocked:', err);
    }
  };

  // Play a simple ambient theme tune (for the projector/landing page hype)
  const playHypeBeat = () => {
    try {
      const ctx = getAudioContext();
      const now = ctx.currentTime;
      
      // Simple synth progression: 4 bars arpeggiating
      const chord = [220, 261.63, 329.63, 392.00]; // Am7 (A3, C4, E4, G4)
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.25);
        gain.gain.setValueAtTime(0.03, now + idx * 0.25);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.25 + 0.5);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.25);
        osc.stop(now + idx * 0.25 + 0.5);
      });
    } catch (err) {
      // Ignore
    }
  };

  useEffect(() => {
    if (soundEffect) {
      playSynthesizedSound(soundEffect);
      clearSoundEffect();
    }
  }, [soundEffect, clearSoundEffect]);

  return { playHypeBeat, initAudio: getAudioContext };
};
