import { Image } from 'expo-image';
import { Pressable } from 'react-native';

type PhotoThumbProps = {
  uri: string | null;
  size: number;
  onPress?: () => void;
  accessibilityLabel?: string;
};

export function PhotoThumb({ uri, size, onPress, accessibilityLabel }: PhotoThumbProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'image'}
      accessibilityLabel={accessibilityLabel}
      style={{ width: size, height: size }}
      className="overflow-hidden rounded-lg bg-hairline active:opacity-80"
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: '100%', height: '100%' }}
          contentFit="cover"
          transition={150}
          accessibilityLabel={accessibilityLabel}
        />
      ) : null}
    </Pressable>
  );
}
