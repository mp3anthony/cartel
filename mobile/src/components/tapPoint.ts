import { Platform, type GestureResponderEvent } from 'react-native';

/**
 * Where a tap landed inside the pressed element, from its top-left corner (#287, for picking a
 * chart part). On web `onPress` is a click, which carries page co-ordinates only. The element
 * is read from the event because `noTabStop` already takes the Pressable's `ref`.
 */
export function tapPoint(event: GestureResponderEvent): { x: number; y: number } {
  if (Platform.OS === 'web') {
    const box = (event.currentTarget as unknown as HTMLElement).getBoundingClientRect();
    const { clientX, clientY } = event.nativeEvent as unknown as { clientX: number; clientY: number };
    return { x: clientX - box.left, y: clientY - box.top };
  }
  return { x: event.nativeEvent.locationX, y: event.nativeEvent.locationY };
}
