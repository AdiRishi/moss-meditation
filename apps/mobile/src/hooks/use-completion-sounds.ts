import { setAudioModeAsync, useAudioPlayer } from "expo-audio";
import { useCallback } from "react";

import type { CompletionSound } from "@/domain/meditation";

const SOFT_CHIME = require("../../assets/sounds/soft_chime.wav");
const LOW_BOWL = require("../../assets/sounds/low_bowl.wav");
const WOOD_TONE = require("../../assets/sounds/wood_tone.wav");

let audioModePromise: Promise<void> | null = null;

function ensurePlaybackAudioMode() {
  if (!audioModePromise) {
    audioModePromise = setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: "mixWithOthers",
    }).catch((error: unknown) => {
      audioModePromise = null;
      throw error;
    });
  }

  return audioModePromise;
}

export function useCompletionSounds() {
  const softChime = useAudioPlayer(SOFT_CHIME);
  const lowBowl = useAudioPlayer(LOW_BOWL);
  const woodTone = useAudioPlayer(WOOD_TONE);

  const stop = useCallback(async () => {
    softChime.pause();
    lowBowl.pause();
    woodTone.pause();
    await Promise.allSettled([softChime.seekTo(0), lowBowl.seekTo(0), woodTone.seekTo(0)]);
  }, [lowBowl, softChime, woodTone]);

  const play = useCallback(
    async (sound: CompletionSound) => {
      await ensurePlaybackAudioMode();
      await stop();
      const player = sound === "soft-chime" ? softChime : sound === "low-bowl" ? lowBowl : woodTone;
      player.play();
    },
    [lowBowl, softChime, stop, woodTone],
  );

  return { play, stop };
}
