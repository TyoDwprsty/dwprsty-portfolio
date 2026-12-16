import { forwardRef, useImperativeHandle, useCallback } from "react";
import type { AnimatedIconHandle, AnimatedIconProps } from "./types";
import { motion, useAnimate } from "motion/react";

// Shape: Boxicons v3.0.8 (https://boxicons.com), free license (https://docs.boxicons.com/free).
// Drawn with currentColor, so it follows text-* classes like the other icons
// (as an <img> the .svg file always rendered black).
const TailwindCSSIcon = forwardRef<AnimatedIconHandle, AnimatedIconProps>(
  ({ size = 24, color = "currentColor", className = "" }, ref) => {
    const [scope, animate] = useAnimate();

    // The two waves drift apart and back, like a breeze through the logo.
    const start = useCallback(() => {
      animate(".tw-upper", { x: [0, 2, 0] }, { duration: 0.6, ease: "easeInOut" });
      animate(".tw-lower", { x: [0, -2, 0] }, { duration: 0.6, ease: "easeInOut" });
    }, [animate]);

    const stop = useCallback(() => {
      animate(".tw-upper", { x: 0 }, { duration: 0.2 });
      animate(".tw-lower", { x: 0 }, { duration: 0.2 });
    }, [animate]);

    useImperativeHandle(ref, () => ({
      startAnimation: start,
      stopAnimation: stop,
    }));

    return (
      <motion.svg
        ref={scope}
        onHoverStart={start}
        onHoverEnd={stop}
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={color}
        className={`cursor-pointer ${className}`}
      >
        <title>Tailwind CSS</title>
        <motion.path
          className="tw-upper"
          d="M18.5 9.51a4.2 4.2 0 0 1-1.91-1.34A5.77 5.77 0 0 0 12 6a4.72 4.72 0 0 0-5 4 3.23 3.23 0 0 1 3.5-1.49 4.3 4.3 0 0 1 1.91 1.35A5.77 5.77 0 0 0 17 12a4.72 4.72 0 0 0 5-4 3.2 3.2 0 0 1-3.5 1.51"
        />
        <motion.path
          className="tw-lower"
          d="M5.5 14.49a4.2 4.2 0 0 1 1.91 1.34A5.77 5.77 0 0 0 12 18a4.72 4.72 0 0 0 5-4 3.23 3.23 0 0 1-3.5 1.49 4.3 4.3 0 0 1-1.91-1.35A5.8 5.8 0 0 0 7 12a4.72 4.72 0 0 0-5 4 3.2 3.2 0 0 1 3.5-1.51"
        />
      </motion.svg>
    );
  },
);

TailwindCSSIcon.displayName = "TailwindCSSIcon";
export default TailwindCSSIcon;
