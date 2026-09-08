import { useEffect, useState } from "react";
import { fetchAnswerControls } from "../api/answerControls.ts";
import {
  BUNDLED_ANSWER_CONTROLS,
  type AnswerControls,
} from "../types/answerControls.ts";

// Starts from the bundled copy so the caller always has a full list to render,
// then swaps in the server payload once it resolves.
export const useAnswerControls = (): AnswerControls => {
  const [controls, setControls] = useState<AnswerControls>(
    BUNDLED_ANSWER_CONTROLS,
  );

  useEffect(() => {
    let alive = true;
    fetchAnswerControls().then((c) => {
      if (alive) setControls(c);
    });
    return () => {
      alive = false;
    };
  }, []);

  return controls;
};
