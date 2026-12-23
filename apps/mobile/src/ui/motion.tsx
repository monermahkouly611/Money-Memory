import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, type StyleProp, type ViewStyle } from "react-native";
import { useTheme } from "../state/ThemeProvider";
import { motion } from "../theme";

const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);
/** Later cards appear together with this one, so nobody waits for a long list. */
const LAST_STAGGERED = 7;

/** Fades in and rises a little when it first appears. `order` delays it, so a screen builds from top to bottom. */
export function Appear({ order = 0, children, style }: { order?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { reduceMotion } = useTheme();
  const progress = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: motion.medium,
      delay: Math.min(order, LAST_STAGGERED) * motion.stagger,
      easing: EASE_OUT,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
    // Only on first appearance: a changed order must not hide a card that is already visible.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, reduceMotion]);
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });
  return <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

/** A value between 0 and 1 that follows `target` smoothly. For bar lengths. */
export function useGrow(target: number): Animated.Value {
  const { reduceMotion } = useTheme();
  const value = useRef(new Animated.Value(reduceMotion ? target : 0)).current;
  useEffect(() => {
    if (reduceMotion) {
      value.setValue(target);
      return;
    }
    // Lengths cannot use the native driver.
    const animation = Animated.timing(value, { toValue: target, duration: motion.slow, easing: EASE_OUT, useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [target, value, reduceMotion]);
  return value;
}

/** Counts from the last shown number to the new one. Ends exactly on `target`. */
export function useCountUp(target: number): number {
  const { reduceMotion } = useTheme();
  const [shown, setShown] = useState(reduceMotion ? target : 0);
  const from = useRef(shown);
  useEffect(() => {
    if (reduceMotion) {
      from.current = target;
      setShown(target);
      return;
    }
    const start = from.current;
    const began = Date.now();
    let frame = 0;
    const step = () => {
      const p = Math.min(1, (Date.now() - began) / motion.slow);
      // Whole shekels while moving; the exact amount at the end.
      const next = p === 1 ? target : Math.round((start + (target - start) * EASE_OUT(p)) / 100) * 100;
      from.current = next;
      setShown(next);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, reduceMotion]);
  return shown;
}

/** Shrinks slightly while pressed. Spread `handlers` on the Pressable and put `style` on an Animated.View inside it. */
export function usePressScale() {
  const { reduceMotion } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const to = (toValue: number) => {
    if (!reduceMotion) Animated.spring(scale, { toValue, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  };
  return { handlers: { onPressIn: () => to(0.97), onPressOut: () => to(1) }, style: { transform: [{ scale }] } };
}
