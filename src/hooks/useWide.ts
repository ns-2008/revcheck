import { useWindowDimensions } from 'react-native';

/** Height of the menu across the top on wide screens. */
export const TOP_NAV = 72;
/** Content on wide screens stays within this width. */
export const CONTENT = 1180;

/** True on laptops, landscape tablets and phones held sideways: put things side by side. */
export function useWide() {
  const { width, height } = useWindowDimensions();
  return width >= 1000 || (width >= 640 && width > height * 1.25);
}
