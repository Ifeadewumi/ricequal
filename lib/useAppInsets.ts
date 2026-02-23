import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const WEB_TOP_INSET = 67;
const WEB_BOTTOM_INSET = 34;

export function useAppInsets() {
    const insets = useSafeAreaInsets();

    const topInset = insets.top + (Platform.OS === 'web' ? WEB_TOP_INSET : 0);
    const bottomInset = Platform.OS === 'web' ? WEB_BOTTOM_INSET : 0;

    return { insets, topInset, bottomInset };
}
